import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=path.dirname(fileURLToPath(import.meta.url));
const games=JSON.parse(fs.readFileSync(new URL('../games.json',import.meta.url),'utf8'));
const wide=new Set(['are-you-a-robot','Frontiers-Play','Garrys-Night-Shift-Electrician','snake-circuit','paddle-duel','city-gozira-run','not-fair','chroma-rivals','heat-engine','motorcycle-machina-tron']);
const responsive=new Set(['are-you-a-robot','Frontiers-Play','Garrys-Night-Shift-Electrician']);
const base=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
for(const game of games.filter(g=>wide.has(g.repo))){
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'lakehouse-wide-'));
  try{
    execFileSync('git',['clone','--depth','1','https://github.com/WolfeusMishra/'+game.repo+'.git',tmp],{stdio:'inherit'});
    const src=responsive.has(game.repo)?tmp:path.join(tmp,'landscape');
    if(!fs.existsSync(path.join(src,'index.html')))throw new Error('Missing wide game: '+game.repo);
    const dest=path.join(root,'game');
    fs.rmSync(dest,{recursive:true,force:true});
    fs.cpSync(src,dest,{recursive:true,filter:p=>!path.relative(src,p).split(path.sep).some(s=>['.git','.github','node_modules'].includes(s))});
    const pkg=structuredClone(base);
    pkg.productName=game.title;
    pkg.build.appId='org.wolfeuslakehouse.'+game.flavor;
    pkg.build.artifactName=game.slug+'-windows.exe';
    fs.writeFileSync(path.join(root,'package.json'),JSON.stringify(pkg,null,2));
    execFileSync('cmd.exe',['/d','/s','/c','npx electron-builder --win portable --x64 --publish never'],{cwd:root,stdio:'inherit',env:{...process.env,CSC_IDENTITY_AUTO_DISCOVERY:'false'}});
    console.log('Built '+game.title);
  }finally{fs.rmSync(tmp,{recursive:true,force:true})}
}
