// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from './mount.js'
import { useTranslations } from './stubs.js'
import fr from '../../../l10n/fr.json'
import AudioList from '../../../src/components/AudioList.vue'

vi.mock('@nextcloud/vue', () => import('./stubs.js').then(m => m.ncVue))
vi.mock('@nextcloud/l10n', () => import('./stubs.js').then(m => m.l10n))

describe('AudioList', () => {
	describe('empty state in French', () => {
		beforeEach(() => {
			useTranslations(fr.translations)
		})

		afterEach(() => {
			useTranslations()
		})

		it('names audio files', () => {
			const title = mount(AudioList, { propsData: { items: [] } }).find('.nc-empty-content-stub__name')

			expect(title.text()).toBe('Aucun fichier audio pour l\'instant')
		})

		it('names voice notes', () => {
			const title = mount(AudioList, { propsData: { items: [], isVoice: true } }).find('.nc-empty-content-stub__name')

			expect(title.text()).toBe('Aucune note vocale pour l\'instant')
		})
	})
})
