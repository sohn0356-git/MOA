import {useId,useState,type ReactNode} from 'react'
import {ChevronDown} from 'lucide-react'
export function CollapsiblePraise({children}:{children:ReactNode}){
 const [open,setOpen]=useState(false),id=useId()
 return <section className="faith-youtube-section faith-praise-fold" aria-label="오늘의 찬송 추천"><button type="button" className="faith-praise-toggle" aria-label={open?'오찬추 접기':'오찬추 펼치기'} aria-expanded={open} aria-controls={id} onClick={()=>setOpen(value=>!value)}><span>하루의 시작 · 오늘의 찬송 추천</span><ChevronDown size={18} aria-hidden="true"/></button>{open&&<div id={id} className="faith-praise-content">{children}</div>}</section>
}
