import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {verifySources,verifyEmbedded,extractArt,gitBlob,sha256} from '../scripts/verify-art.js';
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==','base64');
const path='public/assets/objects/a.png';
function fixture(t){
 const root=mkdtempSync(join(tmpdir(),'art-gate-'));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 for(const d of ['tiles','objects','decorations','crops','player','icons'])mkdirSync(join(root,'public/assets',d),{recursive:true});
 writeFileSync(join(root,path),png);
 const manifest={schema:1,assets:{[path]:{gitBlob:gitBlob(png),status:'BASELINE_NOT_REVIEWED',alphaPolicy:'legacy-report'}}};
 return {root,manifest};
}
test('locked source and embedded bytes agree',t=>{
 const {root,manifest}=fixture(t),s=verifySources(root,manifest),art={a:'data:image/png;base64,'+png.toString('base64')};
 assert.equal(s.a.sha256,sha256(png));
 verifyEmbedded(extractArt('const ART_DATA = '+JSON.stringify(art)+';\n'),s);
});
test('modified locked source is rejected',t=>{
 const {root,manifest}=fixture(t);const changed=Buffer.concat([png,Buffer.from([1])]);writeFileSync(join(root,path),changed);
 assert.throws(()=>verifySources(root,manifest),/locked PNG differs/);
});
test('unregistered and missing files are rejected',t=>{
 const {root,manifest}=fixture(t);writeFileSync(join(root,'public/assets/objects/b.png'),png);
 assert.throws(()=>verifySources(root,manifest),/unregistered/);
 rmSync(join(root,'public/assets/objects/b.png'));rmSync(join(root,path));
 assert.throws(()=>verifySources(root,manifest),/missing/);
});
test('approved asset requires matching SHA256, dimensions and approval record',t=>{
 const {root,manifest}=fixture(t),e=manifest.assets[path];Object.assign(e,{status:'APPROVED_FOR_PREVIEW',alphaPolicy:'binary',dimensions:[1,1]});
 assert.throws(()=>verifySources(root,manifest),/approval record/);
 Object.assign(e,{sha256:sha256(png),approvalRef:'owner approval test'});
 verifySources(root,manifest);
 e.dimensions=[2,2];assert.throws(()=>verifySources(root,manifest),/dimensions/);
});
test('embedded substitution and missing ART_DATA are rejected',t=>{
 const {root,manifest}=fixture(t),s=verifySources(root,manifest);
 assert.throws(()=>verifyEmbedded({a:'data:image/png;base64,AA=='},s),/embedded PNG differs/);
 assert.throws(()=>verifyEmbedded({},s),/inventory/);
 assert.throws(()=>extractArt('no art'),/exactly one/);
});
