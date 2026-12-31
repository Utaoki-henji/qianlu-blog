---
title: "How to balance image quality and frame rate in Infinity Nikki on PC"
description: "Keep the embroidery on an outfit sharp while turning the camera smoothly. Compare three graphics profiles using the same close-up and the same walk along the river."
pubDate: 2026-12-27
updatedDate: 2026-12-30
lang: en
translationKey: 'nikki-graphics-settings'
category: 'Computer Guides'
tags: ["Infinity Nikki","Nikki Doctor","Graphics and FPS"]
---

I want the embroidery on a skirt to look sharp in a riverside photo. When I run along the same river, I care about the moment the camera swings around. I keep one close-up and pick a short route I can repeat. That gives me two ways to judge each change.

## How much time does one frame get?

At 60 FPS, each frame has about 16.7 milliseconds on average. If most frames arrive on time but one takes 80 milliseconds, you can still feel a hitch. An average FPS counter can hide it.

A 2560×1440 image has about 1.78 times as many pixels as a 1920×1080 image. At the same render scale, the GPU has more pixels to process. If a slow camera pan struggles throughout, try lowering the render scale one step. Check strands of hair and distant leaves for lost detail. The actual speed gain depends on the CPU, the scene, and your other settings.

## Three profiles for the same PC

These settings come from [three simulated graphics reports in Nikki Doctor v0.6.1](https://github.com/QianQianLuLu1/infinity-nikki-doctor/blob/v0.6.1/evidence/quality-review/README.md). They use an RTX 3060 with 12 GB of video memory, a Ryzen 5 5600, and 16 GB of system memory at 2560×1440. **The target was 60 FPS. The reports contain no measured frame rate for this PC.**

| Setting | Visuals | Balanced | Smooth |
| --- | --- | --- | --- |
| Textures | Ultra | High | High |
| Shadows | High | Medium | Low |
| Reflections | High | Medium | Low |
| Effects | Ultra | High | Medium |
| View distance | High | High | Medium |

Even the smooth profile keeps textures high. Textures use video memory and preserve details in fabrics and paths. If you have room in video memory, try shadows or reflections first. If video memory is tight and textures keep reloading as you change outfits, try reducing texture quality. System RAM and dedicated video memory are separate resources.

## Repeat a photo and a short walk

1. Take a screenshot of your current graphics settings. Keep the resolution, frame cap, and render scale fixed for the first comparison.
2. Wear the same outfit by the river. Match the light, weather, and camera position. Frame the fabric and its reflection in one shot.
3. Run to the next junction and turn toward the water. Walk the route once to warm it up, then record the usual FPS and any hitches.
4. Lower reflections by one step. Repeat the photo and the route. If that makes little difference, put reflections back and try shadows on their own. Skip any setting your version lacks.

Keep separate FPS notes for photo mode and exploration. In Nikki Doctor v0.11.0, save the two recommendations as “Riverside photos” and “River walk” so you can compare them before switching by hand. A screenshot of each setup works too.

## Give Nikki Doctor a specific target

Try this with [Nikki Doctor](/en/tools/nikki-doctor/) and replace the example specifications with your own.

> I have an RTX 3060 with 12 GB of VRAM and a 2560×1440 display. I want to get close to 60 FPS and keep the embroidery on my skirt sharp. Turning toward water causes the biggest drop. Suggest a balanced setup, the first setting to change, and a way to compare it.

You apply the settings in the game yourself. If a junction only stutters the first time you pass it, read about [shader caching on the first visit](/en/posts/nikki-shader-cache/).
