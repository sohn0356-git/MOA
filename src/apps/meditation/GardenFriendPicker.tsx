import {Search,ChevronRight,Plus,Check} from 'lucide-react'
import {useEffect,useRef,useState,type RefObject,type PointerEvent as ReactPointerEvent} from 'react'
import {createPortal} from 'react-dom'
import {PixelAvatar} from './PixelAvatar'
import {SanctuaryDialog} from './SanctuaryDialog'
import {normalizeAvatar,type AvatarProfile} from './sanctuaryCommunity'
import type {FriendGroup} from './useFaithConnections'
type Friend={uid:string;name:string}
export type GardenDropPoint={x:number;y:number}
export function gardenDropPoint(x:number,y:number,viewport:DOMRect,lawn:DOMRect):GardenDropPoint|null{
 if(!viewport.width||!lawn.width||!lawn.height||x<viewport.left||x>viewport.right||y<viewport.top||y>viewport.bottom)return null
 return{x:Math.max(5,Math.min(95,(x-lawn.left)/lawn.width*100)),y:Math.max(12,Math.min(94,(y-lawn.top)/lawn.height*100))}
}
export function reorderGardenFriends(ids:string[],source:string,target:string){
 const from=ids.indexOf(source),to=ids.indexOf(target);if(from<0||to<0||from===to)return ids
 const next=[...ids];next.splice(from,1);next.splice(to,0,source);return next
}
export function GardenFriendPicker({friends,profiles,group,viewport,lawn,onPlace,onReorder,onDragState,groups=[],onRemove,onUnfriend}:{friends:Friend[];profiles:Record<string,AvatarProfile>;group?:FriendGroup;groups?:FriendGroup[];onUnfriend?:(uid:string)=>Promise<void>;onRemove?:(group:FriendGroup,friend:string)=>Promise<void>;viewport:RefObject<HTMLDivElement|null>;lawn:RefObject<HTMLDivElement|null>;onPlace:(group:FriendGroup,friend:Friend,point:GardenDropPoint)=>Promise<void>;onReorder?:(ids:string[])=>Promise<void>;onDragState:(state:{active:boolean;point:GardenDropPoint|null})=>void}){
 type Drag={friend:Friend;group?:FriendGroup;pointer:number;x:number;y:number}
 const [drag,setDrag]=useState<Drag|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState(''),[sortOver,setSortOver]=useState(''),[preview,setPreview]=useState<string[]|null>(null),[allOpen,setAllOpen]=useState(false),[search,setSearch]=useState(''),[editGroupId,setEditGroupId]=useState('')
 const current=useRef<Drag|null>(null),locked=useRef(false),alive=useRef(true),tray=useRef<HTMLDivElement>(null)
 const ordered=preview?[...friends].sort((a,b)=>preview.indexOf(a.uid)-preview.indexOf(b.uid)):friends
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[])
 useEffect(()=>{current.current=null;setDrag(null);setSortOver('');setMessage('');setError('');onDragState({active:false,point:null})},[group?.id])
 useEffect(()=>{const value=current.current;if(value&&!friends.some(friend=>friend.uid===value.friend.uid)){current.current=null;setDrag(null);setSortOver('');onDragState({active:false,point:null})}},[JSON.stringify(friends.map(friend=>friend.uid))])
 function locate(x:number,y:number){
  if(x<0||y<0||x>window.innerWidth||y>window.innerHeight)return null
  const hit=document.elementFromPoint?.(x,y);if(hit&&!viewport.current?.contains(hit))return null
  return viewport.current&&lawn.current?gardenDropPoint(x,y,viewport.current.getBoundingClientRect(),lawn.current.getBoundingClientRect()):null
 }
 function sortTarget(x:number,y:number){const node=document.elementFromPoint?.(x,y)?.closest<HTMLElement>('[data-friend-id]');return node&&tray.current?.contains(node)?node.dataset.friendId||'':''}
 async function reorder(source:string,target:string){
  if(!onReorder||locked.current||source===target)return
  const ids=ordered.map(friend=>friend.uid),next=reorderGardenFriends(ids,source,target);if(next===ids)return
  locked.current=true;setBusy(true);setError('');setPreview(next)
  try{await onReorder(next);if(alive.current)setMessage('친구 순서를 저장했어요.')}
  catch{if(alive.current)setError('순서를 저장하지 못했어요. 다시 시도해주세요.')}
  finally{locked.current=false;if(alive.current){setBusy(false);setPreview(null)}}
 }
 async function place(target:FriendGroup,friend:Friend,point:GardenDropPoint){
  if(locked.current||target.members?.[friend.uid])return
  locked.current=true;setBusy(true);setMessage('');setError('')
  try{await onPlace(target,friend,point);if(alive.current)setMessage(friend.name+' 님을 '+target.name+'에 추가했어요.')}
  catch{if(alive.current)setError('그룹에 추가하지 못했어요. 다시 시도해주세요.')}
  finally{locked.current=false;if(alive.current)setBusy(false)}
 }
 function start(event:ReactPointerEvent<HTMLButtonElement>,friend:Friend){
  if(locked.current||current.current||event.button!==0)return
  event.preventDefault();event.currentTarget.focus({preventScroll:true});event.currentTarget.setPointerCapture?.(event.pointerId)
  const value={friend,group,pointer:event.pointerId,x:event.clientX,y:event.clientY};current.current=value;setDrag(value);setMessage('');setError('');onDragState({active:!!group&&!group.members?.[friend.uid],point:null})
 }
 function move(event:ReactPointerEvent<HTMLButtonElement>){
  const value=current.current;if(!value||value.pointer!==event.pointerId)return
  const bounds=tray.current?.getBoundingClientRect();if(bounds&&event.clientY>=bounds.top&&event.clientY<=bounds.bottom){if(event.clientX<bounds.left+24)tray.current!.scrollLeft-=10;else if(event.clientX>bounds.right-24)tray.current!.scrollLeft+=10}
  const next={...value,x:event.clientX,y:event.clientY};current.current=next;setDrag(next);setSortOver(sortTarget(next.x,next.y));const adding=!!value.group&&!value.group.members?.[value.friend.uid];onDragState({active:adding,point:adding?locate(next.x,next.y):null})
 }
 function finish(event:ReactPointerEvent<HTMLButtonElement>,cancel=false){
  const value=current.current;if(!value||value.pointer!==event.pointerId)return
  current.current=null;setDrag(null);setSortOver('');onDragState({active:false,point:null})
  if(event.currentTarget.hasPointerCapture?.(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId)
  if(cancel)return
  const target=sortTarget(event.clientX,event.clientY);if(target){void reorder(value.friend.uid,target);return}
  const point=locate(event.clientX,event.clientY);if(point&&value.group)void place(value.group,value.friend,point)
 }
 async function remove(target:FriendGroup,friend:Friend){if(!onRemove||locked.current)return;locked.current=true;setBusy(true);setError('');try{await onRemove(target,friend.uid)}catch{if(alive.current)setError('그룹에서 빼지 못했어요. 다시 시도해주세요.')}finally{locked.current=false;if(alive.current)setBusy(false)}}
 const availableGroups=groups.length?groups:group?[group]:[],editGroup=availableGroups.find(item=>item.id===editGroupId)
 async function unfriend(friend:Friend){if(!onUnfriend||locked.current||!confirm(friend.name+' 님을 친구에서 삭제할까요?'))return;locked.current=true;setBusy(true);setError('');try{await onUnfriend(friend.uid)}catch{if(alive.current)setError('친구를 삭제하지 못했어요. 다시 시도해주세요.')}finally{locked.current=false;if(alive.current)setBusy(false)}}
 const query=search.trim().toLocaleLowerCase().replace(/\s/g,''),filtered=ordered.filter(friend=>friend.name.toLocaleLowerCase().replace(/\s/g,'').includes(query))
 const avatar=(friend:Friend)=><span className="garden-tray-avatar" aria-hidden="true"><PixelAvatar uid={friend.uid} profile={profiles[friend.uid]||normalizeAvatar(null,friend.name)} facing={-20} moving={false} seated={false} scale={.62}/></span>
 return <div className="garden-picker"><header><button type="button" className="garden-picker-all" onClick={()=>{setSearch('');setError('');setEditGroupId(group?.id||'');setAllOpen(true)}}>전체보기<ChevronRight size={13} aria-hidden="true"/></button></header>
  <div className="garden-friend-tray" ref={tray} aria-label="친구 목록">{ordered.map(friend=><div className="garden-tray-friend" data-friend-id={friend.uid} key={friend.uid} data-added={!!group?.members?.[friend.uid]} data-dragging={drag?.friend.uid===friend.uid} data-sort-over={sortOver===friend.uid&&drag?.friend.uid!==friend.uid}>
   <button type="button" className="garden-tray-grab" aria-label={friend.name+' 아바타 이동'} aria-describedby="garden-picker-instructions" disabled={busy} onPointerDown={event=>start(event,friend)} onPointerMove={move} onPointerUp={event=>finish(event)} onPointerCancel={event=>finish(event,true)} onLostPointerCapture={event=>{if(current.current?.pointer===event.pointerId)finish(event,true)}} onKeyDown={event=>{if(event.key==='Escape'&&current.current){current.current=null;setDrag(null);setSortOver('');onDragState({active:false,point:null})}if(event.altKey&&(event.key==='ArrowLeft'||event.key==='ArrowRight')){event.preventDefault();const index=ordered.findIndex(f=>f.uid===friend.uid),target=ordered[index+(event.key==='ArrowLeft'?-1:1)];if(target)void reorder(friend.uid,target.uid)}}} onClick={event=>{if(event.detail===0&&group&&!current.current){const rect=viewport.current?.getBoundingClientRect();const point=rect&&lawn.current?gardenDropPoint(rect.left+rect.width/2,rect.top+rect.height/2,rect,lawn.current.getBoundingClientRect()):null;if(point)void place(group,friend,point)}}}>{avatar(friend)}</button><strong>{friend.name}</strong>
  </div>)}</div>
  <span id="garden-picker-instructions" className="faith-sr-only">아바타를 서로 끌어 순서를 바꾸거나 선택한 그룹의 마당에 놓아 추가합니다. 이름 부분을 밀면 목록을 스크롤합니다. 키보드로는 Alt와 좌우 방향키로 순서를 바꾸고 Enter로 그룹에 추가합니다.</span>
  {message&&<p role="status" className="faith-sr-only">{message}</p>}{error&&<p role="alert" className="garden-picker-feedback" data-error="true">{error}</p>}
  {allOpen&&<SanctuaryDialog open title="친구" titleAside={<span className="garden-friend-count" aria-label={'친구 '+friends.length+'명'}>{friends.length}</span>} onClose={()=>setAllOpen(false)} className="garden-friends-dialog"><div className="garden-modal-tabs" role="tablist" aria-label="관리할 친구 그룹"><button type="button" role="tab" aria-selected={!editGroup} disabled={busy} onClick={()=>{setEditGroupId('');setError('')}}>전체</button>{availableGroups.map(item=><button type="button" role="tab" key={item.id} aria-selected={editGroup?.id===item.id} disabled={busy} onClick={event=>{setEditGroupId(item.id);setError('');event.currentTarget.scrollIntoView?.({block:'nearest',inline:'nearest',behavior:'smooth'})}}>{item.name}</button>)}</div>{error&&<p role="alert" className="garden-picker-feedback">{error}</p>}<label className="garden-friend-search"><span className="faith-sr-only">친구 이름 검색</span><Search size={18} aria-hidden="true"/><input type="search" aria-label="친구 이름 검색" value={search} onChange={event=>setSearch(event.target.value)}/></label><div className="garden-all-friends" aria-label="전체 친구 목록">{filtered.map(friend=><div className="garden-modal-friend" key={friend.uid}>{avatar(friend)}<span>{friend.name}</span>{editGroup?<button type="button" aria-label={friend.name+(editGroup.members?.[friend.uid]?' 그룹에서 빼기':' 그룹에 추가')} aria-pressed={!!editGroup.members?.[friend.uid]} disabled={busy||!!editGroup.members?.[friend.uid]&&!onRemove} onClick={()=>{if(editGroup.members?.[friend.uid])void remove(editGroup,friend);else void place(editGroup,friend,{x:50,y:65})}}>{editGroup.members?.[friend.uid]?<Check size={15}/>:<Plus size={15}/>}<span>{editGroup.members?.[friend.uid]?'빼기':'추가'}</span></button>:<button type="button" aria-label={friend.name+' 친구 삭제'} disabled={busy||!onUnfriend} onClick={()=>void unfriend(friend)}>삭제</button>}</div>)}{!filtered.length&&<p role="status">검색 결과가 없어요.</p>}</div></SanctuaryDialog>}
  {drag&&createPortal(<div className="garden-drag-avatar" style={{left:drag.x,top:drag.y}} aria-hidden="true"><PixelAvatar uid={drag.friend.uid} profile={profiles[drag.friend.uid]||normalizeAvatar(null,drag.friend.name)} facing={-20} moving={false} seated={false} scale={1.05}/><span>{drag.friend.name}</span></div>,document.body)}
 </div>
}
