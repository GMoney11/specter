# Specter

**A haunted text editor.** Free, fast, and a little spooky.

Specter is a Windows code and text editor built on the same editing engine as VS Code (Monaco), wrapped in a quiet, glassy, ghost-themed interface. It borrows the best everyday ideas from Sublime Text: Goto Anything, a command palette, hot exit and change markers in the margin.

![Specter welcome screen](docs/welcome.png)

![Editing in Specter](docs/editor.png)

## Download

Get **`Specter.Setup.1.2.0.exe`** from the [Releases page](https://github.com/GMoney11/specter/releases/latest) and run it.

> **Windows SmartScreen:** Specter isn't code-signed (certificates cost money and this is a free project), so Windows may say it "protected your PC". Click **More info → Run anyway**. If you'd rather not trust a prebuilt installer, [build it yourself](#build-from-source) from this source.

Windows 10/11, 64-bit. No account, no telemetry, no network access. Specter never phones home.

## Features

- **Goto Anything** (`Ctrl+P`): fuzzy-find any file in the open folder. Add `:42` to jump to a line, `@` for symbols, `#` to search the file.
- **Command Palette** (`Ctrl+Shift+P`): every command, searchable, with its shortcut.
- **Hot exit**: close any time. Unsaved work, open tabs, bookmarks and the open folder all come back next launch.
- **Change markers**: the gutter shows lines added, changed or deleted since the last save, and one command reverts the change under the cursor.
- **Find in Files** (`Ctrl+Shift+F`): results open in their own tab; double-click a match to jump to it.
- **Bookmarks** (`Ctrl+F2`, `F2`), **preview tabs**, **MRU tab switching** (`Ctrl+Tab`), **paste from history**, **distraction-free mode** (`Shift+F11`).
- **Multi-cursor editing, syntax highlighting, minimap, bracket colouring** for dozens of languages, courtesy of Monaco.
- Watches open files and reloads them when another program changes them.
- Keeps each file's encoding (UTF-8, UTF-8 with BOM, UTF-16 LE) and line endings (CRLF/LF).
- A live, GPU-rendered ghost on the welcome screen. It holds still if Windows' *reduce motion* setting is on.

![Command palette](docs/palette.png)

## Settings

Open the command palette and run **Preferences: Settings**, or click the gear in the left rail. Settings are a commented JSON file (`%APPDATA%\Specter\Preferences.specter-settings`) and apply as soon as you save. Set `"spooky_ambience": false` to quiet the status-bar moods and the rare drifting spirit.

## Build from source

Requires [Node.js](https://nodejs.org) 22.12 or newer.

```powershell
git clone https://github.com/GMoney11/specter.git
cd specter
npm install
npm start            # run it
npm run build        # make the installer in dist\
```

`npx electron build/screenshot.js <folder>` runs the app invisibly, exercises its main features and saves screenshots, a quick check that a change didn't break anything.

## Security

Specter only ever loads its own local page. The window is sandboxed with context isolation and no Node access in the page, a strict content-security policy (no remote content, no `eval`), and the page can't open new windows, navigate away or request device permissions. File access goes through a small set of messages that the main process only accepts from Specter's own page. "Open in Browser" only hands `.html`/`.htm` files to your browser.

Found a problem? Please [open an issue](https://github.com/GMoney11/specter/issues).

## License

[MIT](LICENSE). Bundled fonts and libraries keep their own licenses; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
