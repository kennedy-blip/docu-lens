import {test} from 'node:test';import assert from 'node:assert/strict';import {makeBackup,parseBackup,MAX_BYTES} from './ProjectBackup.js';
const page={id:'p',src:'data:image/png;base64,YWJj',title:'Page',altText:'',preset:'Original',rotation:0,geometryRevision:1,redactions:[{x0:0,y0:0,x1:1,y1:1}]};
const project={title:'Test',demo:false,selectedId:'p',pages:[page]};
test('backup roundtrip',()=>assert.deepEqual(parseBackup(makeBackup(project)),project));
test('rejects invalid, duplicate and oversized input',()=>{assert.throws(()=>parseBackup('{'));assert.throws(()=>parseBackup(makeBackup({...project,pages:[page,page]})));assert.throws(()=>parseBackup('x'.repeat(MAX_BYTES+1)));assert.throws(()=>parseBackup(makeBackup({...project,pages:[{...page,src:'https://example.com/x'}]})));assert.throws(()=>parseBackup(makeBackup({...project,pages:[{...page,redactions:[{x0:1,y0:0,x1:1,y1:2}]}]})))});
