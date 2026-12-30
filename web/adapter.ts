import { language, mount, portProfile, type Session } from '@portarium/web-launcher'
import metadata from './portarium.json'
import cover from './space-rangers.webp'
import { storage, downloadLog } from './storage'

declare const PORT_BUILD: { engine: string; version: string; source: string }
declare const ENV: Record<string, string>

const profile = portProfile('space-rangers-web', language)
const ru = language === 'ru'
const key = 'portarium:options:' + profile.id
const legacy = localStorage.getItem('space-rangers-web-settings')
if (legacy && !localStorage.getItem(key)) localStorage.setItem(key, legacy)

// The pthread build uses Emscripten's classic script and the WasmFS OPFS
// backend. Do not materialize the multi-gigabyte installation in MEMFS.
async function start(session: Session) {
    const { settings, canvas, log, signal } = session
    await (await navigator.storage.getDirectory()).getFileHandle('GameData.json')
    const args = ['--game-dir=/user/GameData']
    if (settings.language !== 'auto') args.push('--language=' + settings.language)
    const environment: Record<string, string> = {}
    if (settings.renderer === 'sdl') environment.SRHD_RENDERER = 'sdl'
    if (settings.debug) environment.SR_LOG_LEVEL = 'debug'

    // SDL reads the canvas CSS dimensions before presenting the first frame.
    // Its launcher container is display:none until onGameReady fires.
    const [width, height] = session.resolution
    const game = canvas.closest<HTMLElement>('#game')!
    game.style.cssText = 'position:fixed;inset:0;visibility:hidden'
    game.hidden = false
    canvas.style.cssText = 'width:' + width + 'px;height:' + height + 'px'
    await new Promise<void>((resolve, reject) => {
        let running = false
        function stop(reason: unknown) {
            if (signal.aborted) return
            if (running) {
                if (reason) session.status(String(reason))
                else session.exit()
            } else reject(Error(String(reason || 'Game exited at startup')))
        }
        const script = document.createElement('script')
        script.src = PORT_BUILD.engine
        script.onerror = () => stop('Failed to load ' + PORT_BUILD.engine)
        Object.assign(window, {
            Module: {
                canvas,
                noExitRuntime: true,
                arguments: args,
                srhdGameFiles: 'opfs',
                preRun: [() => Object.assign(ENV, environment)],
                print: log,
                printErr(text: string) {
                    log(text)
                    if (/^(Exception:|Game error:|Error:|Aborted)/.test(text)) stop(text)
                },
                onGameReady() {
                    running = true
                    resolve()
                },
                onGameExit: stop,
                onExit: stop,
                onAbort: (reason: unknown) => stop(reason || 'Aborted'),
            },
        })
        document.body.append(script)
    }).finally(() => {
        game.hidden = true
        game.removeAttribute('style')
        canvas.removeAttribute('style')
    })
    window.addEventListener(
        'beforeunload',
        (event) => {
            event.preventDefault()
            event.returnValue = true
        },
        { signal },
    )
    // Reload releases the pthread pool and all OPFS worker handles.
    return { stop: () => location.reload() }
}

mount(document.querySelector('#app')!, {
    ...profile,
    metadata: {
        ...metadata,
        version: PORT_BUILD.version,
        source: PORT_BUILD.source,
        description: ru ? 'Космические рейнджеры HD: Революция' : 'A War Apart',
        game_files: ru ? 'Папка игры с DATA и CFG' : 'Game folder containing DATA and CFG',
    },
    worker: './sw.js',
    rememberOnImport: true,
    storage,
    artwork: cover,
    start,
})

const log = document.createElement('button')
log.textContent = ru ? 'Скачать журнал игры' : 'Download game log'
log.onclick = async () => {
    if (!(await downloadLog()))
        document.querySelector('#error')!.textContent = ru ? 'Журнала игры пока нет' : 'No game log yet'
}
document.querySelector('#log')!.after(log)
