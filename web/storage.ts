import type { Adapter, Entries, Selection } from '@portarium/web-launcher'

// WasmFS mounts the OPFS root at /user. Preserve the old launcher's paths,
// including the case of every package and all files created by the engine.
const root = () => navigator.storage.getDirectory()
const directory = async (name: string, create = false) => (await root()).getDirectoryHandle(name, { create })

async function fileHandle(dir: FileSystemDirectoryHandle, path: string, create = false) {
    const parts = path.split('/')
    for (const part of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(part, { create })
    return dir.getFileHandle(parts.at(-1)!, { create })
}

async function optional<T>(operation: Promise<T>) {
    try {
        return await operation
    } catch (error) {
        if (!(error instanceof DOMException && error.name === 'NotFoundError')) throw error
    }
}

async function write(dir: FileSystemDirectoryHandle, name: string, blob: Blob) {
    const handle = await fileHandle(dir, name, true)
    await blob.stream().pipeTo(await handle.createWritable())
}

async function forget() {
    const dir = await root()
    await optional(dir.removeEntry('GameData.json'))
    await optional(dir.removeEntry('GameData', { recursive: true }))
}

async function restore(): Promise<Selection> {
    const manifest = await optional(fileHandle(await root(), 'GameData.json'))
    if (!manifest) return []
    const data = await directory('GameData')
    const { files } = JSON.parse(await (await manifest.getFile()).text())
    const selection: Selection = []
    for (const { path, size } of files) {
        const file = await (await fileHandle(data, path)).getFile()
        if (file.size !== size) throw Error('Incomplete installation: ' + path)
        selection.push({ path, file })
    }
    return selection
}

async function remember(files: Selection, progress: (fraction: number) => void) {
    await navigator.storage.persist?.().catch(() => false)
    const total = files.reduce((sum, { file }) => sum + file.size, 0)
    const { quota, usage } = await navigator.storage.estimate()
    if (quota && quota - (usage || 0) < total) throw Error('Insufficient space')
    if (await optional(fileHandle(await root(), 'GameData.json'))) throw Error('Installation already exists')
    const data = await directory('GameData', true)
    let done = 0
    try {
        for (const { path, file } of files) {
            await write(data, path, file)
            done += file.size
            progress(done / total)
        }
        const manifest = { files: files.map(({ path, file }) => ({ path, size: file.size })) }
        await write(await root(), 'GameData.json', new Blob([JSON.stringify(manifest)]))
    } catch (error) {
        await forget()
        throw error
    }
}

async function savedGames() {
    const dir = await optional(directory('Save'))
    const files: File[] = []
    if (dir) {
        for await (const handle of dir.values()) {
            if (handle.kind === 'file' && /\.sav$/i.test(handle.name))
                files.push(await (handle as FileSystemFileHandle).getFile())
        }
    }
    return files
}

export const storage: NonNullable<Adapter['storage']> = () => ({
    restore,
    remember,
    forget,
    async load() {
        const files = await savedGames()
        if (!files.length) return
        const entries: Entries = Object.create(null)
        for (const file of files) entries[file.name] = new Uint8Array(await file.arrayBuffer())
        return entries
    },
    async date() {
        const files = await savedGames()
        return files.length ? Math.max(...files.map((file) => file.lastModified)) : undefined
    },
    async save(value) {
        const dir = await directory('Save', true)
        for (const [name, data] of Object.entries(value as Entries)) {
            if (!/^[^/\\]+\.sav$/i.test(name)) throw Error('Invalid save name')
            await write(dir, name, new Blob([data.slice()]))
        }
        return undefined
    },
    async clear() {
        const dir = await optional(directory('Save'))
        if (dir) for (const file of await savedGames()) await dir.removeEntry(file.name)
        return undefined
    },
})

export async function downloadLog() {
    const log = await optional(fileHandle(await root(), 'rangers-fpc.log'))
    if (!log) return false
    const a = document.createElement('a')
    a.href = URL.createObjectURL(await log.getFile())
    a.download = log.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
    return true
}
