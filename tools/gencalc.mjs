// 계산 문제 원본(src/calc.mjs)을 계산해 문항 데이터(src/qcalc.js)로 만든다.
import {CALC} from '../src/calc.mjs';
import fs from 'fs';
const P=["d","m","g","h"];
const fmt=(v,dec,unit,pre)=>pre+Number(v.toFixed(dec)).toLocaleString('en-US',{minimumFractionDigits:dec,maximumFractionDigits:dec})+unit;
const cnt=[0,0,0,0],out=[[],[],[],[]];let bad=0;
// 숫자 보기는 화면에서 오름차순으로 놓이므로, 정답이 크기순 1~4번째에 고르게 오도록 오답 하나를 바꾼다.
// 정답이 2번째면 더 작은 오답을 큰 값으로, 3번째면 더 큰 오답을 작은 값으로 바꿔 정답을 맨 끝으로 보낸다.
const rank=[0,0,0,0],target=Math.ceil(CALC.length/4),UP=[2,10,4,5],DN=[2,10,4,5];let tw=0;
const bounded=c=>c.unit==="%"||(c.unit===""&&c.dec>=2);
function balance(c,i){const v=eval(c.expr),ws=c.wrong.map(([x,r])=>[x,r,eval(x)]),below=ws.filter(w=>w[2]<v),above=ws.filter(w=>w[2]>v),r=below.length;
  const dist=(val,skip)=>{const f=fmt(val,c.dec,c.unit,c.pre);return f!==fmt(v,c.dec,c.unit,c.pre)&&ws.every(w=>w===skip||fmt(w[2],c.dec,c.unit,c.pre)!==f)&&Math.abs(val-v)>Math.abs(v)*.05};
  if(r===1&&rank[0]<target&&rank[1]>=rank[0]){for(const k of [UP[i%4],...UP]){const nv=v*k;if(bounded(c)&&nv>(c.unit==="%"?100:1))continue;if(!dist(nv,below[0]))continue;
      const j=ws.indexOf(below[0]);c.wrong[j]=[`(${c.expr})*${k}`,`정답의 ${k}배로, 계수나 자릿수를 잘못 잡은 값이다`];tw++;return 0}}
  if(r===2&&rank[3]<target&&rank[2]>=rank[3]){for(const k of [DN[i%4],...DN]){const nv=v/k;if(!dist(nv,above[0])||+nv.toFixed(c.dec)===0)continue;
      const j=ws.indexOf(above[0]);c.wrong[j]=[`(${c.expr})/${k}`,`정답의 1/${k}로, 계수나 자릿수를 잘못 잡은 값이다`];tw++;return 3}}
  return r}
CALC.forEach((c,i)=>{rank[balance(c,i)]++});
for(const c of CALC){
  const ans=eval(c.expr),a=fmt(ans,c.dec,c.unit,c.pre);
  if(!c.pre&&Math.abs(+ans.toFixed(c.dec)-ans)>Math.abs(ans)*.005){console.log('반올림 오차가 큰데 "약" 표시 없음:',c.q,ans);bad++}
  const ws=c.wrong.map(([x,r])=>[fmt(eval(x),c.dec,c.unit,c.pre),r]);
  const all=[a,...ws.map(w=>w[0])];
  if(new Set(all).size!==4){console.log('중복 보기:',c.q,all);bad++}
  if(!c.e.replace(/,/g,'').includes(a.replace(/^약 /,'').replace(/,/g,''))){console.log('해설에 정답 없음:',c.q,a);bad++}
  const id=P[c.s]+"c"+String(++cnt[c.s]).padStart(2,"0");
  out[c.s].push([id,c.q,all,c.e,ws.map(w=>w[1]),c.c,c.d,"계산"]);
}
fs.writeFileSync(new URL('../src/qcalc.js',import.meta.url),"// 자동 생성: tools/gencalc.mjs (직접 고치지 말 것)\nconst QCALC="+JSON.stringify(out).replace(/\],\[/g,"],\n[")+";\n");
console.log('계산 문항',cnt.join(' / '),'문제점',bad,'| 정답 크기 순위 분포',rank.join(' / '),'| 균형 맞추려 바꾼 오답',tw);
