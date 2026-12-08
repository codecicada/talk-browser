// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from './mount.js'
import { loadState } from '@nextcloud/initial-state'
import SettingsPanel from '../../../src/components/SettingsPanel.vue'

vi.mock('@nextcloud/vue', () => import('./stubs.js').then(m => m.ncVue))
vi.mock('@nextcloud/l10n', () => import('./stubs.js').then(m => m.l10n))
vi.mock('@nextcloud/initial-state', () => ({ loadState: vi.fn() }))

/**
 * Make loadState behave like @nextcloud/initial-state: return the value
 * when the key exists, the fallback when one is given, and throw otherwise.
 *
 * @param {object} values initial state of talk_browser, by key
 */
function provideState(values) {
	loadState.mockImplementation((app, key, fallback) => {
		if (app === 'talk_browser' && key in values) return values[key]
		if (fallback !== undefined) return fallback
		throw new Error(`Could not find initial state ${key} of ${app}`)
	})
}

/**
 * The About list as [term, definition] pairs.
 *
 * @param {object} wrapper mounted SettingsPanel
 * @return {object} definition by term
 */
function aboutEntries(wrapper) {
	const terms = wrapper.findAll('dt').wrappers.map(w => w.text())
	const values = wrapper.findAll('dd').wrappers.map(w => w.text())
	return Object.fromEntries(terms.map((term, i) => [term, values[i]]))
}

describe('SettingsPanel', () => {
	beforeEach(() => {
		loadState.mockReset()
	})

	it('shows the version and licence from initial state', () => {
		provideState({ 'app-version': '1.0.15', 'app-licence': 'MIT' })
		const wrapper = mount(SettingsPanel)

		expect(aboutEntries(wrapper)).toEqual({ Version: '1.0.15', Licence: 'MIT' })
		expect(loadState).toHaveBeenCalledWith('talk_browser', 'app-version', '')
		expect(loadState).toHaveBeenCalledWith('talk_browser', 'app-licence', '')
	})

	it('falls back to empty values when the keys are missing', () => {
		provideState({})
		const wrapper = mount(SettingsPanel)

		expect(aboutEntries(wrapper)).toEqual({ Version: '', Licence: '' })
	})

	it('still renders when loadState throws', () => {
		loadState.mockImplementation(() => {
			throw new Error('no initial state')
		})
		const wrapper = mount(SettingsPanel)

		expect(aboutEntries(wrapper)).toEqual({ Version: '', Licence: '' })
		expect(wrapper.find('a.settings-panel__repo-link').attributes('href'))
			.toBe('https://github.com/codecicada/talk-browser')
	})

	it('links to the repository in a new tab', () => {
		provideState({ 'app-version': '1.0.15', 'app-licence': 'MIT' })
		const link = mount(SettingsPanel).find('a.settings-panel__repo-link')

		expect(link.attributes('href')).toBe('https://github.com/codecicada/talk-browser')
		expect(link.attributes('target')).toBe('_blank')
		expect(link.attributes('rel')).toBe('noopener noreferrer')
	})

	it('checks "Show group conversations" when groups are not hidden', () => {
		provideState({})
		const wrapper = mount(SettingsPanel, { propsData: { hideGroupConversations: false } })

		expect(wrapper.find('input[type="checkbox"]').element.checked).toBe(true)
	})

	it('emits the inverted value when the toggle changes', async () => {
		provideState({})
		const wrapper = mount(SettingsPanel, { propsData: { hideGroupConversations: false } })

		await wrapper.find('input[type="checkbox"]').setChecked(false)

		expect(wrapper.emitted('update:hide-group-conversations')).toEqual([[true]])
	})

	describe('Show conversations with nothing shared', () => {
		const emptyToggle = wrapper => wrapper.findAll('label.nc-checkbox-stub').wrappers
			.find(label => label.text() === 'Show conversations with nothing shared')
			.find('input[type="checkbox"]')

		it('is checked by default', () => {
			provideState({})
			const wrapper = mount(SettingsPanel)

			expect(emptyToggle(wrapper).element.checked).toBe(true)
		})

		it('is unchecked when empty conversations are hidden', () => {
			provideState({})
			const wrapper = mount(SettingsPanel, { propsData: { hideEmptyConversations: true } })

			expect(emptyToggle(wrapper).element.checked).toBe(false)
		})

		it('emits true when unchecked', async () => {
			provideState({})
			const wrapper = mount(SettingsPanel)

			await emptyToggle(wrapper).setChecked(false)

			expect(wrapper.emitted('update:hide-empty-conversations')).toEqual([[true]])
			expect(wrapper.emitted('update:hide-group-conversations')).toBeUndefined()
		})
	})

	describe('Sort conversations', () => {
		/**
		 * The sort radios as [label, value, checked] triples.
		 *
		 * @param {object} wrapper mounted SettingsPanel
		 * @return {Array} one entry per radio, in display order
		 */
		function radios(wrapper) {
			return wrapper.findAll('.settings-panel__sort label').wrappers.map(label => {
				const input = label.find('input[type="radio"]')
				return [label.text(), input.attributes('value'), input.element.checked]
			})
		}

		it('offers the four orders under "Sort conversations"', () => {
			provideState({})
			const wrapper = mount(SettingsPanel)

			expect(wrapper.find('.settings-panel__sort legend').text()).toBe('Sort conversations')
			expect(radios(wrapper)).toEqual([
				['Recent activity', 'recent', true],
				['Name A→Z', 'name-asc', false],
				['Name Z→A', 'name-desc', false],
				['Unread first', 'unread', false],
			])
		})

		it('checks the radio matching the conversationSort prop', () => {
			provideState({})
			const wrapper = mount(SettingsPanel, { propsData: { conversationSort: 'name-desc' } })

			expect(radios(wrapper).filter(([, , checked]) => checked).map(([, value]) => value))
				.toEqual(['name-desc'])
		})

		it('emits update:conversation-sort with the selected order', async () => {
			provideState({})
			const wrapper = mount(SettingsPanel, { propsData: { conversationSort: 'recent' } })

			await wrapper.find('.settings-panel__sort input[value="unread"]').trigger('change')

			expect(wrapper.emitted('update:conversation-sort')).toEqual([['unread']])
		})
	})
})
