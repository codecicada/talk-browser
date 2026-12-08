// Every `icon-*` class the app sets must be one Nextcloud core defines: the
// app ships no icon CSS of its own, so an unknown class renders nothing (the
// Voice notes tab showed no icon because `icon-microphone` is not a core icon).
// The core list is fixtures/core-icons.json, taken from nextcloud/server
// core/src/icons.js on both stable29 and stable32 (the app supports 29–35).
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { TABS } from '../../src/constants.js'

const srcDir = fileURLToPath(new URL('../../src/', import.meta.url))
const core = new Set(JSON.parse(readFileSync(new URL('./fixtures/core-icons.json', import.meta.url), 'utf8')).names)

// Core generates a -dark and a -white variant of each icon.
const isCoreIcon = (cls) => core.has(cls.replace(/^icon-/, '').replace(/-(dark|white)$/, ''))

function sourceFiles(dir) {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = join(dir, entry.name)
		if (entry.isDirectory()) return sourceFiles(path)
		return /\.(js|vue)$/.test(entry.name) ? [path] : []
	})
}

// `icon-…` tokens that stand alone as a class name: inside quotes or after a
// space, not part of a BEM name such as `file-list__icon-wrap` or a CSS
// variable such as `--icon-picture-dark`.
function iconClasses(text) {
	return [...text.matchAll(/(?<=['"` ])icon-[a-z0-9-]+(?=['"` ])/g)].map((m) => m[0])
}

describe('icon classes', () => {
	it.each(TABS.map((tab) => [tab.id, tab.icon]))('tab %s uses a core icon (%s)', (id, icon) => {
		expect(isCoreIcon(icon), `${icon} is not a Nextcloud core icon`).toBe(true)
	})

	it('voice notes use the core microphone glyph', () => {
		expect(TABS.find((tab) => tab.id === 'voice').icon).toBe('icon-audio')
	})

	const used = sourceFiles(srcDir).flatMap((file) =>
		iconClasses(readFileSync(file, 'utf8')).map((cls) => [file.slice(srcDir.length), cls]))

	it('finds the icon classes in the source', () => {
		expect(used.length).toBeGreaterThan(10)
	})

	it.each(used)('%s: %s is a core icon', (file, cls) => {
		expect(isCoreIcon(cls), `${cls} in ${file} is not a Nextcloud core icon`).toBe(true)
	})
})
