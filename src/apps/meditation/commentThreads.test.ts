import {expect,it} from 'vitest'
import {threadComments} from './commentThreads'
it('keeps replies with their parent while retaining orphaned replies after deletion',()=>{
 const rows=[{id:'a',createdAt:'2026-12-12T01:00:00Z'},{id:'other',createdAt:'2026-12-12T01:02:00Z'},{id:'reply',parentCommentId:'a',createdAt:'2026-12-12T01:03:00Z'},{id:'nested',parentCommentId:'reply',createdAt:'2026-12-12T01:04:00Z'}]
 expect(threadComments(rows).map(r=>r.comment.id)).toEqual(['a','reply','nested','other']);expect(threadComments(rows.filter(r=>r.id!=='a')).map(r=>r.comment.id)).toContain('reply')
})
it('does not lose or loop over legacy cyclic references',()=>{
 expect(threadComments([{id:'a',parentCommentId:'b',createdAt:''},{id:'b',parentCommentId:'a',createdAt:''}])).toHaveLength(2)
})
