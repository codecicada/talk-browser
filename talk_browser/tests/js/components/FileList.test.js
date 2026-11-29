// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from './mount.js'
import { useTranslations } from './stubs.js'
import fr from '../../../l10n/fr.json'
import FileList from '../../../src/components/FileList.vue'

vi.mock('@nextcloud/vue', () => import('./stubs.js').then(m => m.ncVue))
vi.mock('@nextcloud/l10n', () => import('./stubs.js').then(m => m.l10n))

function file(id, overrides = {}) {
	return {
		id,
		timestamp: 1700000000 + id,
		actorDisplayName: 'Alice',
		messageParameters: {
			file: {
				id: String(100 + id),
				name: `report-${id}.pdf`,
				mimetype: 'application/pdf',
				size: 2048,
				link: `https://cloud.example.com/f/${100 + id}`,
				...overrides,
			},
		},
	}
}

function mountList(items) {
	return mount(FileList, { propsData: { items } })
}

describe('FileList', () => {
	afterEach(() => {
		delete window.OC
	})

	it('links each row to the file in a new tab', () => {
		const anchor = mountList([file(1)]).find('a.file-list__item-link')

		expect(anchor.attributes('href')).toBe('https://cloud.example.com/f/101')
		expect(anchor.attributes('target')).toBe('_blank')
		expect(anchor.attributes('rel')).toBe('noopener noreferrer')
	})

	it.each([
		'javascript:alert(1)',
		'data:text/html,hello',
		undefined,
	])('does not link to %s', (link) => {
		const anchor = mountList([file(1, { link })]).find('a.file-list__item-link')

		expect(anchor.attributes('href')).toBe('#')
	})

	it('uses the MIME icon from OC.MimeType', () => {
		const getIconUrl = vi.fn(mime => `/core/img/filetypes/${mime.replace('/', '-')}.svg`)
		window.OC = { MimeType: { getIconUrl } }

		const icon = mountList([file(1)]).find('img.file-list__icon')

		expect(getIconUrl).toHaveBeenCalledWith('application/pdf')
		expect(icon.attributes('src')).toBe('/core/img/filetypes/application-pdf.svg')
	})

	it('falls back to the generic file icon without OC.MimeType', () => {
		const icon = mountList([file(1)]).find('img.file-list__icon')

		expect(icon.attributes('src')).toBe('/core/img/filetypes/file.svg')
	})

	it('shows the file name, size and sender', () => {
		const wrapper = mountList([file(1)])

		expect(wrapper.find('.file-list__name').text()).toBe('report-1.pdf')
		expect(wrapper.find('.file-list__meta').text()).toContain('2.0 KB')
		expect(wrapper.find('.file-list__sender').text()).toBe('Alice')
	})

	it('shows its own French empty title', () => {
		useTranslations(fr.translations)
		try {
			const title = mountList([]).find('.nc-empty-content-stub__name')

			expect(title.text()).toBe('Aucun fichier pour l\'instant')
		} finally {
			useTranslations()
		}
	})
})
