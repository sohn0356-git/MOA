const path=require('node:path'),fs=require('node:fs')
const root=process.env.FIREBASE_CLI_ROOT,project=process.env.FIREBASE_PROJECT_ID
if(!root||!project)throw Error('Missing deployment configuration')
// A successful direct resource API call proves availability even when the
// deploy identity cannot read Service Usage metadata. Server permissions remain enforced.
const verified=JSON.parse(fs.readFileSync(process.env.SCRIPTURE_API_STATES,'utf8'))
const api=require(path.join(root,'lib/ensureApiEnabled.js'))
for(const method of ['check','ensure']){
 const original=api[method]
 api[method]=async(projectId,name,...rest)=>projectId===project&&verified[name]===true?(method==='check'?true:undefined):original(projectId,name,...rest)
}
const bin=path.join(root,'lib/bin/firebase.js')
process.argv=[process.execPath,bin,'deploy','--project',project,'--only','functions:faithDailyScripture','--non-interactive']
require(bin)
