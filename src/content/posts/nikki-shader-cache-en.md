---
title: "Why can Infinity Nikki stutter after you clear the shader cache?"
description: "A street hitches on the first visit and feels smooth on the next. Learn when to check disk usage, when to leave the cache alone, and how to keep a backup."
pubDate: 2026-12-27
updatedDate: 2026-12-30
lang: en
translationKey: 'nikki-shader-cache'
category: 'Computer Guides'
tags: ["Infinity Nikki","Nikki Doctor","Shader cache"]
---

You clear the cache and revisit a street you walked yesterday. The camera catches as you turn the first corner. On your second lap it moves smoothly. Keep a separate note for each lap before deciding whether the cleanup helped.

## Why the PC keeps these files

The sheen on a sleeve, reflections in a river, and shadows under a tree all involve shaders. These small programs run on the graphics processor. Preparing them for your GPU and driver can take time. Saving some compiled results on disk lets the system reuse them.

Once those results are gone, the game or driver may have to compile them again. If a material needs more preparation time than the next frame allows, you can feel a pause. Loading map assets can cause a similar pause. One hitch alone cannot tell you which process caused it.

## Is a cleanup worth trying?

| What happened | A useful first step |
| --- | --- |
| After a driver update, the first trip into town stutters and the next is smooth | Keep the cache and repeat the same route |
| Disk space is tight | Preview the folders, file count, and size. Allow space for a backup |
| The same scene repeatedly fails with shader compilation errors | Match the time and game version to the error before considering a backed-up cleanup |
| Frame rate stays low across the area | Try one change at a time in the [graphics guide](/en/posts/nikki-graphics-settings/) |

Several applications can share DirectX and driver caches. Other games may also take longer on the next launch. Folder size alone tells you little about whether the files are healthy.

## Stop at the preview if you only need the size

The simulated reports below come from Nikki Doctor v0.6.1. In [Nikki Doctor](/en/tools/nikki-doctor/) v0.11.0, you can still check disk usage alone. Clearing or restoring a cache requires two confirmations.

> Check only the DirectX shader cache. Tell me how many files there are and how much space they use. Preview the list and leave all files and other folders alone.

Look at the folders and action in this [simulated read-only report](https://github.com/QianQianLuLu1/infinity-nikki-doctor/blob/v0.6.1/evidence/quality-review/cache-readonly.html). The report buttons copy text. You decide whether to send that confirmation in the conversation. Use the list from your own PC for any decision.

## Keep a way back

1. Save your progress and close the game and launcher. Choose a backup location outside the cache folders with enough free space.
2. Check the action number in the current conversation. The first confirmation only allows a preview. Review the folders, file count, size, and backup location. Stop if any part of the scope is unclear.
3. If you decide to proceed, confirm a second time in the current conversation. Nikki Doctor backs up and verifies the approved files before clearing them. Keep the backup and manifest.
4. Launch the game and walk the same route twice. Record pauses on each pass and whether the original error returned. Repeated clearing forces more rebuilding and makes the comparison harder.

To restore a backup, close the game and launcher again. Preview the restore using the original manifest and confirm separately after checking it. The tool fills in missing files and keeps any newly generated files with the same name. See the [simulated restore report](https://github.com/QianQianLuLu1/infinity-nikki-doctor/blob/v0.6.1/evidence/quality-review/restore.html) for the sequence.

If the game window disappears on its own, keep the evidence from that moment and follow the [crash and hang guide](/en/posts/nikki-pc-troubleshooting/).
