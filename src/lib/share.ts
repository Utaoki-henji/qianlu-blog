import qrcode from 'qrcode-generator';

export interface ShareLinkInput {
  url: string;
  title: string;
  description?: string;
  image?: string;
}

export interface ShareLinks {
  weibo: string;
  tieba: string;
  qq: string;
  qzone: string;
  facebook: string;
  telegram: string;
  x: string;
}

/** 外部平台分享地址：全部在本地拼装，不依赖第三方 SDK 或脚本 */
export function buildShareLinks({ url, title, description = '', image = '' }: ShareLinkInput): ShareLinks {
  const eUrl = encodeURIComponent(url);
  const eTitle = encodeURIComponent(title);
  const eDesc = encodeURIComponent(description);
  const eImage = encodeURIComponent(image);
  return {
    weibo: `https://service.weibo.com/share/share.php?url=${eUrl}&title=${eTitle}${image ? `&pic=${eImage}` : ''}`,
    tieba: `https://tieba.baidu.com/f/commit/share/openShareApi?url=${eUrl}&title=${eTitle}&desc=${eDesc}`,
    qq: `https://connect.qq.com/widget/shareqq/index.html?url=${eUrl}&title=${eTitle}&desc=${eDesc}`,
    qzone: `https://sns.qzone.qq.com/cgi-bin/qzshare/cgi_qzshare_onekey?url=${eUrl}&title=${eTitle}&summary=${eDesc}${image ? `&pics=${eImage}` : ''}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${eUrl}`,
    telegram: `https://t.me/share/url?url=${eUrl}&text=${eTitle}`,
    x: `https://twitter.com/intent/tweet?url=${eUrl}&text=${eTitle}`
  };
}

export interface QrCodePath {
  /** 二维码边长模块数（不含静区） */
  size: number;
  /** 合并后的模块路径，坐标系即二维码模块网格 */
  path: string;
}

/** 生成二维码模块路径，由页面输出内联 SVG（离线可用、不发起外部请求） */
export function buildQrPath(text: string): QrCodePath {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const size = qr.getModuleCount();
  const parts: string[] = [];
  for (let row = 0; row < size; row += 1) {
    let start = -1;
    for (let col = 0; col <= size; col += 1) {
      const dark = col < size && qr.isDark(row, col);
      if (dark && start < 0) {
        start = col;
      } else if (!dark && start >= 0) {
        parts.push(`M${start} ${row}h${col - start}v1H${start}z`);
        start = -1;
      }
    }
  }
  return { size, path: parts.join('') };
}
