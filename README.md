# Next Player (React Web Edition)

A clean, Material You-inspired video player and media library application rewritten from the Android Kotlin/Jetpack Compose **Next Player** project (`SteveTheScientist/PlayerYou`) into **React + TypeScript + Tailwind CSS + Vite**.

## Implemented Features

- **Media Library & Picker**:
  - Browse by **Folders**, **Folder Tree**, or **All Files**, in **List** or **Grid** layouts.
  - Natural numeric chunk sorting (`Episode 2` before `Episode 10`) across title, duration, path, size, and date.
  - Multi-select mode for batch play, add to playlist, move to Vault, or move to Trash.
  - Local video file import via browser File picker (`URL.createObjectURL`) and single-video rename / Media Info inspection.
- **Search**: Live filtering across videos with persisted search history.
- **Playlists**: Create local playlists, import M3U playlists from files or URLs, search inside playlists, reorder items, refresh M3U sources, and play sequentially.
- **Network**: Open direct stream URLs (`http`/`https`), configure SMB / FTP / SFTP / WebDAV connections (including SSH private key upload & host key trust flow), and browse folders/files.
- **More, Vault, Trash & History**:
  - PIN-protected **Vault** (4-digit PIN creation, confirmation, unlock, biometric unlock simulation, unhide/delete).
  - **Trash** restore and permanent delete.
  - **Watch History** feed with pause/resume tracking and clear history actions.
- **Settings**: Full suite covering Appearance (System / Light / Dark / Pure Black OLED), Media Library (field visibility toggles, excluded folders, thumbnail strategy, new video threshold), Player, Gestures, Audio, Subtitle, General (JSON backup export/import & reset), and About + Open Source Libraries.
- **Video Player**:
  - Plays imported local videos and direct HTTP/HTTPS streams natively via HTML5 `<video>`, plus an interactive demo playback engine for bundled sample library entries.
  - Swipe gestures (brightness, volume, horizontal seek), double-tap seek/play-pause, long-press speed boost, keyboard shortcuts (`Space`, `ArrowLeft`/`Right`/`Up`/`Down`, `F`, `M`, `L`), Picture-in-Picture, chapters, queue drawer, playback speed (`0.25x–4.0x`), video scaling (`Best Fit`, `Crop`, `Stretch`, `100%`), audio track switching, and embedded/external `.srt` & `.vtt` subtitle rendering with delay adjustment.

## Browser Environment Notes

- Because browsers cannot open raw TCP sockets or access local device filesystems directly, SMB/FTP/SFTP network connections browse a simulated remote share tree, local device storage is seeded with sample media plus user-picked browser files (session-scoped `blob:` URLs), and remote M3U/HTTP streams require CORS support from the target server.

## Development

```bash
npm install
npm run dev
npm run lint
npm run build
```
