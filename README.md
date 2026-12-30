# space-rangers-web

<p align="center">
  <strong><a href="https://portarium.github.io/space-rangers-web/">Play in your browser</a></strong> ·
  <a href="BUILDING.md#browser">Build locally</a> ·
  <a href="https://github.com/pakompom/SpaceRangersHD_FPC">Upstream SpaceRangersHD_FPC</a>
</p>

<p align="center">
  <a href="https://portarium.github.io/space-rangers-web/"><img src="assets/social-preview.png" alt="A Gaal talking to the ranger in Space Rangers HD beside the Portarium logo." width="800"></a><br>
  <sub>2013 · Space RPG · Space Rangers HD · Free Pascal · Space Rangers HD installation folder</sub>
</p>

An unofficial browser build of [SpaceRangersHD_FPC](https://github.com/pakompom/SpaceRangersHD_FPC), the Free Pascal port of **Space Rangers HD: A War Apart**, compiled to WebAssembly and published on GitHub Pages.

## Getting started

1. Open the [launcher](https://portarium.github.io/space-rangers-web/) in a recent desktop browser. It is tested in Chrome; Edge, Firefox and Safari also support the features it needs. The page may reload once to enable WebAssembly threads.
2. Click **Choose folder** and select your installed Space Rangers HD folder (GOG or Steam), the one that contains `DATA` and `CFG`. If you have a GOG installer, install or extract it first. The launcher copies `DATA`, `CFG`, `Mods` and the language files, about 2.3 GB, into browser storage. Nothing is uploaded.
3. Choose the language (Russian or English) and the graphics mode, then click **Play**. **Exit** in the main menu returns to the launcher.
4. Optionally click **Install** to run it as a standalone window. After the first start it also works offline.

Saves, settings and the imported game files stay in browser storage for this site. Under **Saved games**, **Export ZIP** downloads your saves. **Import** accepts `.sav` files or a ZIP, for example your desktop `Save` folder. **Download game log** saves `rangers-fpc.log` for bug reports. Clearing site data removes everything.

## Web build

The [Portarium launcher](https://github.com/portarium/web-launcher) runs the engine through the [Space Rangers adapter](web/adapter.ts). On the same origin, the adapter reuses the previous launcher’s game files, settings and saves. GitHub Pages cannot send the cross-origin isolation headers that WebAssembly threads need, so the service worker adds them and caches the engine. The game reads its files from the origin private file system. Locally, `tools/run.py --target=wasm` streams an installation from disk instead. See [build instructions](BUILDING.md#browser) and the [Pages workflow](.github/workflows/pages.yml).

Generative AI was used to write the web version. The upstream project documentation follows.

---

## Space Rangers HD

A modern Free Pascal port of **Space Rangers HD: A War Apart**. Play the full
game on desktop, mobile or in a web browser.

### Getting started

[Download the latest build](https://github.com/pakompom/SpaceRangersHD_FPC/releases/latest)
for Windows x64, Linux x64 or Android. You’ll need your own game files.
Use the installation folder that contains `DATA` and `CFG`.

- **Windows** — Extract the ZIP, open PowerShell in the extracted folder and run
  `.\Rangers.exe --game-dir="C:\Games\Space Rangers HD"` with your game path.
- **Linux** — Extract the archive, install the libraries listed in `README.txt`
  and run `./Rangers --game-dir="/path/to/game"` from the extracted folder.
- **Android** — Install the APK, copy the game folder to your device and tap
  **Select game folder** in the launcher.

For other platforms, see [Build from source](BUILDING.md).

### Supported platforms

- Windows (x86, x64, ARM64)
- Linux and macOS (x64, ARM64)
- Android 8.0+ (ARM64, ARMv7)
- iOS 15+ (device and simulator builds)
- Web browsers (WebAssembly)
- Nintendo Switch homebrew (tested only in emulators)

Some desktop controls are small on Android. Planetary battles are unavailable
on Switch and when using the SDL fallback renderer.

### Reporting problems

Include `rangers-fpc.log` with your report. The error dialog shows its path.

- Windows — `%USERPROFILE%\Documents\SpaceRangersHD\`. If you moved Documents,
  enter `shell:Personal` in File Explorer and open `SpaceRangersHD`.
- macOS — `~/Library/Application Support/SpaceRangersHD/`
- Linux — `$XDG_DATA_HOME/SpaceRangersHD/` or `~/.local/share/SpaceRangersHD/`

Set `SR_LOG_LEVEL=debug` before launch for more detail.

### More information

- [Touch controls](CHANGES.md#mobile-layout-and-interaction) and [native mods](CHANGES.md#optional-native-mods)
- [Differences from the original game](CHANGES.md) and [development notes](DEVELOPING.md)
- [Personal branch with enhancements](https://github.com/pakompom/SpaceRangersHD_FPC/tree/personal)
- [Attribution](NOTICE.md) and [license](LICENSE)
