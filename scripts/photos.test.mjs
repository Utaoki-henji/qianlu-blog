import test from 'node:test'
import assert from 'node:assert/strict'
import { preparePhoto, photoFilters, filterPhotos, shootingRows } from '../src/lib/photos.ts'
import { ui } from '../src/i18n/ui.ts'

const variant = {src:'photo.webp',pixelWidth:1200,sources:[{type:'image/webp',url:'photo.webp'}]}
const photo = {id:'one',title:'测试',width:1400,height:900,sortOrder:0,sizes:{'2k':variant,'4k':variant}}

test('后台有效字段优先，本地逐项补充，GPS 及其他非公开字段不会进入页面', () => {
  const api = {...photo, gps:'PRIVATE',categories:['portrait','portrait','unknown','night'],
    shooting:{camera:' Camera ',iso:0,takenAt:'2026-02-30',latitude:22,longitude:33,shutter:'1/0'}}
  const local = {categories:['street'],shooting:{camera:'local',iso:200,lens:'Lens',shutter:'1/125',takenAt:'2026-02-01'}}
  const merged = preparePhoto(api,local)
  assert.deepEqual(merged.categories,['portrait','night'])
  assert.deepEqual(merged.shooting,{camera:'Camera',iso:200,lens:'Lens',shutter:'1/125',takenAt:'2026-02-01'})
  assert.ok(!('gps' in merged))
  assert.deepEqual(preparePhoto({...photo,categories:['bad']},local).categories,['street'])
  assert.deepEqual(api.categories,['portrait','portrait','unknown','night'])
})

test('无资料时不产生空参数项，旧数据、错误值或未知分类正常降级', () => {
  assert.deepEqual(preparePhoto(photo),photo)
  const invalid = preparePhoto({...photo,categories:'portrait',shooting:{camera:{},lens:' ',iso:-1,
    focalLengthMm:Infinity,aperture:0,shutter:'bad',takenAt:'2026-13-30'}})
  assert.deepEqual(invalid,photo)
  assert.deepEqual(shootingRows(invalid.shooting,'zh',ui.zh.gallery.shooting),[])
  assert.deepEqual(photoFilters([photo]),[])
})

test('参数只显示有值的项，焦距、光圈、快门和日期按约定展示', () => {
  const {shooting} = preparePhoto({...photo,shooting:{focalLengthMm:35,aperture:1.8,shutter:'1/250',iso:100,takenAt:'2024-02-29'}})
  assert.deepEqual(shootingRows(shooting,'zh',ui.zh.gallery.shooting),[
    ['焦距','35 mm'],['光圈','f/1.8'],['快门','1/250 s'],['感光度','ISO 100'],['拍摄日期','2024 年 2 月 29 日']
  ])
  assert.deepEqual(shootingRows({camera:'Body',shutter:'2.5'},'en',ui.en.gallery.shooting),[['Camera','Body'],['Shutter speed','2.5 s']])
})

test('多分类同时计数，隐藏空分类，筛选保留后台顺序且全部包含未分类照片', () => {
  const photos = [photo, {...photo,id:'two',categories:['street','night']}, {...photo,id:'three',categories:['street']}]
  assert.deepEqual(photoFilters(photos),[['street',2],['night',1]])
  assert.deepEqual(filterPhotos(photos,'street').map(p=>p.id),['two','three'])
  assert.deepEqual(filterPhotos(photos,'all'),photos)
  assert.deepEqual(filterPhotos(photos,'portrait'),[])
})
