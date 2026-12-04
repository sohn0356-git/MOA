import {useEffect,useRef,useState,type RefObject,type PointerEvent as ReactPointerEvent} from 'react'
import {createPortal} from 'react-dom'
import {Check,Grip,UserPlus,Users} from 'lucide-react'
import {PixelAvatar} from './PixelAvatar'
import {normalizeAvatar,type AvatarProfile} from './sanctuaryCommunity'
import type {FriendGroup} from './useFaithConnections'
type Friend={uid:string;name:string}
export type GardenDropPoint={x:number;y:number}
export function gardenDropPoint(x:number,y:number,viewport:DOMRect,lawn:DOMRect):GardenDropPoint|null{
 if(!viewport.width||!lawn.width||!lawn.height||x<viewport.left||x>viewport.right||y<viewport.top||y>viewport.bottom)return null
 return{x:Math.max(5,Math.min(95,(x-lawn.left)/lawn.width*100)),y:Math.max(12,Math.min(94,(y-lawn.top)/lawn.height*100))}
}
export function GardenFriendPicker({friends,profiles,group,viewport,lawn,onPlace,onDragState}:{friends:Friend[];profiles:Record<string,AvatarProfile>;group?:FriendGroup;viewport:RefObject<HTMLDivElement|null>;lawn:RefObject<HTMLDivElement|null>;onPlace:(group:FriendGroup,friend:Friend,point:GardenDropPoint)=>Promise<void>;onDragState:(state:{active:boolean;point:GardenDropPoint|null})=>void}){
 type Drag={friend:Friend;group:FriendGroup;pointer:number;x:number;y:number}
 const [drag,setDrag]=useState<Drag|null>(null),[busy,setBusy]=useState(''),[message,setMessage]=useState(''),[error,setError]=useState('')
 const current=useRef<Drag|null>(null),locked=useRef(false),alive=useRef(true)
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[])
 useEffect(()=>{current.current=null;setDrag(null);setMessage('');setError('');onDragState({active:false,point:null})},[group?.id])
 useEffect(()=>{const value=current.current;if(value&&(!friends.some(friend=>friend.uid===value.friend.uid)||group?.members?.[value.friend.uid])){current.current=null;setDrag(null);onDragState({active:false,point:null})}},[JSON.stringify(friends.map(friend=>friend.uid)),JSON.stringify(group?.members||{})])
 function locate(x:number,y:number){
  if(x<0||y<0||x>window.innerWidth||y>window.innerHeight)return null
  const hit=document.elementFromPoint?.(x,y);if(hit&&!viewport.current?.contains(hit))return null
  return viewport.current&&lawn.current?gardenDropPoint(x,y,viewport.current.getBoundingClientRect(),lawn.current.getBoundingClientRect()):null
 }
 async function place(target:FriendGroup,friend:Friend,point:GardenDropPoint){
  if(locked.current||target.members?.[friend.uid])return
  locked.current=true;setBusy(friend.uid);setMessage('');setError('')
  try{await onPlace(target,friend,point);if(alive.current)setMessage(friend.name+' 님을 '+target.name+'에 추가했어요.')}
  catch{if(alive.current)setError('그룹에 추가하지 못했어요. 친구를 다시 놓아주세요.')}
  finally{locked.current=false;if(alive.current)setBusy('')}
 }
 function start(event:ReactPointerEvent<HTMLButtonElement>,friend:Friend){
  if(!group||group.members?.[friend.uid]||locked.current||current.current||event.button!==0)return
  if(event.pointerType!=='touch')event.preventDefault();event.currentTarget.focus({preventScroll:true});event.currentTarget.setPointerCapture?.(event.pointerId)
  const value={friend,group,pointer:event.pointerId,x:event.clientX,y:event.clientY};current.current=value;setDrag(value);setMessage('');setError('');onDragState({active:true,point:null})
 }
 function move(event:ReactPointerEvent<HTMLButtonElement>){
  const value=current.current;if(!value||value.pointer!==event.pointerId)return
  const next={...value,x:event.clientX,y:event.clientY};current.current=next;setDrag(next);onDragState({active:true,point:locate(next.x,next.y)})
 }
 function finish(event:ReactPointerEvent<HTMLButtonElement>,cancel=false){
  const value=current.current;if(!value||value.pointer!==event.pointerId)return
  current.current=null;setDrag(null);onDragState({active:false,point:null})
  if(event.currentTarget.hasPointerCapture?.(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId)
  const point=cancel?null:locate(event.clientX,event.clientY)
  if(point)void place(value.group,value.friend,point)
 }
 return <div className="garden-picker"><header><span><Users size={15}/><strong>친구 초대</strong><small>{friends.length}명</small></span>{group&&<span className="garden-picker-target">{group.name}</span>}</header>
  <p className="garden-picker-help">{group?'친구를 가로로 둘러보고, 아바타를 마당에 놓아보세요':'먼저 위에서 친구를 담을 그룹을 선택해주세요'}</p>
  <div className="garden-friend-tray" aria-label="그룹에 초대할 친구 목록">{friends.map(friend=>{const added=!!group?.members?.[friend.uid],disabled=!group||added||!!busy;return <div className="garden-tray-friend" key={friend.uid} data-added={added} data-dragging={drag?.friend.uid===friend.uid}>
   <button type="button" className="garden-tray-grab" aria-label={friend.name+' 마당에 추가'} aria-describedby="garden-picker-instructions" disabled={disabled} onPointerDown={event=>start(event,friend)} onPointerMove={move} onPointerUp={event=>finish(event)} onPointerCancel={event=>finish(event,true)} onLostPointerCapture={event=>{if(current.current?.pointer===event.pointerId)finish(event,true)}} onKeyDown={event=>{if(event.key==='Escape'&&current.current){current.current=null;setDrag(null);onDragState({active:false,point:null})}}} onClick={event=>{if(event.detail===0&&group&&!current.current){const rect=viewport.current?.getBoundingClientRect();const point=rect&&lawn.current?gardenDropPoint(rect.left+rect.width/2,rect.top+rect.height/2,rect,lawn.current.getBoundingClientRect()):null;if(point)void place(group,friend,point)}}}>
    <span className="garden-tray-avatar" aria-hidden="true"><PixelAvatar uid={friend.uid} profile={profiles[friend.uid]||normalizeAvatar(null,friend.name)} facing={-20} moving={false} seated={false} scale={.62}/></span><span className="garden-tray-badge" aria-hidden="true">{added?<Check size={11}/>:<Grip size={12}/>}</span>
   </button><strong>{friend.name}</strong><small>{busy===friend.uid?'초대 중…':added?'참여 중':group?'마당으로 끌기':'그룹 선택'}</small>
  </div>})}{!friends.length&&<div className="garden-picker-empty"><UserPlus size={19}/><span>이웃의 프로필에서 친구를 추가해보세요.</span></div>}</div>
  <span id="garden-picker-instructions" className="faith-sr-only">아바타를 마당으로 끌어놓거나, 버튼에서 Enter를 누르면 선택한 그룹에 추가합니다. 이름 부분을 밀면 친구 목록을 스크롤할 수 있습니다.</span>
  {message&&<p role="status" className="garden-picker-feedback"><Check size={14}/>{message}</p>}{error&&<p role="alert" className="garden-picker-feedback" data-error="true">{error}</p>}
  {drag&&createPortal(<div className="garden-drag-avatar" style={{left:drag.x,top:drag.y}} aria-hidden="true"><PixelAvatar uid={drag.friend.uid} profile={profiles[drag.friend.uid]||normalizeAvatar(null,drag.friend.name)} facing={-20} moving={false} seated={false} scale={1.05}/><span>{drag.friend.name}</span></div>,document.body)}
 </div>
}
