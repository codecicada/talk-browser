// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from './mount.js'
import App from '../../../src/App.vue'
import {
	fetchConversations,
	fetchNoteToSelf,
	fetchShareOverview,
	fetchSharedItems,
} from '../../../src/api/talk.js'

// Every useSharedItems store App.vue creates, with reset() spied on.
const stores = vi.hoisted(() => [])

vi.mock('@nextcloud/vue', async () => {
	const { ncVue } = await import('./stubs.js')
	const passthrough = name => ({
		name,
		render(h) {
			return h('div', { class: `${name}-stub` }, this.$slots.default)
		},
	})
	return {
		...ncVue,
		NcContent: passthrough('NcContent'),
		NcAppContent: passthrough('NcAppContent'),
		NcAppNavigation: {
			name: 'NcAppNavigation',
			render(h) {
				return h('nav', [this.$slots.list, this.$slots.footer])
			},
		},
		NcDialog: {
			name: 'NcDialog',
			props: { open: { type: Boolean, default: false } },
			render(h) {
				return this.open ? h('div', this.$slots.default) : h()
			},
		},
	}
})
vi.mock('@nextcloud/l10n', () => import('./stubs.js').then(m => m.l10n))
vi.mock('@nextcloud/router', () => ({
	generateUrl: path => path,
	getRootUrl: () => '',
}))
vi.mock('../../../src/api/talk.js', async (importOriginal) => {
	const actual = await importOriginal()
	return {
		...actual,
		fetchConversations: vi.fn(),
		fetchNoteToSelf: vi.fn(),
		fetchShareOverview: vi.fn(),
		fetchSharedItems: vi.fn(),
		fetchMessages: vi.fn(),
	}
})
vi.mock('../../../src/composables/useSharedItems.js', async (importOriginal) => {
	const actual = await importOriginal()
	return {
		useSharedItems: (...args) => {
			const store = actual.useSharedItems(...args)
			store.reset = vi.fn(store.reset)
			stores.push(store)
			return store
		},
	}
})

/** A promise whose resolution the test controls. */
function deferred() {
	let resolve, reject
	const promise = new Promise((_resolve, _reject) => {
		resolve = _resolve
		reject = _reject
	})
	return { promise, resolve, reject }
}

const flush = () => new Promise(resolve => setTimeout(resolve, 0))

const ContentTabsStub = {
	name: 'ContentTabs',
	props: { value: { type: String, default: 'overview' } },
	render(h) {
		return h('div', this.$scopedSlots.default({ activeTab: this.value, searchQuery: '', sort: 'newest' }))
	},
}

const slotStub = name => ({
	name,
	render(h) {
		return h('div', this.$slots.default)
	},
})

const emptyStub = name => ({
	name,
	render(h) {
		return h('div', { class: `${name}-stub` })
	},
})

function mountApp() {
	return mount(App, {
		stubs: {
			ContentTabs: ContentTabsStub,
			ErrorBoundary: slotStub('ErrorBoundary'),
			ConversationPicker: emptyStub('ConversationPicker'),
			SettingsPanel: emptyStub('SettingsPanel'),
			OverviewPanel: emptyStub('OverviewPanel'),
			MediaGallery: emptyStub('MediaGallery'),
			FileList: emptyStub('FileList'),
			AudioList: emptyStub('AudioList'),
			LinkList: emptyStub('LinkList'),
			GenericList: emptyStub('GenericList'),
		},
	})
}

describe('App', () => {
	let overviews

	beforeEach(() => {
		stores.splice(0)
		window.history.replaceState(null, '', '/apps/talk_browser/')
		vi.mocked(fetchNoteToSelf).mockReset().mockResolvedValue({ token: 'A', type: 6, displayName: 'Note to self' })
		vi.mocked(fetchConversations).mockReset().mockResolvedValue([{ token: 'B', type: 1, displayName: 'Bob' }])
		vi.mocked(fetchSharedItems).mockReset()
		// One controllable overview request per token
		overviews = {}
		vi.mocked(fetchShareOverview).mockReset().mockImplementation((token) => {
			overviews[token] = deferred()
			return overviews[token].promise
		})
	})

	describe('overview', () => {
		it('keeps B\'s overview when A\'s resolves after it', async () => {
			const wrapper = mountApp()
			await flush()
			expect(wrapper.vm.selectedToken).toBe('A')
			const signalA = vi.mocked(fetchShareOverview).mock.calls[0][2]

			wrapper.vm.selectedToken = 'B'
			await flush()
			overviews.B.resolve({ file: ['B'] })
			await flush()
			overviews.A.resolve({ file: ['A'] })
			await flush()

			expect(wrapper.vm.overviewData).toEqual({ file: ['B'] })
			expect(wrapper.vm.overviewLoading).toBe(false)
			expect(signalA).toBeInstanceOf(AbortSignal)
			expect(signalA.aborted).toBe(true)
		})

		it('ignores A\'s result and finally while B\'s overview is loading', async () => {
			const wrapper = mountApp()
			await flush()

			wrapper.vm.selectedToken = 'B'
			await flush()
			overviews.A.resolve({ file: ['A'] })
			await flush()

			expect(wrapper.vm.overviewData).toEqual({})
			expect(wrapper.vm.overviewLoading).toBe(true)
		})
	})

	describe('hidden tabs', () => {
		const passedHiddenTabs = wrapper => wrapper.findComponent({ name: 'ContentTabs' }).vm.$attrs['hidden-tabs']

		it('hides nothing while the overview loads', async () => {
			const wrapper = mountApp()
			await flush()

			expect(wrapper.vm.overviewLoading).toBe(true)
			expect(wrapper.vm.hiddenTabs).toEqual([])
		})

		it('hides the types the overview has nothing of, never Overview or Links', async () => {
			const wrapper = mountApp()
			await flush()
			overviews.A.resolve({ file: [{ id: 1 }], audio: [] })
			await flush()

			expect(wrapper.vm.hiddenTabs).toEqual(['media', 'audio', 'voice', 'location', 'other'])
			expect(passedHiddenTabs(wrapper)).toEqual(wrapper.vm.hiddenTabs)
		})

		it('hides nothing when the overview fails', async () => {
			vi.spyOn(console, 'warn').mockImplementation(() => {})
			const wrapper = mountApp()
			await flush()
			overviews.A.reject(new Error('Network Error'))
			await flush()

			expect(wrapper.vm.overviewError).toBe('Network Error')
			expect(wrapper.vm.hiddenTabs).toEqual([])
			vi.restoreAllMocks()
		})

		it('keeps an empty active tab selected and passes it as hidden', async () => {
			const wrapper = mountApp()
			await flush()
			wrapper.vm.activeTab = 'audio'
			overviews.A.resolve({ file: [{ id: 1 }] })
			await flush()

			// ContentTabs keeps the active tab visible (see ContentTabs.test.js)
			expect(wrapper.vm.activeTab).toBe('audio')
			expect(passedHiddenTabs(wrapper)).toContain('audio')
		})
	})

	describe('empty token', () => {
		it('resets every tab store and clears the overview', async () => {
			const wrapper = mountApp()
			await flush()
			expect(stores.length).toBeGreaterThan(0)
			expect(wrapper.vm.overviewLoading).toBe(true)
			for (const store of stores) store.reset.mockClear()
			wrapper.vm.highlightId = 7

			wrapper.vm.selectedToken = null
			await flush()

			for (const store of stores) {
				expect(store.reset).toHaveBeenCalledTimes(1)
			}
			expect(wrapper.vm.overviewData).toEqual({})
			expect(wrapper.vm.overviewLoading).toBe(false)
			expect(wrapper.vm.overviewError).toBe(null)
			expect(wrapper.vm.highlightId).toBe(null)
		})
	})

	describe('Retry', () => {
		it('calls the API again after a load error', async () => {
			vi.spyOn(console, 'warn').mockImplementation(() => {})
			vi.mocked(fetchSharedItems)
				.mockRejectedValueOnce(new Error('Network Error'))
				.mockResolvedValueOnce({ items: [{ id: 1 }], lastKnownMessageId: null })
			const wrapper = mountApp()
			await flush()
			overviews.A.resolve({})
			await flush()

			wrapper.vm.activeTab = 'file'
			await flush()
			expect(fetchSharedItems).toHaveBeenCalledTimes(1)
			const retry = wrapper.findAll('.nc-empty-content-stub button').wrappers
				.find(b => b.text() === 'Retry')
			expect(retry).toBeDefined()

			await retry.trigger('click')
			await flush()

			expect(fetchSharedItems).toHaveBeenCalledTimes(2)
			expect(wrapper.vm.itemsError).toBe(null)
			expect(wrapper.vm.items).toEqual([{ id: 1 }])
		})
	})

	describe('hide empty conversations', () => {
		const EMPTY_KEY = 'talk_browser.hideEmptyConversations'
		const tokens = wrapper => wrapper.vm.filteredConversations.map(c => c.token)
		const probes = () => vi.mocked(fetchShareOverview).mock.calls.filter(call => call[1] === 1)

		/**
		 * Mount the app with the settings dialog open, once conversations are loaded.
		 *
		 * @return {Promise<object>} the wrapper
		 */
		async function mountWithSettings() {
			const wrapper = mountApp()
			await flush()
			wrapper.vm.showSettingsModal = true
			await flush()
			return wrapper
		}

		beforeEach(() => {
			localStorage.clear()
			vi.mocked(fetchConversations).mockResolvedValue([
				{ token: 'B', type: 1, displayName: 'Bob', lastActivity: 300 },
				{ token: 'C', type: 1, displayName: 'carol', lastActivity: 200 },
				{ token: 'G', type: 2, displayName: 'Alpine club', lastActivity: 100 },
			])
		})

		afterEach(() => {
			vi.restoreAllMocks()
			localStorage.clear()
		})

		it('lists every conversation and probes none by default', async () => {
			const wrapper = await mountWithSettings()

			expect(wrapper.vm.hideEmptyConversations).toBe(false)
			expect(wrapper.findComponent({ name: 'SettingsPanel' }).vm.$attrs['hide-empty-conversations']).toBe(false)
			expect(tokens(wrapper)).toEqual(['A', 'B', 'C', 'G'])
			expect(probes()).toEqual([])
		})

		it('hides a conversation once its probe finds nothing shared', async () => {
			localStorage.setItem(EMPTY_KEY, 'true')
			const wrapper = await mountWithSettings()

			// Note to self is never probed: it always stays listed
			expect(probes().map(call => call[0])).toEqual(['B', 'C', 'G'])
			overviews.B.resolve({ file: [{ id: 1 }] })
			overviews.C.resolve({ file: [] })
			overviews.G.resolve({ media: [{ id: 2 }] })
			await flush()

			expect(tokens(wrapper)).toEqual(['A', 'B', 'G'])
		})

		it('keeps a conversation listed while its probe is pending or after it failed', async () => {
			localStorage.setItem(EMPTY_KEY, 'true')
			const wrapper = await mountWithSettings()

			overviews.C.reject(new Error('Network Error'))
			await flush()

			expect(tokens(wrapper)).toEqual(['A', 'B', 'C', 'G'])
		})

		it('keeps Note to self and the open conversation listed when empty', async () => {
			localStorage.setItem(EMPTY_KEY, 'true')
			const wrapper = await mountWithSettings()
			overviews.A.resolve({})

			wrapper.vm.selectedToken = 'C'
			await flush()
			// The overview of the open conversation replaces C's probe
			overviews.C.resolve({})
			await flush()

			expect(tokens(wrapper)).toEqual(['A', 'B', 'C', 'G'])

			wrapper.vm.selectedToken = 'B'
			await flush()

			expect(tokens(wrapper)).toEqual(['A', 'B', 'G'])
		})

		it('combines with hidden group conversations', async () => {
			localStorage.setItem(EMPTY_KEY, 'true')
			localStorage.setItem('talk_browser.hideGroupConversations', 'true')
			const wrapper = await mountWithSettings()

			overviews.B.resolve({})
			await flush()

			expect(tokens(wrapper)).toEqual(['A', 'C'])
		})

		it('stores the choice and probes when the panel unchecks the toggle', async () => {
			const wrapper = await mountWithSettings()

			wrapper.findComponent({ name: 'SettingsPanel' }).vm.$emit('update:hide-empty-conversations', true)
			await flush()
			overviews.B.resolve({})
			await flush()

			expect(localStorage.getItem(EMPTY_KEY)).toBe('true')
			expect(tokens(wrapper)).toEqual(['A', 'C', 'G'])

			wrapper.findComponent({ name: 'SettingsPanel' }).vm.$emit('update:hide-empty-conversations', false)
			await flush()

			expect(localStorage.getItem(EMPTY_KEY)).toBe('false')
			expect(tokens(wrapper)).toEqual(['A', 'B', 'C', 'G'])
		})

		it('lists every conversation when localStorage is unavailable', async () => {
			vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
				throw new Error('SecurityError')
			})
			const wrapper = await mountWithSettings()

			expect(wrapper.vm.hideEmptyConversations).toBe(false)
			expect(tokens(wrapper)).toEqual(['A', 'B', 'C', 'G'])
		})
	})

	describe('conversation sort', () => {
		const SORT_KEY = 'talk_browser.conversationSort'
		const tokens = wrapper => wrapper.vm.filteredConversations.map(c => c.token)

		/**
		 * Mount the app with the settings dialog open, once conversations are loaded.
		 *
		 * @return {Promise<object>} the wrapper
		 */
		async function mountWithSettings() {
			const wrapper = mountApp()
			await flush()
			wrapper.vm.showSettingsModal = true
			await flush()
			return wrapper
		}

		beforeEach(() => {
			localStorage.clear()
			vi.mocked(fetchConversations).mockResolvedValue([
				// recent: B C G · name-asc: G B C · name-desc: C B G · unread: C G B
				{ token: 'B', type: 1, displayName: 'Bob', lastActivity: 300, unreadMessages: 0 },
				{ token: 'G', type: 2, displayName: 'Alpine club', lastActivity: 100, unreadMessages: 4 },
				{ token: 'C', type: 1, displayName: 'carol', lastActivity: 200, unreadMessages: 1 },
			])
		})

		afterEach(() => {
			vi.restoreAllMocks()
			localStorage.clear()
		})

		it('defaults to recent activity, Note to self first', async () => {
			const wrapper = await mountWithSettings()

			expect(wrapper.vm.conversationSort).toBe('recent')
			expect(tokens(wrapper)).toEqual(['A', 'B', 'C', 'G'])
			expect(wrapper.findComponent({ name: 'SettingsPanel' }).vm.$attrs['conversation-sort']).toBe('recent')
		})

		it('uses a stored valid order', async () => {
			localStorage.setItem(SORT_KEY, 'name-desc')
			const wrapper = await mountWithSettings()

			expect(wrapper.vm.conversationSort).toBe('name-desc')
			expect(tokens(wrapper)).toEqual(['A', 'C', 'B', 'G'])
		})

		it('falls back to recent activity for an unknown stored value', async () => {
			localStorage.setItem(SORT_KEY, 'date-desc')
			const wrapper = await mountWithSettings()

			expect(wrapper.vm.conversationSort).toBe('recent')
		})

		it('reorders the list and stores the choice when the panel emits', async () => {
			const wrapper = await mountWithSettings()

			wrapper.findComponent({ name: 'SettingsPanel' }).vm.$emit('update:conversation-sort', 'name-asc')
			await flush()

			expect(tokens(wrapper)).toEqual(['A', 'G', 'B', 'C'])
			expect(localStorage.getItem(SORT_KEY)).toBe('name-asc')
		})

		it('sorts after hiding group conversations', async () => {
			localStorage.setItem('talk_browser.hideGroupConversations', 'true')
			localStorage.setItem(SORT_KEY, 'unread')
			const wrapper = await mountWithSettings()

			expect(tokens(wrapper)).toEqual(['A', 'C', 'B'])
		})

		it('works for the session when localStorage throws', async () => {
			vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
				throw new Error('SecurityError')
			})
			vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
				throw new Error('QuotaExceededError')
			})
			const wrapper = await mountWithSettings()
			expect(wrapper.vm.conversationSort).toBe('recent')

			wrapper.findComponent({ name: 'SettingsPanel' }).vm.$emit('update:conversation-sort', 'name-asc')
			await flush()

			expect(wrapper.vm.conversationSort).toBe('name-asc')
			expect(tokens(wrapper)).toEqual(['A', 'G', 'B', 'C'])
		})
	})

	describe('history', () => {
		let pushState = null

		beforeEach(() => {
			// Tab loads stay pending: these tests only watch tabs and history
			vi.mocked(fetchSharedItems).mockReturnValue(new Promise(() => {}))
		})

		afterEach(() => {
			pushState?.mockRestore()
			pushState = null
		})

		/**
		 * Choose a conversation the way a user does: through the picker.
		 * @param {object} wrapper The mounted App
		 * @param {string} token The conversation to pick
		 */
		function pick(wrapper, token) {
			wrapper.findComponent({ name: 'ConversationPicker' }).vm.$emit('input', token)
		}

		/**
		 * Back or Forward to an entry: the browser moves the URL, then fires popstate.
		 * @param {{ token: string, tab: string }} state The history entry's state
		 */
		function popTo(state) {
			window.history.replaceState(state, '', `/apps/talk_browser/${state.token}/${state.tab}`)
			window.dispatchEvent(new PopStateEvent('popstate', { state }))
		}

		/** Mount on conversation A, then switch A to the media tab. */
		async function mountOnAMedia() {
			const wrapper = mountApp()
			await flush()
			expect(wrapper.vm.selectedToken).toBe('A')
			wrapper.vm.activeTab = 'media'
			await flush()
			expect(window.location.pathname).toBe('/apps/talk_browser/A/media')
			return wrapper
		}

		it('Back from B restores A on its saved tab without pushing', async () => {
			const wrapper = await mountOnAMedia()
			pick(wrapper, 'B')
			await flush()
			expect(window.location.pathname).toBe('/apps/talk_browser/B/overview')

			pushState = vi.spyOn(window.history, 'pushState')
			popTo({ token: 'A', tab: 'media' })
			await flush()

			expect(wrapper.vm.selectedToken).toBe('A')
			expect(wrapper.vm.activeTab).toBe('media')
			expect(window.location.pathname).toBe('/apps/talk_browser/A/media')
			expect(pushState).not.toHaveBeenCalled()
		})

		it('Forward to B restores B on its saved tab without pushing', async () => {
			const wrapper = await mountOnAMedia()
			pick(wrapper, 'B')
			await flush()
			wrapper.vm.activeTab = 'file'
			await flush()

			pushState = vi.spyOn(window.history, 'pushState')
			popTo({ token: 'A', tab: 'media' })
			await flush()
			popTo({ token: 'B', tab: 'file' })
			await flush()

			expect(wrapper.vm.selectedToken).toBe('B')
			expect(wrapper.vm.activeTab).toBe('file')
			expect(window.location.pathname).toBe('/apps/talk_browser/B/file')
			expect(pushState).not.toHaveBeenCalled()
		})

		it('a restore whose URL needs rewriting replaces the entry, not pushes', async () => {
			const wrapper = await mountOnAMedia()
			pick(wrapper, 'B')
			await flush()

			// Back to an entry with no state and an unknown tab: parsePath() reads
			// A, the tab falls back to overview, so the URL is rewritten to A/overview
			pushState = vi.spyOn(window.history, 'pushState')
			const replaceState = vi.spyOn(window.history, 'replaceState')
			window.history.replaceState(null, '', '/apps/talk_browser/A/bogus')
			replaceState.mockClear()
			window.dispatchEvent(new PopStateEvent('popstate', { state: null }))
			await flush()

			expect(wrapper.vm.selectedToken).toBe('A')
			expect(wrapper.vm.activeTab).toBe('overview')
			expect(window.location.pathname).toBe('/apps/talk_browser/A/overview')
			expect(pushState).not.toHaveBeenCalled()
			expect(replaceState).toHaveBeenCalledWith(
				{ token: 'A', tab: 'overview' }, '', '/apps/talk_browser/A/overview',
			)
			replaceState.mockRestore()
		})

		it('a picker switch opens the new conversation on overview with one entry', async () => {
			const wrapper = await mountOnAMedia()
			wrapper.vm.highlightId = 7

			pushState = vi.spyOn(window.history, 'pushState')
			pick(wrapper, 'B')
			await flush()

			expect(wrapper.vm.selectedToken).toBe('B')
			expect(wrapper.vm.activeTab).toBe('overview')
			expect(wrapper.vm.highlightId).toBe(null)
			expect(pushState).toHaveBeenCalledTimes(1)
			expect(pushState).toHaveBeenCalledWith(
				{ token: 'B', tab: 'overview' }, '', '/apps/talk_browser/B/overview',
			)
		})

		it('picking the open conversation keeps its tab', async () => {
			const wrapper = await mountOnAMedia()

			pushState = vi.spyOn(window.history, 'pushState')
			pick(wrapper, 'A')
			await flush()

			expect(wrapper.vm.selectedToken).toBe('A')
			expect(wrapper.vm.activeTab).toBe('media')
			expect(pushState).not.toHaveBeenCalled()
		})
	})
})
