// One-off: writes map.json (SVG paths for Georgia's counties) from us-atlas (U.S. Census Bureau boundaries).
// npm i us-atlas topojson-client d3-geo && node scripts/build-map.mjs
import {createRequire} from 'node:module';import {writeFile} from 'node:fs/promises';import {pathToFileURL} from 'node:url';
const req=createRequire(process.cwd()+'/x.js'),load=n=>import(pathToFileURL(req.resolve(n)).href);
const {feature}=await load('topojson-client'),{geoConicConformal,geoPath}=await load('d3-geo'),us=req('us-atlas/counties-10m.json');
const all=feature(us,us.objects.counties),ga={type:'FeatureCollection',features:all.features.filter(f=>f.id.startsWith('13'))};
const W=520,H=600,p=geoConicConformal().parallels([31.4,34.3]).rotate([83.4,0]).fitExtent([[6,6],[W-6,H-6]],ga),path=geoPath(p).digits(1);
await writeFile(process.argv[2]||'map.json',JSON.stringify({width:W,height:H,counties:Object.fromEntries(ga.features.map(f=>[f.id,{d:path(f),c:path.centroid(f).map(n=>Math.round(n))}]))}));
console.log(ga.features.length);
