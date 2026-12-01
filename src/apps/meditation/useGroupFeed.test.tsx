// @vitest-environment jsdom
import {act,cleanup,renderHook} from '@testing-library/react'
import {afterEach,expect,it,vi} from 'vitest'
import {useGroupFeed} from './useGroupFeed'
const fake=vi.hoisted(()=>({listeners:new Map<string,{next:(s:{val:()=>unknown})=>void;fail:()=>void}>(),stops:[] as string[]}))
vi.mock('../../services/faithSession',()=>({getFaithDb:()=>({})}))
vi.mock('firebase/database',()=>({ref:(_:unknown,p:string)=>p,query:(p:string)=>p,orderByChild:()=>{},equalTo:()=>{},onValue:(p:string,next:(s:{val:()=>unknown})=>void,fail:()=>void)=>{fake.listeners.set(p,{next,fail});return()=>{fake.stops.push(p);fake.listeners.delete(p)}}}))
afterEach(()=>{cleanup();fake.listeners.clear();fake.stops=[]})
function emit(path:string,value:unknown){act(()=>fake.listeners.get(path)?.next({val:()=>value}))}
it('discovers only accepted-friend groups, maps owner identity and purges posts after revocation',()=>{
 const view=renderHook(()=>useGroupFeed('me',[{uid:'alice',name:'Alice'}],[{id:'own',name:'내 그룹',createdAt:1}]))
 emit('friendGroupAccess/me',{alice:{family:true},stranger:{forged:true}})
 expect(fake.listeners.has('users/stranger/friendGroups/forged')).toBe(false)
 emit('users/alice/friendGroups/family',{name:'가족',members:{me:true}})
 emit('users/alice/meditationEntries',{post:{audience:'group',groupId:'family',mind:'공유된 마음',authorUid:'forged',selectedDate:'2026-12-01',createdAt:'2026-12-01',reference:'말씀',verseText:'본문',apply:'',prayer:''},private:{audience:'private',mind:'비공개'}})
 expect(view.result.current.groups.map(g=>g.key)).toEqual(['me/own','alice/family']);expect(view.result.current.photos).toHaveLength(1);expect(view.result.current.photos[0].ownerUid).toBe('alice')
 emit('users/alice/friendGroups/family',{name:'새 이름',members:{me:true}});expect(view.result.current.groups[1].name).toBe('새 이름')
 act(()=>fake.listeners.get('users/alice/friendGroups/family')?.fail());expect(view.result.current.photos).toHaveLength(0);expect(view.result.current.groups).toHaveLength(1)
})
it('clears private posts on account or friend changes and guest mode never subscribes',()=>{
 const view=renderHook(({uid,friends})=>useGroupFeed(uid,friends,[]),{initialProps:{uid:'me',friends:[{uid:'alice',name:'Alice'}]}})
 emit('friendGroupAccess/me',{alice:{family:true}});emit('users/alice/friendGroups/family',{name:'가족',members:{me:true}})
 view.rerender({uid:'other',friends:[]});expect(fake.stops).toContain('users/alice/friendGroups/family');expect(view.result.current.groups).toHaveLength(0)
 view.rerender({uid:'',friends:[]});expect(fake.listeners.size).toBe(0)
})
