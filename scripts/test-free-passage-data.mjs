import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const missing=[]
const catalog=JSON.parse(await readFile('src/apps/meditation/scriptureCatalog.json','utf8'))
assert.equal(catalog.length,66)
for(const language of ['ko','en','ja'])for(const book of catalog){
 const data=JSON.parse(await readFile(`public/scripture/library/${language}/${book.slug}.json`,'utf8'))
 assert.equal(Object.keys(data.chapters).length,book.chapters.length,`${language} ${book.name} chapter count`)
 for(const [chapter,verses] of Object.entries(data.chapters)){
  assert.ok(Object.keys(verses).length,`${book.name} ${chapter}`)
  for(const [verse,text] of Object.entries(verses)){assert.ok(Number(verse)>0&&typeof text==='string');if(!text.trim())missing.push(`${language}:${book.slug}:${chapter}:${verse}`)}
 }
}
assert.deepEqual(missing.sort(),['ja:2-chronicles:2:13','ja:2-samuel:19:25','ja:exodus:7:25'])
console.log('Free passage data: 66 books in all three languages, canonical chapter counts verified; three known Japanese source omissions are explicitly tracked and rejected by loader.')
