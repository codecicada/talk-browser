/**
 * Which conversations have anything shared.
 *
 * `/v4/room` carries no shared-item count, so each conversation's share
 * overview is probed (one item per type) through a concurrency limiter.
 * `contentByToken` maps a token to true (something shared) or false
 * (nothing shared); a token that was never probed, or whose probe failed,
 * is absent: unknown.
 */

import { ref } from 'vue'
import { fetchShareOverview } from '../api/talk.js'
import { ConcurrencyLimiter } from '../utils/concurrency.js'
import { overviewHasAnyItems } from '../utils/overview.js'

const MAX_CONCURRENT_PROBES = 4

/**
 * @return {{contentByToken: import('vue').Ref<object>, check: Function, record: Function, cancel: Function}}
 */
export function useConversationContent() {
	const contentByToken = ref({})
	const limiter = new ConcurrencyLimiter(MAX_CONCURRENT_PROBES)
	const pending = new Set()

	// cancel() bumps the generation: results of older probes are dropped.
	let generation = 0
	let controller = new AbortController()

	/**
	 * Store what an overview says about a conversation.
	 * @param {string} token - conversation token
	 * @param {object} overview - share overview keyed by objectType
	 */
	function record(token, overview) {
		contentByToken.value = { ...contentByToken.value, [token]: overviewHasAnyItems(overview) }
	}

	/**
	 * Probe every token that is neither known nor already being probed.
	 * @param {string[]} tokens - conversation tokens
	 */
	function check(tokens) {
		const gen = generation
		const { signal } = controller
		for (const token of tokens) {
			if (token in contentByToken.value || pending.has(token)) continue
			pending.add(token)
			limiter.enqueue(() => (signal.aborted ? null : fetchShareOverview(token, 1, signal)))
				.then((overview) => {
					if (gen === generation && overview) record(token, overview)
				}, () => {
					// A failed probe leaves the conversation unknown, so it stays listed.
				})
				.finally(() => {
					if (gen === generation) pending.delete(token)
				})
		}
	}

	/** Abort running probes, skip queued ones and drop their results. */
	function cancel() {
		generation++
		controller.abort()
		controller = new AbortController()
		pending.clear()
	}

	return { contentByToken, check, record, cancel }
}
