type DatedPhoto={selectedDate?:string;createdAt?:string}
const dayFormatter=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'})
const labelFormatter=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Seoul',month:'short',day:'2-digit',weekday:'short'})
export function galleryDate(photo:DatedPhoto){
 const selected=photo.selectedDate||''
 if(/^\d{4}-\d{2}-\d{2}$/.test(selected)){
  const date=new Date(selected+'T00:00:00Z')
  if(Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===selected)return selected
 }
 const created=Date.parse(photo.createdAt||'')
 if(!Number.isFinite(created))return ''
 const parts=dayFormatter.formatToParts(created)
 return ['year','month','day'].map(type=>parts.find(part=>part.type===type)?.value).join('-')
}
export function galleryDateLabel(date:string){
 const parts=labelFormatter.formatToParts(new Date(date+'T00:00:00+09:00'))
 const part=(type:string)=>parts.find(part=>part.type===type)?.value||''
 return `${part('month')} ${part('day')} · ${part('weekday')}`.toUpperCase()
}
export function groupGalleryDates<T extends DatedPhoto>(photos:T[],limit:number){
 const ordered=photos.map((photo,index)=>({photo,index,date:galleryDate(photo)})).sort((a,b)=>b.date.localeCompare(a.date)||(Date.parse(b.photo.createdAt||'')-Date.parse(a.photo.createdAt||'')||a.index-b.index)).slice(0,Math.max(0,limit))
 const groups:Array<{date:string;photos:T[]}>=[]
 for(const item of ordered){
  let group=groups.at(-1)
  if(!group||group.date!==item.date){group={date:item.date,photos:[]};groups.push(group)}
  group.photos.push(item.photo)
 }
 return groups
}
