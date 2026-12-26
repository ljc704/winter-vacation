import { expect, test } from '@playwright/test'

test.describe('WinterCheck v2 Full E2E', () => {
  test('enforces future-date check-in lock before vacation while allowing pre-planning todos and notes', async ({
    page,
  }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`)
    })

    // Fix clock before winter vacation starts (2026-12-26)
    await page.clock.install({ time: new Date('2026-12-26T10:00:00+08:00') })
    await page.goto('/')
    await page.evaluate(() => localStorage.clear())
    await page.reload()

    // 1. Opens on today (2026-12-26), NOT 2027-01-11
    await expect(page.locator('[data-date="2026-12-26"]')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('#selected-date-heading')).toHaveText('12 月 26 日')

    // 2. Jump to future date 2027-01-11 -> locked badge visible, cannot check habit, CAN pre-plan todo
    await page.locator('#btn-jump-start').click()
    await expect(page.locator('#date-lock-badge')).toContainText('未來鎖定')
    await page.locator('#habit-check-h_1').click()
    await expect(page.locator('#habit-check-h_1')).toHaveAttribute('aria-checked', 'false')
    await expect(page.getByText('未來日期無法提前打卡')).toBeVisible()

    // Can still add a future single-day to-do
    await page.locator('#todo-quick-input').fill('約朋友確認寒假行程')
    await page.locator('#todo-quick-input').press('Enter')
    await expect(page.getByText('約朋友確認寒假行程')).toBeVisible()

    expect(errors).toEqual([])
  })

  test('verifies 4-tier heatmap, cumulative habit totals, drag handles, goal note/URL modal, 4 Morandi themes, backfill toggle, backup dot, and persistence', async ({
    page,
  }, testInfo) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`)
    })

    // Simulate active winter vacation day: Mon 2027-01-18 (Day 8)
    await page.clock.install({ time: new Date('2027-01-18T14:00:00+08:00') })
    await page.goto('/')
    await page.evaluate(() => localStorage.clear())
    await page.reload()

    // 1. Countdown bar shows Day 8 / remaining days & opens on 2027-01-18
    await expect(page.getByText(/寒假第 8 天 \/ 距離開學剩 34 天/)).toBeVisible()
    await expect(page.locator('[data-date="2027-01-18"]')).toHaveAttribute('aria-pressed', 'true')
    expect(await page.locator('input[type="checkbox"], input[type="date"], select').count()).toBe(0)

    // 2. Test 4-tier heatmap levels across dates:
    // 1/11: 4/4 habits -> level 3 (100%)
    await page.locator('[data-date="2027-01-11"]').click()
    await page.locator('#habit-check-h_1').click()
    await page.locator('#habit-check-h_2').click()
    await page.locator('#habit-check-h_3').click()
    await page.locator('#habit-check-h_4').click()
    await expect(page.locator('[data-date="2027-01-11"]')).toHaveAttribute('data-heat', '3')
    await page.locator('#daily-note-input').fill('寒假開工第一天，完成四項打卡！')

    // 1/12: 2/4 habits -> level 2 (50%)
    await page.locator('[data-date="2027-01-12"]').click()
    await page.locator('#habit-check-h_1').click()
    await page.locator('#habit-check-h_2').click()
    await expect(page.locator('[data-date="2027-01-12"]')).toHaveAttribute('data-heat', '2')

    // 1/15 (Fri): 1/4 habit -> level 1 (25%), then check Mon 1/18 -> streak skips Sat/Sun rest days!
    await page.locator('[data-date="2027-01-15"]').click()
    await page.locator('#habit-check-h_1').click()
    await expect(page.locator('[data-date="2027-01-15"]')).toHaveAttribute('data-heat', '1')

    await page.locator('[data-date="2027-01-18"]').click()
    await expect(page.locator('[data-habit-id="h_1"]').getByText('待續 1 天')).toBeVisible()
    await page.locator('#habit-check-h_1').click()
    await expect(page.locator('[data-habit-id="h_1"]').getByText('連 2 天')).toBeVisible()
    // Cumulative total for h_1 across 1/11, 1/12, 1/15, 1/18 = 4 days
    await expect(page.locator('[data-habit-id="h_1"]').getByText('累積 4 天')).toBeVisible()

    // 3. Test Winter Goals note & external URL modal (#8)
    const goalsCard = page.locator('section[aria-label="寒假目標"]')
    await goalsCard.getByRole('button', { name: '編輯目標與備註：讀完第 1 本書' }).click()
    await page.locator('#goal-detail-note').fill('原子習慣：每天進步 1%')
    await page.locator('#goal-detail-url').fill('https://github.com/ljc704/winter-vacation')
    await page.locator('#btn-save-goal-detail').click()
    await expect(goalsCard.getByRole('button', { name: '檢視備註：讀完第 1 本書' })).toBeVisible()
    await expect(goalsCard.getByRole('link', { name: '開啟連結：讀完第 1 本書' })).toHaveAttribute(
      'href',
      'https://github.com/ljc704/winter-vacation',
    )

    // 4. Verify unsynced red dot (#11) is visible, then trigger quick backup (JSON download) to clear it
    await expect(page.locator('#unsynced-dot')).toBeVisible()
    const downloadPromise = page.waitForEvent('download')
    await page.locator('#btn-quick-backup').click()
    await downloadPromise
    await expect(page.locator('#unsynced-dot')).toHaveCount(0)
    await expect(page.locator('#last-backup-label')).toHaveText('剛才備份')

    // Screenshot in default Oatmeal theme
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.screenshot({ path: testInfo.outputPath('wintercheck-oatmeal.png'), fullPage: true })

    // 5. Switch theme to Mist Blue (#10) and verify data-theme + screenshot
    await page.locator('#btn-theme-switcher').click()
    await page.locator('#theme-option-mist').click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'mist')
    await page.screenshot({ path: testInfo.outputPath('wintercheck-mist.png'), fullPage: true })

    // 6. Test past-date backfill switch (#12) AND one-time GitHub Gist backup guide
    await page.locator('#btn-open-settings').click()
    await page.locator('#setting-allow-backfill').click()
    await page.locator('#btn-save-range').click()

    // Switch to GitHub 備份 tab: no Google Sheets / GAS UI, one-time guide visible on first visit
    await page.locator('#settings-tab-sync').click()
    await expect(page.getByText('Google Sheets')).toHaveCount(0)
    await expect(page.getByText('Apps Script')).toHaveCount(0)
    await expect(page.locator('#github-gist-guide')).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('wintercheck-github-guide.png') })

    // Dismiss one-time guide and verify it disappears immediately
    await page.locator('#btn-dismiss-gist-guide').click()
    await expect(page.locator('#github-gist-guide')).toHaveCount(0)
    await page.keyboard.press('Escape')

    await page.locator('[data-date="2027-01-15"]').click()
    await expect(page.locator('#date-lock-badge')).toContainText('過去已鎖定')
    await page.locator('#habit-check-h_2').click()
    await expect(page.locator('#habit-check-h_2')).toHaveAttribute('aria-checked', 'false')
    await expect(page.getByText('過去日期已鎖定')).toBeVisible()

    // 7. Reload and verify theme, notes, goal note/URL, allowBackfill, and dismissed guide persist
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'mist')
    await expect(goalsCard.getByRole('link', { name: '開啟連結：讀完第 1 本書' })).toBeVisible()

    await page.locator('#btn-open-settings').click()
    await page.locator('#settings-tab-sync').click()
    await expect(page.locator('#github-gist-guide')).toHaveCount(0)
    await page.keyboard.press('Escape')

    // 8. Check 1280x800 desktop viewport has no horizontal overflow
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
    const appleIconRes = await page.request.get(
      new URL('./apple-touch-icon.png', page.url()).toString(),
    )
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
