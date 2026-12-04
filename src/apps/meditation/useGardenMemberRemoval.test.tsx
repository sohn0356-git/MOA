// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import type {FriendGroup} from './useFaithConnections'
import {useGardenMemberRemoval} from './useGardenMemberRemoval'
const group:FriendGroup={id:'g',name:'가족',members:{bob:true},createdAt:1},friend={uid:'bob',name:'Bob'}
beforeEach(()=>{vi.stubGlobal('PointerEvent',class extends MouseEvent{pointerId:number;constructor(type:string,init:PointerEventInit={}){super(type,init);this.pointerId=init.pointerId??1}})})
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals()})
function Demo({remove,selected=group,self=false}:{remove:()=>Promise<void>;selected?:FriendGroup|null;self?:boolean}){
 const target=document.createElement('div');vi.spyOn(target,'getBoundingClientRect').mockReturnValue({left:0,top:0,right:300,bottom:100,width:300,height:100} as DOMRect)
 const member=self?{uid:'me',name:'나'}:friend,hook=useGardenMemberRemoval({uid:'me',group:selected??undefined,friends:[member],profiles:{},target:{current:target},onRemove:remove})
 return <><button onPointerDown={e=>hook.start(e,member)} onPointerMove={hook.move} onPointerUp={e=>hook.finish(e)} onPointerCancel={e=>hook.finish(e,true)}>아바타</button>{hook.ghost}{hook.message&&<p role="status">{hook.message}</p>}{hook.error&&<p role="alert">{hook.error}</p>}</>
}
it('removes only after lifting a group friend into the roster, with an explicit group/UID',async()=>{
 const remove=vi.fn().mockResolvedValue(undefined);render(<Demo remove={remove}/>);const button=screen.getByRole('button');fireEvent.pointerDown(button,{button:0,pointerId:1,clientX:100,clientY:250});fireEvent.pointerMove(button,{pointerId:1,clientX:100,clientY:50});expect(document.querySelector('.garden-drag-avatar')).not.toBeNull();fireEvent.pointerUp(button,{pointerId:1,clientX:100,clientY:50});await waitFor(()=>expect(remove).toHaveBeenCalledWith(group,'bob'));expect(screen.getByRole('status')).toHaveTextContent('가족에서 뺐어요.')
})
it('tapping, outside drops and cancelled gestures never remove a member',()=>{
 const remove=vi.fn();render(<Demo remove={remove}/>);const button=screen.getByRole('button')
 for(const kind of ['tap','outside','cancel']){fireEvent.pointerDown(button,{button:0,pointerId:1,clientX:100,clientY:250});if(kind!=='tap')fireEvent.pointerMove(button,{pointerId:1,clientX:100,clientY:50});if(kind==='cancel')fireEvent.pointerCancel(button,{pointerId:1,clientX:100,clientY:50});else fireEvent.pointerUp(button,{pointerId:1,clientX:100,clientY:kind==='tap'?250:200})}expect(remove).not.toHaveBeenCalled()
})
it('never lifts self or a friend from the All garden',()=>{
 const remove=vi.fn(),view=render(<Demo remove={remove} self/>);let button=screen.getByRole('button');fireEvent.pointerDown(button,{button:0,clientX:100,clientY:250});fireEvent.pointerMove(button,{clientX:100,clientY:50});fireEvent.pointerUp(button,{clientX:100,clientY:50});expect(remove).not.toHaveBeenCalled()
 view.rerender(<Demo remove={remove} selected={null}/>);button=screen.getByRole('button');fireEvent.pointerDown(button,{button:0,clientX:100,clientY:250});fireEvent.pointerMove(button,{clientX:100,clientY:50});fireEvent.pointerUp(button,{clientX:100,clientY:50});expect(document.querySelector('.garden-drag-avatar')).toBeNull()
})
it('reports failed persistence without a success announcement',async()=>{
 const remove=vi.fn().mockRejectedValue(Error('offline'));render(<Demo remove={remove}/>);const button=screen.getByRole('button');fireEvent.pointerDown(button,{button:0,clientX:100,clientY:250});fireEvent.pointerMove(button,{clientX:100,clientY:50});fireEvent.pointerUp(button,{clientX:100,clientY:50});await screen.findByRole('alert');expect(screen.queryByRole('status')).toBeNull()
})
