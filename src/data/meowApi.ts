import type { Lang } from '../i18n/ui';

type Text = Record<Lang, string>;
interface Entry {
  id: string;
  label: Text;
  scope: Text;
}

function entry(id: string, zh: string, en: string, scopeZh: string, scopeEn: string): Entry {
  return { id, label: { zh, en }, scope: { zh: scopeZh, en: scopeEn } };
}

export const slots = [
  entry('page', '独立页面', 'Page', '注册页面和菜单信息，宿主按层级生成导航。', 'Register a page and its menu metadata. The host builds the navigation tree.'),
  entry('sidebar.entry', '旧侧栏', 'Legacy sidebar', '保留给早期侧栏入口。新页面使用 page 的菜单配置。', 'Compatibility for old sidebar entries. New pages use the menu configuration on page.'),
  entry('settings.section', '设置分区', 'Settings', '在设置中添加一个分区，让用户配置插件。', 'Add a section for plugin preferences in Settings.'),
  entry('gallery.view', '画廊视图', 'Gallery view', '复用媒体列表、选中项、打开、收藏和加载更多操作，自定义排列方式。', 'Build a layout around the shared media list, selection, opening, favorites and pagination.'),
  entry('page.widget', '页面组件', 'Page widget', '在同步页或插件管理页声明的区域嵌入面板。', 'Embed a panel in a designated area of Sync or Plugin management.'),
  entry('media.actions', '媒体动作', 'Media actions', '把工具放到详情和多选栏。maxFiles 默认是 1，批量工具需声明适用的数量范围和文件类型。', 'Add tools to details and multi-select. The default maxFiles is 1. For a batch tool, declare the selection range and file types.'),
  entry('main.handlers', '后台函数', 'Handlers', '注册后台处理函数，供自身界面或获授权的其他插件调用。', 'Register background handlers for the plugin UI or authorized calls from other plugins.')
];

export const permissions = [
  entry('library.read', '读图库', 'Read library', '列出媒体、查询详情和数量，读取授权的媒体流和缩略图。', 'List media, read details and counts, and access approved media streams and thumbnails.'),
  entry('library.write', '整理', 'Organize', '重命名、复制、移动、回收或恢复文件。', 'Rename, copy, move, trash or restore files.'),
  entry('library.import', '导入', 'Import', '把插件私有目录中的暂存文件纳入图库。', 'Import a staged file from the plugin’s private directory.'),
  entry('library.delete', '彻底删除', 'Delete', '彻底删除选中媒体或清空图库回收站，普通整理权限不包含此操作。', 'Permanently delete selected media or empty album trash. Ordinary write access does not include these operations.'),
  entry('files.read', '读私有文件', 'Read files', '列出插件私有目录，读取文件和属性。', 'List the private directory and read files and metadata.'),
  entry('files.write', '写私有文件', 'Write files', '在私有目录内写入、分块追加或移除文件。', 'Write, append chunks or remove files in the private directory.'),
  entry('net.request', 'HTTPS 请求', 'HTTPS', '按清单允许的方法访问已授权的固定域名或用户配置的端点，宿主会在保存端点前探测连接。', 'Use declared methods on approved hosts or a user-configured endpoint. The host probes the endpoint before saving it.'),
  entry('net.ws', '长连接', 'WebSocket', '通过宿主连接已授权的固定域名。断线后由宿主重连，退避时间最长 30 秒。', 'Connect to approved domains over managed WSS. The host retries dropped connections with up to 30 seconds between attempts.'),
  entry('net.probe', '网络探测', 'Probe', '只读检查连接条件、网络出口与本地上传量。', 'Read connectivity diagnostics, network egress information and local upload usage.'),
  entry('net.p2p', '点对点', 'Peer transfer', '授权按插件版本记录。界面可建立 WebRTC 数据通道，超出预计用量时需确认上传。', 'Open a WebRTC data channel in the renderer. Approval applies to one plugin version. High projected usage requires upload confirmation.'),
  entry('net.listen', '入站监听', 'Listen', '允许声明的服务接收入站连接。浏览器服务安装本地根证书还需单独确认。', 'Start declared listeners. Installing a local root certificate for browser services needs separate consent.'),
  entry('handlers.call', '跨插件调用', 'Call plugins', '通过 ctx.handlers.callOther 调用其他已启用插件的后台函数。', 'Use ctx.handlers.callOther to call background handlers of another active plugin.'),
  entry('identity', '身份签名', 'Sign', '查看插件身份摘要，按指定用途请求签名，私钥由宿主管理。', 'Read the identity summary and request signatures for specific purposes. The host keeps the private key.')
];
