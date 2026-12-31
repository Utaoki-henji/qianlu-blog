---
title: '喵星图 3.0：一次彻底的重写'
description: '从花愿镇的一张原片，看喵星图 3.0 如何读取镜头参数、标记足迹和生成年报。对照两代解码器与四种文件入库结果，查阅 7 种插槽、13 项权限和配额。'
pubDate: 2026-12-16
updatedDate: 2026-12-30
lang: zh
translationKey: 'meowstarmap-3-0'
category: '开源工具'
tags: ['喵星图', 'Electron', '插件架构']
cover: '/projects/nikki-cover.webp'
---

想重拍这张花愿镇的合影，得先想起两件事。当时游戏里是几点？镜头的焦距是多少？用喵星图 3.0 打开原片，答案就在右侧的参数卡里。

[试用画廊和参数预览](/tools/meowstarmap/#overview) · [查看正式版与开发进展](/tools/meowstarmap/#changelog)

## 为什么要重写

喵星图（MeowStarMap，前身 NikkiGallery）是《无限暖暖》的 Windows 本地相册。2.x 把扫描、界面和工具写在一起。加一张地图，往往得同时改图库、导航和文件读取。

**3.0 把相册内核和插件分开了。** 解码器从原片读出花愿镇的坐标。照片详情显示地名，足迹地图标出拍摄点，时光绘卷再把这次拍摄计入年报。

## 新架构一览

桌面端采用 Electron 41、React 19 和 TypeScript。主进程管理本地 SQLite 数据库、扫描、媒体、更新和插件。默认界面与 Nikki 离线解码器随客户端安装，始终启用。

<!-- meow:architecture -->

插件可以只提供界面、只在后台处理数据，也能同时负责两项工作。比如影像编辑器在画廊提供入口，把图像处理交给后台。

<!-- meow:runtime -->

<details>
<summary>界面怎样调用内核和后台插件</summary>

界面通过 `ctx.invoke` 发起请求。预加载桥用 `contract:call` 传递请求，用 `contract:event` 接收事件。主进程按 Zod 契约校验请求。

- 界面复用宿主的 React。在 `activate(ctx)` 注册页面、视图和动作后，宿主按菜单层级、图标和顺序生成导航。
- 混合插件和纯后台插件都要声明 `background` 入口。后台在 `activate` 中注册处理器，退出前由 `deactivate` 收尾。
</details>

## 一张原片的去向

扫描器自动查找游戏相册、截图和录屏，也能登记自选文件夹。登记目录时，**原件留在原处**。画廊按需读取缩略图，录屏用首帧预览。

<!-- meow:scan -->

在 `GamePlayPhotos` 找到游戏相机保存的原图，就能尝试还原当时的拍摄条件。系统截图和低清副本往往缺少这些数据。

<!-- meow:photo -->

### 两代离线解码器

**3.0.0 正式版内置 1.1.0**。12 月 27 日合入主分支的 **1.2.0** 扩展了照片、分享码与备份的解析范围。切换下方三类输入，可以对照结果和调用方法。

<!-- meow:decoder -->

<details>
<summary>原片、相机与分享码能读出什么？</summary>

- **原片**　1.2.0 能读取场景、天气、镜头、滤镜、光源、暖暖与大喵的动作，还可识别多人状态、任务与编辑标记、服饰、染色、特效、武器、交互物、坐骑和载具。已知项目附中文名，部分字段损坏时仍保留可读项。
- **缺少参数**　没有 UID 时先试通用相机解析。主图解析失败或没有有效数据时，再从已入库的同名高清副本查找。账号归属不明时，解码器会跳过自动匹配。
- **相机码**　支持 v1 至 v3、JSON 和 CSV。焦距滑杆值与毫米数分别保存，优先采用原片中的镜头数值。
- **搭配码与家园码**　短码可提供时间戳和账号字节，或标明服务器。查看完整服饰、配饰和家园摘要还需要本地缓存原文或备份。整个解析过程在本机完成。
</details>

<details>
<summary>7 个原有处理器与 7 个新增处理器</summary>

调用方声明 `handlers.call` 权限，通过 `ctx.handlers.callOther` 访问 `nikki.decoder`。解码器只申请 `library.read`，没有独立菜单。

| 用途 | 1.1.0 起可用 |
| --- | --- |
| 单张与批量原片 | `decode`、`decode-many` |
| 分享码 | `share-code-parse` |
| 参数归档 | `params-export`、`params-import` |
| 自检与内存缓存 | `info`、`cache-clear` |

| 输入 | 1.2.0 新增 |
| --- | --- |
| 相机与分享原文 | `camera-params-parse`、`share-payload-parse` |
| 二维码与分享历史 | `share-qr-parse`、`share-history-parse` |
| ParamBox 清单 | `parambox-import`、`parambox-export` |
| 分段结果 | `result-read` |

单张默认返回详情，批量调用需开启 `includeDetails`。可查看进度、取消批次，再用 `pendingIds` 继续。收到 `RESULT_CHUNKED` 时，按序还原各段字节，拼接后再解码 JSON。

高级解析需要 Windows x64 参数桥。用 `info` 检查 `bridge.ok`。桥不可用时仍可读取基础照片与搭配字段，图片二维码识别和 ParamBox 转换需要等它恢复。
</details>

<details>
<summary>如何在备份和分享前检查隐私？</summary>

参数归档默认导出 v1。1.2.0 可指定 v2 保存详细参数。导入时先核对完整性，再逐项检查并保留合格项。公开文件前，还要检查分享码、地名和名称。

ParamBox 接口只转换集合、标签和条目清单，默认省略原图路径。本地命令行工具可解包、打包与合并完整目录，备份会保留封面与路径，适合自己保存。

[查看解码器 1.2.0 说明](https://github.com/QianQianLuLu1/MeowStarMap/blob/b5aacc4f280c2716db4bbcfcc6c481edc90083ea/meow-star-map/plugins/nikki-decoder-plugin/README.md)
</details>

### 主动删除与移除目录

两种操作都先保留磁盘原件。清空图库回收站只处理主动删除项，默认送入 Windows 回收站。勾选跳过系统回收站后会直接删除文件。

<!-- meow:trash -->

## 现在有哪些插件

[选装插件导览](/tools/meowstarmap/#plugins) 按五种用途列出 14 款工具。市场版、作者独立签名包和源码参考插件分别标注，插件版本号与客户端各自独立。

<details>
<summary>按任务查找对应插件</summary>

| 插件 | 可以做什么 |
| --- | --- |
| FlashGaze、相册查重 | 离线评分、比较连拍和重复文件 |
| 大喵相机工坊、影像编辑器 | 拼图、加参数卡、修图和多轨剪辑 |
| 足迹地图、时光绘卷 | 按拍摄点看图，生成月报与年度封面 |
| 大喵相机助手、NikkiSync | 手机相册与穿搭灵感、局域网只读浏览 |
| 跨网分享、暖立方 | 设备直传、连接网页相册 |
| C 盘清理、宿主检查 | 空间分析、运行诊断 |
| 插件市场、自定义更新源 | 获取插件、配置客户端更新地址 |

NikkiSync 是需要自行构建的参考插件。
</details>

**影像编辑器 1.4.0** 的[源码于 12 月 29 日加入开发分支](https://github.com/QianQianLuLu1/MeowStarMap/tree/7dc5b7357fb0e6bc9ce96703cc6e2800b81abee9/meow-star-map/plugins/meow-editor)。独立签名包需要支持 200 MB 插件包的 Windows x64 客户端，3.0.0 正式版无法安装。编辑草稿保存在本机，导出生成副本。升级前先备份草稿和工坊项目，停用旧版后再覆盖安装。

### 安装、验签与启动

在「设置 → 插件管理」中选择 ZIP。宿主检查清单、文件路径、入口和兼容版本。安装后只加载已登记的扩展。

<!-- meow:install -->

<details>
<summary>作者签名、升级与健康监测</summary>

市场和作者插件通过 `ctx.install.requestPackage` 提交安装包，宿主检查并由用户确认。同名扩展无法替换内置界面和解码器。

市场认证与作者签名分别显示。宿主离线核对 Ed25519 签名，市场使用预置公钥。首次验证作者签名时按插件名记录公钥指纹，后续同名包要匹配。遇到未签名包，请核对来源和权限。

界面和混合插件需要报告就绪。若超时，主进程会弹窗询问。选择「继续等待」可以让插件继续启动。选择「标记为异常」或一直未答复时，宿主按下图处理。

<!-- meow:lifecycle -->

覆盖升级需要更高的版本号，会保留启用状态、设置和私有文件。部分网络权限需重新确认。卸载扩展会清除它的私有数据、授权、密钥和身份，已经导入图库的媒体会保留。
</details>

## 插槽与权限

插件用 `manifest.json` 中的 `slots` 声明入口。想给选中的照片加一个「编辑」按钮，可以用 `media.actions`，再指定允许的文件类型和数量。

<!-- meow:slots -->

读取照片、移入回收站和彻底删除分别授权。下面可以查到每个操作需要的权限，联网还要核对域名和端点。

<!-- meow:permissions -->

<details>
<summary>窗口、主题和动效怎样跟随宿主</summary>

`ctx.ui.openOverlay` 与 `closeOverlay` 控制单层浮窗，`openMediaDetail` 复用全屏详情。用 `ctx.storage` 保存插件设置。`core:` 前缀留给内置界面。

插件用 `ctx.registerTheme` 注册主题并提供日间、夜间两套样式。自绘控件用 `ctx.ui.motion` 订阅控件、导航、浮层、加载和图库五组动效偏好。精简模式保留短淡入和颜色变化，关闭时直接显示操作结果。减少透明度时使用实底，强制配色时使用系统颜色。
</details>

<details>
<summary>后台任务、事件与托盘常驻</summary>

`job` 执行一次性任务，`scheduled` 可按 `intervalMinutes` 定时运行，`service` 维持常驻服务。同类插件共享后台进程，进程退出后宿主会尝试重启。由于插件之间没有独立进程隔离，只安装可信来源的扩展。

`ctx.handlers.call` 调用自己的后台，`callOther` 调用获授权的其他插件。后台用 `ctx.events.emit` 向同一插件的窗口发送消息，界面用 `ctx.events.on` 接收。

`ctx.task.report` 报告进度，`onCancel` 或 `isCancelled()` 处理取消。常驻服务运行时关闭主窗口会隐藏界面，托盘中的定时器和直连仍可工作。
</details>

### 插件生成的文件去了哪里

插件用 `ctx.files` 暂存作品，通过 `ctx.library.import` 把文件加入图库。宿主会识别图片尺寸，按内容去重，遇到同名新文件会加序号。用下方样片可以查看四种入库结果。

<!-- meow:staging -->

<details>
<summary>媒体访问、私有文件与视频合成</summary>

`ctx.library` 支持分页浏览、查询详情、读取缩略图和媒体流。插件按授权执行复制、移动、重命名、回收与恢复。私有文件支持分块追加。界面用 `plugin://` 读取安装资源，用 `__files__` 显示私有图片。

大喵相机工坊可预览或安装字体，批量另存 PNG、JPEG、WebP，也能把透明 PNG 叠加到录屏，输出保留原声的 MP4。首次合成按需获取 FFmpeg，可用 `MSM_FFMPEG_SOURCES` 配置候选下载源。影像编辑器 1.4.0 独立包自带 FFmpeg 和离线模型。
</details>

## 设备怎样连接

同步页随客户端提供。以 NikkiSync 参考插件为例，首次连接时在局域网扫码配对，一次性配对码默认 5 分钟内有效。设备可浏览媒体和接收变更通知，不能写回图库。

<!-- meow:pair -->

局域网相册、本机网页服务和异地直传各自有授权范围。选择分享方式前，先核对对方可以访问哪些媒体。

<details>
<summary>联网、密钥与点对点传输</summary>

- `ctx.net.request` 通过宿主访问获准的 HTTPS 端点。`ctx.secrets` 支持写入、检查和移除密钥，宿主按需注入，插件无法读回明文。
- `ctx.net.ws` 管理 WSS 连接和断线重连，与 HTTPS 共用域名授权。`ctx.net.probe` 只读检查连接条件和上传用量。
- `ctx.identity.summary()` 返回插件公钥和指纹，`sign()` 按用途请求签名。
- `ctx.net.p2p` 申请 WebRTC 数据通道，按插件版本单独授权。能否直连取决于双方网络。
</details>

<details>
<summary>局域网监听与浏览器本地服务</summary>

后台在清单中声明 `listeners`，取得 `net.listen` 授权后用 `ctx.net.serve()` 提供 HTTPS 或 WebSocket 服务。配对与鉴权由插件负责。

| 访问方 | 服务位置 | 用户确认 |
| --- | --- | --- |
| 同一局域网的设备 | 默认端口 27124 | 确认监听权限。添加 Windows 防火墙规则需额外授权 |
| 本机浏览器 | `127.0.0.1:27126` 用于发现服务 | 核对网站来源和本机证书 |

`ctx.tls.identity()` 读取证书和指纹。浏览器服务安装本地根证书需另行同意，该证书与应用签名和 NikkiSync 证书各自独立，卸载插件后仍会保留。
</details>

## 插件配额速查

**3.0.0 正式版**与 **3.0.1 源码**的安装容量不同。[对照安装包容量](/tools/meowstarmap/#changelog)。插件批量处理照片和传输文件时，还要留意以下限制。

<!-- meow:limits -->

<details>
<summary>安装包、存储与后台调用</summary>

| 项目 | 范围与上限 |
| --- | --- |
| 3.0.0 安装包 | ZIP 和包内单文件各 20 MB，解压总量 100 MB |
| 3.0.1 源码 | ZIP、包内单文件和解压总量各 200 MB |
| 文件和入口 | 每包 1,000 个文件，渲染入口 10 MB，图标 512 KB |
| 插件存储 | 单值及每插件总量各 512 KB，键名 128 个字符 |
| 后台调用 | 入参和返回值各 1 MB，时限 30 秒，单个事件 256 KB |
| 签名、定时与更新 | 每次签名 64 KB，间隔 1–1,440 分钟，每插件最多 5 个更新源 |
</details>

<details>
<summary>媒体库、文件与离线解码</summary>

| 项目 | 范围与上限 |
| --- | --- |
| 列表与批量操作 | 默认每页 200 项，最多 500 项。批量文件操作 1–500 项，导入每批最多 50 项 |
| 私有文件 | 读取 16 MB，单次写入或追加 8 MB，分块暂存文件 2 GB |
| 图片和视频 | 另存图片或合成用的透明 PNG 各 48 MB |
| 解码与归档 | 单图 10 MB，每批 200 个 ID，目标 25 秒。导出 200 项，导入 500 项，归档 512 KB |
| 1.2.0 开发进展 | 照片或二维码文件 10 MiB，分享文本、原文和历史各 256 KiB。超过 1 MiB 的结果可在 120 秒内按 512 KiB 分段读取，单份上限 32 MiB，最多 8 份共 48 MiB |
</details>

<details>
<summary>请求、监听与上传确认</summary>

| 项目 | 范围与上限 |
| --- | --- |
| HTTPS | 每插件 4 个并发请求，单次请求体 5 MB，普通响应 20 MB，最多 20 个固定域名 |
| 市场下载 | 3.0.1 源码将指定安装包响应上限提高至 200 MB |
| WSS 与监听 | 默认 8 条连接，单条文本 1 MB。最多 8 个监听器，每个 20 个网页来源，入站请求体 1 MB |
| 直连上传 | 默认 20 Mbps。预计当天超过 10 GB 或当月超过 600 GB 时需确认 |
</details>

## 依然本地优先

原片、索引和缩略图保存在本机，选装分享插件时请核对接收人和共享范围。客户端使用随机设备标识统计日活，安装器记录安装、卸载和失败诊断。失败报告包括安装目录、错误摘要和日志末行，路径可能包含 Windows 用户名。

<details>
<summary>日活统计和管理端能看到哪些数据？</summary>

客户端按随机设备标识和本地日期去重，日活事件不含游戏账号、图像和图库路径。独立管理端按角色授权，管理员可选日期范围，查看每日活跃、安装、卸载和安装异常统计。客户端的崩溃转储留在本机。
</details>

启动客户端或安装器前，可以设置环境变量关闭上述上报。

```powershell
$env:MSM_TELEMETRY_DISABLED = "1"
```

## 获取方式

[下载 3.0.0 正式版](https://github.com/QianQianLuLu1/MeowStarMap/releases/tag/MeowStarMap-3.0.0) · [查看 2.x 迁移步骤](/tools/meowstarmap/#quickstart) · [阅读插件开发指南](https://github.com/QianQianLuLu1/MeowStarMap/blob/main/docs/PLUGIN-DEVELOPMENT.md)

截至 2026 年 12 月 30 日，公开正式版为 **3.0.0**。3.0.1 源码已调整柔和玻璃与插件容量。主分支加入启动检查更新和解码器 1.2.0，开发分支另有影像编辑器源码。
