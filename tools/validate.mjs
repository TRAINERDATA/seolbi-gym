// 문제은행 검산:  node tools/validate.mjs
import {readFileSync as R} from "node:fs";
import {CALC} from "../src/calc.mjs";
const html=R(new URL("../index.html",import.meta.url),"utf8");
const data=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][0][1];
const {Q0,Q1,Q2,Q3,QN0,QN1,QN2,QN3,QCALC,QFIG,WHY,THEORY}=new Function(data+";return {Q0,Q1,Q2,Q3,QN0,QN1,QN2,QN3,QCALC,QFIG,WHY,THEORY}")();
const SN=["설비진단 및 계측","설비관리","기계일반 및 기계보전","공유압 및 자동화"];
const TH=Object.fromEntries(THEORY.map(t=>[t.k,t]));
const oldCalc=o=>o.every(x=>/^(약\s*)?[0-9]/.test(x));
const B=[0,1,2,3].flatMap(s=>[
  ...[Q0,Q1,Q2,Q3][s].map(([id,q,o,e,c])=>({id,s,q,o,e,c,why:WHY[id],d:oldCalc(o)?2:1,ty:oldCalc(o)?"계산":"개념",src:"기존"})),
  ...[QN0,QN1,QN2,QN3][s].map(([id,q,o,e,why,c,d])=>({id,s,q,o,e,c,why,d,ty:"개념",src:"신규"})),
  ...QCALC[s].map(([id,q,o,e,why,c,d])=>({id,s,q,o,e,c,why,d,ty:"계산",src:"신규"})),
  ...QFIG[s].map(([id,q,o,e,why,c,d,ty,fig])=>({id,s,q,o,e,c,why,d,ty:"도면",fig,src:"신규"}))]);
let bad=0;const fail=(...a)=>{bad++;console.log("  ✗",...a)};
const pct=(a,b)=>(a/b*100).toFixed(1)+"%";
console.log("■ 1. 문항 수");
[0,1,2,3].forEach(s=>{const q=B.filter(x=>x.s===s),t=ty=>q.filter(x=>x.ty===ty).length;console.log(`  ${s+1}과목 ${SN[s]}: ${q.length}문항 (개념 ${t("개념")}, 계산 ${t("계산")}, 도면 ${t("도면")} / 난이도 기본 ${q.filter(x=>x.d===1).length}, 보통 ${q.filter(x=>x.d===2).length}, 심화 ${q.filter(x=>x.d===3).length})`);if(q.length!==150)fail("150문항이 아님")});
console.log(`  합계 ${B.length}문항`);
console.log("■ 2. 형식 검사 (고유 id, 보기 4개 서로 다름, 오답 이유 3개, 단원·난이도·유형 태그, 도면 그림)");
const ids=new Set(),cross=[];for(const q of B){if(ids.has(q.id))fail("id 중복",q.id);ids.add(q.id);
  if(!Array.isArray(q.o)||q.o.length!==4||new Set(q.o.map(x=>x.replace(/\s/g,""))).size!==4)fail("보기 문제",q.id);
  if(!Array.isArray(q.why)||q.why.length!==3||q.why.some(x=>!x||x.length<4))fail("오답 이유 누락",q.id);
  if(!TH[q.c])fail("단원 키 없음",q.id,q.c);else if(TH[q.c].s!==q.s)cross.push(q.id);
  if(![1,2,3].includes(q.d))fail("난이도",q.id);if(!q.e||q.e.length<8)fail("해설 짧음",q.id);
  if(q.ty==="도면"){let svg="";try{svg=q.fig()}catch(e){fail("그림 오류",q.id,e.message)}if(!/^<svg[\s\S]*<\/svg>$/.test(svg)||/<image|href=|url\(/.test(svg))fail("인라인 SVG가 아님",q.id);if(/NaN|undefined/.test(svg))fail("그림 좌표 오류",q.id)}}
console.log(bad?`  문제 ${bad}건`:"  모두 통과");
if(cross.length)console.log(`  참고: 다른 과목의 이론 노트를 단원으로 참조하는 문항 ${cross.length}개 (${cross.join(", ")})`);
console.log("■ 3. 중복 검사 (문제 글이 같거나 글자 2-gram 유사도 0.75 이상이면서 정답이 같은 쌍)");
const norm=t=>t.replace(/[\s.,?·()'"→~]/g,""),grams=t=>{const n=norm(t),s=new Set();for(let i=0;i<n.length-1;i++)s.add(n.slice(i,i+2));return s};
const G=B.map(q=>grams(q.q));let dup=0;
for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){if(B[i].s!==B[j].s)continue;if(B[i].fig&&B[j].fig)continue;let n=0;for(const x of G[i])if(G[j].has(x))n++;const jac=n/(G[i].size+G[j].size-n);
  if(norm(B[i].q)===norm(B[j].q)||(jac>=.75&&norm(B[i].o[0])===norm(B[j].o[0]))){dup++;fail("중복 의심",B[i].id,B[j].id,"|",B[i].q,"|",B[j].q)}}
if(!dup)console.log("  중복 없음 (도면 문항끼리는 같은 문장이어도 그림이 달라 제외)");
console.log("■ 4. 단원별 분포 (출제기준 단원 = 이론 노트 단원)");
[0,1,2,3].forEach(s=>{const m={};B.filter(q=>q.s===s).forEach(q=>m[q.c]=(m[q.c]||0)+1);const v=Object.values(m),empty=THEORY.filter(t=>t.s===s&&!m[t.k]).map(t=>t.t);
  console.log(`  ${s+1}과목: 단원 ${v.length}개, 단원당 최소 ${Math.min(...v)} · 최대 ${Math.max(...v)} · 평균 ${(150/v.length).toFixed(1)}문항${empty.length?" · 문제 없는 단원: "+empty.join(", "):""}`);
  console.log("    "+Object.entries(m).map(([k,n])=>`${TH[k].t.split(/[ (:]/)[0]} ${n}`).join(", "))});
console.log("■ 5. 계산 문제 검산");
const P=["d","m","g","h"],cnt=[0,0,0,0];let cbad=0;const byId=Object.fromEntries(B.map(q=>[q.id,q]));
const fmt=(v,dec,unit,pre)=>pre+Number(v.toFixed(dec)).toLocaleString("en-US",{minimumFractionDigits:dec,maximumFractionDigits:dec})+unit;
for(const c of CALC){const id=P[c.s]+"c"+String(++cnt[c.s]).padStart(2,"0"),q=byId[id],v=Function("return "+c.expr)(),a=fmt(v,c.dec,c.unit,c.pre);
  if(!q||q.o[0]!==a){cbad++;fail("정답이 계산식과 다름",id,q?.o[0],a)}
  if(!q.e.replace(/,/g,"").includes(a.replace(/^약 /,"").replace(/,/g,""))){cbad++;fail("해설의 손계산 결과와 다름",id,a)}
  for(const [x] of c.wrong){const w=Function("return "+x)();if(Math.abs(w-v)<Math.abs(v)*.02+1e-9){cbad++;fail("오답이 정답과 2% 이내로 가까움",id,w,v)}}}
console.log(`  새 계산 문제 ${CALC.length}문항: 정답을 계산식으로 다시 계산해 보기와 대조, 해설에 적힌 손계산 결과와도 대조 → 불일치 ${cbad}건`);
console.log("■ 6. 정답 번호 분포");
const num=x=>parseFloat(String(x).replace(/^약\s*/,"").replace(/,/g,"").replace(/[^0-9.\-]/g,""));
const isNum=q=>q.o.every(x=>/^[0-9][0-9.,]*/.test(x.replace(/^약\s*/,""))&&!isNaN(num(x)));
const pos=[0,0,0,0];const numQ=B.filter(isNum);numQ.forEach(q=>{const sorted=[0,1,2,3].sort((a,b)=>num(q.o[a])-num(q.o[b]));pos[sorted.indexOf(0)]++});
console.log(`  숫자 보기 문항 ${numQ.length}개는 화면에서 오름차순으로 고정 배치: 정답이 1번 ${pos[0]} (${pct(pos[0],numQ.length)}), 2번 ${pos[1]} (${pct(pos[1],numQ.length)}), 3번 ${pos[2]} (${pct(pos[2],numQ.length)}), 4번 ${pos[3]} (${pct(pos[3],numQ.length)})`);
if(Math.max(...pos)/numQ.length>.35||Math.min(...pos)/numQ.length<.15)fail("숫자 보기 정답 위치가 한쪽으로 쏠림");
console.log(`  나머지 ${B.length-numQ.length}문항은 풀 때마다 보기를 무작위로 섞으므로 정답 번호가 고정되지 않음 (기대 분포 25%씩)`);
console.log("■ 7. 보기 길이로 정답이 드러나는지");
const rep=(label,qs)=>{let lo=0,sh=0,ratio=0;qs.forEach(q=>{const l=q.o.map(x=>x.length),a=l[0],r=l.slice(1);if(a>Math.max(...r))lo++;if(a<Math.min(...r))sh++;ratio+=a/(r.reduce((x,y)=>x+y,0)/3)});
  console.log(`  ${label} ${qs.length}문항: 정답이 혼자 가장 긴 문항 ${lo} (${pct(lo,qs.length)}), 혼자 가장 짧은 문항 ${sh} (${pct(sh,qs.length)}), 정답 길이 ÷ 오답 평균 길이 = ${(ratio/qs.length).toFixed(2)}`);return lo/qs.length};
const txt=B.filter(q=>!isNum(q));rep("전체(글 보기)",txt);rep("기존 200 중 글 보기",txt.filter(q=>q.src==="기존"));const r2=rep("신규 중 글 보기",txt.filter(q=>q.src==="신규"));
console.log("  기준: 무작위라면 '혼자 가장 긴 문항'은 25% 안팎. 40%를 넘으면 길이만 보고 찍기가 통한다고 봄");
const worst=txt.filter(q=>q.o[0].length>=1.8*Math.max(...q.o.slice(1).map(x=>x.length))&&q.o[0].length>=14);
console.log(`  정답이 가장 긴 오답보다 1.8배 이상 긴 문항: ${worst.length}개${worst.length?" → "+worst.map(q=>q.id).join(", "):""}`);
console.log(bad?`\n결과: 문제 ${bad}건`:"\n결과: 모든 검사 통과");process.exit(bad?1:0);
