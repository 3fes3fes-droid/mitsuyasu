import {build} from 'esbuild'
import {readFile} from 'node:fs/promises'
const photos=JSON.parse(await readFile('data/cams.json','utf8')).pictures.map(([,,id,path])=>[0,0,id,path])
await build({entryPoints:['src/worker.mjs'],outfile:process.argv[2]||'worker.js',bundle:true,platform:'browser',format:'esm',minify:true,charset:'utf8',target:'es2022',plugins:[{name:'only-photo-keys',setup(b){b.onLoad({filter:/cams\.json$/},()=>({contents:JSON.stringify({pictures:photos}),loader:'json'}))}}]})
