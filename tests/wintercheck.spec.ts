import { expect, test } from '@playwright/test'

test.describe('WinterCheck E2E', () => {
  test('renders split-view layout, zero native controls, dual-track tasks, streaks, modals, and localStorage persistence', async ({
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

    // 1. Heading & Split-View Desktop Proportions (~58% / ~42%)
    await expect(page.getByRole('heading', { name: 'WinterCheck' })).toBeVisible()
    const calendarBox = await page.locator('section[aria-label="寒假月曆總覽"]').boundingBox()
    const panelBox = await page.locator('aside[aria-label="當日清單與打卡區"]').boundingBox()
    expect(calendarBox).not.toBeNull()
    expect(panelBox).not.toBeNull()
    const ratio = calendarBox!.width / (calendarBox!.width + panelBox!.width)
    expect(ratio).toBeGreaterThan(0.54)
    expect(ratio).toBeLessThan(0.62)

    // 2. Verify zero native checkbox / date / select controls on main view
    expect(await page.locator('input[type="checkbox"], input[type="date"], select').count()).toBe(0)

    await page.screenshot({ path: testInfo.outputPath('wintercheck-initial.png'), fullPage: true })

    // 3. Complete all 4 habits on 2027-01-11 (or configured start date)
    const firstDateBtn = page.locator('[data-date$="-01-11"]').first()
    const startDate = await firstDateBtn.getAttribute('data-date')
    expect(startDate).toBeTruthy()
    await firstDateBtn.click()

    await page.locator('#habit-check-h_1').click()
    await page.locator('#habit-check-h_2').click()
    await page.locator('#habit-check-h_3').click()
    await page.locator('#habit-check-h_4').click()
    await expect(page.locator('#daily-completion-percentage')).toHaveText('100%')

    // 4. Add a daily to-do via Enter, verify non-rollover and progress update
    const todoInput = page.locator('#todo-quick-input')
    await todoInput.fill('寫完多益模擬題第 3 回')
    await todoInput.press('Enter')
    await expect(page.getByText('寫完多益模擬題第 3 回')).toBeVisible()
    await expect(page.locator('#daily-completion-percentage')).toHaveText('80%')

    // Check off the todo
    await page.getByRole('checkbox', { name: '待辦：寫完多益模擬題第 3 回' }).click()
    await expect(page.locator('#daily-completion-percentage')).toHaveText('100%')

    // Go to next day (01-12): todo must NOT roll over; check habits to verify Streak = 連 2 天
    await page.locator('#btn-next-day').click()
    await expect(page.getByText('寫完多益模擬題第 3 回')).toHaveCount(0)
    await expect(page.getByText('待續 1 天').first()).toBeVisible()

    await page.locator('#habit-check-h_1').click()
    await page.locator('#habit-check-h_2').click()
    await expect(page.getByText('連 2 天').first()).toBeVisible()
    await expect(page.locator('#daily-completion-percentage')).toHaveText('50%')

    // Add a day-2 todo & verify delete + undo toast
    await page.locator('#todo-quick-input').fill('整理英文文法筆記')
    await page.locator('#todo-quick-input').press('Enter')
    await expect(page.getByText('整理英文文法筆記')).toBeVisible()
    await page.getByRole('button', { name: '刪除待辦：整理英文文法筆記' }).click()
    await expect(page.locator('[data-todo-id]')).toHaveCount(0)
    await page.getByRole('button', { name: '復原' }).click()
    await expect(page.locator('[data-todo-id]').getByText('整理英文文法筆記')).toBeVisible()

    // Take populated active screenshot showing complete (green) + partial (amber) + streak badges
    await page.screenshot({ path: testInfo.outputPath('wintercheck-active.png'), fullPage: true })

    // 5. Switch to February pill
    await page.getByRole('button', { name: '2 月', exact: true }).click()
    await expect(page.getByRole('heading', { name: /202\d 年 2 月/ })).toBeVisible()

    // 6. Test Manage Habits dialog (centered animation without jump, custom Select + zero native controls)
    await page.locator('#btn-manage-habits').click()
    const dialogEl = page.getByRole('dialog')
    await expect(dialogEl).toBeVisible()
    const midBox = await dialogEl.boundingBox()
    expect(midBox).not.toBeNull()
    expect(Math.abs(midBox!.x + midBox!.width / 2 - 720)).toBeLessThan(8)
    await expect(page.getByRole('heading', { name: '管理固定打卡項目' })).toBeVisible()
    expect(await page.locator('input[type="checkbox"], input[type="date"], select').count()).toBe(0)

    await page.locator('#new-habit-title').fill('閱讀課外書 20 頁')
    await page.locator('#new-habit-tag').click()
    await page.getByRole('option', { name: '閱讀' }).click()
    await page.locator('#btn-create-habit').click()
    await expect(page.getByRole('dialog').getByText('閱讀課外書 20 頁')).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('wintercheck-habits-modal.png') })
    await page.keyboard.press('Escape')
    await expect(page.getByRole('heading', { name: '管理固定打卡項目' })).toHaveCount(0)

    // 7. Test Settings dialog (custom Date Picker + JSON tab + Cloud Sync tab)
    await page.locator('#btn-open-settings').click()
    await expect(page.getByRole('heading', { name: '備份與設定' })).toBeVisible()
    expect(await page.locator('input[type="checkbox"], input[type="date"], select').count()).toBe(0)
    await page.locator('#setting-start-date').click()
    await expect(page.getByRole('button', { name: '回到今天' })).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('wintercheck-settings-datepicker.png') })
    await page.keyboard.press('Escape') // close popover first
    await page.locator('#settings-tab-sync').click()
    await page.getByRole('button', { name: 'Code.gs 範本' }).click()
    await expect(page.getByText('function doPost(e)')).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('wintercheck-settings-sync.png') })
    await page.keyboard.press('Escape')

    // 8. Reload and verify localStorage persistence
    await page.reload()
    await page.locator(`[data-date="${startDate}"]`).click()
    await expect(page.getByText('寫完多益模擬題第 3 回')).toBeVisible()
    await expect(page.getByText('閱讀課外書 20 頁')).toBeVisible()

    // Check 1280x800 desktop viewport horizontal overflow
    await page.setViewportSize({ width: 1280, height: 800 })
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    )
    expect(overflow).toBe(false)

    expect(errors).toEqual([])
  })
})
