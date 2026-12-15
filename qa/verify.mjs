import {execSync} from 'node:child_process'
execSync('npm test',{stdio:'inherit'})
execSync('npm run build',{stdio:'inherit'})
await import('./smoke.mjs')
