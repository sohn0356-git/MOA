import {canUploadFaithPhoto} from './aiPhotoAccess'
import {normalizeDevotionFields} from './devotionEditing'
import {buildPersonalFeed,type FeedPhoto} from './personalFeed'
/** Canonical primary-auth UIDs only; display name/email/AI preview never grants this role. */
export const canReadAllDevotions=(user:{uid:string}|null|undefined)=>canUploadFaithPhoto(user)
export function mergeAdminDevotions(publicPhotos:FeedPhoto[],adminPhotos:FeedPhoto[]){
 const result=new Map(publicPhotos.map(photo=>[photo.publicId||photo.id,photo]))
 for(const photo of adminPhotos){const id=photo.publicId||photo.id;result.set(id,{...result.get(id),...photo})}
 return [...result.values()].sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt))
}

/** Older records can omit editor fields; normalize them before building captions. */
export function adminSourcePhotos(owner:string,records:Record<string,unknown>){
 const text=(value:unknown)=>typeof value==='string'?value:''
 const entries=Object.entries(records).flatMap(([id,raw])=>{
  if(!raw||typeof raw!=='object')return []
  const entry=raw as Record<string,unknown>,createdAt=text(entry.createdAt)||'1970-01-01T00:00:00.000Z'
  return [{...entry,...normalizeDevotionFields(entry,createdAt.slice(0,10)),id,createdAt,authorUid:owner,authorName:text(entry.authorName)||'이웃',authorAvatarUrl:text(entry.authorAvatarUrl),groupId:text(entry.groupId),groupName:text(entry.groupName),photoUrl:text(entry.photoUrl),photoStoragePath:text(entry.photoStoragePath)}]
 })
 return buildPersonalFeed([],entries,owner)
}
