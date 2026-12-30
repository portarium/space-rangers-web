// Test a local site with a disposable browser profile. No game data is
// selected until the page has been reloaded from the offline cache.
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const require = createRequire(resolve(process.env.LAUNCHER_DIR || 'out/web-launcher', 'package.json'))
const { chromium, expect } = require('@playwright/test')
const browser = await chromium.launchPersistentContext('', {
    locale: 'en-US',
    channel: 'chrome',
    args: ['--mute-audio'],
})
try {
    const page = await browser.newPage()
    page.on('pageerror', (err) => console.error(err.message))
    page.on('dialog', (dialog) => dialog.accept())
    page.on('console', (e) => {
        if (e.type() === 'error' || e.type() === 'debug') console.log(e.text().slice(0, 160))
    })
    await page.goto(process.env.SITE || 'http://127.0.0.1:8197/')
    await page.waitForFunction(() => crossOriginIsolated && navigator.serviceWorker.controller !== null)
    await page.context().setOffline(true)
    await page.reload()
    await expect(page.locator('#home')).toHaveJSProperty('inert', false)
    await expect(page).toHaveTitle('Space Rangers HD — Portarium')
    console.log('Offline startup and isolation passed')
    await page.evaluate(async () => {
        localStorage.setItem(
            'space-rangers-web-settings',
            JSON.stringify({ renderer: 'sdl', language: 'english' }),
        )
        const root = await navigator.storage.getDirectory()
        async function write(dir, name, data) {
            const handle = await dir.getFileHandle(name, { create: true })
            const output = await handle.createWritable()
            await output.write(data)
            await output.close()
        }
        const files = []
        const data = await root.getDirectoryHandle('GameData', { create: true })
        for (const path of ['DATA/test.pkg', 'CFG/Main.dat', 'INSTALL_ENGLISH.TXT', 'Mods/test.mod']) {
            const parts = path.split('/')
            const dir = parts.length === 1 ? data : await data.getDirectoryHandle(parts[0], { create: true })
            await write(dir, parts.at(-1), 'a')
            files.push({ path, size: 1 })
        }
        await write(root, 'GameData.json', JSON.stringify({ files }))
        await write(await root.getDirectoryHandle('Save', { create: true }), 'Old.sav', 'test')
    })
    await page.reload()
    await expect(page.locator('#play')).toBeEnabled()
    await page.click('#options summary')
    await expect(page.getByLabel('Renderer')).toHaveValue('sdl')
    await expect(page.getByLabel('Game language')).toHaveValue('english')
    await page.getByLabel('Renderer').selectOption(process.env.RENDERER || 'gpu')
    await page.click('#options summary')
    await page.click('#clear')
    await expect(page.locator('#play')).toBeDisabled()
    await page.click('#saves summary')
    await expect(page.locator('#saved')).toContainText('Old.sav')
    await page.locator('#backup').setInputFiles({
        name: 'New.sav',
        mimeType: 'application/octet-stream',
        buffer: Buffer.from('new'),
    })
    await expect(page.locator('#saved')).toContainText('New.sav')
    const download = page.waitForEvent('download')
    await page.click('#export')
    const { unzipSync } = require('fflate')
    const { readFile } = await import('node:fs/promises')
    const entries = unzipSync(await readFile(await (await download).path()))
    expect(Buffer.from(entries['Old.sav']).toString()).toBe('test')
    expect(Buffer.from(entries['New.sav']).toString()).toBe('new')
    await page.click('#erase')
    await expect(page.locator('#export')).toBeDisabled()
    console.log('Legacy installation, settings and SAV backup passed')
    if (process.env.GAME_DIR) {
        await page.locator('input[webkitdirectory]').setInputFiles(process.env.GAME_DIR)
        await expect(page.locator('#home')).toHaveJSProperty('inert', false, { timeout: 120000 })
        console.log(
            'Import',
            await page.locator('#error').textContent(),
            await page.locator('.summary').innerText(),
        )
        await expect(page.locator('.summary')).toContainText('Stored locally')
        await expect(page.locator('#play')).toBeEnabled()
        await page.click('#options summary')
        await page.getByLabel('Debug logging').check()
        await page.click('#play')
        await expect(page.locator('#canvas')).toBeVisible({ timeout: 90000 })
        await page.waitForTimeout(3000)
        console.log('Engine running', await page.title(), await page.locator('#canvas').boundingBox())
        await expect(page).toHaveTitle('Space Rangers HD — Portarium')
        await page.keyboard.press('Shift+Tab')
        await page.click('#exit')
        await expect(page.locator('#play')).toBeEnabled({ timeout: 30000 })
    }
} finally {
    await browser.close()
}
