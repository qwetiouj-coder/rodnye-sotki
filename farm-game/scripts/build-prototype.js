import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,dirname} from 'node:path';

const seen=new Set(),chunks=[];
function visit(file){
  file=resolve(file);
  if(seen.has(file))return;
  seen.add(file);
  let s=readFileSync(file,'utf8');
  s=s.replace(/^import\s+[^;]+?\s+from\s+['"]([^'"]+)['"];?\s*$/gm,(_,p)=>{visit(resolve(dirname(file),p));return '';});
  s=s.replace(/^export\s+(?=(const|function|class)\b)/gm,'');
  chunks.push(s);
}
visit('src/main.js');
let html=readFileSync('index.html','utf8')
  .replace('<link rel="stylesheet" href="/src/style.css">',()=>'<style>'+readFileSync('src/style.css','utf8')+'</style>')
  .replace('<script type="module" src="/src/main.js"></script>',()=>'<script>\n'+chunks.join('\n')+'\n</script>');
mkdirSync('builds',{recursive:true});
const {version}=JSON.parse(readFileSync('package.json','utf8'));
if(!/^\d+\.\d+\.\d+(?:-dev\.\d+)?$/.test(version))throw new Error('Invalid game version');
if(html.includes('src="/src/main.js"')||html.includes('href="/src/style.css"'))throw new Error('Standalone bundling failed');
writeFileSync('builds/farm_F1_v'+version+'.html',html);
