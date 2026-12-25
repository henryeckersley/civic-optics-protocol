// One-off: writes us-map.json (SVG paths for the 50 states and DC) from us-atlas (U.S. Census Bureau boundaries).
// In an empty folder: npm i us-atlas topojson-client && node <this file> <output>
import {createRequire} from 'node:module';import {writeFile} from 'node:fs/promises';import {pathToFileURL} from 'node:url';
const req=createRequire(process.cwd()+'/x.js'),{feature}=await import(pathToFileURL(req.resolve('topojson-client')).href),us=req('us-atlas/states-albers-10m.json');
const out={};
for(const f of feature(us,us.objects.states).features){
 const rings=(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).flat();let d='',best=0,c=[0,0];
 for(const r of rings){
  let last,pts=[];for(const p of r){const q=p.map(n=>Math.round(n*2)/2);if(!last||Math.hypot(q[0]-last[0],q[1]-last[1])>=1){pts.push(q);last=q}}
  let a=0,x=0,y=0;for(let i=0;i<r.length-1;i++){const k=r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1];a+=k;x+=(r[i][0]+r[i+1][0])*k;y+=(r[i][1]+r[i+1][1])*k}
  if(Math.abs(a)>best){best=Math.abs(a);c=[Math.round(x/(3*a)),Math.round(y/(3*a))]}
  if(Math.abs(a)>3&&pts.length>3)d+='M'+pts.map(p=>p.join(',')).join('L')+'Z';
 }
 out[f.properties.name]={d,c,area:Math.round(best/2)};
}
await writeFile(process.argv[2],JSON.stringify({width:975,height:610,states:out}));
