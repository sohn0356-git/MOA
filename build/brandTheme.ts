import {readFileSync} from 'node:fs'

export function readBrandTheme(){
 const css=readFileSync(new URL('../src/assets/faith/brand.css',import.meta.url),'utf8')
 const color=(name:string)=>{
  const value=css.match(new RegExp(`--moa-${name}:\\s*(#[\\da-fA-F]{6})\\s*;`))?.[1]
  if(!value)throw Error(`Missing theme primitive --moa-${name}`)
  return value
 }
 const primary=color('key-primary'),paper=color('paper')
 const weight=Number(css.match(/--moa-canvas-primary-weight:\s*([\d.]+)%/)?.[1])/100
 if(!Number.isFinite(weight)||weight<0||weight>1)throw Error('Invalid --moa-canvas-primary-weight')
 // Same blend as --moa-canvas. Manifest colours must be resolved, not CSS vars.
 const canvas='#'+[1,3,5].map(index=>Math.round(parseInt(primary.slice(index,index+2),16)*weight+parseInt(paper.slice(index,index+2),16)*(1-weight)).toString(16).padStart(2,'0')).join('')
 return {canvas,roots:[...css.matchAll(/:root\s*\{[^}]*\}/g)].map(match=>match[0]).join('\n')}
}
