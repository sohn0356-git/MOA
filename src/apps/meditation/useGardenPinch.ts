import {useEffect,useLayoutEffect,useRef,useState,type RefObject,type MouseEvent} from 'react'
export const GARDEN_WORLD_RATIO=1.6
export const GARDEN_MIN_ZOOM=1/GARDEN_WORLD_RATIO
type Pinch={distance:number;zoom:number;worldX:number;worldY:number}
export function useGardenPinch(viewportRef:RefObject<HTMLDivElement|null>){
 const [zoom,setZoom]=useState(1.15),current=useRef(1.15),pinch=useRef<Pinch|null>(null),pending=useRef<{x:number;y:number}|null>(null),suppressUntil=useRef(0),centered=useRef(false)
 useLayoutEffect(()=>{const node=viewportRef.current,scroll=pending.current;if(node&&scroll){node.scrollLeft=scroll.x;node.scrollTop=scroll.y;pending.current=null}else if(node&&!centered.current){node.scrollLeft=(node.scrollWidth-node.clientWidth)/2;node.scrollTop=node.scrollHeight*.55-node.clientHeight/2;centered.current=true}},[zoom,viewportRef])
 useEffect(()=>{
  const node=viewportRef.current;if(!node)return
  const geometry=(touches:TouchList)=>{const [a,b]=Array.from(touches),rect=node.getBoundingClientRect();return{distance:Math.hypot(b.clientX-a.clientX,b.clientY-a.clientY),x:(a.clientX+b.clientX)/2-rect.left,y:(a.clientY+b.clientY)/2-rect.top}}
  let touchDrag:{x:number;y:number;left:number;top:number;moved:boolean}|null=null
  const start=(event:TouchEvent)=>{if(event.touches.length===1&&(event.target as Element)?.closest?.('[data-garden-pickup]')){touchDrag=null;pinch.current=null;return}if(event.touches.length===1){const touch=event.touches[0];touchDrag={x:touch.clientX,y:touch.clientY,left:node.scrollLeft,top:node.scrollTop,moved:false}}else touchDrag=null;if(event.touches.length!==2){pinch.current=null;return}event.preventDefault();const p=geometry(event.touches);if(p.distance<1)return;pinch.current={distance:p.distance,zoom:current.current,worldX:(node.scrollLeft+p.x)/current.current,worldY:(node.scrollTop+p.y)/current.current};suppressUntil.current=Date.now()+600}
  const move=(event:TouchEvent)=>{if(event.touches.length===1&&touchDrag){const dx=event.touches[0].clientX-touchDrag.x,dy=event.touches[0].clientY-touchDrag.y;if(!touchDrag.moved&&Math.hypot(dx,dy)<5)return;event.preventDefault();touchDrag.moved=true;node.scrollLeft=touchDrag.left-dx;node.scrollTop=touchDrag.top-dy;suppressUntil.current=Date.now()+600;return}const initial=pinch.current;if(!initial||event.touches.length!==2)return;event.preventDefault();const p=geometry(event.touches),next=Math.max(GARDEN_MIN_ZOOM,Math.min(2,initial.zoom*p.distance/initial.distance));const scroll={x:initial.worldX*next-p.x,y:initial.worldY*next-p.y};suppressUntil.current=Date.now()+600;if(next===current.current){node.scrollLeft=scroll.x;node.scrollTop=scroll.y}else{pending.current=scroll;current.current=next;setZoom(next)}}
  const end=(event:TouchEvent)=>{if(pinch.current||touchDrag?.moved)suppressUntil.current=Date.now()+600;if(event.type==='touchcancel'||event.touches.length!==2)pinch.current=null;if(event.type!=='touchcancel'&&event.touches.length===1){const touch=event.touches[0];touchDrag={x:touch.clientX,y:touch.clientY,left:node.scrollLeft,top:node.scrollTop,moved:false}}else touchDrag=null}
  let drag:{id:number;x:number;y:number;left:number;top:number;moved:boolean}|null=null
  const down=(event:PointerEvent)=>{if(event.pointerType==='touch'||event.button!==0||(event.target as Element)?.closest?.('[data-garden-pickup]'))return;drag={id:event.pointerId,x:event.clientX,y:event.clientY,left:node.scrollLeft,top:node.scrollTop,moved:false}}
  const pan=(event:PointerEvent)=>{if(!drag||event.pointerId!==drag.id)return;const dx=event.clientX-drag.x,dy=event.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<5)return;event.preventDefault();drag.moved=true;node.scrollLeft=drag.left-dx;node.scrollTop=drag.top-dy;suppressUntil.current=Date.now()+600}
  const release=()=>{if(drag?.moved)suppressUntil.current=Date.now()+600;drag=null}
  node.addEventListener('pointerdown',down);window.addEventListener('pointermove',pan,{passive:false});window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);window.addEventListener('blur',release)
  node.addEventListener('touchstart',start,{passive:false});node.addEventListener('touchmove',move,{passive:false});node.addEventListener('touchend',end);node.addEventListener('touchcancel',end)
  return()=>{node.removeEventListener('pointerdown',down);window.removeEventListener('pointermove',pan);window.removeEventListener('pointerup',release);window.removeEventListener('pointercancel',release);window.removeEventListener('blur',release);node.removeEventListener('touchstart',start);node.removeEventListener('touchmove',move);node.removeEventListener('touchend',end);node.removeEventListener('touchcancel',end);pinch.current=null}
 },[viewportRef])
 function onClickCapture(event:MouseEvent){if(Date.now()<suppressUntil.current){event.preventDefault();event.stopPropagation()}}
 return{zoom,onClickCapture}
}
