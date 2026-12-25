// Runs inside the page being checked, from the bookmarklet. Must stay self-contained: its source is copied into a link.
// It measures text the visitor can see, then hands the page to the Civic Optics tab. Nothing is sent to a server.
export function capture(tool){
 const seen=new Map(),small=new Map(),num=s=>(s.match(/[\d.]+/g)||[]).map(Number);
 const over=(a,b)=>{const k=a[3]??1;return [0,1,2].map(i=>a[i]*k+b[i]*(1-k))};
 const lum=c=>{const [r,g,b]=c.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};
 const hex=c=>'#'+c.slice(0,3).map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
 const back=e=>{const stack=[];for(let p=e;p;p=p.parentElement){const s=getComputedStyle(p);if(s.backgroundImage!=='none'||s.filter!=='none'||+s.opacity<1)return null;if(!/^rgba?\(/.test(s.backgroundColor))return null;const c=num(s.backgroundColor);if((c[3]??1)>0){stack.push(c);if((c[3]??1)===1)break}}
  return stack.reverse().reduce((b,c)=>over(c,b),[255,255,255])};
 // Text drawn over a picture in another layer cannot be measured this way, so leave it out.
 const covered=(e,r)=>{const x=r.left+r.width/2,y=r.top+r.height/2;if(x<0||y<0||x>innerWidth||y>innerHeight)return false;const under=document.elementsFromPoint(x,y),i=under.indexOf(e);return i<0||under.slice(i+1).some(n=>!n.contains(e)&&(/^(?:IMG|VIDEO|CANVAS|PICTURE)$/.test(n.tagName)||getComputedStyle(n).backgroundImage!=='none'))};
 const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n,count=0;
 while((n=walk.nextNode())&&count++<6000){
  const text=n.nodeValue.trim();if(text.length<2)continue;const e=n.parentElement;if(!e||/^(?:SCRIPT|STYLE|NOSCRIPT|OPTION)$/.test(e.tagName)||e.closest('[aria-hidden="true"],:disabled'))continue;
  const range=document.createRange();range.selectNodeContents(n);const r=range.getBoundingClientRect(),s=getComputedStyle(e);
  if(r.width<2||r.height<2||r.right<0||s.visibility!=='visible'||s.clip!=='auto'&&s.position==='absolute'||e.checkVisibility&&!e.checkVisibility({opacityProperty:true}))continue;
  const px=parseFloat(s.fontSize);if(px<12){const k=Math.round(px*10)/10;if(!small.has(k))small.set(k,{text:text.slice(0,120),size:k})}
  if(!/^rgba?\(/.test(s.color)||s.textShadow!=='none'||covered(e,r))continue;const bg=back(e);if(!bg)continue;
  const fg=over(num(s.color),bg),a=lum(fg),b=lum(bg),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05),need=px>=24||px>=18.66&&+s.fontWeight>=700?3:4.5;
  if(ratio<need){const k=hex(fg)+hex(bg)+need,v=seen.get(k);if(v)v.count++;else seen.set(k,{text:text.slice(0,120),fg:hex(fg),bg:hex(bg),ratio:Math.floor(ratio*100)/100,need,count:1})}
 }
 const data={type:'civic-optics-page',url:location.href,html:'<!doctype html>'+document.documentElement.outerHTML,rendered:{contrast:[...seen.values()].sort((a,b)=>b.count-a.count).slice(0,25),small:[...small.values()].slice(0,10)}};
 const tab=window.open(tool+'#capture','civic-optics');
 if(!tab){alert('Allow pop-ups for this site, then click the bookmarklet again.');return}
 const origin=new URL(tool).origin,stop=setTimeout(()=>removeEventListener('message',send),60000);
 function send(e){if(e.origin===origin&&e.source===tab&&e.data==='civic-optics-ready'){tab.postMessage(data,origin);clearTimeout(stop);removeEventListener('message',send)}}
 addEventListener('message',send);
}
export const bookmarklet=tool=>'javascript:'+encodeURIComponent(`(${capture})(${JSON.stringify(tool)})`);
