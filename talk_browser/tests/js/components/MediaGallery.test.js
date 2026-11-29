// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'
import { mount } from './mount.js'
import { useTranslations } from './stubs.js'
import fr from '../../../l10n/fr.json'
import MediaGallery from '../../../src/components/MediaGallery.vue'

vi.mock('@nextcloud/vue', () => import('./stubs.js').then(m => m.ncVue))
vi.mock('@nextcloud/l10n', () => import('./stubs.js').then(m => m.l10n))
vi.mock('@nextcloud/router', () => ({ getRootUrl: () => '/nc' }))

function media(id, file) {
	return {
		id,
		timestamp: 1700000000 + id,
		actorDisplayName: 'Alice',
		messageParameters: {
			file: {
				id: String(100 + id),
				name: `photo-${id}.jpg`,
				mimetype: 'image/jpeg',
				path: `alice/files/Talk/photo-${id}.jpg`,
				link: `https://cloud.example.com/f/${100 + id}`,
				...file,
			},
		},
	}
}

function mountGallery(items) {
	return mount(MediaGallery, { propsData: { items } })
}

async function openLightbox(wrapper, index = 0) {
	await wrapper.findAll('button.media-gallery__item').at(index).trigger('click')
	return wrapper.find('.nc-modal-stub')
}

describe('MediaGallery', () => {
	describe('thumbnails', () => {
		it('builds the preview URL from a safe file id', () => {
			const wrapper = mountGallery([media(1)])

			expect(wrapper.find('img.media-gallery__thumb').attributes('src'))
				.toBe('/nc/index.php/core/preview?fileId=101&x=200&y=200&a=true')
		})

		it.each([
			['a non-numeric id', '12abc'],
			['a negative id', '-1'],
			['an id carrying extra query parameters', '1&x=9999'],
			['a missing id', undefined],
		])('renders no preview URL for %s', (label, id) => {
			const wrapper = mountGallery([media(1, { id })])

			expect(wrapper.find('img.media-gallery__thumb').attributes('src') || '').toBe('')
		})
	})

	describe('lightbox', () => {
		it('shows images through the high-resolution preview of a safe file id', async () => {
			const modal = await openLightbox(mountGallery([media(1)]))

			expect(modal.find('img.media-gallery__lightbox-img').attributes('src'))
				.toBe('/nc/index.php/core/preview?fileId=101&x=2048&y=2048&a=true')
		})

		it('renders no image URL for an unsafe file id', async () => {
			const modal = await openLightbox(mountGallery([media(1, { id: '7 OR 1=1' })]))

			expect(modal.find('img.media-gallery__lightbox-img').attributes('src') || '').toBe('')
		})

		it('streams videos from an encoded WebDAV URL', async () => {
			const video = media(1, { mimetype: 'video/mp4', path: 'alice/files/My clip #1.mp4' })
			const modal = await openLightbox(mountGallery([video]))

			expect(modal.find('video').attributes('src'))
				.toBe('/nc/remote.php/webdav/alice/files/My%20clip%20%231.mp4')
		})

		it('renders no video URL for a path that traverses directories', async () => {
			const video = media(1, { mimetype: 'video/mp4', path: 'alice/../bob/files/secret.mp4' })
			const modal = await openLightbox(mountGallery([video]))

			expect(modal.find('video').attributes('src') || '').toBe('')
		})

		it('offers "Open in Files" only for a safe link', async () => {
			const safe = await openLightbox(mountGallery([media(1)]))
			expect(safe.find('a.media-gallery__lightbox-open').attributes('href')).toBe('https://cloud.example.com/f/101')

			const unsafe = await openLightbox(mountGallery([media(1, { link: 'javascript:alert(1)' })]))
			expect(unsafe.find('a.media-gallery__lightbox-open').exists()).toBe(false)
		})

		it('steps to the next item', async () => {
			const wrapper = mountGallery([media(2), media(1)])
			const modal = await openLightbox(wrapper, 0)

			await modal.find('[aria-label="Next"]').trigger('click')

			expect(wrapper.find('.media-gallery__lightbox-counter').text()).toBe('2 / 2')
			expect(wrapper.find('.media-gallery__lightbox-name').text()).toBe('photo-1.jpg')
		})
	})

	it('shows its own French empty title', () => {
		useTranslations(fr.translations)
		try {
			const title = mountGallery([]).find('.nc-empty-content-stub__name')

			expect(title.text()).toBe('Aucune image ni vidéo pour l\'instant')
		} finally {
			useTranslations()
		}
	})
})
