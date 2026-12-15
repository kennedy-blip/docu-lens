import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
const skip=new Set(['.git','node_modules','dist','build','.svelte-kit']); let errors=[];
function walk(dir){for(const e of readdirSync(dir,{withFileTypes:true})){if(skip.has(e.name))continue;const p=join(dir,e.name);if(e.isDirectory())walk(p);else {if(/\.tsx?$|^tsconfig\.json$/i.test(e.name)) errors.push(p);if(/\.(svelte|js)$/.test(e.name)){const s=readFileSync(p,'utf8');if(/lang\s*=\s*["']ts["']|\b(interface|enum)\s+\w+\s*\{|\bimport\s+type\b|\bas\s+const\b/.test(s))errors.push(p+': possible TypeScript syntax');}}}}walk('.');if(errors.length){console.error(errors.join('\n'));process.exit(1)}console.log('No TypeScript files or common TypeScript syntax found.');
