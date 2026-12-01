import {useEffect,useRef,useState} from 'react'
import {onValue,ref,remove,set,serverTimestamp} from 'firebase/database'
import {getFaithAuth,getFaithDb} from '../../services/faithSession'
import {canUploadFaithPhoto} from './aiPhotoAccess'
import type {GalleryPins} from './galleryDates'
export type FeedPins=GalleryPins
export function useFeedPins(uid:string){
 const [pins,setPins]=useState<FeedPins>({}),[loaded,setLoaded]=useState(false),[attempt,setAttempt]=useState(0)
 const [busy,setBusy]=useState(''),[error,setError]=useState(''),[errorId,setErrorId]=useState('')
 const busyRef=useRef(false)
 useEffect(()=>{
  let alive=true,ready=false,timer:ReturnType<typeof setTimeout>|undefined
  setLoaded(false);setError('');setErrorId('')
  const retry=()=>{if(!ready&&document.visibilityState!=='hidden')setAttempt(value=>value+1)}
  const stop=onValue(ref(getFaithDb(),'faithFeedPins'),snapshot=>{
   if(!alive)return
   const next:FeedPins={}
   for(const [id,value]of Object.entries(snapshot.val()||{})){
    const {pinnedAt,ownerUid}=(value||{}) as {pinnedAt?:unknown;ownerUid?:unknown}
    if(typeof pinnedAt==='number'&&Number.isFinite(pinnedAt)&&pinnedAt>0&&typeof ownerUid==='string'&&ownerUid)next[id]={pinnedAt,ownerUid}
   }
   ready=true;setPins(next);setLoaded(true);setError('');clearTimeout(timer)
  },()=>{
   if(!alive)return
   ready=false;setLoaded(false);setErrorId('');setError('고정 상태를 불러오지 못했어요. 잠시 후 다시 시도해주세요.')
   timer=setTimeout(retry,30000)
  })
  window.addEventListener('focus',retry);window.addEventListener('online',retry);document.addEventListener('visibilitychange',retry)
  return()=>{alive=false;clearTimeout(timer);stop();window.removeEventListener('focus',retry);window.removeEventListener('online',retry);document.removeEventListener('visibilitychange',retry)}
 },[uid,attempt])
 async function toggle(photoId:string,ownerUid:string){
  if(busyRef.current)return
  const actor=getFaithAuth().currentUser
  if(!canUploadFaithPhoto(actor)||actor?.uid!==uid){setErrorId(photoId);setError('AI 계정으로 로그인한 후 이용할 수 있어요.');return}
  busyRef.current=true;setBusy(photoId);setError('');setErrorId(photoId)
  try{
   const node=ref(getFaithDb(),'faithFeedPins/'+photoId)
   if(pins[photoId]?.ownerUid===ownerUid)await remove(node)
   else await set(node,{pinnedAt:serverTimestamp(),pinnedBy:actor.uid,ownerUid})
  }catch{setError('고정을 변경하지 못했어요. 연결 상태를 확인하고 다시 시도해주세요.')}
  finally{busyRef.current=false;setBusy('')}
 }
 return {pins,loaded,busy,error,errorId,toggle}
}
