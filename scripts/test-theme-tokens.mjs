import assert from 'node:assert/strict'
import {readdir,readFile} from 'node:fs/promises'
const allowed=new Set(['src/assets/faith/brand.css','src/assets/faith/scene-palette.css','src/apps/meditation/PixelAvatar.css','src/apps/meditation/SanctuaryScene.tsx'])
async function inspect(directory){
 for(const item of await readdir(directory,{withFileTypes:true})){
  const path=directory+'/'+item.name
  if(item.isDirectory()){await inspect(path);continue}
  if(!/\.(css|tsx)$/.test(path)||/\.test\.tsx$/.test(path)||allowed.has(path))continue
  const source=await readFile(path,'utf8')
  assert.ok(!/#[\da-f]{3,8}\b/i.test(source),`${path}: move interface colour literals to the root theme`)
  assert.ok(!/\brgba?\(\s*\d/i.test(source),`${path}: use derived theme colours instead of RGB copies`)
 }
}
await inspect('src')
const brand=await readFile('src/assets/faith/brand.css','utf8')
for(const key of ['primary','accent'])assert.equal([...brand.matchAll(new RegExp(`--moa-key-${key}\\s*:`, 'g'))].length,1,`one source for ${key}`)
console.log('Theme policy passed: two root brand keys; interface colours use tokens; artwork palettes stay separate.')
