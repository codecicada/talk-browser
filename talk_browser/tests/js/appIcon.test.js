// Checks the navigation icon files against the app-icon spec:
// a white app.svg and a black app-dark.svg, each a single evenodd path
// in a 0 0 24 24 viewBox, with no indirect rendering, and identical geometry.
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const imgDir = fileURLToPath(new URL('../../img/', import.meta.url))
const ICONS = { 'app.svg': '#fff', 'app-dark.svg': '#000' }

const read = (name) => readFileSync(imgDir + name, 'utf8')
const rootTag = (svg) => svg.match(/<svg\b[^>]*>/)?.[0] ?? ''
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]
const paths = (svg) => svg.match(/<path\b[^>]*>/g) ?? []

describe('app icon files', () => {
	it('ships both app.svg and app-dark.svg', () => {
		for (const name of Object.keys(ICONS)) {
			expect(existsSync(imgDir + name), name).toBe(true)
		}
	})

	it('draws identical path data in both files', () => {
		const [light, dark] = Object.keys(ICONS).map((name) => paths(read(name)).map((p) => attr(p, 'd')))
		expect(light).toEqual(dark)
	})
})

describe.each(Object.entries(ICONS))('%s', (name, fill) => {
	it(`is filled ${fill}`, () => {
		expect(attr(rootTag(read(name)), 'fill')).toBe(fill)
	})

	it('uses a 0 0 24 24 viewBox', () => {
		expect(attr(rootTag(read(name)), 'viewBox')).toBe('0 0 24 24')
	})

	it('draws exactly one evenodd path', () => {
		const found = paths(read(name))
		expect(found).toHaveLength(1)
		expect(attr(found[0], 'fill-rule')).toBe('evenodd')
	})

	it('uses no mask, filter, use, image or style element', () => {
		expect(read(name)).not.toMatch(/<(mask|filter|use|image|style)\b/)
	})
})
