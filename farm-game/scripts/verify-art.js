import {createHash} from 'node:crypto';
import {readFileSync,readdirSync,writeFileSync,mkdirSync} from 'node:fs';
import {basename,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const dirs=['tiles','objects','decorations','crops','player','icons'];
const signature='89504e470d0a1a0a';
export const sha256=data=>createHash('sha256').update(data).digest('hex');
export const gitBlob=data=>createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');
function fail(message){throw new Error('ART GATE: '+message);}
export function readManifest(root){const m=JSON.parse(readFileSync(join(root,'art-lock.json'),'utf8'));if(m.schema!==1||!m.assets||Array.isArray(m.assets))fail('invalid manifest');return m;}
export function verifySources(root,m=readManifest(root)){
 const files=dirs.flatMap(dir=>readdirSync(join(root,'public/assets',dir)).filter(n=>/^[a-z0-9_]+\.png$/.test(n)).map(n=>'public/assets/'+dir+'/'+n)).sort();
 const locked=Object.keys(m.assets).sort();
 if(JSON.stringify(files)!==JSON.stringify(locked))fail('asset inventory changed: missing '+locked.filter(p=>!files.includes(p)).join(', ')+'; unregistered '+files.filter(p=>!locked.includes(p)).join(', '));
 const result={};
 for(const path of files){
  const entry=m.assets[path],data=readFileSync(join(root,path)),key=basename(path,'.png');
  if(data.length<33||data.subarray(0,8).toString('hex')!==signature||data.toString('ascii',12,16)!=='IHDR'||data.readUInt32BE(8)!==13)fail('invalid PNG header: '+path);
  if(!data.readUInt32BE(16)||!data.readUInt32BE(20))fail('invalid dimensions: '+path);
  if(Object.hasOwn(result,key))fail('duplicate sprite '+key);
  const hash=sha256(data),blob=gitBlob(data);
  if(!/^[a-f0-9]{40}$/.test(entry.gitBlob)||blob!==entry.gitBlob)fail('locked PNG differs: '+path);
  if(['BASELINE_NOT_REVIEWED','REJECTED_BASELINE'].includes(entry.status)){
   if(entry.alphaPolicy!=='legacy-report')fail('invalid baseline policy: '+path);
  }else if(['APPROVED_FOR_PREVIEW','APPROVED_FINAL'].includes(entry.status)){
   if(!/^[a-f0-9]{64}$/.test(entry.sha256)||entry.sha256!==hash||typeof entry.approvalRef!=='string'||!entry.approvalRef.trim())fail('approved SHA256 or approval record missing/mismatch: '+path);
   if(!['binary','opaque','allowed-partial'].includes(entry.alphaPolicy))fail('explicit alpha policy required: '+path);
   if(entry.alphaPolicy==='allowed-partial'&&!String(entry.alphaReason||'').trim())fail('partial alpha needs documented exception: '+path);
   if(!Array.isArray(entry.dimensions)||entry.dimensions.length!==2||entry.dimensions[0]!==data.readUInt32BE(16)||entry.dimensions[1]!==data.readUInt32BE(20))fail('approved dimensions missing/mismatch: '+path);
  }else fail('unrecognized status: '+path);
  result[key]={path,sha256:hash,gitBlob:blob,width:data.readUInt32BE(16),height:data.readUInt32BE(20),status:entry.status,alphaPolicy:entry.alphaPolicy};
 }
 return result;
}
export function extractArt(source){
 const matches=[...source.matchAll(/^(?:export )?const ART_DATA = (\{[^\r\n]*\});\s*$/gm)];
 if(matches.length!==1)fail('expected exactly one ART_DATA declaration');
 return JSON.parse(matches[0][1]);
}
export function verifyEmbedded(art,sources){
 if(JSON.stringify(Object.keys(art).sort())!==JSON.stringify(Object.keys(sources).sort()))fail('embedded sprite inventory differs');
 for(const [key,record] of Object.entries(sources)){
  const uri=art[key],prefix='data:image/png;base64,';
  if(typeof uri!=='string'||!uri.startsWith(prefix))fail('invalid embedded PNG: '+key);
  const payload=uri.slice(prefix.length),data=Buffer.from(payload,'base64');
  if(data.toString('base64')!==payload||sha256(data)!==record.sha256)fail('embedded PNG differs: '+key);
 }
}
export function run(root,mode){
 const sources=verifySources(root);
 if(mode==='build'){
  const {version}=JSON.parse(readFileSync(join(root,'package.json'),'utf8'));
  verifyEmbedded(extractArt(readFileSync(join(root,'src/config/art-data.js'),'utf8')),sources);
  verifyEmbedded(extractArt(readFileSync(join(root,'builds','farm_F1_v'+version+'.html'),'utf8')),sources);
  mkdirSync(join(root,'builds'),{recursive:true});
  writeFileSync(join(root,'builds/art-verification.json'),JSON.stringify({version,assets:sources},null,2)+'\n');
 }else if(mode!=='source')fail('unknown mode '+mode);
 console.log('ART GATE '+mode+': '+Object.keys(sources).length+' locked PNGs verified'+(mode==='build'?'; embedded ART_DATA matches source SHA256':''));
 return sources;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))run(process.cwd(),process.argv[2]||'source');
