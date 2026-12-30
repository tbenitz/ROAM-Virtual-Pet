import { build } from 'esbuild'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
const dir=mkdtempSync(join(tmpdir(),'roam-test-'))
try {
 const file=join(dir,'simulation.test.mjs')
 await build({entryPoints:['tests/simulation.js'],bundle:true,format:'esm',platform:'node',mainFields:['module','main'],outfile:file})
 const run=spawnSync(process.execPath,['--test','server/test.mjs',file],{stdio:'inherit'})
 process.exitCode=run.status??1
} finally {
 rmSync(dir,{recursive:true,force:true})
}
