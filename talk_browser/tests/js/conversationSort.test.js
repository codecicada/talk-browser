// Unit tests for src/utils/conversationSort.js, which orders the sidebar list.
import { describe, expect, it } from 'vitest'
import {
	CONVERSATION_SORT,
	CONVERSATION_SORTS,
	DEFAULT_CONVERSATION_SORT,
	isConversationSort,
	sortConversations,
} from '../../src/utils/conversationSort.js'
import { CONVERSATION_TYPE } from '../../src/constants.js'

const tokens = (list) => list.map(c => c.token)

const conv = (token, displayName, lastActivity, unreadMessages = 0, type = CONVERSATION_TYPE.ONE_TO_ONE) =>
	({ token, displayName, lastActivity, unreadMessages, type })

const nts = conv('nts', 'Note to self', 1, 0, CONVERSATION_TYPE.NOTE_TO_SELF)

// API order: nts, bob, Émile, alice, carol
const list = [
	nts,
	conv('bob', 'bob', 300, 0),
	conv('emile', 'Émile', 100, 2),
	conv('alice', 'Alice', 200, 0),
	conv('carol', 'Carol', 50, 5),
]

describe('conversation sort ids', () => {
	it('lists the four orders, recent activity first and default', () => {
		expect(CONVERSATION_SORTS).toEqual(['recent', 'name-asc', 'name-desc', 'unread'])
		expect(CONVERSATION_SORT.RECENT).toBe('recent')
		expect(DEFAULT_CONVERSATION_SORT).toBe('recent')
	})

	it.each(['recent', 'name-asc', 'name-desc', 'unread'])('accepts %s', (id) => {
		expect(isConversationSort(id)).toBe(true)
	})

	it.each([null, undefined, '', 'date-desc', 'RECENT', 42])('rejects %s', (value) => {
		expect(isConversationSort(value)).toBe(false)
	})
})

describe('sortConversations', () => {
	it.each([
		['recent', ['nts', 'bob', 'alice', 'emile', 'carol']],
		['name-asc', ['nts', 'alice', 'bob', 'carol', 'emile']],
		['name-desc', ['nts', 'emile', 'carol', 'bob', 'alice']],
		['unread', ['nts', 'emile', 'carol', 'bob', 'alice']],
	])('orders by %s with Note to self first', (order, expected) => {
		expect(tokens(sortConversations(list, order))).toEqual(expected)
	})

	it('falls back to recent activity for an unknown order', () => {
		expect(tokens(sortConversations(list, 'bogus'))).toEqual(tokens(sortConversations(list, 'recent')))
	})

	it('puts conversations with no recorded activity last', () => {
		const withMissing = [
			{ token: 'none', displayName: 'None', type: CONVERSATION_TYPE.GROUP },
			conv('old', 'Old', 10),
			conv('new', 'New', 20),
		]
		expect(tokens(sortConversations(withMissing, 'recent'))).toEqual(['new', 'old', 'none'])
	})

	it('keeps Note to self first even when it is not first in the input', () => {
		const shuffled = [conv('zed', 'Zed', 999), nts, conv('amy', 'Amy', 5)]
		expect(tokens(sortConversations(shuffled, 'name-asc'))).toEqual(['nts', 'amy', 'zed'])
		expect(tokens(sortConversations(shuffled, 'recent'))).toEqual(['nts', 'zed', 'amy'])
	})

	it('ignores case and accents when comparing names', () => {
		const names = [conv('e2', 'eve', 1), conv('e1', 'Ève', 2), conv('a', 'adam', 3)]
		// "eve" and "Ève" compare equal, so they keep their input order
		expect(tokens(sortConversations(names, 'name-asc'))).toEqual(['a', 'e2', 'e1'])
	})

	it('keeps API order for ties', () => {
		const ties = [conv('x', 'X', 5), conv('y', 'Y', 5), conv('z', 'Z', 5)]
		expect(tokens(sortConversations(ties, 'recent'))).toEqual(['x', 'y', 'z'])
		const unreadTies = [conv('x', 'X', 5, 1), conv('y', 'Y', 5, 3)]
		expect(tokens(sortConversations(unreadTies, 'unread'))).toEqual(['x', 'y'])
	})

	it('treats a missing display name as empty', () => {
		const unnamed = [conv('b', 'b', 1), { token: 'n', type: CONVERSATION_TYPE.GROUP }]
		expect(tokens(sortConversations(unnamed, 'name-asc'))).toEqual(['n', 'b'])
	})

	it.each(['recent', 'name-asc', 'name-desc', 'unread'])('treats missing fields as empty under %s', (order) => {
		// Bare rooms on both sides of every comparison: no name, activity or unread count
		const bare = [{ token: 'p', type: 1 }, { token: 'q', type: 1 }, conv('r', 'R', 5, 1), { token: 's', type: 1 }]
		const sorted = tokens(sortConversations(bare, order))
		expect(sorted).toHaveLength(4)
		// Bare rooms keep API order among themselves
		expect(sorted.filter(t => t !== 'r')).toEqual(['p', 'q', 's'])
	})

	it('does not mutate its input', () => {
		const input = [...list]
		sortConversations(input, 'name-asc')
		expect(input).toEqual(list)
	})

	it('returns an empty array for an empty list', () => {
		expect(sortConversations([], 'recent')).toEqual([])
	})
})
