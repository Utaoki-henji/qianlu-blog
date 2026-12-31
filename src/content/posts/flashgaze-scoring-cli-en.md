---
title: 'FlashGaze: Let AI Take the First Pass Through Your Photos'
description: 'Score a burst of photos locally with FlashGaze, save the results as JSON, and decide which frames to inspect first. Learn what a vision model receives if you enable it.'
pubDate: 2026-11-06
updatedDate: 2026-12-30
lang: en
translationKey: 'flashgaze-scoring-cli'
category: 'Open Source'
tags: ['FlashGaze', 'Image Scoring', 'CLI']
cover: '/projects/flashgaze-cover.webp'
---

Choosing between backlit portraits from the same burst? Zoom in on the eyes to check focus, then pick your favorite expression. If you have hundreds of frames to review, **FlashGaze** can rank them by sharpness and exposure so you know where to start.

## Score a folder locally

This walkthrough uses the **standalone CLI**. To ask your assistant to pick one frame per burst, follow the [FlashGaze Skill setup guide](/en/tools/flashgaze/).

Use Python 3.10 or later and the [installation instructions for the version used here](https://github.com/QianQianLuLu1/FlashGaze/blob/403fa158af3ec46dc0080e5b03a91b2483837bbf/README.md#installation). Replace `./photos` with your photo directory. Put double quotes around the path if it contains spaces.

```bash
flashgaze score ./photos --no-vlm --json --output report.json
```

The `--no-vlm` flag turns off vision model requests, so you can run this command without a model API key. The `--output` option requires `--json` and resolves relative paths inside the folder you scan. The example saves `report.json` in `./photos` and leaves your originals in place.

## Read the scores

Open the report and start with the highest scores in `images`. Sharpness and exposure have equal weight by default. FlashGaze estimates edge sharpness using the variance of the Laplacian and measures the proportion of midtones in the brightness histogram.

**Give silhouettes a second look.** A crisp outline can still earn a low exposure score if most of the frame is dark. If a photo scores zero, check its `error` field. FlashGaze also assigns a zero when it cannot read a file.

For scripted runs, `--json` also writes the report to standard output (`stdout`). Logs and progress messages go to standard error (`stderr`). Check the exit code before parsing any JSON you receive. A nonzero code means an operation failed, even if the command produced a report.

## When to involve a vision model

A vision-language model (VLM) can help judge whether blur or deep shadows look intentional. **The configured service receives your API credentials, the photos it scores and their local metrics.** Check the service address and confirm you have permission to share client work. To keep those photos on your machine, use the `--no-vlm` command above.

By default, the model can raise or lower a score by up to 10 points. The report identifies the provider in `vlm_provider`. The optional `vlm_reason` field holds up to 20 characters. If a model request fails, FlashGaze usually keeps the local score.

Qwen, OpenAI, Anthropic and Ollama all use the built-in HTTP client by default. Python users can opt into LiteLLM with the `vlm-multi` extra. The `gui` extra adds a Gradio interface for previewing photos in a browser, and the `mcp` extra adds an MCP server for AI assistants.

[FlashGaze source and documentation](https://github.com/QianQianLuLu1/FlashGaze) (MIT license)
