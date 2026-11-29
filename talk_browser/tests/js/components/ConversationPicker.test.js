// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'
import { mount } from './mount.js'
import ConversationPicker from '../../../src/components/ConversationPicker.vue'

vi.mock('@nextcloud/vue', () => import('./stubs.js').then(m => m.ncVue))
vi.mock('@nextcloud/l10n', () => import('./stubs.js').then(m => m.l10n))
vi.mock('@nextcloud/router', () => ({ getRootUrl: () => '/nc' }))
vi.mock('@nextcloud/auth', () => ({
	getCurrentUser: () => ({ uid: 'alice', displayName: 'Alice' }),
}))

// useConversations puts Note to self (type 6) first; the picker must keep that order.
const conversations = [
	{ token: 'nts', type: 6, name: 'alice', displayName: 'Note to self' },
	{ token: 'bob', type: 1, name: 'bob', displayName: 'Bob' },
	{ token: 'team', type: 2, name: 'team', displayName: 'Team notes', avatarVersion: 'v2' },
	{ token: 'pub', type: 3, name: 'pub', displayName: 'Public room' },
]

function names(wrapper) {
	return wrapper.findAll('.conversation-list__name').wrappers.map(w => w.text())
}

function mountPicker(props = {}) {
	return mount(ConversationPicker, { propsData: { conversations, ...props } })
}

describe('ConversationPicker', () => {
	it('lists Note to self first, with the "You" badge', () => {
		const wrapper = mountPicker()

		expect(names(wrapper)).toEqual(['Note to self', 'Bob', 'Team notes', 'Public room'])
		const items = wrapper.findAll('li')
		expect(items.at(0).find('.conversation-list__badge').text()).toBe('You')
		expect(wrapper.findAll('.conversation-list__badge')).toHaveLength(1)
	})

	it('filters by display name, case-insensitively', async () => {
		const wrapper = mountPicker()

		await wrapper.find('input.nc-text-field-stub').setValue('BO')

		expect(names(wrapper)).toEqual(['Bob'])
	})

	it('keeps Note to self first among filtered results', async () => {
		const wrapper = mountPicker()

		await wrapper.find('input.nc-text-field-stub').setValue('note')

		expect(names(wrapper)).toEqual(['Note to self', 'Team notes'])
	})

	it('shows an empty state when nothing matches', async () => {
		const wrapper = mountPicker()

		await wrapper.find('input.nc-text-field-stub').setValue('zzz')

		expect(wrapper.find('li').exists()).toBe(false)
		expect(wrapper.find('.nc-empty-content-stub__name').text()).toBe('No conversations found')
	})

	it('shows every conversation again when the search is cleared', async () => {
		const wrapper = mountPicker()
		const input = wrapper.find('input.nc-text-field-stub')

		await input.setValue('bob')
		await input.setValue('')

		expect(names(wrapper)).toHaveLength(conversations.length)
	})

	it('emits the token of the clicked conversation and marks the selected one', async () => {
		const wrapper = mountPicker({ value: 'team' })

		await wrapper.findAll('li').at(1).trigger('click')

		expect(wrapper.emitted('input')).toEqual([['bob']])
		const selected = wrapper.findAll('li[aria-selected="true"]')
		expect(selected).toHaveLength(1)
		expect(selected.at(0).text()).toContain('Team notes')
	})

	it('shows a loading state instead of the list while loading', () => {
		const wrapper = mountPicker({ loading: true })

		expect(wrapper.find('[role="status"]').exists()).toBe(true)
		expect(wrapper.find('li').exists()).toBe(false)
	})
})
