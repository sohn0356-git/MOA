import {expect,it} from 'vitest'
import {canReadAllDevotions,mergeAdminDevotions,adminSourcePhotos} from './adminDevotions'
import type {FeedPhoto} from './personalFeed'
it('uses canonical primary UIDs rather than email, label or AI-looking names',()=>{
 expect(canReadAllDevotions({uid:'ai01'})).toBe(true);expect(canReadAllDevotions({uid:'ai10'})).toBe(true);for(const uid of ['ai11','user-ai01','reader',''])expect(canReadAllDevotions({uid})).toBe(false);expect(canReadAllDevotions(null)).toBe(false)
})
it('merges source audiences without republishing, duplicating or mutating the public feed',()=>{
 const publicPhoto={id:'public',caption:'public mirror',imageUrl:'',createdAt:'2026-12-01',selectedDate:'2026-12-01',storagePath:'',audience:'public'} satisfies FeedPhoto
 const source={...publicPhoto,caption:'source',audience:'private' as const},group={...publicPhoto,id:'group',audience:'group' as const,groupId:'g'}
 const merged=mergeAdminDevotions([publicPhoto],[source,group]);expect(merged).toHaveLength(2);expect(merged.find(p=>p.id==='public')?.audience).toBe('private');expect(publicPhoto.audience).toBe('public');expect(merged.find(p=>p.id==='group')?.groupId).toBe('g')
})

it('reads legacy incomplete source records without exposing malformed records or treating them as public',()=>{
 const photos=adminSourcePhotos('owner',{old:{mind:'옛 비공개 묵상',authorUid:'forged'},invalid:3})
 expect(photos).toHaveLength(1);expect(photos[0].caption).toContain('옛 비공개 묵상');expect(photos[0].audience).toBe('private');expect(photos[0].authorUid).toBe('owner')
})
