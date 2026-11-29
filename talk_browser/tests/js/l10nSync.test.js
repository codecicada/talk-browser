// Checks the l10n contracts that are kept by hand:
// - every label in src/constants.js is registered as a t() literal in
//   src/l10n-strings.js, or the extraction tool never sees it;
// - every t()/n() literal in src/ has a French translation in l10n/fr.json,
//   or French users see English;
// - l10n/fr.js registers the same translations as l10n/fr.json.
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { SORT_OPTIONS, TABS } from '../../src/constants.js'

const appRoot = fileURLToPath(new URL('../../', import.meta.url))
const read = (path) => readFileSync(appRoot + path, 'utf8')

// Lists the .js and .vue files under a directory, relative to the app root.
const walk = (dir) => readdirSync(appRoot + dir, { withFileTypes: true })
	.flatMap((entry) => entry.isDirectory()
		? walk(`${dir}/${entry.name}`)
		: [`${dir}/${entry.name}`].filter((path) => /\.(js|vue)$/.test(path)))
const sourceFiles = walk('src').sort()

// A quoted JS string literal ('', "" or ``) whose quote is capture group `n`
// and whose body is group `n + 1`.
const literal = (n) => String.raw`(['"\x60])((?:\\.|(?!\N)[^\\])*)\N`.replaceAll('\\N', '\\' + n)
// `<fn>('talk_browser', ` with either quote; the domain quote is group 1.
const call = (fn) => String.raw`(?<![\w$])${fn}\(\s*(['"])talk_browser\1\s*,\s*`
const tCall = new RegExp(call('t') + literal(2), 'g')
const nCall = new RegExp(call('n') + literal(2) + String.raw`\s*,\s*` + literal(4), 'g')

// Turns the quote and body of a JS string literal into its value. A template
// literal with a `${}` substitution is not a fixed string and is skipped.
// eslint-disable-next-line no-new-func
const unquote = (quote, body) => quote === '`' && body.includes('${') ? null : new Function(`return ${quote}${body}${quote}`)()

// Collects the t() strings and n() singular/plural pairs written as literals in a file.
const extract = (path) => {
	const code = read(path)
	return {
		singular: [...code.matchAll(tCall)].map((m) => unquote(m[2], m[3])).filter((text) => text !== null),
		plural: [...code.matchAll(nCall)].map((m) => [unquote(m[2], m[3]), unquote(m[4], m[5])])
			.filter((pair) => !pair.includes(null)),
	}
}

const french = JSON.parse(read('l10n/fr.json')).translations

// Keys `fr.js` registers through `OC.L10N.register`.
const frenchJs = (() => {
	let registered
	// eslint-disable-next-line no-new-func
	new Function('OC', read('l10n/fr.js'))({
		L10N: { register: (app, translations) => { registered = translations } },
	})
	return registered
})()

const isTranslated = (value) => typeof value === 'string' && value.trim() !== ''

describe('l10n sync', () => {
	it('every constants.js label is registered in src/l10n-strings.js', () => {
		const labels = [
			...TABS.map((tab) => tab.label),
			...Object.values(SORT_OPTIONS).flat().map((option) => option.label),
		]
		const registered = extract('src/l10n-strings.js').singular
		expect(labels.length).toBeGreaterThan(0)
		expect(labels.filter((label) => !registered.includes(label)),
			"add t('talk_browser', '<label>') for these labels to src/l10n-strings.js").toEqual([])
	})

	it('every t() literal in src/ has a French translation in l10n/fr.json', () => {
		const untranslated = sourceFiles.flatMap((path) => extract(path).singular
			.filter((text) => !isTranslated(french[text]))
			.map((text) => `${path}: ${JSON.stringify(text)}`))
		expect(sourceFiles.flatMap((path) => extract(path).singular).length).toBeGreaterThan(0)
		expect([...new Set(untranslated)], 'add French entries for these strings to translationfiles/fr/talk_browser.po, l10n/fr.json and l10n/fr.js').toEqual([])
	})

	it('every n() literal pair in src/ has French plural forms in l10n/fr.json', () => {
		// @nextcloud/l10n looks plurals up under `_<singular>_::_<plural>_`.
		const untranslated = sourceFiles.flatMap((path) => extract(path).plural
			.map(([one, many]) => `_${one}_::_${many}_`)
			.filter((key) => !(Array.isArray(french[key]) && french[key].length === 2 && french[key].every(isTranslated)))
			.map((key) => `${path}: ${JSON.stringify(key)}`))
		expect([...new Set(untranslated)], 'add French plural forms (nplurals=2) for these strings').toEqual([])
	})

	it('l10n/fr.js registers the same translations as l10n/fr.json', () => {
		expect(frenchJs, 'l10n/fr.js does not call OC.L10N.register').toBeTypeOf('object')
		expect(frenchJs, 'l10n/fr.js and l10n/fr.json differ; recompile both from translationfiles/fr/talk_browser.po').toEqual(french)
	})
})
