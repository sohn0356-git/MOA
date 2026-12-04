import {useEffect,useRef,useState,type RefObject,type PointerEvent as ReactPointerEvent} from 'react'
import {createPortal} from 'react-dom'
import {PixelAvatar} from './PixelAvatar'
import {normalizeAvatar,type AvatarProfile} from './sanctuaryCommunity'
import type {FriendGroup} from './useFaithConnections'
type Friend={uid:string;name:string}
type Pickup={friend:Friend;group:FriendGroup;pointer:number;startX:number;startY:number;x:number;y:number;moved:boolean;over:boolean}
export function useGardenMemberRemoval({uid,group,friends,profiles,target,onRemove}:{uid:string;group?:FriendGroup;friends:Friend[];profiles:Record<string,AvatarProfile>;target:RefObject<HTMLDivElement|null>;onRemove?:(group:FriendGroup,friend:string)=>Promise<void>}){
 const pickup=useRef<Pickup|null>(null),locked=useRef(false),owner=useRef(uid),alive=useRef(true),ignoreClick=useRef(0)
 owner.current=uid
 const [drag,setDrag]=useState<Pickup|null>(null),[busy,setBusy]=useState(''),[error,setError]=useState(''),[message,setMessage]=useState('')
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[])
 function cancel(){pickup.current=null;setDrag(null)}
 useEffect(()=>{cancel();setError('');setMessage('')},[uid,group?.id])
 useEffect(()=>{const value=pickup.current;if(value&&(!friends.some(friend=>friend.uid===value.friend.uid)||!group?.members?.[value.friend.uid]))cancel()},[JSON.stringify(friends.map(friend=>friend.uid)),JSON.stringify(group?.members||{})])
 function over(x:number,y:number){const node=target.current;if(!node||x<0||y<0||x>innerWidth||y>innerHeight)return false;const rect=node.getBoundingClientRect(),hit=document.elementFromPoint?.(x,y);return !!rect.width&&!!rect.height&&x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom&&(!hit||node.contains(hit))}
 async function remove(friend:Friend,selected=group){
  if(!selected||!onRemove||friend.uid===uid||!selected.members?.[friend.uid]||locked.current)return
  const actor=uid;locked.current=true;setBusy(friend.uid);setError('');setMessage('')
  try{await onRemove(selected,friend.uid);if(alive.current&&owner.current===actor)setMessage(friend.name+' 님을 '+selected.name+'에서 뺐어요.')}
  catch{if(alive.current&&owner.current===actor)setError('그룹에서 빼지 못했어요. 다시 시도해주세요.')}
  finally{locked.current=false;if(alive.current&&owner.current===actor)setBusy('')}
 }
 function start(event:ReactPointerEvent<HTMLButtonElement>,friend:Friend){
  if(!group||!onRemove||friend.uid===uid||!group.members?.[friend.uid]||locked.current||pickup.current||event.button!==0)return
  event.preventDefault();event.stopPropagation();event.currentTarget.focus({preventScroll:true});event.currentTarget.setPointerCapture?.(event.pointerId)
  pickup.current={friend,group,pointer:event.pointerId,startX:event.clientX,startY:event.clientY,x:event.clientX,y:event.clientY,moved:false,over:false};setError('');setMessage('')
 }
 function move(event:ReactPointerEvent<HTMLButtonElement>){
  const value=pickup.current;if(!value||value.pointer!==event.pointerId)return
  if(!value.moved&&Math.hypot(event.clientX-value.startX,event.clientY-value.startY)<6)return
  event.preventDefault();const next={...value,x:event.clientX,y:event.clientY,moved:true,over:over(event.clientX,event.clientY)};pickup.current=next;setDrag(next)
 }
 function finish(event:ReactPointerEvent<HTMLButtonElement>,cancelled=false){
  const value=pickup.current;if(!value||value.pointer!==event.pointerId)return
  cancel();if(event.currentTarget.hasPointerCapture?.(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId)
  if(value.moved){ignoreClick.current=Date.now()+600;if(!cancelled&&over(event.clientX,event.clientY))void remove(value.friend,value.group)}
 }
 const ghost=drag&&createPortal(<div className="garden-drag-avatar" style={{left:drag.x,top:drag.y}} aria-hidden="true"><PixelAvatar uid={drag.friend.uid} profile={profiles[drag.friend.uid]||normalizeAvatar(null,drag.friend.name)} facing={-20} moving={false} seated={false} scale={1.05}/><span>{drag.friend.name}</span></div>,document.body)
 return{drag,busy,error,message,ghost,start,move,finish,cancel,remove,isPicked:(id:string)=>pickup.current?.friend.uid===id,suppressClick:()=>Date.now()<ignoreClick.current}
}
