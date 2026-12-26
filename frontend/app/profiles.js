function encodeTeam(p){
 const bytes=[];
 function put(n){if(!Number.isSafeInteger(n)||n<0)throw Error('数值超出配置码范围');while(n>=128){bytes.push(n%128+128);n=Math.floor(n/128)}bytes.push(n)}
 function number(n){
  const k=Math.round(n*1e6);
  if(Number.isSafeInteger(k+1)&&k/1e6===n)put(k+1);
  else {put(0);bytes.push(...floatBytes(n))}
 }
 put(p.ms);
 const values=[...teamFields.map(g=>p.prices[g]===npc[g]?0:p.prices[g]),p.maxArea,p.maxHops,p.minBP,p.tax,3-p.skill.level,10-p.skill.tank,10-p.skill.hunt,+!p.skill.sky,p.skill.delay,p.skill.boostMS,p.skill.realCD,p.skill.flatMS||0,p.skill.spread||0];
 const flags=values.reduce((v,x,i)=>v+(x?2**i:0),p.d<2?524288:0);
 const settings=(p.d<2?p.d:p.d-2)+8*(['all','pure','mix'].indexOf(p.kind)+4*(+p.relax+2*(p.tol*2)));
 put(settings===386?0:settings+1);
 put(p.exclude);put(flags);
 values.forEach((v,i)=>{if(v){if(Number.isSafeInteger(v)&&v<1e12)put(2*v+1);else {put(0);number(v)}}});
 if(!p.legacy37)put(CH48.flags(p.skill));
 for(const id of p.avoid)bytes.push(...Duo.ids.get(id).key.split('').map(c=>c.charCodeAt(0)));
 const crc=crc16(bytes);bytes.push(crc>>8,crc&255);
 return (p.legacy37?'P1-':'P2-')+btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
function decodeTeam(text){
 function check(x){if(!x)throw Error('无效配置码')}
 check(/^P[12]-[\w-]{8,3000}$/.test(text));
 const bytes=Uint8Array.from(atob(text.slice(3).replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
 const end=bytes.length-2;check(crc16(bytes.slice(0,end))===bytes[end]*256+bytes[end+1]);
 let pos=0;
 function get(){let n=0,m=1;for(;;){check(pos<end&&m<=2**49);const v=bytes[pos++];n+=(v&127)*m;if(v<128){check(Number.isSafeInteger(n));return n}m*=128}}
 function number(){const k=get();if(k)return (k-1)/1e6;check(pos+8<=end);const n=new DataView(bytes.buffer).getFloat64(pos,true);pos+=8;return n}
 const ms=get(),s=get()||387,code=s-1,kind=['all','pure','mix'][Math.floor(code/8)%4],relax=!!(code&32),tol=Math.floor(code/64)/2,exclude=get(),flags=get();
 const d=(flags&524288?0:2)+code%8;
 check(ms>0&&ms<=9999999999&&d<=8&&kind&&tol<=15&&exclude<64&&flags<1048576);
 const values=Array.from({length:19},(_,i)=>{if(!(flags&(1<<i)))return 0;const v=get();return v?(v-1)/2:number()});
 check(values.every(n=>Number.isFinite(n)&&n>=0&&n<=1e12));
 const [maxArea,maxHops,minBP,tax]=values.slice(6);
 check(minBP<=100&&tax<=100);
 const prices=Object.fromEntries(teamFields.map((g,i)=>[g,Math.max(npc[g],values[i])]));
 const ext=text.startsWith('P2-')?CH48.unpack(get()):{strict37:false}; const avoid=[];
 while(pos<end){check(pos+6<=end);const k=String.fromCharCode(...bytes.slice(pos,pos+6));pos+=6;check(Duo.codes.has(k));avoid.push(Duo.codes.get(k).id)}
 const skill={...ext,level:3-values[10],tank:10-values[11],hunt:10-values[12],sky:!values[13],delay:values[14],boostMS:values[15],realCD:values[16],flatMS:values[17],spread:values[18]};
 check(validSkill(skill,ms));
 const p={legacy37:text.startsWith('P1-'),ms,d,kind,relax,tol,exclude,maxArea,maxHops,minBP,tax,prices,avoid,skill};
 check(encodeTeam(p)===text);return p;
}
function mineProfile(prices){
 return {ms:speed(),skill:skillInput(),prices,d:hopCost(),kind:$('kind').value,relax:$('relax').checked,tol:+$('tradeoff').value,
 exclude:teamFields.reduce((v,g,i)=>v+($('no'+g).checked?2**i:0),0),maxArea:+$('maxArea').value,maxHops:+$('maxHops').value,minBP:+$('minBP').value,tax:gems.some(g=>!$('no'+g).checked&&$('p'+g).value.trim())?selectedTax():0,avoid:Duo.active.ids};
}
function optionsFor(p,avoid){
 const busy=[...new Set(avoid)];
 return catalogue.filter(r=>r.zone==='MF'&&CH48.allowed(r,p.skill)&&Object.keys(r.amounts).every(g=>!(p.exclude&(1<<teamFields.indexOf(g))))&&
 (p.kind==='all'||(p.kind==='mix')===!!r.isMixed)&&(!p.maxArea||area(r)<=p.maxArea)&&(!p.maxHops||r.hops<=p.maxHops)&&
 100*bpCount(r)>=p.minBP*r.count&&busy.every(id=>!Duo.conflict(id,r.id))).map(r=>evaluateMF(r,p.ms,p.prices,p.d,p.skill));
}
// Exact assignment over the published routes. Never materialize a Cartesian product.
