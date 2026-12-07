// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { t } from '../../src/translate.js'

// Uses the real @nextcloud/l10n, whose defaults escape placeholder values.
describe('translate t()', () => {
	it('keeps markup characters in a placeholder value as written', () => {
		expect(t('talk_browser', 'Open {name}', { name: 'a<b & "c" \'d\'' }))
			.toBe('Open a<b & "c" \'d\'')
	})

	it('returns a string without placeholders unchanged', () => {
		expect(t('talk_browser', 'Images & Video')).toBe('Images & Video')
	})

	it('fills %n from the count', () => {
		expect(t('talk_browser', '%n items', undefined, 3)).toBe('3 items')
	})
})
