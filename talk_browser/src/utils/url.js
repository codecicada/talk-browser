/**
 * URL safety helpers.
 *
 * All values that originate from the Talk API or from message text must be
 * validated before they are used as href values, window.open targets, or
 * embedded in <audio>/<video> src attributes.
 */

import { getRootUrl } from '@nextcloud/router'

/**
 * Validate that a URL uses an allowed scheme (http or https).
 * Returns the original URL string if safe, or null otherwise.
 *
 * Use this for any API-supplied URL that will be placed in an <a href>,
 * a window.open() call, or any other navigation target.
 *
 * @param {string|null|undefined} url - URL supplied by the API
 * @return {string|null}
 */
export function safeUrl(url) {
	if (!url) return null
	try {
		const { protocol } = new URL(url)
		return (protocol === 'https:' || protocol === 'http:') ? url : null
	} catch {
		return null
	}
}

/**
 * Build a safe WebDAV streaming URL from a Nextcloud file path.
 *
 * Guards against:
 * - Missing or empty path
 * - Path traversal (any ".." or "." segment)
 * - Double slashes: leading and trailing "/" are trimmed, and a path with
 *   an inner empty segment ("a//b") or made only of "/" is rejected
 *
 * Each path segment is individually encodeURIComponent-encoded so that
 * "/" separators are preserved while special characters within segment
 * names are escaped. No segment can therefore leave the WebDAV root, so
 * the result always starts with `${getRootUrl()}/remote.php/webdav/`.
 *
 * @param {string|null|undefined} filePath  - e.g. "admin/files/photo.jpg"
 * @return {string}  Safe WebDAV URL, or empty string on failure
 */
export function safeWebdavUrl(filePath) {
	if (!filePath) return ''
	const segments = filePath.split('/')
	// Trim the empty segments that a leading or trailing "/" leaves
	while (segments[0] === '') segments.shift()
	while (segments[segments.length - 1] === '') segments.pop()
	if (segments.length === 0) return ''
	// Reject inner empty segments and any traversal attempts
	if (segments.some(seg => seg === '' || seg === '..' || seg === '.')) return ''
	const encoded = segments.map(encodeURIComponent).join('/')
	return `${getRootUrl()}/remote.php/webdav/${encoded}`
}

/**
 * Return a safe integer string for use in a Nextcloud preview URL query param.
 * Rejects any value that is not a finite non-negative integer.
 *
 * @param {string|number|null|undefined} id - file id supplied by the API
 * @return {string|null}
 */
export function safeFileId(id) {
	if (id === null || id === undefined || id === '') return null
	const n = parseInt(id, 10)
	if (!Number.isFinite(n) || n < 0 || String(n) !== String(id).trim()) return null
	return String(n)
}
