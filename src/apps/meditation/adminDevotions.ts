import {canUploadFaithPhoto} from './aiPhotoAccess'
import type {FeedPhoto} from './personalFeed'
/** Canonical primary-auth UIDs only; display name/email/AI preview never grants this role. */
export const canReadAllDevotions=(user:{uid:string}|null|undefined)=>canUploadFaithPhoto(user)
export function mergeAdminDevotions(publicPhotos:FeedPhoto[],adminPhotos:FeedPhoto[]){
 const result=new Map(publicPhotos.map(photo=>[photo.publicId||photo.id,photo]))
 for(const photo of adminPhotos){const id=photo.publicId||photo.id;result.set(id,{...result.get(id),...photo})}
 return [...result.values()].sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt))
}
