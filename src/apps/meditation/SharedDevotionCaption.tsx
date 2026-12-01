import {useState} from 'react'
import {BookOpen} from 'lucide-react'
import {cleanSharedDevotionCaption} from './scriptureText'

export function sharedScriptureParts(caption:string){
 const text=cleanSharedDevotionCaption(caption)
 if(/^(?:묵상|오늘의 적용|기도)\r?\n/.test(text))return {scripture:'',body:text}
 const start=text.search(/\n\n(?=(?:묵상|오늘의 적용|기도)\r?\n)/)
 return {scripture:(start<0?text:text.slice(0,start)).trim(),body:start<0?'':text.slice(start).trim()}
}
export function sharedReadingDate(value:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return ''
 const date=new Date(value+'T00:00:00Z')
 return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value?value:''
}
export function SharedDevotionCaption({text,onRead}:{text:string;onRead?:()=>void}){
 const [selected,setSelected]=useState(false)
 const {scripture,body}=sharedScriptureParts(text)
 return <div className="faith-shared-caption">
  {scripture&&<div className="faith-shared-scripture">
   {onRead?<button type="button" className="faith-shared-scripture-text" aria-label="공유된 말씀 선택" aria-expanded={selected} onClick={()=>setSelected(value=>!value)}>{scripture}</button>:<p className="faith-feed-caption">{scripture}</p>}
   {selected&&onRead&&<button type="button" className="faith-shared-scripture-read" aria-label="이 날짜의 말씀 묵상하기" title="이 날짜의 말씀 묵상하기" onClick={onRead}><BookOpen size={20} aria-hidden="true"/></button>}
  </div>}
  {body&&(body.length<=180?<p className="faith-feed-caption">{body}</p>:<details className="faith-feed-caption"><summary><span>{body.slice(0,150).trimEnd()}…</span><strong>묵상 더 읽기</strong></summary><p>{body}</p></details>)}
 </div>
}
