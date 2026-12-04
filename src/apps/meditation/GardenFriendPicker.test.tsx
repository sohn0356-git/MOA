// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {GardenFriendPicker,gardenDropPoint} from './GardenFriendPicker'
const rect=(left:number,top:number,width:number,height:number)=>({left,top,right:left+width,bottom:top+height,width,height} as DOMRect)
const group={id:'family',name:'가족',createdAt:1},friend={uid:'bob',name:'Bob'}
beforeEach(()=>{vi.stubGlobal('PointerEvent',class extends MouseEvent{pointerId:number;constructor(type:string,init:PointerEventInit={}){super(type,init);this.pointerId=init.pointerId??1}})})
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
 const {place,onDragState}=setup();const button=screen.getByRole('button',{name:'Bob 마당에 추가'});fireEvent.pointerDown(button,{pointerId:1,button:0,clientX:30,clientY:30});fireEvent.pointerMove(button,{pointerId:1,clientX:200,clientY:300});expect(onDragState).toHaveBeenLastCalledWith({active:true,point:{x:50,y:50}});fireEvent.pointerUp(button,{pointerId:1,clientX:200,clientY:300});await waitFor(()=>expect(place).toHaveBeenCalledWith(group,friend,{x:50,y:50}));expect(await screen.findByRole('status')).toHaveTextContent('가족에 추가했어요.')
})
it('cancels outside and interrupted gestures without any membership mutation',()=>{
 const {place}=setup();const button=screen.getByRole('button',{name:'Bob 마당에 추가'});for(const cancel of [false,true]){fireEvent.pointerDown(button,{pointerId:1,button:0,clientX:30,clientY:30});if(cancel)fireEvent.pointerCancel(button,{pointerId:1,clientX:200,clientY:300});else fireEvent.pointerUp(button,{pointerId:1,clientX:350,clientY:250})}expect(place).not.toHaveBeenCalled()
})
it('supports keyboard activation, locks duplicate submissions and reports failed saves',async()=>{
 const place=vi.fn().mockRejectedValue(Error('offline'));const view=setup(group,place);vi.spyOn(view.viewport,'getBoundingClientRect').mockReturnValue(rect(0,1000,300,300));const button=screen.getByRole('button',{name:'Bob 마당에 추가'});fireEvent.click(button,{detail:0});fireEvent.click(button,{detail:0});await screen.findByRole('alert');expect(place).toHaveBeenCalledOnce();expect(button).toBeEnabled();expect(screen.queryByRole('status')).toBeNull()
})
it('requires a real group and never re-adds an existing member',()=>{
 const view=setup();
 view.rerender(<GardenFriendPicker friends={[friend]} profiles={{}} viewport={{current:null}} lawn={{current:null}} onPlace={view.place} onDragState={()=>{}}/>);expect(screen.getByRole('button',{name:'Bob 마당에 추가'})).toBeDisabled()
 view.rerender(<GardenFriendPicker friends={[friend]} profiles={{}} group={{...group,members:{bob:true}}} viewport={{current:null}} lawn={{current:null}} onPlace={view.place} onDragState={()=>{}}/>);expect(screen.getByText('참여 중')).toBeVisible();expect(screen.getByRole('button',{name:'Bob 마당에 추가'})).toBeDisabled()
})
it('cancels a live pickup if the friend disappears before the drop',()=>{
 const view=setup();const button=screen.getByRole('button',{name:'Bob 마당에 추가'});fireEvent.pointerDown(button,{pointerId:1,button:0,clientX:30,clientY:30});expect(document.querySelector('.garden-drag-avatar')).not.toBeNull()
 view.rerender(<GardenFriendPicker friends={[]} profiles={{}} group={group} viewport={{current:null}} lawn={{current:null}} onPlace={view.place} onDragState={view.onDragState}/>);expect(document.querySelector('.garden-drag-avatar')).toBeNull();expect(view.place).not.toHaveBeenCalled()
})
