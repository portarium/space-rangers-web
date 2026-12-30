// Delay worker registration until the launcher starts copying a test installation.
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
const require = createRequire(resolve(process.env.LAUNCHER_DIR || 'out/web-launcher', 'package.json'))
const { chromium, expect } = require('@playwright/test')
const browser = await chromium.launch({ channel: 'chrome' })
try {
    const page = await browser.newPage({ locale: 'en-US' })
    await page.addInitScript(() => {
        if (navigator.serviceWorker.controller) return
        const worker = navigator.serviceWorker
        const register = worker.register.bind(worker)
        let release
        const importing = new Promise(resolve => { release = resolve })
        worker.register = async (...args) => {
            await importing
            return register(...args)
        }
        const estimate = navigator.storage.estimate.bind(navigator.storage)
        navigator.storage.estimate = async () => {
            release()
            await new Promise(resolve => worker.addEventListener('controllerchange', resolve, { once: true }))
            await new Promise(resolve => setTimeout(resolve, 200))
            return estimate()
        }
    })
    await page.goto(process.env.SITE || 'http://127.0.0.1:8197/')
    await expect(page.locator('#home')).toHaveJSProperty('inert', false)
    await page.evaluate(() => {
        const input = document.querySelector('#drop input')
        const transfer = new DataTransfer()
        for (const name of ['DATA/sample.pkg','CFG/Main.dat']) {
            const file = new File(['test'],name.split('/').pop())
            Object.defineProperty(file, 'webkitRelativePath', { value: 'Game/' + name })
            transfer.items.add(file)
        }
        input.files = transfer.files
        input.dispatchEvent(new Event('change'))
    })
    await page.waitForFunction(() => crossOriginIsolated && !!navigator.serviceWorker.controller)
    await expect(page.locator('#play')).toBeEnabled()
    console.log('First installation survived delayed service worker activation')
} finally {
    await browser.close()
}
