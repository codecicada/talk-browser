import { expect, test } from '@playwright/test'
import { appPath, appUrlPattern, readSeed, tab } from '../helpers.js'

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
