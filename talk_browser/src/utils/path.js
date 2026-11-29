// App URL paths. Nextcloud serves every app page both as
// `{webroot}/apps/talk_browser/…` and `{webroot}/index.php/apps/talk_browser/…`;
// the app reads either form and writes the one `generateUrl` returns.

const APP_PATH = '/apps/talk_browser'

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Read the conversation token and tab from an app URL path.
 *
 * @param {string}   pathname  - e.g. `window.location.pathname`
 * @param {string}   root      - web root without `/index.php`, e.g. `''` or `/nextcloud` (`getRootUrl()`)
 * @param {string[]} validTabs - tab ids; any other tab reads as `null`
 * @return {{ token: string|null, tab: string|null }} `token` is `null` when the
 *   path is not under the app or the token segment is empty or malformed
 */
export function parseAppPath(pathname, root, validTabs) {
	// The pathname is percent-encoded; the web root may not be (e.g. `/my cloud`)
	const roots = [root, encodeURI(root)].map(escapeRegExp).join('|')
	const match = pathname.match(new RegExp(`^(?:${roots})(?:/index\\.php)?${APP_PATH}(?:/(.*))?$`))
	if (!match) return { token: null, tab: null }
	const [rawToken, rawTab] = (match[1] ?? '').split('/')
	let token = null
	try {
		token = rawToken ? decodeURIComponent(rawToken) : null
	} catch (e) {
		// Malformed percent-escape: treat as no conversation
	}
	return {
		token,
		tab: validTabs.includes(rawTab) ? rawTab : null,
	}
}

/**
 * Build the app URL path for a conversation and tab.
 *
 * @param {string}      base  - app base path without trailing slash (`generateUrl('/apps/talk_browser')`)
 * @param {string|null} token - conversation token; `null` gives the app root
 * @param {string|null} tab   - tab id, defaults to `overview`
 * @return {string}
 */
export function buildAppPath(base, token, tab) {
	return token
		? `${base}/${encodeURIComponent(token)}/${tab ?? 'overview'}`
		: `${base}/`
}
