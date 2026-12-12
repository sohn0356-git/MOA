export function threadComments<T extends {id:string;parentCommentId?:string;createdAt:string}>(comments:T[]){
 const ordered=[...comments].sort((a,b)=>(Date.parse(a.createdAt)||0)-(Date.parse(b.createdAt)||0)),ids=new Set(ordered.map(c=>c.id)),seen=new Set<string>(),rows:{comment:T;reply:boolean}[]=[]
 function add(comment:T,reply:boolean){if(seen.has(comment.id))return;seen.add(comment.id);rows.push({comment,reply});ordered.filter(c=>c.parentCommentId===comment.id).forEach(c=>add(c,true))}
 ordered.filter(c=>!c.parentCommentId||!ids.has(c.parentCommentId)).forEach(c=>add(c,!!c.parentCommentId))
 ordered.forEach(c=>add(c,!!c.parentCommentId));return rows
}
