import {expect,it} from 'vitest'
import {galleryDate,galleryDateLabel,groupGalleryDates} from './galleryDates'
it('uses the devotion date and falls back to the Korean posting date',()=>{
 expect(galleryDate({selectedDate:'2026-11-30',createdAt:'2026-12-01T00:00:00Z'})).toBe('2026-11-30')
 expect(galleryDate({createdAt:'2026-11-30T15:00:00Z'})).toBe('2026-12-01')
 expect(galleryDate({selectedDate:'2026-02-30',createdAt:'bad'})).toBe('')
 expect(galleryDateLabel('2026-12-01')).toBe('DEC 01 · TUE')
 expect(galleryDateLabel('2026-11-30')).toBe('NOV 30 · MON')
})
it('groups newest days first across month/year boundaries and paginates after sorting',()=>{
 const photos=[{id:'old',selectedDate:'2025-12-31'},{id:'a',selectedDate:'2026-12-01'},{id:'b',selectedDate:'2026-11-30'},{id:'c',selectedDate:'2026-12-01'},{id:'unknown'}]
 const groups=groupGalleryDates(photos,3)
 expect(groups.map(group=>group.date)).toEqual(['2026-12-01','2026-11-30'])
 expect(groups[0].photos.map(photo=>photo.id)).toEqual(['a','c'])
 expect(groupGalleryDates(photos,5).at(-1)?.date).toBe('')
 expect(groupGalleryDates(photos,0)).toEqual([])
})
