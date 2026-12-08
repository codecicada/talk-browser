import { expect, test } from '@playwright/test'
import { CONVERSATION_NAME_B, appPath, appUrlPattern, readSeed, tab } from '../helpers.js'

test('back and forward restore the tab', async ({ page }) => {
	const { token } = readSeed()

	async function expectTab(id) {
		await expect(tab(page, id)).toHaveAttribute('aria-selected', 'true')
		await expect(page).toHaveURL(appUrlPattern(token, id))
	}

	await page.goto(appPath(token, 'overview'))
	await expectTab('overview')

	await tab(page, 'media').click()
	await expectTab('media')
	await tab(page, 'links').click()
	await expectTab('links')

	await page.goBack()
	await expectTab('media')
	await page.goBack()
	await expectTab('overview')
	await page.goForward()
	await expectTab('media')
})

test('back and forward between conversations restore each tab', async ({ page }) => {
	const { token, tokenB } = readSeed()

	async function expectView(conversation, id) {
		await expect(tab(page, id)).toHaveAttribute('aria-selected', 'true')
		await expect(page).toHaveURL(appUrlPattern(conversation, id))
	}

	await page.goto(appPath(token, 'media'))
	await expectView(token, 'media')

	await page.getByRole('option', { name: CONVERSATION_NAME_B }).click()
	await expectView(tokenB, 'overview')
	// B has nothing shared: Links is the one content tab it always shows
	await tab(page, 'links').click()
	await expectView(tokenB, 'links')

	await page.goBack()
	await expectView(tokenB, 'overview')
	await page.goBack()
	await expectView(token, 'media')
	await page.goForward()
	await expectView(tokenB, 'overview')
	await page.goForward()
	await expectView(tokenB, 'links')
})
