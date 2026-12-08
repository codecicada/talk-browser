import { expect, test } from '@playwright/test'
import {
	CONVERSATION_NAME, FILE_NAME, IMAGE_NAME, LINK_URL, TAB_IDS,
	appPath, appUrlPattern, readSeed, tab,
} from '../helpers.js'

// The seeded conversation has images, a file and a link; the tabs for the
// other types are hidden once its overview loads.
const SEEDED_TAB_IDS = ['overview', 'media', 'file', 'links']
const EMPTY_TAB_IDS = TAB_IDS.filter(id => !SEEDED_TAB_IDS.includes(id))

test('open the app, pick the seeded conversation, switch through every shown tab', async ({ page }) => {
	const { token } = readSeed()
	await page.goto(appPath())

	await page.getByRole('option', { name: CONVERSATION_NAME }).click()
	await expect(page.getByRole('heading', { level: 1, name: CONVERSATION_NAME })).toBeVisible()
	await expect(tab(page, 'overview')).toHaveAttribute('aria-selected', 'true')
	await expect(page).toHaveURL(appUrlPattern(token, 'overview'))

	for (const id of EMPTY_TAB_IDS) {
		await expect(tab(page, id)).toHaveCount(0)
	}

	for (const id of SEEDED_TAB_IDS) {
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
