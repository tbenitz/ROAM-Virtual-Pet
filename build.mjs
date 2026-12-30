import {build} from 'esbuild'
import {readFileSync, writeFileSync, copyFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
for (const f of ['fredoka','nunito']) {
  const dir = import.meta.resolve('@fontsource-variable/'+f)
  const base=new URL('.',dir)
  copyFileSync(new URL('files/'+f+'-latin-wght-normal.woff2', base),'fonts/'+f+'.woff2')
}
const bundle=await build({entryPoints:['src/main.js'],bundle:true,minify:true,metafile:true,legalComments:'inline',outfile:'app.js'})
const files=['index.html','style.css','app.js','icon.svg','icon-192.png','icon-512.png','manifest.webmanifest','fonts/nunito.woff2','fonts/fredoka.woff2']
const hash=createHash('sha256')
for(let f of files) hash.update(readFileSync(f))
const version=hash.digest('hex').slice(0,14)
const worker=readFileSync('src/worker.template','utf8').replace('ASSET_LIST',JSON.stringify(files)).replace('BUILD_ID',version)
writeFileSync('sw.js',worker)
console.log('ROAM build',version,Object.keys(bundle.metafile.inputs).length+' modules')
