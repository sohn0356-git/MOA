// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {GardenFriendPicker,gardenDropPoint,reorderGardenFriends} from './GardenFriendPicker'
const rect=(left:number,top:number,width:number,height:number)=>({left,top,right:left+width,bottom:top+height,width,height} as DOMRect)
const group={id:'family',name:'가족',createdAt:1},friend={uid:'bob',name:'Bob'}
beforeEach(()=>{HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')};HTMLDialogElement.prototype.close=function(){this.removeAttribute('open')};vi.stubGlobal('PointerEvent',class extends MouseEvent{pointerId:number;constructor(type:string,init:PointerEventInit={}){super(type,init);this.pointerId=init.pointerId??1}})})
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals()})
function setup(target:typeof group|undefined=group,place=vi.fn().mockResolvedValue(undefined)){
 const viewport=document.createElement('div'),lawn=document.createElement('div');vi.spyOn(viewport,'getBoundingClientRect').mockReturnValue(rect(0,100,300,300));vi.spyOn(lawn,'getBoundingClientRect').mockReturnValue(rect(-100,0,600,600));const onDragState=vi.fn()
 return{place,onDragState,viewport,lawn,...render(<GardenFriendPicker friends={[friend]} profiles={{}} group={target} viewport={{current:viewport}} lawn={{current:lawn}} onPlace={place} onDragState={onDragState}/>)}
}
it('converts viewport coordinates through pan and zoom and rejects outside drops',()=>{
 expect(gardenDropPoint(200,300,rect(0,100,300,300),rect(-100,0,600,600))).toEqual({x:50,y:50})
 expect(gardenDropPoint(310,250,rect(0,100,300,300),rect(-100,0,600,600))).toBeNull()
})
it('adds a picked-up friend only on a garden drop and shows success after persistence',async()=>{
 const {place,onDragState}=setup();const button=screen.getByRole('button',{name:'Bob 아바타 이동'});fireEvent.pointerDown(button,{pointerId:1,button:0,clientX:30,clientY:30});fireEvent.pointerMove(button,{pointerId:1,clientX:200,clientY:300});expect(onDragState).toHaveBeenLastCalledWith({active:true,point:{x:50,y:50}});fireEvent.pointerUp(button,{pointerId:1,clientX:200,clientY:300});await waitFor(()=>expect(place).toHaveBeenCalledWith(group,friend,{x:50,y:50}));expect(await screen.findByRole('status')).toHaveTextContent('가족에 추가했어요.')
})
it('cancels outside and interrupted gestures without any membership mutation',()=>{
 const {place}=setup();const button=screen.getByRole('button',{name:'Bob 아바타 이동'});for(const cancel of [false,true]){fireEvent.pointerDown(button,{pointerId:1,button:0,clientX:30,clientY:30});if(cancel)fireEvent.pointerCancel(button,{pointerId:1,clientX:200,clientY:300});else fireEvent.pointerUp(button,{pointerId:1,clientX:350,clientY:250})}expect(place).not.toHaveBeenCalled()
})
it('supports keyboard activation, locks duplicate submissions and reports failed saves',async()=>{
 const place=vi.fn().mockRejectedValue(Error('offline'));const view=setup(group,place);vi.spyOn(view.viewport,'getBoundingClientRect').mockReturnValue(rect(0,1000,300,300));const button=screen.getByRole('button',{name:'Bob 아바타 이동'});fireEvent.click(button,{detail:0});fireEvent.click(button,{detail:0});await screen.findByRole('alert');expect(place).toHaveBeenCalledOnce();expect(button).toBeEnabled();expect(screen.queryByRole('status')).toBeNull()
})
it('requires a real group and never re-adds an existing member',()=>{
 const view=setup();
 view.rerender(<GardenFriendPicker friends={[friend]} profiles={{}} viewport={{current:null}} lawn={{current:null}} onPlace={view.place} onDragState={()=>{}}/>);fireEvent.click(screen.getByRole('button',{name:'Bob 아바타 이동'}),{detail:0});expect(view.place).not.toHaveBeenCalled()
 view.rerender(<GardenFriendPicker friends={[friend]} profiles={{}} group={{...group,members:{bob:true}}} viewport={{current:null}} lawn={{current:null}} onPlace={view.place} onDragState={()=>{}}/>);expect(screen.queryByText('참여 중')).toBeNull();fireEvent.click(screen.getByRole('button',{name:'Bob 아바타 이동'}),{detail:0});expect(view.place).not.toHaveBeenCalled()
})
it('cancels a live pickup if the friend disappears before the drop',()=>{
 const view=setup();const button=screen.getByRole('button',{name:'Bob 아바타 이동'});fireEvent.pointerDown(button,{pointerId:1,button:0,clientX:30,clientY:30});expect(document.querySelector('.garden-drag-avatar')).not.toBeNull()
 view.rerender(<GardenFriendPicker friends={[]} profiles={{}} group={group} viewport={{current:null}} lawn={{current:null}} onPlace={view.place} onDragState={view.onDragState}/>);expect(document.querySelector('.garden-drag-avatar')).toBeNull();expect(view.place).not.toHaveBeenCalled()
})
it('searches friends and adds to the selected group without closing the dialog',async()=>{
 const view=setup();expect(screen.queryByText('친구 초대')).toBeNull();expect(screen.queryByText('마당으로 끌기')).toBeNull();expect(screen.queryByText('1명')).toBeNull();fireEvent.click(screen.getByRole('button',{name:'전체보기'}));expect(screen.getByRole('dialog',{name:'친구'})).toBeVisible();fireEvent.change(screen.getByRole('searchbox',{name:'친구 이름 검색'}),{target:{value:'없음'}});expect(screen.getByText('검색 결과가 없어요.')).toBeVisible();fireEvent.change(screen.getByRole('searchbox',{name:'친구 이름 검색'}),{target:{value:' bOB '}});fireEvent.click(screen.getByRole('dialog').querySelector('.garden-all-friends button')!);expect(screen.getByRole('dialog')).toBeVisible();await waitFor(()=>expect(view.place).toHaveBeenCalledWith(group,friend,{x:50,y:65}))
})
it('reorders without changing membership, including in the all-friends view',async()=>{
 const reorder=vi.fn().mockResolvedValue(undefined),place=vi.fn(),friends=[friend,{uid:'ann',name:'Ann'}];const view=render(<GardenFriendPicker friends={friends} profiles={{}} viewport={{current:null}} lawn={{current:null}} onPlace={place} onReorder={reorder} onDragState={()=>{}}/>);const target=view.container.querySelector('[data-friend-id="ann"]')!;Object.defineProperty(document,'elementFromPoint',{configurable:true,value:()=>target});const button=screen.getByRole('button',{name:'Bob 아바타 이동'});fireEvent.pointerDown(button,{pointerId:1,button:0,clientX:10,clientY:10});fireEvent.pointerMove(button,{pointerId:1,clientX:100,clientY:10});fireEvent.pointerUp(button,{pointerId:1,clientX:100,clientY:10});await waitFor(()=>expect(reorder).toHaveBeenCalledWith(['ann','bob']));expect(place).not.toHaveBeenCalled();delete (document as unknown as Record<string,unknown>).elementFromPoint
})
it('moves stable IDs without dropping newly present friends or mutating the input',()=>{
 const ids=['a','b','c'];expect(reorderGardenFriends(ids,'a','c')).toEqual(['b','c','a']);expect(ids).toEqual(['a','b','c']);expect(reorderGardenFriends(ids,'missing','c')).toBe(ids)
})

it('selects groups from All, removes only membership and preserves the modal on failure',async()=>{
 const remove=vi.fn().mockRejectedValue(Error('offline')),place=vi.fn().mockResolvedValue(undefined)
 const family={...group,members:{bob:true as const}},other={id:'other',name:'청년부',createdAt:2}
 render(<GardenFriendPicker friends={[friend]} profiles={{}} groups={[family,other]} onRemove={remove} viewport={{current:null}} lawn={{current:null}} onPlace={place} onDragState={()=>{}}/>)
 fireEvent.click(screen.getByRole('button',{name:'전체보기'}))
 fireEvent.click(screen.getByRole('tab',{name:'가족'}));fireEvent.click(screen.getByRole('button',{name:'Bob 그룹에서 빼기'}))
 await waitFor(()=>expect(remove).toHaveBeenCalledWith(family,'bob'))
 expect(screen.getByRole('dialog')).toBeVisible();expect(screen.getByRole('dialog')).toHaveTextContent('그룹에서 빼지 못했어요.')
 fireEvent.click(screen.getByRole('tab',{name:'청년부'}))
 fireEvent.click(screen.getByRole('button',{name:'Bob 그룹에 추가'}))
 await waitFor(()=>expect(place).toHaveBeenCalledWith(other,friend,{x:50,y:65}))
})

it('deletes friendships only from All after confirmation and keeps group actions distinct',async()=>{
 const unfriend=vi.fn().mockResolvedValue(undefined),remove=vi.fn(),confirm=vi.spyOn(window,'confirm').mockReturnValue(false)
 render(<GardenFriendPicker friends={[friend]} profiles={{}} groups={[group]} onUnfriend={unfriend} onRemove={remove} viewport={{current:null}} lawn={{current:null}} onPlace={vi.fn()} onDragState={()=>{}}/>)
 fireEvent.click(screen.getByRole('button',{name:'전체보기'}));expect(screen.queryByRole('combobox')).toBeNull()
 fireEvent.click(screen.getByRole('button',{name:'Bob 친구 삭제'}));expect(unfriend).not.toHaveBeenCalled()
 confirm.mockReturnValue(true);fireEvent.click(screen.getByRole('button',{name:'Bob 친구 삭제'}));await waitFor(()=>expect(unfriend).toHaveBeenCalledWith('bob'));expect(remove).not.toHaveBeenCalled()
 fireEvent.click(screen.getByRole('tab',{name:'가족'}));expect(screen.queryByRole('button',{name:'Bob 친구 삭제'})).toBeNull();expect(screen.getByRole('button',{name:'Bob 그룹에 추가'})).toBeVisible()
})
