---
title: '瞬选灵眸 FlashGaze：让 AI 帮你先挑一遍照片'
description: 'FlashGaze 是一个本地图像评分 CLI：CV 客观指标打底，视觉大模型按需补偿，输出带理由的结构化报告，还能直接离线零成本运行。'
pubDate: 2026-11-06
lang: zh
translationKey: 'flashgaze-scoring-cli'
category: '开源工具'
tags: ['FlashGaze', '图像评分', 'CLI']
cover: '/projects/flashgaze-cover.webp'
---

外拍一次带回来几百张照片，最后要挑出最好的几十张——这件事一直很花时间，也很主观。**瞬选灵眸（FlashGaze）**想做的就是把「初筛」这一步自动化。

## 怎么打分

FlashGaze 的评分分两层：

1. **CV 引擎在本机客观测量**：用拉普拉斯方差衡量清晰度、用直方图曝光衡量亮度分布，这一层是分数的主体；
2. **可选的视觉大模型层做场景补偿**：判断模糊或偏暗到底是艺术手法（背景虚化、逆光剪影、暗调氛围）还是拍摄失误，补偿值封顶 ±10 分。

每次补偿都会附带不超过 20 字的理由和提供商标识，写进 JSON / CSV 输出——审美有话语权，但不翻盘，每一分都追溯得到。

## 为自动化而设计

它以命令行为主形态：

- stdout 输出干净的 JSON，stderr 输出日志，使用标准返回码；
- AI Agent 经 subprocess 调用，拿到输出直接 `json.loads` 就能用；
- 安装 `[mcp]` extra 后，还内置了 MCP Server。

## 完全离线也能跑

加上 `--no-vlm` 就是零成本模式：不需要 API Key、不发送任何数据，同一张图片连续跑 10 次分数完全一致。

```bash
flashgaze score ./photos --no-vlm --output report.json
```

如果想启用视觉大模型，默认走通义千问 Qwen-VL，零新增依赖；GPT-4o、Claude 3、Ollama 通过 LiteLLM 统一接入。需要图形界面时，还有基于 Gradio 的浏览器界面。

## 仓库

项目以 MIT 协议开源：[QianQianLuLu1/FlashGaze](https://github.com/QianQianLuLu1/FlashGaze)。
