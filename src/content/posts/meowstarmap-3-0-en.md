---
title: 'MeowStarMap 3.0: A Ground-Up Rewrite'
description: 'Follow a Florawish photo through MeowStarMap 3.0. Compare two offline decoders, try four plugin import scenarios and check seven slots, thirteen permissions and usage limits.'
pubDate: 2026-12-16
updatedDate: 2026-12-30
lang: en
translationKey: 'meowstarmap-3-0'
category: 'Open Source'
tags: ['MeowStarMap', 'Electron', 'Plugins']
cover: '/projects/nikki-cover.webp'
---

You want to recreate a group portrait in Florawish. What time was it in the game? Which focal length did you use? Open the original in MeowStarMap 3.0 to find both answers beside the photo.

[Explore the gallery and camera settings](/en/tools/meowstarmap/#overview) · [Compare releases and work in progress](/en/tools/meowstarmap/#changelog)

## Why rewrite?

MeowStarMap, formerly NikkiGallery, is a local Windows album for Infinity Nikki. In 2.x the scanner, interface and tools shared one codebase. Adding a map often meant changing the gallery, navigation and file reader together.

**Version 3.0 separates the album core from its plugins.** The photo details panel can show a location, Footprint Map can place a pin there, and Time Scroll can use it to count shots taken in Florawish.

## The new architecture at a glance

The desktop app uses Electron 41, React 19 and TypeScript. The main process manages the local SQLite database, scans, media, updates and plugins. The default interface and the offline Nikki decoder come with the app and stay enabled.

<!-- meow:architecture -->

Plugins can run in the interface, in the background or in both places. The Image & Video Editor, for example, adds a gallery action and sends image processing to its background engine.

<!-- meow:runtime -->

<details>
<summary>How the interface calls the host and background plugins</summary>

The interface calls `ctx.invoke`. The preload bridge sends requests over `contract:call` and receives events over `contract:event`. The main process checks requests against a Zod contract.

- UI plugins share the host’s React runtime. They register pages, views and actions in `activate(ctx)`. The host builds navigation from the menu hierarchy, icons and order.
- Hybrid and background-only plugins both declare a `background` entry point. They register handlers in `activate` and clean up in `deactivate`.
</details>

## Following an original photo

The scanner finds game albums, screenshots and recordings. You can also link your own folders. **The originals stay in place.** The gallery loads thumbnails on demand and uses the first frame to preview videos.

<!-- meow:scan -->

Look in `GamePlayPhotos` for the original saved by the in-game camera. Screenshots and smaller copies often lack the data you need to recreate the shot.

<!-- meow:photo -->

### Comparing the offline decoders

**Stable 3.0.0 ships with decoder 1.1.0.** Decoder **1.2.0** reached the main branch on December 27. Choose an input to compare the results and see how a plugin calls the newer decoder.

<!-- meow:decoder -->

<details>
<summary>What can you recover from photos and share codes?</summary>

- **Photos** Version 1.2.0 reads scene, weather, lens, filter, lighting and pose data for Nikki and Momo. It can also identify multiplayer, quest and editing flags, clothing, dyes, effects, weapons, interactive objects, mounts and vehicles. Known items have Chinese labels. Corrupt fields leave the readable ones intact.
- **Missing data** Without a UID, the decoder tries the generic camera parser. If the original fails or lacks usable data, it looks for a high-resolution copy with the same name in the library. An ambiguous account prevents automatic selection.
- **Camera codes** The decoder reads versions 1–3, JSON and CSV. It distinguishes the focal length slider from the value in millimeters and prefers lens values recorded in the photo.
- **Outfit and home codes** A short code reveals a timestamp and account bytes or a server name. Clothing, accessories and a home summary require a matching local cache or backup. All parsing happens on the device.
</details>

<details>
<summary>Seven original handlers and seven new ones</summary>

The caller declares `handlers.call` and uses `ctx.handlers.callOther` to reach `nikki.decoder`. The decoder only requests `library.read` and has no menu entry.

| Task | Available since 1.1.0 |
| --- | --- |
| One photo or a batch | `decode`, `decode-many` |
| Share codes | `share-code-parse` |
| Parameter archives | `params-export`, `params-import` |
| Checks and memory cache | `info`, `cache-clear` |

| Input | New in 1.2.0 |
| --- | --- |
| Camera and share payloads | `camera-params-parse`, `share-payload-parse` |
| QR codes and sharing history | `share-qr-parse`, `share-history-parse` |
| ParamBox manifests | `parambox-import`, `parambox-export` |
| Chunked results | `result-read` |

Single-photo calls return details by default. For batches, set `includeDetails`, follow progress, cancel or resume with `pendingIds`. For `RESULT_CHUNKED`, restore each chunk to bytes, concatenate in order and then decode the JSON.

Advanced parsing requires the Windows x64 bridge. Check `bridge.ok` with `info`. Basic photo and outfit fields remain available if the bridge fails. Image QR recognition and ParamBox conversion require a working bridge.
</details>

<details>
<summary>What should I check before sharing a backup?</summary>

Exports default to archive v1. In decoder 1.2.0, choose v2 to include detailed settings. Imports check the archive’s integrity, validate individual entries and keep the valid ones. Review share codes, locations and names before sharing.

The ParamBox calls convert manifests containing collections, tags and items. They omit original paths by default. The local command-line tool can unpack, package and merge full directories. Keep those backups private because they include cover images and paths.

[Read the decoder 1.2.0 notes](https://github.com/QianQianLuLu1/MeowStarMap/blob/b5aacc4f280c2716db4bbcfcc6c481edc90083ea/meow-star-map/plugins/nikki-decoder-plugin/README.md)
</details>

### Deleting a photo or unlinking a folder

Both actions initially leave the original on disk. Emptying album trash only affects photos you explicitly deleted. By default they go to the Windows Recycle Bin. Choosing to bypass it permanently deletes the files.

<!-- meow:trash -->

## Plugins available today

The [plugin guide](/en/tools/meowstarmap/#plugins) groups 14 optional tools by task. It distinguishes market listings, standalone builds signed by their authors and an example you build from source. Each plugin has its own version number.

<details>
<summary>Find a plugin by task</summary>

| Plugin | What it does |
| --- | --- |
| FlashGaze, Album Dedupe | Score photos offline, compare bursts and find duplicates |
| Momo Camera Studio, Image & Video Editor | Make collages and camera cards, retouch photos and edit multiple tracks |
| Footprint Map, Time Scroll | Revisit a place, see a monthly report or make an annual cover |
| Momo Camera Assistant, NikkiSync | Sync a phone, collect outfit ideas or browse a read-only library on the LAN |
| Cross-network Sharing, NikkiCube | Transfer originals directly or connect a web album |
| C Drive Cleaner, Host Doctor | Inspect disk usage and diagnose app problems |
| Plugin Market, Custom Update Source | Get plugins or choose a desktop update feed |

NikkiSync is a reference plugin you build yourself.
</details>

The [source for Image & Video Editor 1.4.0](https://github.com/QianQianLuLu1/MeowStarMap/tree/7dc5b7357fb0e6bc9ce96703cc6e2800b81abee9/meow-star-map/plugins/meow-editor) joined the development branch on December 29. Its signed ZIP needs a Windows x64 host that accepts 200 MB packages. Stable 3.0.0 cannot install it. Drafts stay on the computer and exports produce copies. Back up drafts and studio projects, then disable the old version before updating in place.

### Installing and starting a plugin

Select a ZIP under Settings → Plugin Management. The host checks the manifest, paths, entry points and compatible versions. It loads only registered extensions.

<!-- meow:install -->

<details>
<summary>Publisher signatures, updates and health checks</summary>

The market and author plugins submit packages through `ctx.install.requestPackage`. The host checks each one and asks for confirmation. An extension cannot replace the built-in UI or decoder by taking its name.

The app shows market certification and author signatures separately. It verifies Ed25519 signatures offline using a built-in public key for the market. It records the author’s key fingerprint for each plugin name on first verification. Subsequent signatures must match. Review the source and requested permissions of an unsigned package.

Renderer and hybrid plugins signal when their UI is ready. If they time out, a dialog lets you keep waiting or flag a problem. Flagging a problem has the same effect as leaving the dialog unanswered.

<!-- meow:lifecycle -->

An in-place update requires a higher version and preserves enablement, settings and private files. Some network permissions need fresh approval. Uninstalling removes the plugin’s private data, grants, secrets and identity. Media already imported into the library stays there.
</details>

## Slots and permissions

Plugins declare entry points in the `slots` field of `manifest.json`. To add an Edit button for a selection, use `media.actions` and specify the file types and selection sizes the tool accepts.

<!-- meow:slots -->

Reading photos, moving items to trash and permanently deleting files each require separate access. Select an action below to check its scope. Network calls also need approval for the relevant domains and endpoints.

<!-- meow:permissions -->

<details>
<summary>Windows, themes and motion preferences</summary>

`ctx.ui.openOverlay` and `closeOverlay` manage a single overlay. `openMediaDetail` opens the host’s full-screen viewer. Use `ctx.storage` for plugin preferences. The built-in UI reserves the `core:` prefix.

Register themes with `ctx.registerTheme` and supply light and dark styles. Use `ctx.ui.motion` to follow preferences for controls, navigation, overlays, loading and the gallery. Reduced motion keeps short fades and color changes. Off shows results immediately. Use solid surfaces for reduced transparency and system colors in forced-colors mode.
</details>

<details>
<summary>Background jobs, events and the system tray</summary>

Use `job` for one-off tasks, `scheduled` with `intervalMinutes` for recurring tasks and `service` for persistent services. Plugins of the same type share a process. The host tries to restart it if it exits. Install only trusted extensions because plugins lack process isolation.

Use `ctx.handlers.call` for a plugin’s own background code and `callOther` for authorized calls to another plugin. Use `ctx.events.emit` to send events to windows of the same plugin and `ctx.events.on` to receive them.

`ctx.task.report` sends progress. Handle cancellation through `onCancel` or `isCancelled()`. When a persistent service is running, closing the main window hides the interface. Timers and direct connections keep working from the tray.
</details>

### Where plugin files go

Plugins stage files with `ctx.files` and add them to the album with `ctx.library.import`. The host reads image dimensions, compares file contents and numbers conflicting names. Choose a scenario to see where the example photo ends up.

<!-- meow:staging -->

<details>
<summary>Media access, private files and video rendering</summary>

Use `ctx.library` to page through media, inspect details and read thumbnails or streams. With permission, plugins can copy, move, rename, trash and restore files. Private files support chunked writes. The UI loads installed assets via `plugin://` and private images via `__files__`.

Momo Camera Studio previews and installs fonts, saves PNG, JPEG and WebP batches, and overlays transparent PNGs on recordings. MP4 exports keep the original audio. The first render downloads FFmpeg. Use `MSM_FFMPEG_SOURCES` to configure sources. The separate Image & Video Editor 1.4.0 package includes FFmpeg and offline models.
</details>

## Connecting devices

The desktop app includes a Sync page. With the NikkiSync example plugin, scan a QR code on the same network to pair a device. The one-time code lasts five minutes by default. Paired devices can browse media and receive change notifications. Access is read-only.

<!-- meow:pair -->

LAN albums, local browser services and remote transfers each have their own permissions. Check which media the recipient can access before sharing.

<details>
<summary>Network access, secrets and peer-to-peer transfers</summary>

- `ctx.net.request` reaches approved HTTPS endpoints through the host. Plugins can store, check and remove secrets using `ctx.secrets`. The host injects secrets when needed and keeps their contents private.
- `ctx.net.ws` manages WSS connections and reconnection, sharing domain approvals with HTTPS. `ctx.net.probe` checks network conditions and upload usage in read-only mode.
- `ctx.identity.summary()` returns a plugin’s public key and fingerprint. Use `sign()` for a purpose-specific signature.
- `ctx.net.p2p` requests a WebRTC data channel. Each plugin version needs separate approval. Direct transfers depend on both devices’ networks.
</details>

<details>
<summary>LAN listeners and local browser services</summary>

A background plugin declares `listeners` in its manifest and requests `net.listen` before using `ctx.net.serve()` for HTTPS or WebSocket services. The plugin handles pairing and authentication.

| Client | Service location | What to check |
| --- | --- | --- |
| Device on the LAN | Port 27124 by default | Approve the listener. Adding a Windows Firewall rule requires separate consent |
| Local browser | Discovery at `127.0.0.1:27126` | Check the website origin and local certificate |

`ctx.tls.identity()` reads the certificate and fingerprint. Installing a local root certificate for the browser service requires separate consent. It is independent of the app signing and NikkiSync certificates and remains installed after removing the plugin.
</details>

## Plugin limits at a glance

[Compare package limits](/en/tools/meowstarmap/#changelog) for **stable 3.0.0** and the **3.0.1 source tree**. Separate limits apply to batch operations and transfers.

<!-- meow:limits -->

<details>
<summary>Packages, storage and background calls</summary>

| Item | Limit |
| --- | --- |
| Stable 3.0.0 | 20 MB per ZIP and per file, 100 MB extracted in total |
| 3.0.1 source | 200 MB each for the ZIP, any single file and the extracted total |
| Files and entry points | 1,000 files per package, 10 MB renderer entry, 512 KB icon |
| Plugin storage | 512 KB per value and in total per plugin, 128 characters per key |
| Background calls | 1 MB each for input and output, 30 seconds per call, 256 KB per event |
| Signatures, schedules and updates | 64 KB per signature request, intervals of 1–1,440 minutes, five update feeds per plugin |
</details>

<details>
<summary>Media, files and offline decoding</summary>

| Item | Limit |
| --- | --- |
| Lists and batches | 200 items per page by default, 500 maximum. File operations take 1–500 items, imports up to 50 |
| Private files | 16 MB per read, 8 MB per write or append, 2 GB per chunked staging file |
| Images and video | 48 MB per saved image or transparent PNG overlay |
| Decoder and archives | 10 MB per photo, 200 IDs per batch with a 25-second target. Export 200 items, import 500, archive size 512 KB |
| Decoder 1.2.0 in development | 10 MiB per photo or QR file, 256 KiB each for share text, payload and history. Results over 1 MiB can be read in 512 KiB chunks for 120 seconds. Up to eight results, 32 MiB each and 48 MiB combined |
</details>

<details>
<summary>Requests, listeners and upload confirmation</summary>

| Item | Limit |
| --- | --- |
| HTTPS | Four concurrent requests per plugin, 5 MB request body, 20 MB ordinary response, up to 20 fixed domains |
| Market downloads | The 3.0.1 source raises the response limit for designated packages to 200 MB |
| WSS and listeners | Eight connections by default, 1 MB per text message. Up to eight listeners with 20 web origins each, 1 MB inbound request body |
| Direct uploads | 20 Mbps by default. Confirmation required when projected usage exceeds 10 GB that day or 600 GB that month |
</details>

## Still local-first

Originals, the index and thumbnails stay on your computer. When using a sharing plugin, check the recipients and the scope of shared media. The app counts daily active devices with a random identifier. The installer reports installs, uninstalls and failures. Failure reports include the install directory, error summary and last log line. Paths may contain your Windows username.

<details>
<summary>What do daily activity reports and the admin console show?</summary>

Daily activity events use the random device ID and local date to avoid duplicate counts. They exclude game accounts, photos and library paths. The separate admin console uses role-based access. Administrators can select a date range to see daily activity, installations, removals and installation errors. Crash dumps stay on the computer.
</details>

To disable these reports, set this environment variable before starting the client or installer.

```powershell
$env:MSM_TELEMETRY_DISABLED = "1"
```

## Get it

[Download stable 3.0.0](https://github.com/QianQianLuLu1/MeowStarMap/releases/tag/MeowStarMap-3.0.0) · [Migrate from 2.x](/en/tools/meowstarmap/#quickstart) · [Read the plugin developer guide](https://github.com/QianQianLuLu1/MeowStarMap/blob/main/docs/PLUGIN-DEVELOPMENT.md)

As of December 30, 2026, the public stable release is **3.0.0**. The 3.0.1 source changes the Soft finish and package limits. The main branch adds startup update checks and decoder 1.2.0. The development branch also includes the editor source.
