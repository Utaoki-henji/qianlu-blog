---
title: 'FlashGaze: Let AI Take the First Pass Through Your Photos'
description: 'FlashGaze is a local image-scoring CLI: objective CV metrics lead, a vision LLM compensates on demand, and the output is an explainable structured report — runnable fully offline at zero cost.'
pubDate: 2026-11-06
lang: en
translationKey: 'flashgaze-scoring-cli'
category: 'Open Source'
tags: ['FlashGaze', 'Image Scoring', 'CLI']
cover: '/projects/flashgaze-cover.webp'
---

A single shoot brings home hundreds of photos, and you only want the best few dozen. That culling pass is slow and subjective. **FlashGaze** aims to automate the first round of it.

## How scoring works

FlashGaze scores in two layers:

1. **A CV engine measures objectively on your machine**: Laplacian variance for sharpness and histogram exposure for brightness distribution — this layer carries most of the score;
2. **An optional vision-LLM layer adds scene compensation**: it decides whether blur or darkness is artistic intent (bokeh, backlit silhouette, moody tone) or a technical mistake, capped at ±10 points.

Every compensation comes with a reason (≤20 characters) and a provider tag in the JSON / CSV output — taste has a voice, but cannot overturn the verdict, and every point can be traced.

## Built for automation

It is command-line first:

- Clean JSON on stdout, logs on stderr, standard exit codes;
- AI agents can call it via subprocess and `json.loads` the output directly;
- Installing the `[mcp]` extra adds a built-in MCP server.

## Fully offline, zero cost

Add `--no-vlm` for zero-cost mode: no API key, no data sent anywhere, and the same image scores identically across 10 consecutive runs.

```bash
flashgaze score ./photos --no-vlm --output report.json
```

To enable the vision LLM, Qwen-VL works out of the box with zero extra dependencies; GPT-4o, Claude 3 and Ollama plug in through LiteLLM. When you want a GUI, there is a Gradio browser interface too.

## Repository

Open source under the MIT license: [QianQianLuLu1/FlashGaze](https://github.com/QianQianLuLu1/FlashGaze).
