import { expect, test } from '@playwright/test'
import {
	CONVERSATION_NAME, FILE_NAME, IMAGE_NAME, LINK_URL, TAB_IDS,
	appPath, appUrlPattern, readSeed, tab,
} from '../helpers.js'

test('open the app, pick the seeded conversation, switch through every tab', async ({ page }) => {
	const { token } = readSeed()
	await page.goto(appPath())

	await page.getByRole('option', { name: CONVERSATION_NAME }).click()
	await expect(page.getByRole('heading', { level: 1, name: CONVERSATION_NAME })).toBeVisible()
	await expect(tab(page, 'overview')).toHaveAttribute('aria-selected', 'true')
	await expect(page).toHaveURL(appUrlPattern(token, 'overview'))

	for (const id of TAB_IDS) {
		await tab(page, id).click()
		await expect(tab(page, id)).toHaveAttribute('aria-selected', 'true')
		await expect(page).toHaveURL(appUrlPattern(token, id))
		await expect(page.getByRole('tabpanel')).toBeVisible()
	}

	// The seeded content lands in the matching tabs.
	await tab(page, 'media').click()
	await expect(page.locator('.media-gallery__name', { hasText: IMAGE_NAME })).toBeVisible()
	await tab(page, 'file').click()
	await expect(page.getByRole('tabpanel').getByText(FILE_NAME)).toBeVisible()
	await tab(page, 'links').click()
	await expect(page.locator('.link-list__url', { hasText: LINK_URL })).toBeVisible()
})
