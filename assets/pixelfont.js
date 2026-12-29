// The pixel lettering from Cappy Lava Rescue and Circuit Connect, plus a small matching
// alphabet with lowercase for sentences. Both are turned into real fonts when the page opens,
// so the text stays sharp at any size and needs no extra downloads.
(()=>{
const big={'0':'111,101,101,101,111','1':'010,110,010,010,111','2':'111,001,111,100,111','3':'111,001,111,001,111','4':'101,101,111,001,001','5':'111,100,111,001,111','6':'111,100,111,101,111','7':'111,001,010,010,010','8':'111,101,111,101,111','9':'111,101,111,001,111',
A:'010,101,111,101,101',B:'110,101,110,101,110',C:'011,100,100,100,011',D:'110,101,101,101,110',E:'111,100,110,100,111',F:'111,100,110,100,100',G:'011,100,101,101,011',H:'101,101,111,101,101',I:'111,010,010,010,111',J:'001,001,001,101,010',K:'101,101,110,101,101',L:'100,100,100,100,111',M:'10001,11011,10101,10001,10001',N:'1001,1101,1011,1001,1001',O:'010,101,101,101,010',P:'110,101,110,100,100',Q:'0110,1001,1001,1010,0101',R:'110,101,110,101,101',S:'011,100,010,001,110',T:'111,010,010,010,010',U:'101,101,101,101,111',V:'101,101,101,101,010',W:'10001,10001,10101,11011,10001',X:'101,101,010,101,101',Y:'101,101,010,010,010',Z:'111,001,010,100,111',
'.':'0,0,0,0,1',',':'00,00,00,01,10',':':'0,1,0,1,0','!':'1,1,1,0,1','?':'111,001,010,000,010','-':'000,000,111,000,000','+':'000,010,111,010,000',"'":'1,1,0,0,0','/':'001,001,010,100,100'};
// width, first row, then one base-32 digit for each row
const small={A:'406999f999',B:'40e99e99e',C:'406988896',D:'40e99999e',E:'40f88e88f',F:'40f88e888',G:'40698b996',H:'40999f999',I:'307222227',J:'401111996',K:'4099aca99',L:'40888888f',M:'50hrllhhh',N:'409ddbb99',O:'406999996',P:'40e99e888',Q:'4069999a5',R:'40e99ea99',S:'40788611e',T:'50v444444',U:'409999996',V:'50hhhhaa4',W:'50hhhllla',X:'50hha4ahh',Y:'50hha4444',Z:'40f12488f',
a:'4261797',b:'4088e999e',c:'4269896',d:'401179997',e:'4269f87',f:'303474444',g:'427999716',h:'4088e9999',i:'101011111',j:'20101111112',k:'40889aca9',l:'202222221',m:'52qllll',n:'42e9999',o:'4269996',p:'42e999e88',q:'427999711',r:'3256444',s:'427861e',t:'304474443',u:'4299997',v:'52hhha4',w:'52hhlla',x:'4299699',y:'429999716',z:'42f168f',
'0':'406999996','1':'302622227','2':'40691248f','3':'406916196','4':'401359f11','5':'40f8e1196','6':'40688e996','7':'40f112244','8':'406996996','9':'406997116',
'.':'161',',':'2612','!':'101111101','?':'406912202',"'":'1011',':':'131001','-':'337','+':'32272','/':'301122244','(':'201222221',')':'202111112','\u2212':'337','\u00d7':'33525','\u03a9':'50ehhhaar'};
small.A='4069'+'9f999';
const rowsBig=s=>({top:0,rows:s.split(',').map(r=>[...r].map(Number))});
const rowsSmall=s=>{const w=+s[0];return{top:+s[1],rows:[...s.slice(2)].map(c=>{const v=parseInt(c,32);return Array.from({length:w},(_,i)=>v>>(w-1-i)&1)})}};
function ttf(name,glyphs,cap,asc,desc,space){
 const P=100,out=[{rects:[],adv:400},{rects:[],adv:space*P}],map=[[32,1],[160,1]];
 for(const[chars,g]of glyphs){const H=g.rows.length,W=g.rows[0].length,rects=[],on=(x,y)=>g.rows[y]?.[x],Y=y=>(cap-g.top-y)*P;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(on(x,y)){
   if(!on(x-1,y)){let e=x;while(on(e,y))e++;rects.push([x*P,Y(y+1),e*P,Y(y)])}
   if(!on(x,y-1)&&on(x,y+1)){let e=y;while(on(x,e))e++;rects.push([x*P,Y(e),(x+1)*P,Y(y)])}}
  for(const c of chars)map.push([c.codePointAt(0),out.length]);out.push({rects,adv:(W+1)*P})}
 map.sort((a,b)=>a[0]-b[0]);
 const buf=()=>{const b=[];return{b,u8:v=>b.push(v&255),u16(v){b.push(v>>8&255,v&255)},u32(v){b.push(v>>>24&255,v>>>16&255,v>>>8&255,v&255)}}};
 const glyf=buf(),loca=buf(),hmtx=buf();let maxPts=0,maxC=0,xMax=0;
 for(const{rects,adv}of out){loca.u32(glyf.b.length);hmtx.u16(adv);hmtx.u16(rects.length?Math.min(...rects.map(r=>r[0])):0);if(!rects.length)continue;
  const n=rects.length,x1=Math.max(...rects.map(r=>r[2]));maxPts=Math.max(maxPts,n*4);maxC=Math.max(maxC,n);xMax=Math.max(xMax,x1);
  glyf.u16(n);glyf.u16(Math.min(...rects.map(r=>r[0])));glyf.u16(Math.min(...rects.map(r=>r[1])));glyf.u16(x1);glyf.u16(Math.max(...rects.map(r=>r[3])));
  rects.forEach((_,i)=>glyf.u16(i*4+3));glyf.u16(0);for(let i=0;i<n*4;i++)glyf.u8(1);
  const pts=rects.flatMap(([a,b,c,d])=>[[a,b],[a,d],[c,d],[c,b]]);for(const k of[0,1]){let p=0;for(const q of pts){glyf.u16(q[k]-p);p=q[k]}}
  while(glyf.b.length%4)glyf.u8(0)}
 loca.u32(glyf.b.length);
 const cmap=buf(),seg=[...map.map(([c,g])=>[c,g-c]),[65535,1]],sc=seg.length,pw=2**Math.floor(Math.log2(sc));
 cmap.u16(0);cmap.u16(1);cmap.u16(3);cmap.u16(1);cmap.u32(12);cmap.u16(4);cmap.u16(16+sc*8);cmap.u16(0);cmap.u16(sc*2);cmap.u16(pw*2);cmap.u16(Math.log2(pw));cmap.u16((sc-pw)*2);
 for(const s of seg)cmap.u16(s[0]);cmap.u16(0);for(const s of seg)cmap.u16(s[0]);for(const s of seg)cmap.u16(s[1]);for(const s of seg)cmap.u16(0);
 const head=buf();head.u32(0x10000);head.u32(0x10000);head.u32(0);head.u32(0x5F0F3CF5);head.u16(3);head.u16(1000);for(let i=0;i<4;i++)head.u32(0);head.u16(0);head.u16(-desc);head.u16(xMax);head.u16(asc);head.u16(0);head.u16(8);head.u16(2);head.u16(1);head.u16(0);
 const hhea=buf();hhea.u32(0x10000);hhea.u16(asc);hhea.u16(-desc);hhea.u16(0);hhea.u16(600);hhea.u16(0);hhea.u16(0);hhea.u16(xMax);hhea.u16(1);for(let i=0;i<7;i++)hhea.u16(0);hhea.u16(out.length);
 const maxp=buf();maxp.u32(0x10000);maxp.u16(out.length);maxp.u16(maxPts);maxp.u16(maxC);for(const v of[0,0,2,0,0,0,0,0,0,0,0])maxp.u16(v);
 const nm=buf(),recs=[[1,name],[2,'Regular'],[3,name],[4,name],[6,name]];nm.u16(0);nm.u16(recs.length);nm.u16(6+recs.length*12);let off=0;for(const[id,s]of recs){nm.u16(3);nm.u16(1);nm.u16(0x409);nm.u16(id);nm.u16(s.length*2);nm.u16(off);off+=s.length*2}for(const[,s]of recs)for(const c of s)nm.u16(c.charCodeAt(0));
 const post=buf();post.u32(0x30000);for(let i=0;i<7;i++)post.u32(0);
 const os=buf();os.u16(4);os.u16(500);os.u16(400);os.u16(5);for(let i=0;i<11;i++)os.u16(0);for(let i=0;i<10;i++)os.u8(0);for(let i=0;i<4;i++)os.u32(i?0:1);for(const c of'CIRQ')os.u8(c.charCodeAt(0));os.u16(64);os.u16(32);os.u16(map.at(-1)[0]);os.u16(asc);os.u16(-desc);os.u16(0);os.u16(asc);os.u16(desc);os.u32(1);os.u32(0);os.u16(500);os.u16(cap*P);os.u16(0);os.u16(32);os.u16(0);
 const T=Object.entries({'OS/2':os,cmap,glyf,head,hhea,hmtx,loca,maxp,name:nm,post}),f=buf();f.u32(0x10000);f.u16(T.length);f.u16(128);f.u16(3);f.u16(T.length*16-128);
 let at=12+T.length*16;for(const[k,{b}]of T){const len=b.length;while(b.length%4)b.push(0);let sum=0;for(let i=0;i<b.length;i+=4)sum=(sum+((b[i]<<24|b[i+1]<<16|b[i+2]<<8|b[i+3])>>>0))>>>0;for(const c of k)f.u8(c.charCodeAt(0));f.u32(sum);f.u32(at);f.u32(len);at+=b.length}
 for(const[,{b}]of T)for(const v of b)f.b.push(v);
 return new Uint8Array(f.b).buffer}
const alias={"'":"'\u2019",'-':'-\u2212'};
const B=Object.entries(big).map(([k,v])=>[/[A-Z]/.test(k)?k+k.toLowerCase():alias[k]||k,rowsBig(v)]);
const S=Object.entries(small).map(([k,v])=>[k==="'"?alias[k]:k,rowsSmall(v)]);
for(const[n,b]of[['Cirq Pixel',ttf('CirqPixel',B,5,750,250,3)],['Cirq Text',ttf('CirqText',S,7,800,200,3)]]){const f=new FontFace(n,b);document.fonts.add(f);f.load().catch(e=>console.error('Pixel font failed:',e))}
})();
