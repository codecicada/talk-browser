import { expect, test } from '@playwright/test'
import { LINK_URL, appPath, readSeed } from '../helpers.js'

test('"Go to message" opens Talk at the message that shared the link', async ({ page }) => {
	const { token, linkMessageId } = readSeed()
	await page.goto(appPath(token, 'links'))

	const card = page.locator('.link-list__item', { hasText: LINK_URL })
	const goto = card.getByRole('link', { name: 'Go to message' })
	await expect(goto).toHaveAttribute('target', '_blank')

	const [talk] = await Promise.all([
		page.context().waitForEvent('page'),
		goto.click(),
	])
	await talk.waitForLoadState()

	const url = new URL(talk.url())
	expect(url.pathname).toMatch(new RegExp(`/call/${token}$`))
	expect(url.hash).toBe(`#message_${linkMessageId}`)

	// Talk renders the targeted message.
	await expect(talk.locator(`#message_${linkMessageId}`)).toContainText(LINK_URL, { timeout: 30_000 })
})
