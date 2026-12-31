import type { PhotoDetails } from '../lib/photoTypes';

/**
 * 按管理后台照片 ID 补充公开资料。只填写已核实的数据，缺少的字段直接省略。
 * 分类键和拍摄参数见 PhotoDetails，录入示例见 README 的「作品集照片」。
 * 这里不能添加照片或改变顺序，已下架的照片不会因填写资料而出现。
 */
export const PHOTO_DETAILS: Readonly<Record<string, PhotoDetails>> = {};
