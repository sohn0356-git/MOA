import catalog from './scriptureCatalog.json'
export const scriptureCatalog=catalog
export type FreePassage={book:string;chapter:number;start:number;end:number}
export function validPassage(value:FreePassage){const book=catalog.find(b=>b.name===value.book),count=book?.chapters[value.chapter-1];return !!count&&[value.chapter,value.start,value.end].every(Number.isInteger)&&value.start>=1&&value.end>=value.start&&value.end<=count}
export function passageReference(value:FreePassage){return `${value.book} ${value.chapter}:${value.start}${value.end===value.start?'':'-'+value.end}`}
export function parsePassage(query:string):FreePassage|null{
 const match=query.trim().match(/^(.+?)\s*(\d+)(?:장|편)?(?:\s*[:：]\s*(\d+)(?:\s*[-~–]\s*(\d+))?)?절?$/)
 if(!match)return null
 const book=catalog.find(b=>b.name===match[1].replace(/\s/g,''));if(!book)return null
 const value={book:book.name,chapter:Number(match[2]),start:Number(match[3]||1),end:Number(match[4]||match[3]||book.chapters[Number(match[2])-1])}
 return validPassage(value)?value:null
}
const requests=new Map<string,Promise<{translation:string;chapters:Record<string,Record<string,string>>}>>()
export async function loadFreePassage(language:'ko'|'en'|'ja',value:FreePassage){
 if(!validPassage(value))throw Error('올바른 본문 범위를 선택해주세요.')
 const slug=catalog.find(b=>b.name===value.book)!.slug,key=language+'/'+slug
 let request=requests.get(key)
 if(!request){request=fetch(`${import.meta.env.BASE_URL}scripture/library/${key}.json`,{signal:AbortSignal.timeout(10000)}).then(async r=>{if(!r.ok)throw Error('본문을 불러오지 못했습니다.');return r.json()}).catch(error=>{requests.delete(key);throw error});requests.set(key,request!)}
 const data=await request!,verses=[]
 for(let number=value.start;number<=value.end;number++){const text=data.chapters?.[String(value.chapter)]?.[String(number)];if(!text?.trim())throw Error('선택한 본문의 일부 구절을 찾지 못했습니다.');verses.push({chapter:value.chapter,number,text})}
 return{verses,translation:data.translation}
}
