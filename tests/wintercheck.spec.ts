import { expect, test } from '@playwright/test'

test.describe('WinterCheck E2E', () => {
  test('renders split-view layout, 1/11–2/21 range, weekend/CNY/custom rest days, streak preservation, daily journal, recap, shortcuts, and persistence', async ({
    page,
  }, testInfo) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console.error: ${msg.text()}`)
      }
    })

    await page.goto('/')
    await page.evaluate(() => localStorage.clear())
    await page.reload()

    // 1. Heading, default 1/11–2/21 range (42 days, 25 check-in days), and split-view proportions
    await expect(page.getByRole('heading', { name: 'WinterCheck' })).toBeVisible()
    await expect(page.getByText('1/11 – 2/21（共 42 天 · 應打卡 25 天）')).toBeVisible()

    const calendarBox = await page.locator('section[aria-label="寒假月曆總覽"]').boundingBox()
    const panelBox = await page.locator('aside[aria-label="當日清單與打卡區"]').boundingBox()
    expect(calendarBox).not.toBeNull()
    expect(panelBox).not.toBeNull()
    const ratio = calendarBox!.width / (calendarBox!.width + panelBox!.width)
    expect(ratio).toBeGreaterThan(0.54)
    expect(ratio).toBeLessThan(0.62)

    // 2. Verify zero native checkbox / date / select controls on main view
    expect(await page.locator('input[type="checkbox"], input[type="date"], select').count()).toBe(0)

    // 3. Complete habits, add to-do, and write a Daily Journal entry on 2027-01-11
    const firstDateBtn = page.locator('[data-date="2027-01-11"]')
    await firstDateBtn.click()

    await page.locator('#habit-check-h_1').click()
    await page.locator('#habit-check-h_2').click()
    await page.locator('#habit-check-h_3').click()
    await page.locator('#habit-check-h_4').click()
    await expect(page.locator('#daily-completion-percentage')).toHaveText('100%')

    const todoInput = page.locator('#todo-quick-input')
    await todoInput.fill('寫完多益模擬題第 3 回')
    await todoInput.press('Enter')
    await expect(page.getByText('寫完多益模擬題第 3 回')).toBeVisible()
    await expect(page.locator('#daily-completion-percentage')).toHaveText('80%')

    await page.getByRole('checkbox', { name: '待辦：寫完多益模擬題第 3 回' }).click()
    await expect(page.locator('#daily-completion-percentage')).toHaveText('100%')

    // Write journal note on 2027-01-11
    await page.locator('#daily-note-input').fill('寒假第一天順利完成目標，晚上跟朋友吃火鍋很開心！')
    await expect(firstDateBtn).toHaveAttribute('aria-label', /有記事/)

    // 4. Test weekend rest-day streak preservation: Fri 1/15 -> Sat/Sun rest -> Mon 1/18
    await page.locator('[data-date="2027-01-15"]').click()
    await page.locator('#habit-check-h_1').click()
    await expect(page.locator('[data-habit-id="h_1"]').getByText('連 1 天')).toBeVisible()

    // Saturday 1/16 is a weekend rest day and preserves streak
    await page.locator('[data-date="2027-01-16"]').click()
    await expect(page.locator('#rest-day-banner')).toContainText('週末免打卡日')
    await expect(page.locator('[data-habit-id="h_1"]').getByText('保連 1 天')).toBeVisible()

    // Monday 1/18 continues streak cleanly to 連 2 天
    await page.locator('[data-date="2027-01-18"]').click()
    await expect(page.locator('[data-habit-id="h_1"]').getByText('待續 1 天')).toBeVisible()
    await page.locator('#habit-check-h_1').click()
    await expect(page.locator('[data-habit-id="h_1"]').getByText('連 2 天')).toBeVisible()

    // 5. Test single-day custom rest toggle on Wed 1/13
    await page.locator('[data-date="2027-01-13"]').click()
    await page.locator('#btn-toggle-rest-day').click()
    await expect(page.locator('#rest-day-banner')).toContainText('臨時休假日')
    await expect(page.locator('#btn-toggle-rest-day')).toContainText('取消休假')

    await page.screenshot({ path: testInfo.outputPath('wintercheck-jan-rest.png'), fullPage: true })

    // 6. Test February CNY holiday dates (2/4 – 2/10)
    await page.getByRole('button', { name: '2 月', exact: true }).click()
    await expect(page.getByRole('heading', { name: '2027 年 2 月' })).toBeVisible()
    await expect(page.locator('[data-date="2027-02-05"]')).toHaveAttribute('data-rest', 'cny')
    await page.locator('[data-date="2027-02-05"]').click()
    await expect(page.locator('#rest-day-banner')).toContainText('春節免打卡（除夕）')

    // 6.5 Test Vacation Goals (default "完成我的網頁設計" + counted goal modal + stepper)
    const goalsSection = page.locator('section[aria-label="寒假大目標"]')
    await expect(goalsSection.getByText('完成我的網頁設計')).toBeVisible()
    await page.locator('#btn-open-goal-modal').click()
    await page.locator('#goal-modal-title').fill('多益模擬題')
    await page.locator('#goal-mode-counted').click()
    await page.locator('#goal-modal-target').fill('10')
    await page.locator('#goal-modal-unit').fill('回')
    await page.locator('#btn-save-goal-modal').click()
    await expect(goalsSection.getByText('多益模擬題')).toBeVisible()
    await expect(goalsSection.getByText('0/10 回')).toBeVisible()
    await goalsSection.getByRole('button', { name: '增加進度：多益模擬題' }).click()
    await goalsSection.getByRole('button', { name: '增加進度：多益模擬題' }).click()
    await expect(goalsSection.getByText('2/10 回')).toBeVisible()

    await page.screenshot({ path: testInfo.outputPath('wintercheck-feb-cny.png'), fullPage: true })

    // 7. Test Winter Recap dialog (stats + goals + searchable journal timeline + jump to date)
    await page.locator('#btn-open-recap').click()
    const recapDialog = page.getByRole('dialog')
    await expect(recapDialog).toBeVisible()
    const recapBox = await recapDialog.boundingBox()
    expect(recapBox).not.toBeNull()
    expect(Math.abs(recapBox!.x + recapBox!.width / 2 - 720)).toBeLessThan(8)
    await expect(recapDialog.getByText('寒假回顧與記事時間軸')).toBeVisible()
    await expect(recapDialog.getByText('完成我的網頁設計')).toBeVisible()
    await expect(recapDialog.getByText('2/10 回（20%）')).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('wintercheck-recap-stats.png') })

    await page.locator('#recap-tab-timeline').click()
    await page.locator('#recap-search-input').fill('火鍋')
    await expect(recapDialog.getByText('寒假第一天順利完成目標，晚上跟朋友吃火鍋很開心！')).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('wintercheck-recap-timeline.png') })
    await recapDialog.getByRole('button', { name: '前往這一天' }).click()
    await expect(page.locator('#selected-date-heading')).toHaveText('1 月 11 日')

    // 8. Test Keyboard Shortcuts (ArrowRight, N, J) and Today button
    await page.locator('h1').click() // blur any input
    await page.keyboard.press('ArrowRight')
    await expect(page.locator('#selected-date-heading')).toHaveText('1 月 12 日')

    await page.keyboard.press('j')
    await expect(page.locator('#daily-note-input')).toBeFocused()
    await page.keyboard.press('Escape')
    await page.locator('h1').click()

    await page.locator('#btn-jump-today').click()
    // Should jump to current date (outside Jan 2027 -> shows 2026 年 12 月)
    await expect(page.locator('#selected-date-heading')).not.toHaveText('1 月 12 日')

    // 9. Test Manage Habits dialog (centered animation + custom Select)
    await page.locator('#btn-manage-habits').click()
    const habitDialog = page.getByRole('dialog')
    await expect(habitDialog).toBeVisible()
    const midBox = await habitDialog.boundingBox()
    expect(midBox).not.toBeNull()
    expect(Math.abs(midBox!.x + midBox!.width / 2 - 720)).toBeLessThan(8)
    expect(await page.locator('input[type="checkbox"], input[type="date"], select').count()).toBe(0)
    await page.keyboard.press('Escape')

    // 10. Test Settings dialog rest-day options & zero native controls
    await page.locator('#btn-open-settings').click()
    await expect(page.getByRole('heading', { name: '備份與設定' })).toBeVisible()
    await expect(page.getByText('免打卡休息日規則')).toBeVisible()
    expect(await page.locator('input[type="checkbox"], input[type="date"], select').count()).toBe(0)
    await page.keyboard.press('Escape')

    // 11. Reload and verify localStorage persistence for notes, todos, and custom rest days
    await page.reload()
    await page.locator('[data-date="2027-01-11"]').click()
    await expect(page.locator('#daily-note-input')).toHaveValue(
      '寒假第一天順利完成目標，晚上跟朋友吃火鍋很開心！',
    )
    await expect(page.getByText('寫完多益模擬題第 3 回')).toBeVisible()
    await page.locator('[data-date="2027-01-13"]').click()
    await expect(page.locator('#rest-day-banner')).toContainText('臨時休假日')

    // 12. Verify 1280x800 desktop viewport has no horizontal overflow
    await page.setViewportSize({ width: 1280, height: 800 })
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    )
    expect(overflow).toBe(false)

    expect(errors).toEqual([])
  })

  test('installable PWA manifest, icons, Service Worker registration, and offline reload work cleanly', async ({
    page,
    context,
  }) => {
    await page.goto('/')

    // 1. Verify manifest link and contents
    const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href')
    expect(manifestHref).toBeTruthy()
    const manifestRes = await page.request.get(new URL(manifestHref!, page.url()).toString())
    expect(manifestRes.status()).toBe(200)
    const manifest = (await manifestRes.json()) as {
      short_name: string
      display: string
      icons: Array<{ src: string; sizes: string }>
    }
    expect(manifest.short_name).toBe('WinterCheck')
    expect(manifest.display).toBe('standalone')
    expect(manifest.icons.length).toBeGreaterThanOrEqual(3)

    // Verify every declared icon + apple-touch-icon is served with 200
    for (const icon of manifest.icons) {
      const iconUrl = new URL(icon.src, page.url()).toString()
      const res = await page.request.get(iconUrl)
      expect(res.status(), `Icon ${icon.src} should return 200`).toBe(200)
    }
    const appleIconRes = await page.request.get(new URL('./apple-touch-icon.png', page.url()).toString())
    expect(appleIconRes.status()).toBe(200)

    // 2. Wait for Service Worker to register and control the page
    const swState = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready
      return {
        hasActive: Boolean(reg.active),
        state: reg.active?.state ?? null,
      }
    })
    expect(swState.hasActive).toBe(true)

    // Reload once so the active SW controls the document
    await page.reload()
    const isControlled = await page.evaluate(() => Boolean(navigator.serviceWorker.controller))
    expect(isControlled).toBe(true)

    // 3. Go offline and reload — app must still render from Service Worker cache and show offline badge
    await context.setOffline(true)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(page.getByRole('heading', { name: 'WinterCheck' })).toBeVisible()
    await expect(page.locator('#offline-status-badge')).toBeVisible()

    // 4. Restore online state
    await context.setOffline(false)
    await expect(page.locator('#offline-status-badge')).toHaveCount(0)
  })
})
