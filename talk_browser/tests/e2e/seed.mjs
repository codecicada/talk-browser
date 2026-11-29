#!/usr/bin/env node
// Seed the dev Nextcloud with one Talk conversation holding an image, a file
// and a message with a link, through the WebDAV, sharing and Talk OCS APIs,
// plus an empty second conversation to switch to.
// Re-running replaces both conversations, so the fixture is always fresh.
//
// Usage: BASE_URL=http://localhost:8080 node seed.mjs
// Writes .seed.json: { token, tokenB, linkMessageId }.
import { writeFileSync } from 'node:fs'
import {
	BASE_URL, CONVERSATION_NAME, CONVERSATION_NAME_B, FILE_NAME, IMAGE_NAME, LINK_URL,
	NC_PASSWORD, NC_USER, SEED_FILE,
} from './helpers.js'

const AUTH = 'Basic ' + Buffer.from(`${NC_USER}:${NC_PASSWORD}`).toString('base64')
const SPREED = `${BASE_URL}/ocs/v2.php/apps/spreed/api`
const DAV = `${BASE_URL}/remote.php/dav/files/${encodeURIComponent(NC_USER)}`
const FOLDER = 'e2e'

// A 1x1 transparent PNG, generated here so no binary fixture is committed.
const PIXEL_PNG = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
	'base64',
)

/**
 * Call a Nextcloud API as the dev admin and fail on an unexpected status.
 *
 * @param {string} method HTTP method
 * @param {string} url absolute URL
 * @param {object} [options] request options
 * @param {*} [options.json] value to send as a JSON body
 * @param {*} [options.body] raw body, used when `json` is not given
 * @param {object} [options.headers] extra request headers
 * @param {number[]} [options.ok] statuses that count as success
 * @return {Promise<*>} the OCS `data` of a JSON response, otherwise null
 */
async function request(method, url, { json, body, headers = {}, ok = [200, 201] } = {}) {
	const init = {
		method,
		headers: { Authorization: AUTH, 'OCS-APIRequest': 'true', Accept: 'application/json', ...headers },
	}
	if (json !== undefined) {
		init.headers['Content-Type'] = 'application/json'
		init.body = JSON.stringify(json)
	} else if (body !== undefined) {
		init.body = body
	}
	const res = await fetch(url, init)
	if (!ok.includes(res.status)) {
		throw new Error(`${method} ${url} → ${res.status}: ${(await res.text()).slice(0, 300)}`)
	}
	const type = res.headers.get('content-type') ?? ''
	return type.includes('json') ? (await res.json()).ocs?.data : null
}

/**
 * Delete the conversations a previous run created, found by name.
 */
async function removeOldConversations() {
	const rooms = await request('GET', `${SPREED}/v4/room`)
	const names = [CONVERSATION_NAME, CONVERSATION_NAME_B]
	for (const room of rooms.filter(r => names.includes(r.displayName))) {
		await request('DELETE', `${SPREED}/v4/room/${room.token}`)
	}
}

/**
 * Upload the image and text fixtures to the `e2e` folder over WebDAV.
 */
async function uploadFiles() {
	// 201 created, 405 already exists.
	await request('MKCOL', `${DAV}/${FOLDER}`, { ok: [201, 405] })
	await request('PUT', `${DAV}/${FOLDER}/${IMAGE_NAME}`, {
		body: PIXEL_PNG, headers: { 'Content-Type': 'image/png' }, ok: [201, 204],
	})
	await request('PUT', `${DAV}/${FOLDER}/${FILE_NAME}`, {
		body: 'Talk Browser e2e fixture\n', headers: { 'Content-Type': 'text/plain' }, ok: [201, 204],
	})
}

/**
 * Share an uploaded fixture into a conversation, which posts it as a file message.
 *
 * @param {string} token conversation token
 * @param {string} name file name in the `e2e` folder
 */
async function shareIntoRoom(token, name) {
	// shareType 10 = Talk room; posts a file message into the conversation.
	await request('POST', `${BASE_URL}/ocs/v2.php/apps/files_sharing/api/v1/shares`, {
		json: { path: `/${FOLDER}/${name}`, shareType: 10, shareWith: token },
	})
}

/**
 * Disable the first-run wizard app, so its dialog does not cover the page.
 */
async function disableFirstRunWizard() {
	// Its welcome dialog covers the page on the first login of a fresh stack.
	await request('DELETE', `${BASE_URL}/ocs/v2.php/cloud/apps/firstrunwizard`, { ok: [200, 404] })
}

/**
 * Seed both conversations and write their tokens and the link message id to `SEED_FILE`.
 */
async function main() {
	await disableFirstRunWizard()
	await removeOldConversations()
	await uploadFiles()

	// roomType 2 = group conversation.
	const room = await request('POST', `${SPREED}/v4/room`, {
		json: { roomType: 2, roomName: CONVERSATION_NAME },
	})
	const token = room.token

	await shareIntoRoom(token, IMAGE_NAME)
	await shareIntoRoom(token, FILE_NAME)
	const message = await request('POST', `${SPREED}/v1/chat/${token}`, {
		json: { message: `Smoke test link: ${LINK_URL}` },
	})

	const roomB = await request('POST', `${SPREED}/v4/room`, {
		json: { roomType: 2, roomName: CONVERSATION_NAME_B },
	})

	const seed = { token, tokenB: roomB.token, linkMessageId: message.id }
	writeFileSync(SEED_FILE, JSON.stringify(seed, null, 2) + '\n')
	console.log(`Seeded "${CONVERSATION_NAME}" and "${CONVERSATION_NAME_B}": ${JSON.stringify(seed)}`)
}

main().catch(err => {
	console.error(err.message)
	process.exit(1)
})
