/**
 * useSharedItems — composable for loading shared items of a single type.
 *
 * One instance is created per tab and kept alive for the session, so switching
 * tabs never re-fetches data that has already been loaded.
 *
 * @param {import('vue').Ref<string>} tokenRef      - reactive conversation token
 * @param {string}                    objectType     - tab type (media | file | audio | …)
 */

import { ref } from 'vue'
import { fetchSharedItems, fetchMessages, extractUrls } from '../api/talk.js'

// Maximum number of message pages to scan per load/scanMore call.
// Each page is 200 messages, so 3 pages covers ~600 messages.
const MAX_LINK_SCAN_PAGES = 3

/**
 * True if the error comes from an aborted request.
 * @param {*} err - the caught error
 * @return {boolean}
 */
function isAbort(err) {
	return err?.name === 'AbortError' || err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED'
}

/**
 * Paginated store of the items of one shared-item type in the selected conversation.
 *
 * @param {import('vue').Ref<string|null>} tokenRef - selected conversation token
 * @param {string} objectType - Talk shared-item type to load, e.g. "media" or "file"
 */
export function useSharedItems(tokenRef, objectType) {
	const items = ref([])
	const loading = ref(false)
	const loadingMore = ref(false)
	const error = ref(null)
	const hasMore = ref(false)
	const cursor = ref(null)
	// True once a load attempt has completed (success or empty) — prevents
	// re-fetching tabs that genuinely have no data.
	const loaded = ref(false)

	// For link extraction
	const linkMap = ref(new Map())

	// Every load(), loadMore(), scanMore() and reset() bumps the generation and
	// aborts the previous request. A request writes state only while its
	// generation and token are still current, so a response that resolves after
	// a conversation switch is dropped even if it ignored the abort.
	let scanGeneration = 0
	let abortController = null

	// The step whose error is showing ('load' | 'loadMore' | 'scanMore'), so
	// retry() can repeat it.
	let failedStep = null

	/** Cancel whatever is in flight and start a new generation. */
	function cancelInFlight() {
		scanGeneration++
		if (abortController) {
			abortController.abort()
			abortController = null
		}
	}

	/**
	 * Begin a request: cancel the previous one and stamp this one.
	 * @param {string} token - conversation the request belongs to
	 * @return {{ gen: number, token: string, signal: AbortSignal }}
	 */
	function beginRequest(token) {
		cancelInFlight()
		abortController = new AbortController()
		return { gen: scanGeneration, token, signal: abortController.signal }
	}

	/**
	 * True while no reset or newer request has superseded this request.
	 * @param {{ gen: number }} req - from beginRequest()
	 * @return {boolean}
	 */
	function isLive(req) {
		return req.gen === scanGeneration
	}

	/**
	 * True while the request may still write data to state.
	 * @param {{ gen: number, token: string }} req - from beginRequest()
	 * @return {boolean}
	 */
	function isCurrent(req) {
		return isLive(req) && tokenRef.value === req.token
	}

	/**
	 * Load the first page of items for the current conversation.
	 */
	async function load() {
		const token = tokenRef.value
		if (!token || !objectType || objectType === 'overview') return

		// Already loaded or currently loading — don't reload
		if (loading.value || loaded.value) return

		const req = beginRequest(token)

		loading.value = true
		error.value = null
		items.value = []
		cursor.value = null
		hasMore.value = false
		linkMap.value = new Map()

		// Set only when this load reached an end (data or empty) for the current
		// conversation — never on error, abort or for a stale request, so a
		// failed first load can run again.
		let completed = false
		try {
			if (objectType === 'links') {
				completed = await loadLinks(req)
			} else {
				const result = await fetchSharedItems(token, objectType, null, undefined, req.signal)
				if (!isCurrent(req)) return
				items.value = result.items
				cursor.value = result.lastKnownMessageId
				hasMore.value = cursor.value !== null
				completed = true
			}
		} catch (err) {
			if (isAbort(err) || !isCurrent(req)) return
			if (process.env.NODE_ENV !== 'production') {
				// eslint-disable-next-line no-console
				console.warn('[talk_browser] loadItems error:', err)
			}
			error.value = err?.response?.data?.ocs?.meta?.message
				?? err?.message
				?? 'Failed to load items'
			failedStep = 'load'
		} finally {
			if (isLive(req)) {
				loading.value = false
				if (completed) loaded.value = true
			}
		}
	}

	/**
	 * Load the next page of items, if there is one and no load is running.
	 */
	async function loadMore() {
		const token = tokenRef.value
		if (!token || !hasMore.value || loadingMore.value) return

		const req = beginRequest(token)

		loadingMore.value = true
		try {
			const result = await fetchSharedItems(token, objectType, cursor.value, undefined, req.signal)
			if (!isCurrent(req)) return
			items.value = [...items.value, ...result.items]
			cursor.value = result.lastKnownMessageId
			hasMore.value = cursor.value !== null
		} catch (err) {
			if (isAbort(err) || !isCurrent(req)) return
			error.value = err?.message ?? 'Failed to load more items'
			failedStep = 'loadMore'
		} finally {
			if (isLive(req)) loadingMore.value = false
		}
	}

	/** Resume scanning from the stored cursor, bounded by MAX_LINK_SCAN_PAGES. */
	async function scanMore() {
		const token = tokenRef.value
		if (!token || !hasMore.value || loadingMore.value) return

		const req = beginRequest(token)

		loadingMore.value = true
		hasMore.value = false
		try {
			await loadLinks(req, /* isMore= */ true)
		} catch (err) {
			if (isAbort(err) || !isCurrent(req)) return
			error.value = err?.message ?? 'Failed to scan more links'
			failedStep = 'scanMore'
			// The cursor still points after the last page scanned, so more
			// history remains and the next scan resumes from there.
			hasMore.value = cursor.value !== null
		} finally {
			if (isLive(req)) loadingMore.value = false
		}
	}

	/** Reset so the next load() call re-fetches from scratch. */
	function reset() {
		cancelInFlight()
		items.value = []
		cursor.value = null
		hasMore.value = false
		error.value = null
		loading.value = false
		loadingMore.value = false
		loaded.value = false
		linkMap.value = new Map()
		failedStep = null
	}

	/**
	 * Clear the error and repeat the step that failed: the first load, or the
	 * next page from the saved cursor.
	 * @return {Promise<void>}
	 */
	function retry() {
		// Nothing failed, or a retry already cleared the error: do nothing, so
		// a double click never dismisses an error without fetching.
		if (!error.value) return Promise.resolve()
		const step = failedStep
		failedStep = null
		error.value = null
		if (step === 'loadMore') return loadMore()
		if (step === 'scanMore') return scanMore()
		return load()
	}

	// ── Link extraction ────────────────────────────────────────────────────────

	/**
	 * Scan up to MAX_LINK_SCAN_PAGES pages of message history for URLs.
	 * @param {{ gen: number, token: string, signal: AbortSignal }} req - from beginRequest()
	 * @param {boolean} isMore - if true, resumes from cursor without resetting the link map
	 * @return {Promise<boolean>} true if the scan ended while still current
	 */
	async function loadLinks(req, isMore = false) {
		const { token, signal } = req

		if (!isMore) {
			linkMap.value = new Map()
			cursor.value = null
		}

		let pagesScanned = 0

		while (pagesScanned < MAX_LINK_SCAN_PAGES) {
			if (!isCurrent(req)) return false
			const result = await fetchMessages(token, cursor.value, 200, signal)
			// A reset or a newer request ran during the await: drop this page.
			if (!isCurrent(req)) return false

			for (const m of result.messages) {
				if (m.messageType !== 'comment' || m.systemMessage) continue
				for (const url of extractUrls(m.message)) {
					if (linkMap.value.has(url)) {
						const existing = linkMap.value.get(url)
						linkMap.value.set(url, { ...existing, count: existing.count + 1 })
					} else {
						linkMap.value.set(url, {
							id: `link-${url}`,
							messageId: m.id,
							conversationToken: token,
							timestamp: m.timestamp,
							actorDisplayName: m.actorDisplayName,
							url,
							title: (() => {
								const stripped = m.message.trim().replace(url, '').trim()
								return stripped.length > 0 ? stripped.slice(0, 150) : url
							})(),
							count: 1,
						})
					}
				}
			}

			// Update items reactively after each page so links appear as they're found
			items.value = Array.from(linkMap.value.values())
			cursor.value = result.lastKnownMessageId
			pagesScanned++

			if (result.done) {
				// Reached beginning of history — no more pages available
				hasMore.value = false
				return true
			}
		}

		// Stopped due to page limit, not end of history — more pages available
		hasMore.value = cursor.value !== null
		return true
	}

	return {
		items,
		loading,
		loadingMore,
		error,
		hasMore,
		loaded,
		load,
		loadMore,
		scanMore,
		reset,
		retry,
	}
}
