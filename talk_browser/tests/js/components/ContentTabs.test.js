// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { register, unregister } from '@nextcloud/l10n'
import { mount } from './mount.js'
import ContentTabs from '../../../src/components/ContentTabs.vue'
import fr from '../../../l10n/fr.json'

// @nextcloud/l10n is deliberately NOT mocked: the stub does not escape, so
// it would hide the double escaping this file guards against.
vi.mock('@nextcloud/vue', () => import('./stubs.js').then(m => m.ncVue))

function searchLabel(tab) {
	const wrapper = mount(ContentTabs, { propsData: { value: tab } })
	return wrapper.find('input.nc-text-field-stub').attributes('aria-label')
}

describe('ContentTabs search field label', () => {
	afterEach(() => {
		unregister('talk_browser')
	})

	it('shows the ampersand of "Images & Video" as written', () => {
		const label = searchLabel('media')

		expect(label).toBe('Search Images & Video')
		expect(label).not.toContain('&amp;')
	})

	it('shows the ampersand as written in French', () => {
		register('talk_browser', fr.translations)

		const label = searchLabel('media')

		expect(label).toBe('Rechercher Images & Vidéo')
		expect(label).not.toContain('&amp;')
	})

	it('names a tab without special characters unchanged', () => {
		expect(searchLabel('links')).toBe('Search Links')
	})
})

describe('ContentTabs hidden tabs', () => {
	function tabIds(propsData) {
		const wrapper = mount(ContentTabs, { propsData })
		return wrapper.findAll('[role="tab"]').wrappers.map(w => w.attributes('id').replace('tb-tab-', ''))
	}

	it('shows all eight tabs by default', () => {
		expect(tabIds({ value: 'overview' })).toEqual(
			['overview', 'media', 'file', 'audio', 'voice', 'links', 'location', 'other'],
		)
	})

	it('does not render a hidden tab', () => {
		expect(tabIds({ value: 'overview', hiddenTabs: ['audio', 'voice'] })).toEqual(
			['overview', 'media', 'file', 'links', 'location', 'other'],
		)
	})

	it('keeps the active tab even when it is hidden', () => {
		expect(tabIds({ value: 'audio', hiddenTabs: ['audio', 'voice'] })).toEqual(
			['overview', 'media', 'file', 'audio', 'links', 'location', 'other'],
		)
	})
})
