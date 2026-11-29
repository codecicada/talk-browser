import { expect, test } from '@playwright/test'
import { CONVERSATION_NAME, LINK_URL, appPath, appUrlPattern, readSeed, tab } from '../helpers.js'

test('a deep link to /{token}/links opens the Links tab', async ({ page }) => {
	const { token } = readSeed()
	await page.goto(appPath(token, 'links'))

	await expect(page.getByRole('heading', { level: 1, name: CONVERSATION_NAME })).toBeVisible()
	await expect(tab(page, 'links')).toHaveAttribute('aria-selected', 'true')
	await expect(tab(page, 'overview')).not.toHaveAttribute('aria-selected', 'true')
	await expect(page.locator('.link-list__url', { hasText: LINK_URL })).toBeVisible()
	await expect(page).toHaveURL(appUrlPattern(token, 'links'))
})
