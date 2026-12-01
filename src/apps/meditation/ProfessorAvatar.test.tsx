// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import {render,cleanup} from '@testing-library/react'
import {afterEach,it,expect} from 'vitest'
import {PixelAvatar} from './PixelAvatar'
import {FeedAuthorAvatar} from './FeedAuthor'
import {normalizeAvatar} from './sanctuaryCommunity'
afterEach(cleanup)
const profile=normalizeAvatar({name:'교수',skin:1,hair:0,shirt:4,pants:3,accessory:1,topStyle:1,hairStyle:3})
it('gives real AI identities exclusive 3D coat, glasses and a book',()=>{
 const {container}=render(<PixelAvatar uid="ai02" profile={profile} facing={30} moving seated={false} scale={1}/>)
 expect(container.querySelector('.pixel-avatar')).toHaveAttribute('data-professor','true')
 expect(container.querySelector('.voxel-professor-coat-tail')).not.toBeNull()
 expect(container.querySelector('.pixel-professor-glasses')).not.toBeNull()
 expect(container.querySelector('.voxel-professor-book')).not.toBeNull()
 expect(container.querySelector('.pixel-avatar')).toHaveAttribute('data-moving','true')
})
it('never unlocks the model from appearance data, copied options or a fake AI display name',()=>{
 const spoof={...profile,name:'AI 02',uid:'ai02',professor:true}
 const {container,rerender}=render(<PixelAvatar uid="ordinary" profile={spoof} facing={0} moving={false} seated={false} scale={1}/>)
 expect(container.querySelector('.voxel-professor-book')).toBeNull()
 for(const accessory of [0,1,2,3])for(const topStyle of [0,1,2]){
  rerender(<PixelAvatar uid="ordinary" profile={{...spoof,accessory,topStyle}} facing={0} moving={false} seated={false} scale={1}/>)
  expect(container.querySelector('.pixel-avatar')).toHaveAttribute('data-professor','false')
 }
})
it('uses the actual public author owner identity instead of snapshot or secondary author spoofing',()=>{
 const photo={id:'post',ownerUid:'ai02',authorUid:'ordinary',caption:'묵상',imageUrl:'',selectedDate:'2026-12-01',authorName:'이웃'}
 const {container,rerender}=render(<FeedAuthorAvatar photo={photo} profile={profile}/>)
 expect(container.querySelector('.pixel-avatar')).toHaveAttribute('data-professor','true')
 rerender(<FeedAuthorAvatar photo={{...photo,ownerUid:'ordinary',authorUid:'ai02'}} profile={profile}/>)
 expect(container.querySelector('.pixel-avatar')).toHaveAttribute('data-professor','false')
})
it('keeps gender, pose and custom palette data for the exclusive model',()=>{
 const {container}=render(<PixelAvatar uid="ai10" profile={{...profile,gender:'female',shirt:2}} facing={180} moving={false} seated={false} pose="kneeling" scale={1}/>)
 expect(container.querySelector('.pixel-avatar')).toHaveAttribute('data-gender','female')
 expect(container.querySelector('.pixel-avatar')).toHaveAttribute('data-pose','kneeling')
 expect(container.querySelector('.pixel-hair-mesh')).toHaveClass('is-long')
 expect(container.querySelector('.pixel-avatar')?.getAttribute('style')).toContain('--avatar-shirt:')
})
