import { expect, test } from '@playwright/test'

test.describe('WinterCheck v2 E2E', () => {
  test('opens on today (not 1/11), renders standalone WinterGoalsCard, fixes rest+start badge wrapping, and preserves all v2 + rest-day + journal + recap flows', async ({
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

    // 1. Default selected date must be TODAY (not forced to 1/11 before winter vacation starts)
    await expect(page.getByRole('heading', { name: 'WinterCheck' })).toBeVisible()
    await expect(page.getByText('1/11 – 2/21（共 42 天 · 應打卡 25 天）')).toBeVisible()
    const todayStr = await page.evaluate(() => {
      const d = new Date()
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    })
    await expect(page.locator(`[data-date="${todayStr}"]`)).toHaveAttribute('aria-pressed', 'true')

    // Verify split-view proportions
    const calendarBox = await page.locator('section[aria-label="寒假月曆總覽"]').boundingBox()
    const panelBox = await page.locator('aside[aria-label="當日清單與打卡區"]').boundingBox()
    expect(calendarBox).not.toBeNull()
    expect(panelBox).not.toBeNull()
    const ratio = calendarBox!.width / (calendarBox!.width + panelBox!.width)
    expect(ratio).toBeGreaterThan(0.54)
    expect(ratio).toBeLessThan(0.62)

    // 2. Verify standalone WinterGoalsCard (寒假目標) with 10 default items
    const goalsCard = page.locator('section[aria-label="寒假目標"]')
    await expect(goalsCard).toBeVisible()
    await expect(goalsCard.locator('[data-backlog-id]')).toHaveCount(10)
    await expect(goalsCard.getByText('完成網頁靜態切版')).toBeVisible()
    await expect(goalsCard.getByText('約好並跟朋友出去玩')).toBeVisible()

    // Zero native controls
    expect(await page.locator('input[type="checkbox"], input[type="date"], select').count()).toBe(0)

    // 3. Jump to start date 1/11 via button, verify custom rest + 起 badge does NOT wrap vertically
    await page.locator('#btn-jump-start').click()
    await expect(page.locator('#selected-date-heading')).toHaveText('1 月 11 日')
    await page.locator('#btn-toggle-rest-day').click()
    await expect(page.locator('#rest-day-banner')).toContainText('臨時休假日')
    const startCell = page.locator('[data-date="2027-01-11"]')
    const startBadgeBox = await startCell.getByText('起', { exact: true }).boundingBox()
    expect(startBadgeBox).not.toBeNull()
    expect(startBadgeBox!.height).toBeLessThan(22)
    await page.screenshot({ path: testInfo.outputPath('wintercheck-start-rest-cell.png') })
    // Turn off custom rest on 1/11 to test normal check-ins
    await page.locator('#btn-toggle-rest-day').click()

    // 4. Complete habits, add daily to-do, check a goal, and write Daily Journal on 2027-01-11
    await page.locator('#habit-check-h_1').click()
    await page.locator('#habit-check-h_2').click()
    await page.locator('#habit-check-h_3').click()
    await page.locator('#habit-check-h_4').click()
    await expect(page.locator('#daily-completion-percentage')).toHaveText('100%')

    const todoInput = page.locator('#todo-quick-input')
    await todoInput.fill('約朋友確認出遊時間')
    await todoInput.press('Enter')
    await expect(page.getByText('約朋友確認出遊時間')).toBeVisible()
    await expect(page.locator('#daily-completion-percentage')).toHaveText('80%')

    await page.getByRole('checkbox', { name: '待辦：約朋友確認出遊時間' }).click()
    await expect(page.locator('#daily-completion-percentage')).toHaveText('100%')

    // Check off a winter goal & add a new winter goal
    await page.locator('#backlog-check-b_5').click()
    await page.locator('#backlog-quick-input').fill('整理寒假照片成相簿')
    await page.locator('#backlog-quick-input').press('Enter')
    await expect(goalsCard.locator('[data-backlog-id]')).toHaveCount(11)
    await expect(goalsCard.getByText('1 / 11')).toBeVisible()

    // Write journal note on 2027-01-11
    await page.locator('#daily-note-input').fill('寒假第一天順利完成打卡，也開始動工網頁切版！')
    await expect(startCell).toHaveAttribute('aria-label', /有記事/)

    // Scroll back to top so screenshot captures the full header cleanly
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.screenshot({ path: testInfo.outputPath('wintercheck-v2-layout.png'), fullPage: true })

    // 5. Test weekend rest-day streak preservation: Fri 1/15 -> Sat/Sun rest -> Mon 1/18
    await page.locator('[data-date="2027-01-15"]').click()
    await page.locator('#habit-check-h_1').click()
    await expect(page.locator('[data-habit-id="h_1"]').getByText('連 1 天')).toBeVisible()

    await page.locator('[data-date="2027-01-16"]').click()
    await expect(page.locator('#rest-day-banner')).toContainText('週末免打卡日')
    await expect(page.locator('[data-habit-id="h_1"]').getByText('保連 1 天')).toBeVisible()

    await page.locator('[data-date="2027-01-18"]').click()
    await expect(page.locator('[data-habit-id="h_1"]').getByText('待續 1 天')).toBeVisible()
    await page.locator('#habit-check-h_1').click()
    await expect(page.locator('[data-habit-id="h_1"]').getByText('連 2 天')).toBeVisible()

    // 6. Test February CNY holiday dates (2/4 – 2/10)
    await page.getByRole('button', { name: '2 月', exact: true }).click()
    await expect(page.locator('[data-date="2027-02-05"]')).toHaveAttribute('data-rest', 'cny')
    await page.locator('[data-date="2027-02-05"]').click()
    await expect(page.locator('#rest-day-banner')).toContainText('春節免打卡（除夕）')

    // 7. Test Winter Recap dialog (stats + goals + searchable journal timeline)
    await page.locator('#btn-open-recap').click()
    const recapDialog = page.getByRole('dialog')
    await expect(recapDialog).toBeVisible()
    await expect(recapDialog.getByText('寒假目標進度（已完成 1 / 11）')).toBeVisible()

    await page.locator('#recap-tab-timeline').click()
    await page.locator('#recap-search-input').fill('網頁切版')
    await expect(recapDialog.getByText('寒假第一天順利完成打卡，也開始動工網頁切版！')).toBeVisible()
    await recapDialog.getByRole('button', { name: '前往這一天' }).click()
    await expect(page.locator('#selected-date-heading')).toHaveText('1 月 11 日')

    // 8. Test Keyboard Shortcuts (ArrowRight, G) & Today button
    await page.locator('h1').click()
    await page.keyboard.press('ArrowRight')
    await expect(page.locator('#selected-date-heading')).toHaveText('1 月 12 日')
    await page.keyboard.press('g')
    await expect(page.locator('#backlog-quick-input')).toBeFocused()
    await page.locator('h1').click()
    await page.locator('#btn-jump-today').click()
    await expect(page.locator(`[data-date="${todayStr}"]`)).toHaveAttribute('aria-pressed', 'true')

    // 9. Reload and verify localStorage persistence
    await page.reload()
    await page.locator('#btn-jump-start').click()
    await expect(page.locator('#daily-note-input')).toHaveValue(
      '寒假第一天順利完成打卡，也開始動工網頁切版！',
    )
    await expect(page.locator('#backlog-check-b_5')).toHaveAttribute('aria-checked', 'true')
    await expect(goalsCard.getByText('整理寒假照片成相簿')).toBeVisible()

    // 10. Verify 1280x800 desktop viewport has no horizontal overflow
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

    for (const icon of manifest.icons) {
      const res = await page.request.get(new URL(icon.src, page.url()).toString())
      expect(res.status(), `Icon ${icon.src} should return 200`).toBe(200)
    }
    const appleIconRes = await page.request.get(new URL('./apple-touch-icon.png', page.url()).toString())
    expect(appleIconRes.status()).toBe(200)

    const swState = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready
      return { hasActive: Boolean(reg.active) }
    })
    expect(swState.hasActive).toBe(true)

    await page.reload()
    expect(await page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)

    await context.setOffline(true)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(page.getByRole('heading', { name: 'WinterCheck' })).toBeVisible()
    await expect(page.locator('#offline-status-badge')).toBeVisible()

    await context.setOffline(false)
    await expect(page.locator('#offline-status-badge')).toHaveCount(0)
  })
})
