/**
 * Sort orders for the sidebar conversation list.
 *
 * Note to self is always first; the other conversations follow the chosen
 * order. Ties keep the order the Talk API returned (Array#sort is stable).
 */

import { CONVERSATION_TYPE } from '../constants.js'

export const CONVERSATION_SORT = {
	RECENT: 'recent',
	NAME_ASC: 'name-asc',
	NAME_DESC: 'name-desc',
	UNREAD: 'unread',
}

export const CONVERSATION_SORTS = Object.values(CONVERSATION_SORT)

export const DEFAULT_CONVERSATION_SORT = CONVERSATION_SORT.RECENT

/**
 * Whether a value is one of the known sort orders.
 *
 * @param {*} value candidate, e.g. read from localStorage
 * @return {boolean}
 */
export function isConversationSort(value) {
	return CONVERSATION_SORTS.includes(value)
}

// Case- and accent-insensitive name comparison.
const collator = new Intl.Collator(undefined, { sensitivity: 'base' })

const byName = (a, b) => collator.compare(a.displayName ?? '', b.displayName ?? '')

// Newest first; conversations without lastActivity end up last.
const byRecent = (a, b) => (b.lastActivity ?? 0) - (a.lastActivity ?? 0)

const hasUnread = (c) => (c.unreadMessages ?? 0) > 0

const COMPARATORS = {
	[CONVERSATION_SORT.RECENT]: byRecent,
	[CONVERSATION_SORT.NAME_ASC]: byName,
	[CONVERSATION_SORT.NAME_DESC]: (a, b) => byName(b, a),
	[CONVERSATION_SORT.UNREAD]: (a, b) => (hasUnread(b) - hasUnread(a)) || byRecent(a, b),
}

/**
 * Sort conversations, keeping Note to self first.
 *
 * @param {Array<object>} conversations Talk room objects
 * @param {string} order one of CONVERSATION_SORTS; unknown values use the default
 * @return {Array<object>} a new array (the input is not mutated)
 */
export function sortConversations(conversations, order) {
	const compare = COMPARATORS[order] ?? COMPARATORS[DEFAULT_CONVERSATION_SORT]
	const pinned = conversations.filter(c => c.type === CONVERSATION_TYPE.NOTE_TO_SELF)
	const rest = conversations.filter(c => c.type !== CONVERSATION_TYPE.NOTE_TO_SELF)
	return [...pinned, ...rest.sort(compare)]
}
