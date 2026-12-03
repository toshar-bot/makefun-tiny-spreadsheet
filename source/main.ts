// Tiny spreadsheet: make.fun formula subset (SPEC.md v1). /input/<id>/workbook.txt -> /output/<id>/values.txt
import fs from 'node:fs';
const{floor:fl,min:mn,max:mx}=Math;
const E={};for(const c of '#DIV/0! #VALUE! #REF! #NAME? #N/A #NUM! #CIRC!'.split(' '))E[c]={e:c};
const V=E['#VALUE!'],D0=E['#DIV/0!'],RF=E['#REF!'],NM=E['#NAME?'],NA=E['#N/A'],NU=E['#NUM!'],CI=E['#CIRC!'];
const e=v=>v!==null&&typeof v==='object'&&typeof v.e==='string';
const TR=/\s*(?:(\d+(?:\.\d+)?)|("(?:[^"]|"")*")|(\$?[A-Z]\$?[1-9]\d{0,2}(?::\$?[A-Z]\$?[1-9]\d{0,2})?)(?![A-Za-z0-9_.(])|([A-Za-z_][A-Za-z0-9_.]*)|(<>|<=|>=|[-+*/^&=<>%(),]))/y;
function T(s){const o=[];let a=0;while(a<s.length){if(/^\s*$/.test(s.slice(a)))break;TR.lastIndex=a;const m=TR.exec(s);a=TR.lastIndex;
if(m[1])o.push([0,+m[1]]);else if(m[2])o.push([1,m[2].slice(1,-1).replaceAll('""','"')]);
else if(m[3])o.push([2,m[3].replaceAll('$','')]);else if(m[4])o.push([3,m[4].toUpperCase()]);else o.push([4,m[5]]);}return o;}
const co=s=>[s.charCodeAt(0)-64,+s.slice(1)];
// nodes: [0,v] lit, [1,c,r] ref, [2,c1,r1,c2,r2] range, [3,v] name, [4,op,a] sign, [5,a] pct, [6,op,a,b] bin, [7,n,args] call
function P(s){const ts=T(s);let i=0;const isO=v=>ts[i]&&ts[i][0]===4&&ts[i][1]===v;
const bin=(nx,ops)=>()=>{let a=nx();while(ts[i]&&ts[i][0]===4&&ops.includes(ts[i][1])){const op=ts[i++][1];a=[6,op,a,nx()];}return a;};
const prim=()=>{const t=ts[i++];
if(t[0]===0||t[0]===1)return[0,t[1]];
if(t[0]===2){const[p,q]=t[1].split(':');const A=co(p);if(q===undefined)return[1,A[0],A[1]];const B=co(q);
return[2,mn(A[0],B[0]),mn(A[1],B[1]),mx(A[0],B[0]),mx(A[1],B[1])];}
if(t[0]===3){if(isO('(')){i++;const as=[];if(!isO(')')){as.push(cmp());while(isO(',')){i++;as.push(cmp());}}i++;return[7,t[1],as];}
if(t[1]==='TRUE')return[0,true];if(t[1]==='FALSE')return[0,false];return[3,t[1]];}
const x=cmp();i++;return x;};
const un=()=>{if(isO('-')||isO('+')){const op=ts[i++][1];return[4,op,un()];}return prim();};
const pct=()=>{let a=un();while(isO('%')){i++;a=[5,a];}return a;};
const pow=bin(pct,['^']),mul=bin(pow,['*','/']),add=bin(mul,['+','-']),cat=bin(add,['&']),cmp=bin(cat,['=','<>','<','>','<=','>=']);
return cmp();}
function names(n,sn,rc){const k=n[0];if(k===1)sn.push(n);else if(k===2)rc.push(n);
else if(k===6){names(n[2],sn,rc);names(n[3],sn,rc);}else if(k===4)names(n[2],sn,rc);
else if(k===5)names(n[1],sn,rc);else if(k===7)for(const a of n[2])names(a,sn,rc);}
function dc(y,m,d){y-=m<=2?1:0;const era=fl(y/400),yoe=y-era*400;
const doy=fl((153*(m+(m>2?-3:9))+2)/5)+d-1;return era*146097+yoe*365+fl(yoe/4)-fl(yoe/100)+doy-719468;}
function cd(z){z+=719468;const era=fl(z/146097),doe=z-era*146097;
const yoe=fl((doe-fl(doe/1460)+fl(doe/36524)-fl(doe/146096))/365);
const doy=doe-(365*yoe+fl(yoe/4)-fl(yoe/100)),mp=fl((5*doy+2)/153),d=doy-fl((153*mp+2)/5)+1,m=mp+(mp<10?3:-9);
return[yoe+era*400+(m<=2?1:0),m,d];}
const EP=dc(1899,12,30);
const NR=/^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*(%?)\s*$/;
const K=s=>s[0]==="'"?s.slice(1):s==='TRUE'?true:s==='FALSE'?false:/^-?\d+(\.\d+)?$/.test(s)?+s:s;
function R(text){const M=new Map(),forms=[];
for(const ln of text.split('\n')){if(!ln)continue;const tb=ln.indexOf('\t');if(tb<0)continue;
const rf=ln.slice(0,tb),ct=ln.slice(tb+1),cell={c:rf.charCodeAt(0)-64,r:+rf.slice(1),q:rf,f:ct[0]==='='};
if(cell.f){try{cell.a=P(ct.slice(1));}catch{cell.a=[3,'?'];}forms.push(cell);}else cell.v=K(ct);
M.set(cell.r*32+cell.c,cell);}
const NF=forms.length,ix=new Map(forms.map((f,i)=>[f,i])),bit=forms.map((_,i)=>1n<<BigInt(i));
let D=forms.map(f=>{const sn=[],rc=[];names(f.a,sn,rc);let m=0n;
for(const s of sn){const g=M.get(s[2]*32+s[1]);if(g&&g.f)m|=bit[ix.get(g)];}
for(const q of rc)for(const g of forms)if(g.c>=q[1]&&g.c<=q[3]&&g.r>=q[2]&&g.r<=q[4])m|=bit[ix.get(g)];
return m;});
let D2=D.slice();
for(let k=0;k<NF;k++){let ch=false;
for(let i=0;i<NF;i++){let m=D2[i];for(let j=0;j<NF;j++)if(D[i]&bit[j])m|=D2[j];if(m!==D2[i]){D2[i]=m;ch=true;}}
if(!ch)break;}
const circ=new Set(forms.filter((f,i)=>(D2[i]&bit[i])!==0n));
const fi=x=>Number.isFinite(x)?x:NU;
const nN=v=>{if(typeof v==='number')return v;if(v===null)return 0;if(e(v))return v;
if(typeof v==='boolean')return v?1:0;const m=NR.exec(v);return m===null?V:m[2]?+m[1]/100:+m[1];};
const tT=v=>typeof v==='string'?v:v===null?'':e(v)?v:typeof v==='boolean'?(v?'TRUE':'FALSE'):v===0?'0':String(Number(v.toPrecision(15)));
const tB=v=>{if(typeof v==='boolean')return v;if(e(v))return v;if(v===null)return false;
if(typeof v==='number')return v!==0;const u=v.toUpperCase();return u==='TRUE'?true:u==='FALSE'?false:V;};
const rk=v=>typeof v==='number'?0:typeof v==='string'?1:2;
const od=(a,b)=>{if(a===null||b===null){if(a===null&&b===null)return 0;
if(a===null)a=typeof b==='number'?0:typeof b==='string'?'':false;else b=typeof a==='number'?0:typeof a==='string'?'':false;}
const ra=rk(a),rb=rk(b);if(ra!==rb)return ra<rb?-1:1;
if(ra===1){const x=a.toLowerCase(),y=b.toLowerCase();return x<y?-1:x>y?1:0;}
const x=+a,y=+b;return x<y?-1:x>y?1:0;};
const sT=(a,b)=>a!==null&&b!==null&&!e(a)&&!e(b)&&rk(a)===rk(b);
const lk=(v,list,t)=>{let f=-1;for(let k=0;k<list.length;k++){const x=list[k];if(!sT(x,v))continue;
const o=od(x,v);if(t===0){if(o===0)return k;}else if(t===1?o<=0:o>=0)f=k;else break;}return f;};
const rc2=x=>x[0]===2?x.slice(1):x[0]===1?[x[1],x[2],x[1],x[2]]:null;
const cs=q=>{const o=[];for(let r=q[1];r<=q[3];r++)for(let c=q[0];c<=q[2];c++)o.push(cv(c,r));return o;};
const ns=as=>{const o=[];for(const a of as){const q=rc2(a);
if(q)for(const v of cs(q)){if(e(v))return v;if(typeof v==='number')o.push(v);}
else{const v=nN(ev(a));if(e(v))return v;o.push(v);}}return o;};
const sm=xs=>{let s=0;for(const x of xs)s+=x;return s;};
const mm=(as,g)=>{const xs=ns(as);if(e(xs))return xs;let m=xs.length?xs[0]:0;
for(const x of xs)if(g?x>m:x<m)m=x;return m;};
const wh=v=>e(v)?v:Math.trunc(v);
const ck=(as,lo,hi)=>as.length>=lo&&as.length<=hi;
function sd(as,l){if(!ck(as,1,2))return V;const t=tT(ev(as[0]));if(e(t))return t;
const nn=as.length===2?wh(nN(ev(as[1]))):1;if(e(nn))return nn;if(nn<0)return V;
return l?t.slice(0,nn):nn===0?'':t.slice(-nn);}
function pt(as,k){if(!ck(as,1,1))return V;let x=nN(ev(as[0]));if(e(x))return x;x=fl(x);
return x<61||x>2958465?NU:cd(x+EP)[k];}
const F={
SUM:as=>{const xs=ns(as);return e(xs)?xs:fi(sm(xs));},
AVERAGE:as=>{const xs=ns(as);if(e(xs))return xs;return xs.length?fi(sm(xs)/xs.length):D0;},
MIN:as=>mm(as,0),MAX:as=>mm(as,1),
COUNT:as=>{let cnt=0;for(const a of as){const q=rc2(a);
if(q){for(const v of cs(q))if(typeof v==='number')cnt++;continue;}
const v=ev(a);if(typeof v==='number')cnt++;else if(typeof v==='boolean'||(typeof v==='string'&&!e(nN(v))))cnt++;}return cnt;},
IF:as=>{if(!ck(as,2,3))return V;const c=tB(ev(as[0]));if(e(c))return c;return c?ev(as[1]):as.length===3?ev(as[2]):false;},
VLOOKUP:as=>{if(!ck(as,3,4))return V;const v=ev(as[0]);if(e(v))return v;if(v===null)return NA;
const q=rc2(as[1]);if(!q)return V;const col=wh(nN(ev(as[2])));if(e(col))return col;
const ap=as.length===4?tB(ev(as[3])):true;if(e(ap))return ap;
if(col<1)return V;if(col>q[2]-q[0]+1)return RF;
const k=lk(v,cs([q[0],q[1],q[0],q[3]]),ap?1:0);return k<0?NA:cv(q[0]+col-1,q[1]+k);},
INDEX:as=>{if(!ck(as,2,3))return V;const q=rc2(as[0]);if(!q)return V;
let row=wh(nN(ev(as[1])));if(e(row))return row;let col=1;
if(as.length===3){col=wh(nN(ev(as[2])));if(e(col))return col;}
else if(q[1]===q[3]&&q[2]>q[0]){col=row;row=1;}
if(row<1||col<1)return V;if(row>q[3]-q[1]+1||col>q[2]-q[0]+1)return RF;
return cv(q[0]+col-1,q[1]+row-1);},
MATCH:as=>{if(!ck(as,2,3))return V;const v=ev(as[0]);if(e(v))return v;if(v===null)return NA;
const q=rc2(as[1]);if(!q)return V;let t=1;
if(as.length===3){t=wh(nN(ev(as[2])));if(e(t))return t;t=Math.sign(t);}
if(q[1]!==q[3]&&q[0]!==q[2])return NA;const k=lk(v,cs(q),t);return k<0?NA:k+1;},
CONCAT:as=>{let s='';for(const a of as){const q=rc2(a);
for(const v of q?cs(q):[ev(a)]){const t=tT(v);if(e(t))return t;s+=t;}}return s;},
LEFT:as=>sd(as,1),RIGHT:as=>sd(as,0),
LEN:as=>{if(!ck(as,1,1))return V;const t=tT(ev(as[0]));return e(t)?t:t.length;},
DATE:as=>{if(!ck(as,3,3))return V;const p=[];
for(const a of as){const x=wh(nN(ev(a)));if(e(x))return x;p.push(x);}
if(p[0]<1900||p[0]>9999)return NU;const ms=p[0]*12+p[1]-1,yy=fl(ms/12);
const s=dc(yy,ms-yy*12+1,1)+p[2]-1-EP;return s<61||s>2958465?NU:s;},
YEAR:as=>pt(as,0),MONTH:as=>pt(as,1),DAY:as=>pt(as,2)};
function bn(op,a,b){
if(op==='&'){const s=tT(a);if(e(s))return s;const t=tT(b);return e(t)?t:s+t;}
if('=<>'.includes(op[0])){if(e(a))return a;if(e(b))return b;const o=od(a,b);
return op==='='?o===0:op==='<>'?o!==0:op==='<'?o<0:op==='>'?o>0:op==='<='?o<=0:o>=0;}
const x=nN(a);if(e(x))return x;const y=nN(b);if(e(y))return y;
if(op==='+')return fi(x+y);if(op==='-')return fi(x-y);if(op==='*')return fi(x*y);
if(op==='/')return y===0?D0:fi(x/y);
if(x===0&&y===0)return NU;if(x===0&&y<0)return D0;
const p=Math.pow(x,y);return Number.isNaN(p)?NU:fi(p);}
function ev(x){switch(x[0]){
case 0:return x[1];case 1:return cv(x[1],x[2]);case 2:return V;case 3:return NM;
case 4:{const v=ev(x[2]);if(x[1]==='+')return v;const y=nN(v);return e(y)?y:y===0?0:-y;}
case 5:{const y=nN(ev(x[1]));return e(y)?y:y/100;}
case 7:return F[x[1]]?F[x[1]](x[2]):NM;
case 6:return bn(x[1],ev(x[2]),ev(x[3]));}}
function cv(c,r){const x=M.get(r*32+c);if(!x)return null;if(!x.f)return x.v;
if(circ.has(x))return CI;if(x.v===undefined){const v=ev(x.a);x.v=v===null?0:v;}return x.v;}
return forms.map(f=>[f.q,cv(f.c,f.r)]);}
const fm=v=>e(v)?v.e:typeof v==='boolean'?(v?'TRUE':'FALSE'):typeof v==='string'?JSON.stringify(v):v===null?'0':String(v);
const I=process.env.MAKEFUN_INPUT_DIR??'/input',O=process.env.MAKEFUN_OUTPUT_DIR??'/output';
for(const id of fs.readdirSync(I).sort()){
const rows=R(fs.readFileSync(I+'/'+id+'/workbook.txt','utf8'));
fs.mkdirSync(O+'/'+id,{recursive:true});
fs.writeFileSync(O+'/'+id+'/values.txt',rows.map(([r,v])=>r+'\t'+fm(v)+'\n').join(''));}
