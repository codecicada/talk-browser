/**
 * Translate for display as text.
 *
 * `translate` from @nextcloud/l10n HTML-escapes placeholder values and runs
 * the result through DOMPurify by default, for callers that insert it as
 * HTML. This app only renders translations through Vue text interpolation
 * and attribute bindings, which escape once more, so the default turned
 * "Images & Video" into a visible "Images &amp; Video".
 *
 * Use this `t` for anything Vue renders as text. A translation inserted with
 * v-html must call the library's `translate` directly, with its defaults.
 */

import { translate } from '@nextcloud/l10n'

const AS_TEXT = Object.freeze({ escape: false, sanitize: false })

/**
 * @param {string} app app id, always 'talk_browser'
 * @param {string} text source string, a literal so extraction finds it
 * @param {object} [vars] placeholder values, rendered as written
 * @param {number} [number] count for %n
 * @return {string} the translated text, not HTML-escaped
 */
export function t(app, text, vars, number) {
	return translate(app, text, vars, number, AS_TEXT)
}
