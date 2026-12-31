---
title: '瞬选灵眸 FlashGaze：让 AI 帮你先挑一遍照片'
description: '用瞬选灵眸在本机给一组连拍打分，把结果保存为 JSON，再看哪些照片值得放大复查。启用视觉模型前，先了解它会收到哪些数据。'
pubDate: 2026-11-06
updatedDate: 2026-12-30
lang: zh
translationKey: 'flashgaze-scoring-cli'
category: '开源工具'
tags: ['FlashGaze', '图像评分', 'CLI']
cover: '/projects/flashgaze-cover.webp'
---

一组逆光连拍里，哪张最值得留下？可以先放大检查眼睛有没有对上焦，再挑表情。如果有几百张照片要看，就让瞬选灵眸（FlashGaze）按清晰度和曝光排序，帮你决定从哪张看起。

## 先在本机跑一遍

这篇教程用的是**独立命令行工具**。想直接告诉助手「每组连拍留一张」，可以看 [FlashGaze Skill 安装指南](/tools/flashgaze/)。

准备 Python 3.10 或更高版本，按[本文所用版本的安装说明](https://github.com/QianQianLuLu1/FlashGaze/blob/403fa158af3ec46dc0080e5b03a91b2483837bbf/README.md#安装)安装 CLI。把 `./photos` 换成照片目录，路径里有空格时加上双引号。

```bash
flashgaze score ./photos --no-vlm --json --output report.json
```

`--no-vlm` 关闭视觉模型请求，这次评分无需模型 API 密钥。`--output` 需要搭配 `--json`，相对路径从扫描目录算起。示例会在 `./photos` 目录内生成 `report.json`，原片留在原处。

## 怎么看分数

打开报告，先看 `images` 里得分较高的几张。默认情况下，清晰度和曝光各占一半。程序用拉普拉斯方差估算边缘是否清晰，再用亮度直方图统计中间调的比例。

**逆光剪影值得单独看一遍。** 人物轮廓可能很清楚，但大片暗部会拉低曝光分。遇到零分照片，先检查 `error` 字段，文件读取失败也会得到零分。

如果用脚本批量处理，`--json` 会把报告同时写到标准输出（`stdout`），日志和进度信息写到标准错误（`stderr`）。先检查进程退出码，再解析非空的 JSON。即使收到报告，退出码非零也表示有操作未成功。

## 什么时候让视觉模型参与

想让模型判断虚化或暗部是否符合拍摄意图，可以启用视觉语言模型（VLM）。**配置的模型服务会收到参与评分的照片、本地评分指标和 API 凭据。** 处理客户照片前，先确认服务地址和照片的使用授权。需要把照片留在本机时，沿用上面的 `--no-vlm` 命令。

模型默认最多加减 10 分。报告中的 `vlm_provider` 标明提供商，`vlm_reason` 是可选理由，最多 20 个字符。模型请求失败时，通常会保留本地评分。

通义千问、OpenAI、Anthropic 和 Ollama 默认共用内置 HTTP 客户端。需要 LiteLLM 时，可在 Python 中选用 `vlm-multi` 扩展。想在浏览器里预览照片，可安装 `gui` 扩展使用 Gradio 界面。接入 AI 助手可选 `mcp` 扩展。

[FlashGaze 源码与使用说明](https://github.com/QianQianLuLu1/FlashGaze)（MIT 许可）
