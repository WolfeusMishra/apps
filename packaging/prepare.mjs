import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
const games=JSON.parse(fs.readFileSync(new URL('./games.json',import.meta.url),'utf8'));
const root=path.dirname(new URL(import.meta.url).pathname);
for(const game of games){
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'lakehouse-game-'));
  try{
    execFileSync('git',['clone','--depth','1','https://github.com/WolfeusMishra/'+game.repo+'.git',tmp],{stdio:'inherit'});
    const dest=path.join(root,'android','app','src',game.flavor,'assets');
    fs.rmSync(dest,{recursive:true,force:true});
    fs.cpSync(tmp,dest,{recursive:true,filter:p=>!p.split(path.sep).some(s=>['.git','.github','node_modules'].includes(s))});
    if(!fs.existsSync(path.join(dest,'index.html')))throw new Error('Missing index.html: '+game.repo);
    console.log('Prepared '+game.repo);
  }finally{fs.rmSync(tmp,{recursive:true,force:true})}
}
