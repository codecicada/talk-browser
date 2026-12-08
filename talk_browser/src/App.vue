<template>
	<NcContent app-name="talk_browser">
		<!-- Left navigation: conversation picker -->
		<NcAppNavigation>
			<template #list>
				<ConversationPicker :value="selectedToken"
					:conversations="filteredConversations"
					:loading="conversationsLoading"
					@input="selectConversation" />
			</template>
			<template #footer>
				<div class="app__settings-trigger">
					<NcButton alignment="start"
						variant="tertiary"
						wide
						@click="showSettingsModal = true">
						<template #icon>
							<span class="icon-settings-dark" aria-hidden="true" />
						</template>
						{{ t('talk_browser', 'Settings') }}
					</NcButton>
				</div>
			</template>
		</NcAppNavigation>

		<!-- Settings modal -->
		<NcDialog :open="showSettingsModal"
			:name="t('talk_browser', 'Settings')"
			size="small"
			:close-on-click-outside="true"
			@update:open="showSettingsModal = $event">
			<SettingsPanel :hide-group-conversations="hideGroupConversations"
				:hide-empty-conversations="hideEmptyConversations"
				:conversation-sort="conversationSort"
				@update:hide-group-conversations="onUpdateHideGroupConversations"
				@update:hide-empty-conversations="onUpdateHideEmptyConversations"
				@update:conversation-sort="onUpdateConversationSort" />
		</NcDialog>

		<!-- Main content area -->
		<NcAppContent>
			<ErrorBoundary>
				<!-- Loading conversations -->
				<div v-if="conversationsLoading"
					class="app__loading"
					role="status"
					aria-live="polite">
					<NcLoadingIcon :size="48" aria-hidden="true" />
					<p>{{ t('talk_browser', 'Loading conversations…') }}</p>
				</div>

				<!-- Error loading conversations -->
				<NcEmptyContent v-else-if="conversationsError"
					:name="t('talk_browser', 'Could not load conversations')"
					:description="t('talk_browser', 'There was a problem connecting to Nextcloud Talk. Please check your connection and try again.')">
					<template #icon>
						<span class="icon-error" aria-hidden="true" />
					</template>
					<template #action>
						<NcButton @click="loadConversations">
							{{ t('talk_browser', 'Retry') }}
						</NcButton>
					</template>
				</NcEmptyContent>

				<!-- No conversation selected -->
				<NcEmptyContent v-else-if="!selectedToken"
					:name="t('talk_browser', 'Select a conversation')"
					:description="t('talk_browser', 'Choose a Talk conversation from the sidebar to browse its content')">
					<template #icon>
						<span class="icon-talk" aria-hidden="true" />
					</template>
				</NcEmptyContent>

				<!-- Content browser -->
				<template v-else>
					<div class="app__header">
						<h1 class="app__title">
							{{ selectedConversation?.displayName ?? '' }}
						</h1>
					</div>

					<ContentTabs v-model="activeTab" :hidden-tabs="hiddenTabs">
						<template #default="{ activeTab: tab, searchQuery, sort }">
							<!-- Overview -->
							<OverviewPanel v-if="tab === 'overview'"
								:overview-data="overviewData"
								:loading="overviewLoading"
								:error="overviewError"
								@go-to-tab="activeTab = $event"
								@go-to-item="goToItem" />

							<!-- Item loading error (non-overview tabs) -->
							<NcEmptyContent v-else-if="itemsError && !itemsLoading"
								:name="t('talk_browser', 'Could not load content')"
								:description="t('talk_browser', 'There was a problem loading shared items. Please try again.')">
								<template #icon>
									<span class="icon-error" aria-hidden="true" />
								</template>
								<template #action>
									<NcButton @click="retryItems">
										{{ t('talk_browser', 'Retry') }}
									</NcButton>
								</template>
							</NcEmptyContent>

							<!-- Images & Video -->
							<MediaGallery v-else-if="tab === 'media'"
								:items="items"
								:loading="itemsLoading"
								:loading-more="itemsLoadingMore"
								:has-more="itemsHasMore"
								:search="searchQuery"
								:sort="sort"
								:highlight-id="highlightId"
								@load-more="loadMoreItems" />

							<!-- Files -->
							<FileList v-else-if="tab === 'file'"
								:items="items"
								:loading="itemsLoading"
								:loading-more="itemsLoadingMore"
								:has-more="itemsHasMore"
								:search="searchQuery"
								:sort="sort"
								:highlight-id="highlightId"
								@load-more="loadMoreItems" />

							<!-- Audio -->
							<AudioList v-else-if="tab === 'audio'"
								:items="items"
								:loading="itemsLoading"
								:loading-more="itemsLoadingMore"
								:has-more="itemsHasMore"
								:search="searchQuery"
								:sort="sort"
								:is-voice="false"
								:highlight-id="highlightId"
								@load-more="loadMoreItems" />

							<!-- Voice notes -->
							<AudioList v-else-if="tab === 'voice'"
								:items="items"
								:loading="itemsLoading"
								:loading-more="itemsLoadingMore"
								:has-more="itemsHasMore"
								:search="searchQuery"
								:sort="sort"
								:is-voice="true"
								:highlight-id="highlightId"
								@load-more="loadMoreItems" />

							<!-- Links -->
							<LinkList v-else-if="tab === 'links'"
								:items="items"
								:loading="itemsLoading"
								:loading-more="itemsLoadingMore"
								:has-more="itemsHasMore"
								:search="searchQuery"
								:sort="sort"
								:highlight-id="highlightId"
								@scan-more="scanMoreItems" />

							<!-- Locations / deckcard / other / recording -->
							<GenericList v-else
								:items="items"
								:loading="itemsLoading"
								:loading-more="itemsLoadingMore"
								:has-more="itemsHasMore"
								:search="searchQuery"
								:sort="sort"
								:object-type="tab"
								:highlight-id="highlightId"
								@load-more="loadMoreItems" />
						</template>
					</ContentTabs>
				</template>
			</ErrorBoundary>
		</NcAppContent>
	</NcContent>
</template>

<script>
import {
	NcAppContent,
	NcAppNavigation,
	NcButton,
	NcContent,
	NcDialog,
	NcEmptyContent,
	NcLoadingIcon,
} from '@nextcloud/vue'
import { t } from './translate.js'
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { generateUrl, getRootUrl } from '@nextcloud/router'

import ConversationPicker from './components/ConversationPicker.vue'
import ContentTabs from './components/ContentTabs.vue'
import ErrorBoundary from './components/ErrorBoundary.vue'
import SettingsPanel from './components/SettingsPanel.vue'
import OverviewPanel from './components/OverviewPanel.vue'
import MediaGallery from './components/MediaGallery.vue'
import FileList from './components/FileList.vue'
import AudioList from './components/AudioList.vue'
import LinkList from './components/LinkList.vue'
import GenericList from './components/GenericList.vue'

import { useConversations } from './composables/useConversations.js'
import { useSharedItems } from './composables/useSharedItems.js'
import { useConversationContent } from './composables/useConversationContent.js'
import { fetchShareOverview } from './api/talk.js'
import { TABS, CONVERSATION_TYPE } from './constants.js'
import { buildAppPath, parseAppPath } from './utils/path.js'
import { DEFAULT_CONVERSATION_SORT, isConversationSort, sortConversations } from './utils/conversationSort.js'
import { OVERVIEW_TYPES, overviewHasItems } from './utils/overview.js'

export default {
	name: 'App',

	components: {
		NcAppContent,
		NcAppNavigation,
		NcButton,
		NcContent,
		NcDialog,
		NcEmptyContent,
		NcLoadingIcon,
		ConversationPicker,
		ContentTabs,
		ErrorBoundary,
		SettingsPanel,
		OverviewPanel,
		MediaGallery,
		FileList,
		AudioList,
		LinkList,
		GenericList,
	},

	setup() {
		// ── URL path helpers ─────────────────────────────────────────────────
		const VALID_TABS = ['overview', 'media', 'file', 'audio', 'voice', 'links', 'location', 'other']
		// Base path: e.g. "/apps/talk_browser" (handles subdirectory Nextcloud installs)
		const BASE = generateUrl('/apps/talk_browser').replace(/\/$/, '')

		/**
		 * Read the conversation token and tab from the current URL path.
		 *
		 * @return {{token: string|null, tab: string|null}} the parsed path state
		 */
		function parsePath() {
			// Accepts both the pretty and the /index.php/ form of the app path
			return parseAppPath(window.location.pathname, getRootUrl(), VALID_TABS)
		}

		/**
		 * Write the token and tab to the URL path and history state, if it changed.
		 *
		 * @param {string|null} token - selected conversation token
		 * @param {string} tab - active tab name
		 * @param {boolean} push - push a new history entry; false replaces the current one
		 */
		function updatePath(token, tab, push = true) {
			const path = buildAppPath(BASE, token, tab)
			if (window.location.pathname !== path) {
				if (push) {
					window.history.pushState({ token, tab }, '', path)
				} else {
					window.history.replaceState({ token, tab }, '', path)
				}
			}
		}

		// Guard flag: true while state restored by the popstate handler reaches the
		// watchers, so the URL watcher uses replaceState instead of pushState.
		// Watchers run in a later flush, so the handler clears it in nextTick.
		let isRestoringFromPopstate = false

		// ── Conversations ────────────────────────────────────────────────────
		const {
			conversations,
			loading: conversationsLoading,
			error: conversationsError,
			selectedToken,
			selectedConversation,
			load: loadConversations,
		} = useConversations()

		// ── Settings: boolean preferences ────────────────────────────────────
		/**
		 * Read a boolean setting from localStorage.
		 *
		 * @param {string} key - localStorage key
		 * @return {boolean} true when the setting is on; false if unset or storage is unavailable
		 */
		function readBoolPref(key) {
			try {
				return localStorage.getItem(key) === 'true'
			} catch (e) {
				return false
			}
		}

		/**
		 * Persist a boolean setting to localStorage.
		 *
		 * @param {string} key - localStorage key
		 * @param {boolean} value - new setting value
		 */
		function writeBoolPref(key, value) {
			try {
				localStorage.setItem(key, String(value))
			} catch (e) {
				// ignore storage errors
			}
		}

		// ── Settings: hide group conversations ───────────────────────────────
		const LS_KEY = 'talk_browser.hideGroupConversations'

		const hideGroupConversations = ref(readBoolPref(LS_KEY))

		const showSettingsModal = ref(false)

		/**
		 * Apply and persist the "hide group conversations" setting.
		 *
		 * @param {boolean} value - new setting value
		 */
		function onUpdateHideGroupConversations(value) {
			hideGroupConversations.value = value
			writeBoolPref(LS_KEY, value)
		}

		// ── Settings: hide conversations with nothing shared ─────────────────
		const EMPTY_LS_KEY = 'talk_browser.hideEmptyConversations'

		const hideEmptyConversations = ref(readBoolPref(EMPTY_LS_KEY))

		/**
		 * Apply and persist the "hide conversations with nothing shared" setting.
		 *
		 * @param {boolean} value - new setting value
		 */
		function onUpdateHideEmptyConversations(value) {
			hideEmptyConversations.value = value
			writeBoolPref(EMPTY_LS_KEY, value)
		}

		const {
			contentByToken,
			check: checkConversationContent,
			record: recordConversationContent,
			cancel: cancelConversationContent,
		} = useConversationContent()

		// Probe conversations only while the setting is on; Note to self is
		// always listed, so it is never probed.
		watch([hideEmptyConversations, conversations], ([hide, list]) => {
			if (!hide) {
				cancelConversationContent()
				return
			}
			checkConversationContent(
				list.filter(c => c.type !== CONVERSATION_TYPE.NOTE_TO_SELF).map(c => c.token),
			)
		}, { immediate: true })

		// ── Settings: conversation sort order ────────────────────────────────
		const SORT_LS_KEY = 'talk_browser.conversationSort'

		/**
		 * Read the conversation sort order from localStorage.
		 *
		 * @return {string} the stored order; the default if unset, unknown or storage is unavailable
		 */
		function readConversationSortPref() {
			try {
				const stored = localStorage.getItem(SORT_LS_KEY)
				return isConversationSort(stored) ? stored : DEFAULT_CONVERSATION_SORT
			} catch (e) {
				return DEFAULT_CONVERSATION_SORT
			}
		}

		const conversationSort = ref(readConversationSortPref())

		/**
		 * Apply and persist the conversation sort order.
		 *
		 * @param {string} value - one of CONVERSATION_SORTS
		 */
		function onUpdateConversationSort(value) {
			conversationSort.value = value
			try {
				localStorage.setItem(SORT_LS_KEY, value)
			} catch (e) {
				// ignore storage errors
			}
		}

		// Group and empty filters first, then sort; ConversationPicker's search
		// keeps this order. A conversation is hidden as empty only once its probe
		// found nothing shared; Note to self and the open conversation stay.
		const filteredConversations = computed(() => {
			let visible = hideGroupConversations.value
				? conversations.value.filter(
					c => c.type !== CONVERSATION_TYPE.GROUP && c.type !== CONVERSATION_TYPE.PUBLIC,
				)
				: conversations.value
			if (hideEmptyConversations.value) {
				visible = visible.filter(c => contentByToken.value[c.token] !== false
					|| c.type === CONVERSATION_TYPE.NOTE_TO_SELF
					|| c.token === selectedToken.value)
			}
			return sortConversations(visible, conversationSort.value)
		})

		// ── Active tab ───────────────────────────────────────────────────────
		const activeTab = ref('overview')

		// ── Highlighted item (set when navigating from overview to a tab item) ──
		const highlightId = ref(null)

		// ── Overview data (flat object keyed by type) ────────────────────────
		const overviewData = ref({})
		const overviewLoading = ref(false)
		const overviewError = ref(null)

		// Tabs whose type the loaded overview has nothing of. Nothing is hidden
		// while the overview loads, after it failed, or without a conversation:
		// emptiness is unknown then. Links is never hidden (not in the overview).
		const hiddenTabs = computed(() => {
			if (!selectedToken.value || overviewLoading.value || overviewError.value) return []
			return TABS
				.filter(tab => OVERVIEW_TYPES.includes(tab.objectType))
				.filter(tab => !overviewHasItems(overviewData.value, tab.objectType))
				.map(tab => tab.id)
		})

		// ── Per-tab shared items cache ────────────────────────────────────────
		// One useSharedItems instance per non-overview tab, keyed by objectType.
		// Created once; data persists across tab switches for the session.
		const TAB_OBJECT_TYPES = TABS
			.map(t => t.objectType)
			.filter(t => t && t !== 'overview')

		const tabStores = Object.fromEntries(
			TAB_OBJECT_TYPES.map(objectType => [
				objectType,
				useSharedItems(selectedToken, objectType),
			]),
		)

		// Derived reactive props — computed directly from the active store's refs.
		// computed() re-evaluates whenever activeTab or any store ref changes,
		// with no manual syncing required.
		const activeStore = computed(() => {
			const tab = activeTab.value
			if (tab === 'overview') return null
			return tabStores[tab] ?? null
		})

		const items = computed(() => activeStore.value?.items.value ?? [])
		const itemsLoading = computed(() => activeStore.value?.loading.value ?? false)
		const itemsLoadingMore = computed(() => activeStore.value?.loadingMore.value ?? false)
		const itemsError = computed(() => activeStore.value?.error.value ?? null)
		const itemsHasMore = computed(() => activeStore.value?.hasMore.value ?? false)

		// Trigger load when the active tab changes and token is available
		watch(activeTab, (tab) => {
			if (tab === 'overview') return
			const store = tabStores[tab] ?? null
			if (store && selectedToken.value) {
				store.load()
			}
		})

		/**
		 * Retry the failed load of the active tab.
		 */
		function retryItems() {
			activeStore.value?.retry()
		}

		/**
		 * Load the next page of items for the active tab.
		 */
		function loadMoreItems() {
			activeStore.value?.loadMore()
		}

		/**
		 * Scan further back in the chat history for the active tab.
		 */
		function scanMoreItems() {
			activeStore.value?.scanMore()
		}

		// Every conversation change bumps the overview generation and aborts the
		// previous overview request. A request writes overview state only while
		// its generation and token are still current, as in useSharedItems, so a
		// slow response for an old conversation never replaces the new one's.
		let overviewGeneration = 0
		let overviewAbort = null

		/** Abort the pending overview request and start a new generation. */
		function cancelOverview() {
			overviewGeneration++
			if (overviewAbort) {
				overviewAbort.abort()
				overviewAbort = null
			}
		}

		/**
		 * Open a conversation chosen in the picker, on the overview tab. Only the
		 * picker resets the tab: Back/Forward (handlePopstate) and the initial
		 * load (onMounted) also change selectedToken, and they bring their own tab.
		 * @param {string} token The picked conversation; the open one is a no-op.
		 */
		function selectConversation(token) {
			if (token === selectedToken.value) return
			activeTab.value = 'overview'
			highlightId.value = null
			selectedToken.value = token
		}

		// When the conversation changes, reset all tab stores and reload overview.
		// Do NOT force activeTab back to 'overview' here — selectConversation does
		// that for the picker, and a tab restored from the URL or history stays.
		watch(selectedToken, async (token) => {
			cancelOverview()

			// Reset every tab store so they re-fetch for the new conversation,
			// and stop the old conversation's loads even when no conversation
			// replaces it (Back to the base path).
			for (const store of Object.values(tabStores)) {
				store.reset()
			}

			overviewData.value = {}
			overviewError.value = null
			overviewLoading.value = false

			if (!token) {
				// The next conversation must not inherit this one's tab or highlight
				activeTab.value = 'overview'
				highlightId.value = null
				return
			}

			const gen = overviewGeneration
			overviewAbort = new AbortController()
			const { signal } = overviewAbort
			const isCurrent = () => gen === overviewGeneration && selectedToken.value === token

			overviewLoading.value = true
			try {
				const result = await fetchShareOverview(token, undefined, signal)
				if (!isCurrent()) return
				overviewData.value = result
				recordConversationContent(token, result)
			} catch (err) {
				if (!isCurrent()) return
				if (process.env.NODE_ENV !== 'production') {
					// eslint-disable-next-line no-console
					console.warn('[talk_browser] fetchShareOverview error:', err)
				}
				overviewError.value = err?.response?.data?.ocs?.meta?.message
					?? err?.message
					?? 'Failed to load overview'
				overviewData.value = {}
			} finally {
				if (gen === overviewGeneration) overviewLoading.value = false
			}

			// If we're on a non-overview tab (restored from URL), trigger its load now
			// that the token is confirmed.
			if (activeTab.value !== 'overview') {
				tabStores[activeTab.value]?.load()
			}
		})

		/**
		 * Navigate from the overview to a specific item in its tab.
		 *
		 * @param {object} target - the item to show
		 * @param {string} target.tab - tab that lists the item
		 * @param {number|string} target.id - item id to highlight
		 */
		function goToItem({ tab, id }) {
			highlightId.value = id
			activeTab.value = tab
		}

		// ── Sync state → URL path ────────────────────────────────────────────
		watch([selectedToken, activeTab], ([token, tab]) => {
			updatePath(token, tab, !isRestoringFromPopstate)
		})

		// ── On mount: restore state from URL path ────────────────────────────
		onMounted(async () => {
			const { token: hashToken, tab: hashTab } = parsePath()

			// Restore tab BEFORE loading conversations so the selectedToken watcher
			// sees the correct activeTab and can trigger the right store.load().
			if (hashToken && hashTab && hashTab !== 'overview') {
				activeTab.value = hashTab
			}

			// Stamp the initial history entry with state so popstate can read it,
			// using replaceState so we don't push an extra entry on first load.
			updatePath(hashToken, activeTab.value, false)

			await loadConversations(hashToken)

			window.addEventListener('popstate', handlePopstate)
		})

		// ── Handle browser Back/Forward ───────────────────────────────────────
		/**
		 * Restore the conversation and tab from a browser Back/Forward navigation.
		 *
		 * @param {PopStateEvent} event - the popstate event; its state may be null
		 */
		function handlePopstate(event) {
			const state = event.state ?? parsePath()
			const token = state.token ?? null
			const tab = VALID_TABS.includes(state.tab) ? state.tab : 'overview'

			// Set flag so the watcher uses replaceState, not pushState. Clear it only
			// after the watchers triggered here have run: the first ref change queues
			// their flush before this nextTick callback.
			isRestoringFromPopstate = true
			selectedToken.value = token
			activeTab.value = tab
			nextTick(() => {
				isRestoringFromPopstate = false
			})
		}

		onUnmounted(() => {
			window.removeEventListener('popstate', handlePopstate)
		})

		return {
			// conversations
			conversations,
			filteredConversations,
			conversationsLoading,
			conversationsError,
			selectedToken,
			selectedConversation,
			selectConversation,
			loadConversations,
			// settings
			hideGroupConversations,
			showSettingsModal,
			onUpdateHideGroupConversations,
			hideEmptyConversations,
			onUpdateHideEmptyConversations,
			conversationSort,
			onUpdateConversationSort,
			// tabs
			activeTab,
			hiddenTabs,
			highlightId,
			goToItem,
			// overview
			overviewData,
			overviewLoading,
			overviewError,
			// items
			items,
			itemsLoading,
			itemsLoadingMore,
			itemsError,
			itemsHasMore,
			retryItems,
			loadMoreItems,
			scanMoreItems,
		}
	},

	methods: {
		t,
	},
}
</script>

<style>
.content.app-talk_browser {
	margin-top: 0 !important;
}
</style>

<style scoped>
.app__loading {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 16px;
	height: 100%;
	color: var(--color-text-maxcontrast);
}

.app__header {
	/* Leave room for the sidebar toggle button (~44 px) on narrow viewports */
	line-height: 51px;
	padding-inline-start: calc(44px + 16px);
}

.app__title {
	font-size: 20px;
	font-weight: 600;
	margin: 0 0 4px;
}

/* Shared highlight animation used by all list components */
@keyframes tb-highlight-fade {
	0%   { outline-color: var(--color-primary-element); }
	100% { outline-color: transparent; }
}

.app__settings-trigger {
	padding: 4px 8px;
	border-top: 1px solid var(--color-border);
}
</style>
