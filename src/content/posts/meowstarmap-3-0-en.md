---
title: 'MeowStarMap 3.0: A Ground-Up Rewrite'
description: 'MeowStarMap 3.0 brings a new Electron 41 + React 19 architecture and a plugin system: redesigned UI, modular capabilities, and features like the offline decoder, photo studio, footprint map and annual report all ship as plugins.'
pubDate: 2026-12-16
lang: en
translationKey: 'meowstarmap-3-0'
category: 'Open Source'
tags: ['MeowStarMap', 'Electron', 'Plugins']
cover: '/projects/nikki-cover.webp'
---

MeowStarMap (formerly NikkiGallery) is a Windows desktop album manager for Infinity Nikki players. **3.0 is not a small iteration — it is a rewrite from the ground up.**

## Why rewrite

Version 2.x already covered the album basics — scanning, browsing, editing, organizing, backups — but every capability lived inside the host app. Adding a new feature meant touching the main program; changing the UI meant touching everything.

The 3.0 answer is to separate the album core from the features built on top:

- **The host provides the foundation**: database, scanning, media, updates and the plugin host;
- **Everything else is a plugin**: the default UI is a built-in plugin, and the offline decoder, photo studio, footprint map and annual report are all separate packages.

## The new architecture at a glance

3.0 is built on Electron 41 + React 19 + TypeScript with electron-vite, powered by local SQLite (better-sqlite3) and sharp, and routes all IPC through a single zod contract channel.

The plugin system is the heart of the rewrite:

- Plugins register capabilities through a single `activate(ctx)` entry and come in three kinds: renderer-only, hybrid and main-process;
- Network requests must go through a main-process proxy, with domain allowlists, secrets and uninstall cleanup handled by the host;
- The menu tree is resolved by the host — plugins only declare page metadata instead of hard-coding a sidebar.

## Plugins available today

| Plugin | What it does |
| --- | --- |
| Default UI | Gallery browsing, detail view, settings and other essentials |
| Offline decoder | Parses in-game shooting parameters (focal length, aperture, vignette and more) offline |
| Photo / video studio | Collages, info cards, watermarks and frame-by-frame video templates |
| Footprint map | Renders each photo's capture location on the game map |
| Annual / monthly report | Turns a year of shooting data into a shareable retrospective |
| Cross-WAN sharing | Pair with an invite code and send photos straight to another device |
| Device sync | Sync the local media library with mobile devices over LAN |

## Still local-first

Scan indexes, edit results and category archives all live in the local SQLite database and are never uploaded. Every styling shot in your album belongs to you alone.

## Get it

Download the latest `MeowStarMap-Setup-*.exe` from [GitHub Releases](https://github.com/QianQianLuLu1/MeowStarMap/releases). The project is open source under the MIT license — issues and discussion are welcome in the repository.
