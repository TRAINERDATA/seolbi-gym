{
// ── 기본 데이터
const SUBJ=[{n:"설비진단 및 계측",k:"진단·계측"},{n:"설비관리",k:"설비관리"},{n:"기계일반 및 기계보전",k:"기계보전"},{n:"공유압 및 자동화",k:"공유압"}];
const SPLITS=["진단·계측 DAY","설비관리 DAY","기계보전 DAY","공유압 DAY","MIX DAY"];
const LEVELS=[[0,"보전 견습생"],[150,"설비 막내"],[400,"일상 점검원"],[800,"급유 담당"],[1300,"정비 기능공"],[2000,"보전 반장"],[2900,"진단 엔지니어"],[4000,"보전 팀장"],[5400,"설비 마스터"],[7000,"설비보전기사"]];
const EXAMS=[["2027-02-12","2027년 1회"],["2027-05-07","2027년 2회"],["2027-08-13","2027년 3회"]];
const oldCalc=o=>o.every(x=>/^(약\s*)?[0-9]/.test(x));
const BANK=[0,1,2,3].flatMap(s=>[
  ...[Q0,Q1,Q2,Q3][s].map(([id,q,o,e,c])=>{const calc=oldCalc(o);return {id,s,q,o,e,c,why:WHY[id]||null,d:calc?2:1,ty:calc?"계산":"개념"}}),
  ...[QN0,QN1,QN2,QN3][s].map(([id,q,o,e,why,c,d])=>({id,s,q,o,e,c,why,d,ty:"개념"})),
  ...QCALC[s].map(([id,q,o,e,why,c,d])=>({id,s,q,o,e,c,why,d,ty:"계산"})),
  ...QFIG[s].map(([id,q,o,e,why,c,d,ty,fig])=>({id,s,q,o,e,c,why,d,ty:"도면",fig}))]);
const TYPES=["개념","계산","도면"],DIFFS=["","기본","보통","심화"];
const BY_ID=Object.fromEntries(BANK.map(q=>[q.id,q]));
const TH=Object.fromEntries(THEORY.map(t=>[t.k,t]));
const QS_OF={};BANK.forEach(q=>(QS_OF[q.c]=QS_OF[q.c]||[]).push(q.id));
const FORMULAS=THEORY.flatMap(t=>(t.f||[]).map(f=>({f,t:t.t,s:t.s,k:t.k})));
const isCalc=q=>q.ty==="계산";
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

// ── 용어 밑줄
const TERM_LIST=TERMS.map((t,i)=>({w:t[0],d:t[1],i})).sort((a,b)=>b.w.length-a.w.length);
const TERM_RE=new RegExp(TERM_LIST.map(t=>t.w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|"),"g");
const TERM_IDX=Object.fromEntries(TERM_LIST.map(t=>[t.w,t.i]));
const HANGUL=/[가-힣A-Za-z0-9]/;
function linkTerms(text,seen=new Set()){
  const s=esc(text);
  return s.replace(TERM_RE,(m,off)=>{if(off>0&&HANGUL.test(s[off-1]))return m;const i=TERM_IDX[m];if(seen.has(i))return m;seen.add(i);return `<button type="button" class="term" data-term="${i}">${m}</button>`})}
function termsIn(text){const out=[];const s=String(text);s.replace(TERM_RE,(m,off)=>{if(off>0&&HANGUL.test(s[off-1]))return m;const i=TERM_IDX[m];if(!out.includes(i))out.push(i);return m});return out}

// ── 저장: 계정(db) 우선, 안 되면 이 브라우저
const LS_KEY="seolbi-gym-v1";
const STEPS=[1,3,7,14,30];
const blank=()=>({v:2,stats:{},days:{},xp:0,routines:0,history:[],examDate:EXAMS[0][0],split:0,size:15,font:"m",updated:0});
let progress=blank(),dbRef=null,saveTimer=null,saveChain=Promise.resolve(),saveWhere="이 기기";
// v1 → v2: 기록은 그대로 두고, 마지막에 틀린 문제에 복습 일정(오늘)을 붙인다
function normalize(p){const b=blank();if(!p||typeof p!=="object"||Array.isArray(p))return b;
  const o={...b,...p,stats:{},days:{},history:Array.isArray(p.history)?p.history.filter(h=>h&&typeof h==="object").slice(-40):[]};
  const old=!(p.v>=2),td=dk(new Date());
  for(const [id,t] of Object.entries(p.stats&&typeof p.stats==="object"?p.stats:{})){if(!t||typeof t!=="object")continue;
    const r={c:+t.c||0,w:+t.w||0,last:t.last===0?0:t.last===1?1:null,at:+t.at||0,iv:+t.iv||0,due:typeof t.due==="string"?t.due:null};
    if(old&&r.last===0){r.iv=1;r.due=td}
    if(r.due&&!r.iv)r.iv=1;
    o.stats[id]=r}
  for(const [k,d] of Object.entries(p.days&&typeof p.days==="object"?p.days:{})){if(!d||typeof d!=="object"||!/^\d{4}-\d{2}-\d{2}$/.test(k))continue;
    o.days[k]={...d,n:+d.n||0,c:+d.c||0,xp:+d.xp||0,s:Array.isArray(d.s)&&d.s.length===4?d.s.map(x=>+x||0):[0,0,0,0]}}
  o.v=2;o.xp=Math.max(0,+o.xp||0);o.routines=Math.max(0,+o.routines||0);o.split=[0,1,2,3,4].includes(o.split)?o.split:0;o.size=[10,15,20].includes(o.size)?o.size:15;
  o.font=["s","m","l"].includes(o.font)?o.font:"m";if(!/^\d{4}-\d{2}-\d{2}$/.test(o.examDate||""))o.examDate=b.examDate;return o}
const FONT={s:.9,m:1,l:1.14};
function applyFont(){document.documentElement.style.setProperty("--fz",FONT[progress.font]||1)}
function lsGet(){try{const t=localStorage.getItem(LS_KEY);return t?JSON.parse(t):null}catch(e){return null}}
function lsWrite(){try{localStorage.setItem(LS_KEY,JSON.stringify(progress))}catch(e){}}
async function initStore(){
  const local=lsGet();if(local){progress=normalize(local);if(!(local.v>=2))lsWrite();applyFont();render()}
  try{
    if(!window.claude||!window.claude.use)return;
    const [user,db]=await Promise.all([window.claude.use("user"),window.claude.use("db")]);
    if(!user||!db)return;
    const uid=await user.id();if(!uid)return;
    const ref=db.doc("data/users/"+uid+"/progress");
    const snap=await ref.get();dbRef=ref;saveWhere="내 계정";
    if(snap.exists){const r=normalize(snap.data());if(!local||r.updated>=progress.updated){progress=r;lsWrite();applyFont()}}
    else if(local&&progress.updated)saveProgress();
    if(!Q)render();
  }catch(e){dbRef=null;saveWhere="이 기기"}
}
function saveProgress(){progress.updated=Date.now();lsWrite();if(!dbRef)return;clearTimeout(saveTimer);
  saveTimer=setTimeout(()=>{const data=JSON.parse(JSON.stringify(progress));saveChain=saveChain.then(()=>dbRef.set(data)).then(()=>{saveWhere="내 계정"}).catch(()=>{saveWhere="이 기기"})},1200)}

// ── 날짜·경험치
const pad=n=>String(n).padStart(2,"0");
const dk=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today=()=>dk(new Date());
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const parseD=s=>{const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)};
function dayRec(k=today()){return progress.days[k]||(progress.days[k]={n:0,c:0,xp:0,s:[0,0,0,0]})}
function streak(){let d=new Date(),n=0;if(!progress.days[dk(d)]?.n)d=addDays(d,-1);while(progress.days[dk(d)]?.n){n++;d=addDays(d,-1)}return n}
function levelOf(xp){let i=0;while(i<LEVELS.length-1&&xp>=LEVELS[i+1][0])i++;const cur=LEVELS[i][0],nxt=LEVELS[i+1]?.[0];return {i,name:LEVELS[i][1],cur,nxt,pct:nxt?(xp-cur)/(nxt-cur):1}}
function dday(){return Math.round((parseD(progress.examDate)-parseD(today()))/864e5)}
let toastTimer;
function toast(msg){document.querySelector(".toast")?.remove();const t=document.createElement("div");t.className="toast";t.setAttribute("role","status");t.textContent=msg;document.body.appendChild(t);clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.remove(),2600)}
function addXP(n){const before=levelOf(progress.xp).i;progress.xp+=n;dayRec().xp+=n;const after=levelOf(progress.xp);if(after.i>before)toast(`레벨 업! 이제 ${after.name}`)}
// 간격 반복: 틀리면 1일 뒤, 복습 날 맞히면 1 → 3 → 7 → 14 → 30일로 늘리고 30일 복습까지 맞히면 졸업
function record(id,ok,cnt=true){const s=progress.stats[id]||{c:0,w:0,last:null,at:0,iv:0,due:null},td=today();if(ok)s.c++;else s.w++;s.last=ok?1:0;s.at=Date.now();
  if(!ok){s.iv=1;s.due=dk(addDays(new Date(),1))}
  else if(s.due&&s.due<=td){const i=STEPS.indexOf(s.iv);if(i<0||i>=STEPS.length-1){s.iv=0;s.due=null}else{s.iv=STEPS[i+1];s.due=dk(addDays(new Date(),s.iv))}}
  progress.stats[id]=s;if(cnt){const d=dayRec();d.n++;if(ok)d.c++;d.s[BY_ID[id].s]++}}
const srsIds=()=>BANK.filter(q=>progress.stats[q.id]?.due).map(q=>q.id);
const dueIds=()=>{const td=today();return BANK.filter(q=>{const t=progress.stats[q.id];return t?.due&&t.due<=td}).sort((a,b)=>progress.stats[a.id].due.localeCompare(progress.stats[b.id].due)||progress.stats[a.id].at-progress.stats[b.id].at).map(q=>q.id)};
// 진도와 정답률의 분모는 모두 '푼 고유 문제 수'. 정답 여부는 가장 최근 풀이로 본다
function statOf(qs){let seen=0,ok=0,wr=0;qs.forEach(q=>{const t=progress.stats[q.id];if(t&&t.last!=null){seen++;if(t.last===1)ok++;if(t.due)wr++}});return {total:qs.length,seen,ok,acc:seen?ok/seen:null,wrong:wr}}
function subjStat(s){return statOf(BANK.filter(q=>q.s===s))}
function longestStreak(){const ks=Object.keys(progress.days).filter(k=>progress.days[k].n).sort();let best=0,run=0,prev=null;ks.forEach(k=>{run=prev&&dk(addDays(parseD(prev),1))===k?run+1:1;best=Math.max(best,run);prev=k});return best}
function badges(){const all=statOf(BANK),ex=progress.history.filter(h=>h.kind==="모의고사"),ls=longestStreak(),cnt=ty=>BANK.filter(q=>q.ty===ty&&progress.stats[q.id]?.last===1).length,lv=levelOf(progress.xp).i+1;
  return [["첫 루틴 완주","오늘 루틴을 한 번 끝내기",progress.routines>=1],["3일 연속","사흘 연속 출석",ls>=3],["7일 연속","일주일 연속 출석",ls>=7],["30일 연속","한 달 연속 출석",ls>=30],
   ["100문제 돌파","서로 다른 문제 100개 풀기",all.seen>=100],["300문제 돌파","서로 다른 문제 300개 풀기",all.seen>=300],["문제은행 완주",`${BANK.length}문항 모두 풀기`,all.seen>=BANK.length],
   ["계산 50","계산 문제 50개 맞히기",cnt("계산")>=50],["도면 30","도면 문제 30개 맞히기",cnt("도면")>=30],["복습 완료","남은 오답을 0으로 만들기",all.seen>=30&&all.wrong===0],
   ["모의고사 첫 응시","실전 모의고사 제출하기",ex.length>=1],["합격권","모의고사 평균 60점, 과락 없음",ex.some(h=>h.pass)],["Lv.5 달성","정비 기능공 되기",lv>=5],["Lv.10 달성","설비보전기사 되기",lv>=10]]}

// ── 루틴 편성: 오답 일부 → 안 푼 문제 → 나머지 오답 → 오래전에 맞힌 문제
function ranked(s,excl){const pool=BANK.filter(q=>q.s===s&&!excl.has(q.id)),st=q=>progress.stats[q.id];
  return {u:shuffle(pool.filter(q=>!st(q))),c:pool.filter(q=>st(q)&&!st(q).due).sort((a,b)=>st(a).at-st(b).at),w:pool.filter(q=>st(q)?.due).sort((a,b)=>st(a).due.localeCompare(st(b).due))}}
function pick(s,k,excl){const {w,u,c}=ranked(s,excl);const out=[...u,...c,...w].slice(0,k);out.forEach(q=>excl.add(q.id));return out}
// 오늘 복습할 문제를 먼저 넣고(세트의 절반까지), 나머지를 분할대로 채운다
function buildRoutine(split,size){const excl=new Set();let out=[];
  const due=dueIds().slice(0,Math.ceil(size/2)).map(id=>BY_ID[id]);due.forEach(q=>excl.add(q.id));const rest=size-due.length;
  if(split<4){out=pick(split,Math.round(rest*2/3),excl);const others=[0,1,2,3].filter(x=>x!==split);let i=0,g=0;while(out.length<rest&&g++<80){out.push(...pick(others[i%3],1,excl));i++}}
  else{const per=Math.floor(rest/4);[0,1,2,3].forEach(s=>out.push(...pick(s,per,excl)));let i=0,g=0;while(out.length<rest&&g++<80)out.push(...pick(i++%4,1,excl))}
  return [...due,...shuffle(out)].slice(0,size).map(q=>q.id)}

// ── 보기 순서: 숫자 보기는 오름차순, 나머지는 섞기
const num=x=>parseFloat(String(x).replace(/[^0-9.\-]/g,""));
function optOrder(q){const idx=[0,1,2,3];const allNum=q.o.every(x=>/^[약\s]*[0-9][0-9.,]*/.test(x.replace(/^약\s*/,""))&&!isNaN(num(x)));
  if(allNum)return idx.sort((a,b)=>num(q.o[a].replace(/,/g,""))-num(q.o[b].replace(/,/g,"")));return shuffle(idx)}

// ── 화면 상태
let tab=(location.hash||"#home").slice(1);if(!["home","learn","drill","cal","stats"].includes(tab))tab="home";
let learnS=-1,learnMode="note",learnQ="",calMonth=null,Q=null,resetArm=false,pendingImport=null;
const app=$("#app");
const top=`<div class="top"><b>설비보전기사 필기 GYM</b></div>`;

function render(){document.querySelectorAll("nav.tabs button").forEach(b=>b.setAttribute("aria-current",b.dataset.tab===tab?"page":"false"));
  app.innerHTML=top+({home:homeView,learn:learnView,drill:drillView,cal:calView,stats:statsView}[tab])()}

// ── 오늘
function homeView(){
  const L=levelOf(progress.xp),st=streak(),dd=dday(),split=progress.split;
  const days=[...Array(14)].map((_,i)=>dk(addDays(new Date(),i-13)));
  const max=Math.max(10,...days.map(k=>progress.days[k]?.n||0));
  const spec=days.map(k=>{const d=progress.days[k];const parts=d?d.s.map((n,s)=>n?`<i class="s${s}" style="height:${n/max*100}%;background:var(--c)"></i>`:"").join(""):"";return `<div class="${k===today()?"td":""}" title="${k}">${parts||'<i style="height:2px;background:var(--p2)"></i>'}</div>`}).join("");
  const xl=days.map((k,i)=>i%2===1||k===today()?`<span${k===today()?' style="color:var(--ink);font-weight:700"':""}>${Number(k.slice(8))}</span>`:"<span></span>").join("");
  const tdy=progress.days[today()];
  const subj=[0,1,2,3].map(s=>{const t=subjStat(s);return `<button class="s${s}" data-act="free" data-s="${s}"><b>${SUBJ[s].n}</b><em>진도 ${t.seen}/${t.total} · ${t.acc==null?"정답률 –":"정답률 "+Math.round(t.acc*100)+"%"}</em><div class="bar"><i style="--w:${t.seen/t.total*100}%"></i></div></button>`}).join("");
  const wr=srsIds().length,due=dueIds().length,inRt=Math.min(due,Math.ceil(progress.size/2));
  const all=statOf(BANK),accAll=all.acc,seenAll=all.seen;
  const ring=(p,v,l,c)=>`<div class="ring ${c}"><svg viewBox="0 0 100 100"><circle class="trk" cx="50" cy="50" r="45"/><circle class="val" cx="50" cy="50" r="45" stroke-dasharray="282.74" stroke-dashoffset="${282.74*(1-(p||0))}"/></svg><div><b>${v}</b><span>${l}</span></div></div>`;
  const fx=FORMULAS[(parseD(today()).getTime()/864e5|0)%FORMULAS.length];
  return `<h1>오늘은 ${SPLITS[split]}</h1>
  <p class="sub">${progress.routines+1}번째 루틴 · ${dd>=0?`시험까지 ${dd}일`:"시험일이 지났어요"} · ${st?`${st}일째 연속`:"오늘 첫 출석을 찍어 보세요"}</p>
  <div class="rings">${ring(accAll,accAll==null?"–":Math.round(accAll*100)+"%","정답률","s2")}${ring(Math.min(1,(tdy?.n||0)/progress.size),tdy?.n||0,"오늘 푼 문제","s0")}${ring(seenAll/BANK.length,Math.round(seenAll/BANK.length*100)+"%","문제 진도","s1")}</div>
  <div class="lvline"><b>Lv.${L.i+1} ${L.name}</b><span>${progress.xp.toLocaleString()} XP${L.nxt?` / ${L.nxt.toLocaleString()}`:""} </span></div>
  <div class="bar s1"><i style="--w:${Math.round(L.pct*100)}%"></i></div>
  <button class="review ${due?"on":""}" data-act="wrong"><span><b id="dueN">${due}</b>오늘 복습할 문제</span><span><b id="srsN">${wr}</b>남은 오답</span><span class="chev"></span></button>
  <div style="margin-top:12px" class="gap">
   <button class="btn" data-act="routine">${SPLITS[split]} ${progress.size}문항 시작${inRt?` · 복습 ${inRt} 포함`:""}</button>
   <div class="chips" role="group" aria-label="세트 크기">${[10,15,20].map(n=>`<button class="chip" data-act="size" data-n="${n}" aria-pressed="${progress.size===n}">${n}문항</button>`).join("")}</div>
   <p class="xs mut" style="margin:8px 0 -2px">다른 분할 고르기</p>
   <div class="chips" role="group" aria-label="오늘 분할">${SPLITS.map((s,i)=>`<button class="chip" data-act="split" data-i="${i}" aria-pressed="${split===i}">${s.replace(" DAY","")}</button>`).join("")}</div>
  </div>
  <h2>최근 14일 학습 스펙트럼</h2>
  <div class="panel"><div class="spec">${spec}</div><div class="specx">${xl}</div>
   <div class="legend">${SUBJ.map((s,i)=>`<span class="s${i}">${s.k}</span>`).join("")}</div></div>
  <h2>과목별 진도</h2>
  <div class="panel subj">${subj}</div>
  <h2>바로 가기</h2>
  <div class="grid2">
   <button class="tile dark" data-act="exam"><b>실전 모의고사</b><span>80문항 · 120분 · 과락 체크</span></button>
   <button class="tile" data-act="wrong"><b>오답 클리닉</b><span>${due?`오늘 복습 ${due}개`:wr?`오늘 복습 끝 · 대기 ${wr}개`:"아직 오답이 없어요"}</span></button>
  </div>
  <h2>오늘의 공식</h2>
  <button class="flash s${fx.s}" data-act="theory" data-k="${fx.k}"><span class="q">${esc(fx.t)} · ${SUBJ[fx.s].k}</span><span class="a">${esc(fx.f)}</span><span class="q">눌러서 이론 노트 보기</span></button>
  <p class="note">정답률과 진도는 푼 고유 문제 수 기준이에요(같은 문제는 가장 최근 풀이로 계산). 기록 저장 위치: ${saveWhere}. 문제는 공개된 출제기준과 자주 나오는 기출 유형을 바탕으로 새로 쓴 것이며, 기출 원문을 옮기지 않았어요.</p>`}

// ── 이론
function learnView(){
  const chips=`<div class="chips">${[[-1,"전체"],...SUBJ.map((s,i)=>[i,s.k])].map(([i,l])=>`<button class="chip" data-act="ls" data-i="${i}" aria-pressed="${learnS===i}">${l}</button>`).join("")}</div>`;
  const modes=`<div class="chips" style="margin-top:8px">${[["note","이론 노트"],["fx","공식 모음"],["term","용어 사전"],["photo","실물 사진"]].map(([m,l])=>`<button class="chip" data-act="lm" data-m="${m}" aria-pressed="${learnMode===m}">${l}</button>`).join("")}</div>`;
  const q=learnQ.trim();
  let body="";
  if(learnMode==="note"){
    const list=THEORY.filter(t=>(learnS<0||t.s===learnS)&&(!q||(t.t+t.p.join(" ")).includes(q)));
    body=[0,1,2,3].filter(s=>learnS<0||s===learnS).map(s=>{const l=list.filter(t=>t.s===s);if(!l.length)return"";
      return `<h2 class="s${s}">${s+1}과목 ${SUBJ[s].n}</h2><div class="list">${l.map(t=>`<button class="item s${t.s}" data-act="theory" data-k="${t.k}"><span class="dot"></span><span class="t"><b>${esc(t.t)}</b><span>${t.hot?'<em class="hot" style="font-style:normal">자주 나옴</em> · ':""}핵심 ${t.p.length}줄${(QS_OF[t.k]||[]).length?` · 문제 ${(QS_OF[t.k]||[]).length}`:""}${t.fig?" · 그림":""}${t.ph&&PHOTOS[t.ph]?" · 사진":""}</span></span><span class="chev"></span></button>`).join("")}</div>`}).join("")||`<p class="sub" style="margin-top:20px">'${esc(q)}'에 맞는 이론이 없어요.</p>`;
  }else if(learnMode==="fx"){
    const l=FORMULAS.filter(f=>(learnS<0||f.s===learnS)&&(!q||(f.f+f.t).includes(q)));
    body=`<div class="gap" style="margin-top:16px">${l.map(f=>`<button class="item s${f.s}" style="background:var(--b);border-radius:16px" data-act="theory" data-k="${f.k}"><span class="t"><b style="color:var(--c)">${esc(f.f)}</b><span>${esc(f.t)}</span></span><span class="chev"></span></button>`).join("")}</div>`;
  }else if(learnMode==="term"){
    const l=TERMS.map((t,i)=>({w:t[0],d:t[1],i})).filter(t=>!q||t.w.includes(q)||t.d.includes(q)).sort((a,b)=>a.w.localeCompare(b.w,"ko"));
    body=`<p class="sub" style="margin:16px 0 8px">${l.length}개 용어 · 문제와 해설 속 점선 밑줄을 누르면 같은 뜻풀이가 떠요.</p><div class="list">${l.map(t=>`<div class="item" style="display:block"><b style="font-size:15px">${esc(t.w)}</b><div class="sm mut" style="margin-top:2px">${esc(t.d)}</div></div>`).join("")}</div>`;
  }else{
    const l=THEORY.filter(t=>t.ph&&PHOTOS[t.ph]&&(learnS<0||t.s===learnS));
    body=l.length?`<div class="grid2" style="margin-top:16px">${l.map(t=>`<button class="s${t.s}" data-act="theory" data-k="${t.k}" style="text-align:left"><img src="${PHOTOS[t.ph].src}" alt="${esc(PHOTOS[t.ph].cap)}" loading="lazy" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:16px;background:var(--p1)"><b class="sm" style="display:block;margin-top:6px">${esc(PHOTOS[t.ph].cap)}</b><span class="xs mut">${esc(t.t)}</span></button>`).join("")}</div>`:`<p class="sub" style="margin-top:16px">이 과목에 들어간 사진이 아직 없어요. 그림 설명은 이론 노트에 있어요.</p>`;
  }
  return `<h1>이론</h1><p class="sub">출제기준 4과목 핵심만 모았어요. 노트를 열면 그림과 관련 문제가 함께 나와요.</p>
  <div style="margin-top:14px"><input class="search" id="lq" type="search" placeholder="이론·공식·용어 검색 (예: 캐비테이션)" value="${esc(learnQ)}" aria-label="검색"></div>
  <div style="margin-top:12px">${chips}${modes}</div>${body}`}
function photoHTML(key){const p=PHOTOS[key];if(!p)return"";return `<figure class="photo"><img src="${p.src}" alt="${esc(p.cap)}" loading="lazy"><figcaption>${esc(p.cap)} · 사진 ${esc(p.credit)}${p.url?` · <a href="${p.url}" target="_blank" rel="noopener">출처</a>`:""}</figcaption></figure>`}
function theoryBody(t,withPhoto=true){const seen=new Set();
  return `${t.fig&&FIGS[t.fig]?`<div class="figbox">${FIGS[t.fig]()}</div>`:""}
  <ul class="pts" data-tb>${t.p.map(p=>`<li>${linkTerms(p,seen)}</li>`).join("")}</ul>
  ${t.f?`<div class="fx">${t.f.map(f=>`<span>${esc(f)}</span>`).join("")}</div>`:""}
  ${withPhoto&&t.ph?photoHTML(t.ph):""}`}
function openTheory(k){const t=TH[k];if(!t)return;const ids=QS_OF[k]||[];closeSheet();
  const el=document.createElement("div");el.className="sheet";el.innerHTML=`<div class="card s${t.s}" role="dialog" aria-label="${esc(t.t)}"><div class="handle"></div>
   <div class="row" style="justify-content:space-between"><span class="tag">${t.s+1}과목 ${SUBJ[t.s].k}</span><button class="x" data-act="close" aria-label="닫기"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
   <h1 style="font-size:22px;margin-top:6px">${esc(t.t)}</h1>${t.hot?'<p class="hot" style="margin:2px 0 0">시험에 자주 나오는 개념</p>':""}
   ${theoryBody(t)}
   ${ids.length?`<button class="btn" style="margin-top:16px" data-act="tq" data-k="${k}">이 개념 문제 ${ids.length}개 풀기</button>`:""}</div>`;
  el.addEventListener("click",e=>{if(e.target===el)closeSheet()});
  let y0=null;const card=el.firstChild;card.addEventListener("touchstart",e=>{if(card.scrollTop<=0)y0=e.touches[0].clientY},{passive:true});card.addEventListener("touchend",e=>{if(y0!=null&&e.changedTouches[0].clientY-y0>90)closeSheet();y0=null});
  document.body.appendChild(el)}
function closeSheet(){document.querySelector(".sheet")?.remove()}

// ── 실전
function drillView(){const wr=srsIds().length,due=dueIds().length,calc=BANK.filter(isCalc).length,hist=progress.history.filter(h=>h.kind==="모의고사").slice(-1)[0];
  return `<h1>실전</h1><p class="sub">필기는 과목당 20문항, 4과목 80문항, 2시간. 과목별 40점 이상이면서 평균 60점 이상이면 합격이에요.</p>
  <div style="margin-top:16px" class="gap"><button class="btn" data-act="exam">실전 모의고사 80문항 시작</button>
  ${hist?`<p class="sub" style="text-align:center">지난 모의고사 평균 ${hist.score}점 · ${hist.pass?"합격권":"불합격"}</p>`:""}</div>
  <h2>과목별 연습 15문항</h2><div class="list">${SUBJ.map((s,i)=>{const t=subjStat(i);return `<button class="item s${i}" data-act="free" data-s="${i}"><span class="dot"></span><span class="t"><b>${i+1}과목 ${s.n}</b><span>진도 ${t.seen}/${t.total} · 남은 오답 ${t.wrong}</span></span><span class="chev"></span></button>`}).join("")}</div>
  <h2>집중 훈련</h2><div class="grid2">
   <button class="tile" data-act="wrong"><b>오답 클리닉</b><span>${due?`오늘 복습 ${due}개 · 대기 ${wr-due}개`:wr?`오늘 복습 끝 · 대기 ${wr}개`:"틀린 문제는 1·3·7일 뒤에 다시 나와요"}</span></button>
   <button class="tile" data-act="calc"><b>계산 문제만</b><span>공식 대입형 ${calc}문항</span></button>
   <button class="tile" data-act="figq"><b>도면 문제만</b><span>그림 보고 푸는 ${BANK.filter(q=>q.ty==="도면").length}문항</span></button>
   <button class="tile" data-act="hard"><b>심화 문제만</b><span>난이도 높은 ${BANK.filter(q=>q.d===3).length}문항</span></button>
   <button class="tile" data-act="hot"><b>빈출 개념만</b><span>자주 나오는 개념 20문항</span></button>
   <button class="tile" data-act="new"><b>안 푼 문제</b><span>${BANK.filter(q=>!progress.stats[q.id]).length}문항 남음</span></button>
  </div>`}

// ── 캘린더
function calView(){const now=new Date();if(!calMonth)calMonth=new Date(now.getFullYear(),now.getMonth(),1);
  const y=calMonth.getFullYear(),m=calMonth.getMonth(),first=new Date(y,m,1).getDay(),n=new Date(y,m+1,0).getDate();
  const ex=progress.examDate,td=today();let cells="";
  for(let i=0;i<first;i++)cells+=`<div class="d e"></div>`;
  for(let d=1;d<=n;d++){const k=`${y}-${pad(m+1)}-${pad(d)}`,r=progress.days[k];let cls="d",em="";
    if(r?.n){const s=r.s.indexOf(Math.max(...r.s));cls+=` on s${s}`;em=`${r.n}문항`}
    else if(k>td&&k<ex){const off=Math.round((parseD(k)-parseD(td))/864e5);const sp=(progress.split+off)%5;cls+=` plan ${sp<4?"s"+sp:""}`;em=sp<4?SUBJ[sp].k.slice(0,2):"MIX"}
    if(k===ex){cls+=" exam";em="시험"}
    if(k===td)cls+=" today";
    cells+=`<div class="${cls}"><span>${d}</span><em>${em}</em></div>`}
  const studied=Object.values(progress.days).filter(d=>d.n).length,tot=Object.values(progress.days).reduce((a,d)=>a+d.n,0),all=statOf(BANK);
  return `<h1>${dday()>=0?`시험까지 ${dday()}일`:"시험일 지남"}</h1><p class="sub">${ex.replace(/-/g,". ")} 필기 · 큐넷 공고로 날짜를 꼭 다시 확인하세요</p>
  <dl class="stat4" style="margin-top:16px"><div><dt>연속 출석</dt><dd>${streak()}일</dd></div><div><dt>공부한 날</dt><dd>${studied}일</dd></div><div><dt>누적 풀이 횟수</dt><dd>${tot.toLocaleString()}</dd></div><div><dt>정답률</dt><dd>${all.acc==null?"–":Math.round(all.acc*100)+"%"}</dd></div></dl>
  <div class="row" style="justify-content:space-between;margin:22px 0 10px"><button class="x" data-act="mon" data-d="-1" aria-label="이전 달" style="margin:0"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><b style="font-size:18px">${y}년 ${m+1}월</b><button class="x" data-act="mon" data-d="1" aria-label="다음 달" style="margin:0"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>
  <div class="cal">${"일월화수목금토".split("").map(w=>`<div class="wk">${w}</div>`).join("")}${cells}</div>
  <p class="xs mut" style="margin-top:8px">색칠된 날은 그날 가장 많이 푼 과목 색이에요. 앞으로의 날짜에는 분할 계획이 적혀 있어요.</p>
  <h2>시험일 설정</h2>${examSetting()}
  <p class="note">2027년 기사 정기시험 예정일(필기 시작일 기준)은 민간 블로그에 올라온 일정을 옮긴 것이라 예상일이에요. 원서 접수 전 큐넷(q-net.or.kr) 공고로 확인하세요.</p>`}

function examSetting(){const ex=progress.examDate;return `<div class="chips">${EXAMS.map(([d,l])=>`<button class="chip" data-act="exd" data-d="${d}" aria-pressed="${ex===d}">${l} ${Number(d.slice(5,7))}/${Number(d.slice(8))}</button>`).join("")}</div>
  <label class="sm mut" style="display:block;margin:12px 0 6px" for="exdate">직접 입력</label><input type="date" id="exdate" value="${ex}">`}

// ── 기록
function statsView(){const rows=SUBJ.map((s,i)=>{const t=subjStat(i);return `<div class="item s${i}" style="display:block"><div class="row" style="justify-content:space-between"><b class="sm">${i+1}과목 ${s.n}</b><span class="sm mut">${t.acc==null?"–":"정답률 "+Math.round(t.acc*100)+"%"}</span></div><div class="bar" style="margin:8px 0 6px"><i style="--w:${t.acc==null?0:t.acc*100}%"></i></div><span class="xs mut">진도 ${t.seen}/${t.total} · 최근 풀이 정답 ${t.ok} · 남은 오답 ${t.wrong}</span></div>`}).join("");
  const h=progress.history.slice(-10).reverse(),bd=badges(),got=bd.filter(b=>b[2]).length,td=today();
  const sched=[0,1,2,3,7,14,30].map((n,i,a)=>{const lo=dk(addDays(new Date(),n)),hi=a[i+1]!=null?dk(addDays(new Date(),a[i+1])):"9999";const c=Object.values(progress.stats).filter(t=>t.due&&(n===0?t.due<=td:t.due>=lo)&&(n===0||t.due<hi)).length;return [n===0?"오늘":n===1?"내일":n+"일 뒤"+(i===a.length-1?"~":""),c]}).filter(x=>x[1]);
  const byTy=TYPES.map(ty=>{const t=statOf(BANK.filter(q=>q.ty===ty));return `<div><dt>${ty} 문제</dt><dd>${t.seen}<small>/${t.total}</small></dd></div>`}).join("");
  return `<h1>기록</h1><p class="sub">Lv.${levelOf(progress.xp).i+1} ${levelOf(progress.xp).name} · 누적 ${progress.xp.toLocaleString()} XP · 루틴 ${progress.routines}회 완주</p>
  <h2>과목별 정답률</h2><div class="list">${rows}</div>
  <p class="xs mut" style="margin-top:8px">진도와 정답률 모두 푼 고유 문제 수가 분모예요. 같은 문제를 여러 번 풀어도 한 문제로 세고, 가장 최근 풀이가 맞았는지로 계산해요.</p>
  <dl class="stat4" style="margin-top:12px">${byTy}<div><dt>문제은행</dt><dd>${BANK.length}<small>문항</small></dd></div></dl>
  <h2>복습 일정</h2>${sched.length?`<div class="list">${sched.map(([l,c])=>`<div class="item"><span class="t"><b>${l}</b></span><span class="n">${c}문제</span></div>`).join("")}</div>`:`<p class="sub">복습할 오답이 없어요.</p>`}
  <p class="xs mut" style="margin-top:8px">틀린 문제는 1일 뒤에 다시 나오고, 복습 날 맞히면 3일, 7일, 14일, 30일로 간격이 늘어요. 다시 틀리면 1일로 돌아가요.</p>
  <h2>배지 ${got}/${bd.length}</h2><div class="badges">${bd.map(([n,d,on])=>`<div class="${on?"on":""}"><i>${on?"✓":""}</i><b>${n}</b><span>${d}</span></div>`).join("")}</div>
  <h2>최근 세트</h2>${h.length?`<div class="list">${h.map(x=>`<div class="item"><span class="t"><b>${esc(x.kind)}${x.title?" · "+esc(x.title):""}</b><span>${new Date(x.at).toLocaleDateString("ko-KR")} ${new Date(x.at).toLocaleTimeString("ko-KR",{hour:"2-digit",minute:"2-digit"})}</span></span><span class="n">${x.kind==="모의고사"?x.score+"점":x.score+"/"+x.total}</span></div>`).join("")}</div>`:`<p class="sub">아직 끝낸 세트가 없어요.</p>`}
  <h2>레벨 단계</h2><div class="list">${LEVELS.map(([x,n],i)=>`<div class="item"><span class="t"><b style="${progress.xp>=x?"":"color:var(--mut2)"}">Lv.${i+1} ${n}</b></span><span class="n">${x.toLocaleString()} XP</span></div>`).join("")}</div>
  <h2>설정</h2>
  <p class="sm mut" style="margin:0 0 8px">글자 크기</p>
  <div class="chips" role="group" aria-label="글자 크기">${[["s","작게"],["m","보통"],["l","크게"]].map(([k,l])=>`<button class="chip" data-act="font" data-k="${k}" aria-pressed="${progress.font===k}">${l}</button>`).join("")}</div>
  <p class="sm mut" style="margin:16px 0 8px">시험일 (지금 ${progress.examDate.replace(/-/g,". ")})</p>${examSetting()}
  <h2>기록 백업</h2><p class="sub">저장 위치: ${saveWhere}${saveWhere==="내 계정"?" (다른 기기에서도 이어서 풀 수 있어요)":" (이 브라우저에만 저장돼요)"}. 파일로 내보내 두면 기기를 바꾸거나 브라우저 기록을 지워도 되살릴 수 있어요.</p>
  <div class="row" style="gap:8px;margin-top:10px"><button class="btn sec sm" data-act="export">기록 내보내기</button><button class="btn sec sm" data-act="import">기록 가져오기</button></div>
  <input type="file" id="impfile" accept="application/json,.json" hidden>
  <button class="btn sec sm" style="margin-top:10px" data-act="reset">기록 초기화</button>
  <div class="confirm row ${resetArm?"show":""}"><button class="btn sm" style="background:var(--no)" data-act="reset2">정말 지우기</button><button class="btn sec sm" data-act="reset0">취소</button></div>
  <p class="note">XP 규칙: 정답 하나에 +10, 3연속 정답부터 한 문제마다 +5 추가. 세트를 끝까지 풀면 정답 수 × 3, 그날 첫 루틴 완주 때는 연속 출석일 × 5(최대 50)를 더 받아요. 모의고사는 정답 수 × 12예요. 오답과 안 푼 문제는 XP가 없어요.</p>`}
function exportData(){const data=JSON.stringify({app:"seolbi-gym",exported:new Date().toISOString(),progress},null,1);const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([data],{type:"application/json"}));a.download=`seolbi-gym-기록-${today()}.json`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);toast("기록 파일을 내려받았어요")}
function readImport(file){const r=new FileReader();r.onerror=()=>toast("파일을 읽지 못했어요");
  r.onload=()=>{let p;try{const j=JSON.parse(r.result);p=j&&j.progress&&typeof j.progress==="object"?j.progress:j}catch(e){toast("JSON 파일이 아니에요");return}
    if(!p||typeof p!=="object"||Array.isArray(p)||typeof p.stats!=="object"||typeof p.days!=="object"){toast("이 앱의 기록 파일이 아니에요");return}
    pendingImport=normalize(p);const n=statOf(BANK),inS=Object.values(pendingImport.stats).filter(t=>t.last!=null&&true).length;closeSheet();
    const el=document.createElement("div");el.className="sheet";el.innerHTML=`<div class="card" role="alertdialog" aria-label="기록 덮어쓰기 확인"><div class="handle"></div><h1 style="font-size:22px;margin-top:10px">지금 기록을 덮어쓸까요?</h1>
     <p class="sub" style="margin-top:6px">가져오면 이 기기의 현재 기록은 파일 내용으로 바뀌고 되돌릴 수 없어요.</p>
     <dl class="stat4" style="margin-top:14px"><div><dt>현재 기록</dt><dd>${progress.xp.toLocaleString()}<small> XP</small></dd></div><div><dt>가져올 기록</dt><dd>${pendingImport.xp.toLocaleString()}<small> XP</small></dd></div><div><dt>현재 푼 문제</dt><dd>${n.seen}</dd></div><div><dt>가져올 푼 문제</dt><dd>${inS}</dd></div></dl>
     <div class="row" style="gap:8px;margin-top:16px"><button class="btn sm" style="background:var(--no);color:#fff" data-act="import2">덮어쓰기</button><button class="btn sec sm" data-act="import0">취소</button></div></div>`;
    document.body.appendChild(el)};r.readAsText(file)}

// ── 퀴즈
function startQuiz(o){if(!o.ids.length){toast("풀 문제가 없어요");return}closeSheet();
  Q={title:o.title,kind:o.kind,mode:o.mode||"practice",ids:o.ids,ord:o.ids.map(id=>optOrder(BY_ID[id])),idx:0,ans:{},run:0,best:0,gain:0,split:o.split,start:Date.now(),deadline:o.mode==="exam"?Date.now()+120*60e3:0,done:false,armed:false,pal:false,palS:0,pw:Object.fromEntries(o.ids.filter(id=>progress.stats[id]?.due).map(id=>[id,1]))};
  drawQuiz()}
function quizShell(inner,dock){let el=document.querySelector(".quiz");if(!el){el=document.createElement("div");el.className="quiz";document.body.appendChild(el)}
  el.innerHTML=`<div class="in">${inner}</div>${dock?`<div class="dock"><div>${dock}</div></div>`:""}`;return el}
function fmtT(ms){ms=Math.max(0,ms);const m=Math.floor(ms/60e3),s=Math.floor(ms%60e3/1e3);return `${m}:${pad(s)}`}
let timerI=null;
function drawQuiz(scrollTop=true){if(!Q)return;if(Q.done)return drawResult();
  const id=Q.ids[Q.idx],q=BY_ID[id],ord=Q.ord[Q.idx],a=Q.ans[id],exam=Q.mode==="exam",shown=!exam&&a!=null;
  const seen=new Set();
  const opts=ord.map((oi,j)=>{let cls="opt";if(shown){if(oi===0)cls+=" ok";else if(oi===a)cls+=" no"}else if(a===oi)cls+=" sel";
    return `<button class="${cls}" data-act="ans" data-oi="${oi}" ${shown?"disabled":""}><i>${j+1}</i><span>${esc(q.o[oi])}</span></button>`}).join("");
  const optTerms=exam?[]:[...new Set(ord.flatMap(oi=>termsIn(q.o[oi])))].slice(0,8);
  let after="";
  if(shown){const ok=a===0,t=TH[q.c];
    after=`<div class="verdict ${ok?"ok":"no"}" data-tb><b>${ok?"정답이에요":"아쉬워요, 정답은 "+(ord.indexOf(0)+1)+"번"}</b><p><span class="lab">정답 근거</span>${linkTerms(q.e,seen)}</p>${whyHTML(q,ord,a,seen)}${srsLine(id)}</div>
    ${t?`<div class="panel s${t.s}" style="margin-top:12px"><div class="row" style="justify-content:space-between"><b class="sm">${esc(t.t)}</b><button class="tag" data-act="theory" data-k="${t.k}" style="min-height:32px;padding:0 12px">이론 보기</button></div>${t.fig&&FIGS[t.fig]?`<div style="margin-top:8px">${FIGS[t.fig]()}</div>`:""}${t.f?`<div class="fx" style="margin-top:8px">${t.f.slice(0,2).map(f=>`<span>${esc(f)}</span>`).join("")}</div>`:""}</div>`:""}`}
  const left=exam?fmtT(Q.deadline-Date.now()):"";
  const answered=Object.keys(Q.ans).length;
  const inner=`<div class="qhead"><button class="x" data-act="quit" aria-label="그만 풀기"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="bar s${q.s}"><i style="--w:${(exam?answered:Q.idx+(shown?1:0))/Q.ids.length*100}%"></i></div><span class="cnt" id="qcnt">${exam?left:`${Q.idx+1}/${Q.ids.length}`}</span></div>
   <div class="qmeta"><span class="tag s${q.s}">${q.s+1}과목 ${SUBJ[q.s].k}</span>${TH[q.c]?.hot?'<span class="hot">자주 나옴</span>':""}${exam?`<span class="xs mut">${Q.idx+1}번 / ${Q.ids.length} · 푼 문제 ${answered}</span>`:Q.pw?.[id]?'<span class="xs" style="color:var(--no)">복습 문제</span>':""}</div>
   <p class="qtags">${tagLine(q,!exam)}</p>
   <div data-tb><p class="qtext">${exam?esc(q.q):linkTerms(q.q,seen)}</p></div>
   ${q.fig?`<div class="figbox s${q.s}">${q.fig()}</div>`:""}
   <div class="opts">${opts}</div>
   ${optTerms.length?`<div class="tchips" data-tb><span class="xs mut" style="align-self:center">보기 속 용어</span>${optTerms.map(i=>`<button data-term="${i}" class="tc">${esc(TERMS[i][0])}</button>`).join("")}</div>`:""}
   ${after}
   ${exam?palette(answered):""}`;
  let dock="";
  if(exam)dock=`<button class="btn sec" style="flex:1" data-act="prev" ${Q.idx===0?"disabled":""}>이전</button>${Q.idx<Q.ids.length-1?`<button class="btn" style="flex:1" data-act="next">다음</button>`:""}<button class="btn ${Q.idx<Q.ids.length-1?"sec":""}" style="flex:1" data-act="submit">제출</button>`;
  else if(shown)dock=`<button class="btn" data-act="next">${Q.idx<Q.ids.length-1?"다음 문제":"결과 보기"}</button>`;
  const el=quizShell(inner,dock);if(scrollTop)el.scrollTop=0;
  clearInterval(timerI);if(exam)timerI=setInterval(()=>{const c=document.getElementById("qcnt");if(!Q||Q.done){clearInterval(timerI);return}const ms=Q.deadline-Date.now();if(c)c.textContent=fmtT(ms);if(ms<=0){clearInterval(timerI);finishQuiz()}},1000);
  snap()}
function tagLine(q,unit){return `${unit&&TH[q.c]?esc(TH[q.c].t)+" · ":""}난이도 ${DIFFS[q.d]||"보통"} · ${q.ty}`}
function whyHTML(q,ord,a,seen){if(!q.why)return"";return `<ul class="why">${ord.map((oi,j)=>oi===0?"":`<li class="${oi===a?"me":""}"><b>${j+1}번</b><span>${linkTerms(q.why[oi-1],seen)}</span></li>`).join("")}</ul>`}
function srsLine(id){const t=progress.stats[id];if(!t?.due)return t&&Q?.pw?.[id]?`<p class="srs">복습을 모두 마쳐 오답에서 빠졌어요.</p>`:"";const n=Math.round((parseD(t.due)-parseD(today()))/864e5);return `<p class="srs">${n<=0?"오늘":n===1?"내일":n+"일 뒤"} 다시 나와요.</p>`}
function palette(answered){const per=20,tabs=[0,1,2,3].map(s=>{const ids=Q.ids.slice(s*per,s*per+per),d=ids.filter(x=>Q.ans[x]!=null).length;return `<button data-act="pals" data-s="${s}" aria-pressed="${Q.palS===s}">${s*per+1}~${s*per+ids.length}<small>${d}/${ids.length}</small></button>`}).join("");
  const grid=Q.ids.slice(Q.palS*per,Q.palS*per+per).map((x,k)=>{const i=Q.palS*per+k;return `<button data-act="go" data-i="${i}" class="${Q.ans[x]!=null?"done":""} ${i===Q.idx?"cur":""}" aria-label="${i+1}번">${i+1}</button>`}).join("");
  return `<div class="pal"><button class="palhead" data-act="pal" aria-expanded="${Q.pal}"><b>답안지</b><span>푼 문제 ${answered}/${Q.ids.length}</span><span class="chev ${Q.pal?"up":""}"></span></button>
   ${Q.pal?`<div class="paltabs" role="group" aria-label="과목별 답안">${tabs}</div><div class="grid-nav">${grid}</div>`:""}</div>
   <div class="confirm row ${Q.armed?"show":""}" style="margin-top:14px"><button class="btn sm" data-act="submit2">${Q.ids.length-answered>0?`안 푼 ${Q.ids.length-answered}문제는 오답 처리하고 제출`:"제출하기"}</button><button class="btn sec sm" data-act="submit0">계속 풀기</button></div>`}
function answer(oi){const id=Q.ids[Q.idx];if(Q.mode==="exam"){Q.ans[id]=oi;Q.armed=false;
    if(Q.idx<Q.ids.length-1){Q.idx++;Q.palS=Math.floor(Q.idx/20);drawQuiz()}else drawQuiz(false);return}
  if(Q.ans[id]!=null)return;Q.ans[id]=oi;const ok=oi===0;record(id,ok);
  if(ok){Q.run++;Q.best=Math.max(Q.best,Q.run);const g=10+(Q.run>=3?5:0);Q.gain+=g;addXP(g)}else Q.run=0;
  saveProgress();drawQuiz(false);
  requestAnimationFrame(()=>document.querySelector(".verdict")?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"nearest"}))}
function finishQuiz(){if(!Q||Q.done)return;Q.done=true;clearInterval(timerI);
  if(Q.mode==="exam"){Q.ids.forEach(id=>record(id,Q.ans[id]===0,Q.ans[id]!=null));
    const sc=[0,1,2,3].map(s=>{const ids=Q.ids.filter(id=>BY_ID[id].s===s);const c=ids.filter(id=>Q.ans[id]===0).length;return Math.round(c/ids.length*100)});
    const avg=Math.round(sc.reduce((a,b)=>a+b,0)/4),pass=avg>=60&&sc.every(x=>x>=40);Q.sc=sc;Q.avg=avg;Q.pass=pass;
    const c=Q.ids.filter(id=>Q.ans[id]===0).length;const g=c*12;Q.gain=g;addXP(g);
    progress.history.push({at:Date.now(),kind:"모의고사",score:avg,total:100,pass,answered:Object.keys(Q.ans).length});
  }else{const c=Q.ids.filter(id=>Q.ans[id]===0).length;const d=dayRec();let bonus=c*3;
    if(Q.kind==="루틴"){const first=!d.r;d.r=(d.r||0)+1;progress.routines++;progress.split=(Q.split+1)%5;if(first){const b=Math.min(50,streak()*5);bonus+=b;Q.att=b}}
    Q.gain+=bonus;addXP(bonus);progress.history.push({at:Date.now(),kind:Q.kind,title:Q.title,score:c,total:Q.ids.length})}
  progress.history=progress.history.slice(-40);saveProgress();drawResult()}
function drawResult(){const exam=Q.mode==="exam",c=Q.ids.filter(id=>Q.ans[id]===0).length,wrong=Q.ids.filter(id=>Q.ans[id]!==0);
  const list=wrong.map(id=>{const q=BY_ID[id],a=Q.ans[id],seen=new Set();return `<details class="panel s${q.s}" style="padding:14px 16px"><summary style="cursor:pointer;font-weight:600;font-size:15px;list-style:none">${a==null?'<span class="hot">안 푼 문제</span> ':""}${esc(q.q)}</summary><p class="qtags" style="margin-top:8px">${tagLine(q,true)}</p>${q.fig?`<div class="figbox">${q.fig()}</div>`:""}<p class="sm" style="margin:10px 0 4px">${a==null?"고른 답: 없음 (오답 처리)":`고른 답: <span style="color:var(--no)">${esc(q.o[a])}</span>`}<br>정답: <b style="color:var(--ok)">${esc(q.o[0])}</b></p><div data-tb><p class="sm mut" style="margin:0">${linkTerms(q.e,seen)}</p>${q.why?`<ul class="why">${[1,2,3].map(oi=>`<li class="${oi===a?"me":""}"><b>오답</b><span>${esc(q.o[oi])}: ${linkTerms(q.why[oi-1],seen)}</span></li>`).join("")}</ul>`:""}</div>${TH[q.c]?`<button class="tag" style="margin-top:10px;min-height:32px;padding:0 12px" data-act="theory" data-k="${q.c}">${esc(TH[q.c].t)}</button>`:""}</details>`}).join("");
  const inner=`<div class="qhead"><button class="x" data-act="quit" aria-label="닫기"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
   ${exam?`<p class="sub">${esc(Q.title)}</p><div class="big" style="margin:6px 0">${Q.avg}점</div><h1 style="margin-top:0;color:${Q.pass?"var(--ok)":"var(--no)"}">${Q.pass?"합격권이에요":"아직 불합격권이에요"}</h1>
     <p class="sub">${Q.sc.some(x=>x<40)?"40점 미만 과목이 있으면 평균과 상관없이 과락이에요.":"평균 60점 이상, 모든 과목 40점 이상이 합격 기준이에요."}</p>
     <div class="res4" style="margin-top:16px">${Q.sc.map((x,s)=>`<div class="s${s}"><b>${x}점${x<40?" · 과락":""}</b><span>${s+1}과목 ${SUBJ[s].k}</span></div>`).join("")}</div>`
   :`<p class="sub">${esc(Q.title)}</p><div class="big" style="margin:6px 0">${c} / ${Q.ids.length}</div><h1 style="margin-top:0">${c===Q.ids.length?"전부 맞혔어요":c/Q.ids.length>=.6?"잘했어요":"오늘 틀린 문제가 실력이 돼요"}</h1>`}
   ${exam&&Q.ids.length-Object.keys(Q.ans).length?`<p class="sub" style="margin-top:10px">안 푼 ${Q.ids.length-Object.keys(Q.ans).length}문제는 오답으로 처리해 오답 클리닉과 과목 통계에 넣었어요.</p>`:""}
   <dl class="stat4" style="margin-top:16px"><div><dt>얻은 경험치</dt><dd>+${Q.gain}</dd></div><div><dt>${exam?"걸린 시간":"최대 연속 정답"}</dt><dd>${exam?fmtT(Date.now()-Q.start):Q.best}</dd></div><div><dt>연속 출석</dt><dd>${streak()}일</dd></div><div><dt>레벨</dt><dd style="font-size:17px;padding-top:4px">${levelOf(progress.xp).name}</dd></div></dl>
   ${Q.att?`<p class="sub" style="margin-top:10px">연속 출석 보너스 +${Q.att} XP 포함</p>`:""}
   ${wrong.length?`<h2>틀린 문제 해설 ${wrong.length}개</h2><p class="xs mut" style="margin:-4px 0 10px">문제를 누르면 해설이 열려요. 점선 밑줄 용어를 누르면 뜻풀이가 나와요.</p><div class="gap">${list}</div>`:""}`;
  quizShell(inner,`${wrong.length?`<button class="btn" data-act="revenge">틀린 문제 복수전</button>`:""}<button class="btn ${wrong.length?"sec":""}" data-act="quit">${wrong.length?"닫기":"홈으로"}</button>`).scrollTop=0;snap()}
function quitQuiz(){clearInterval(timerI);Q=null;document.querySelector(".quiz")?.remove();render();snap()}

// ── 이벤트
document.addEventListener("click",e=>{
  const term=e.target.closest("[data-term]");
  if(term){e.preventDefault();const i=+term.dataset.term,box=term.closest("[data-tb]");if(!box)return;const cur=box.nextElementSibling?.classList.contains("termbox")?box.nextElementSibling:null;
    if(cur&&cur.dataset.i==i){cur.remove();return}cur?.remove();const d=document.createElement("div");d.className="termbox";d.dataset.i=i;d.innerHTML=`<b>${esc(TERMS[i][0])}</b> ${esc(TERMS[i][1])}`;box.after(d);return}
  const t=e.target.closest("[data-tab]");if(t){tab=t.dataset.tab;history.replaceState(null,"","#"+tab);render();scrollTo(0,0);snap();return}
  const b=e.target.closest("[data-act]");if(!b)return;const act=b.dataset.act;
  ({routine:()=>startQuiz({title:SPLITS[progress.split],kind:"루틴",ids:buildRoutine(progress.split,progress.size),split:progress.split}),
   size:()=>{progress.size=+b.dataset.n;saveProgress();render()},
   split:()=>{progress.split=+b.dataset.i;saveProgress();render()},
   free:()=>{const s=+b.dataset.s,ex=new Set();startQuiz({title:SUBJ[s].n+" 연습",kind:"자유 연습",ids:shuffle(pick(s,15,ex)).map(q=>q.id)})},
   exam:()=>{const ids=[0,1,2,3].flatMap(s=>shuffle(BANK.filter(q=>q.s===s)).slice(0,20).map(q=>q.id));startQuiz({title:"실전 모의고사",kind:"모의고사",mode:"exam",ids})},
   wrong:()=>{const due=dueIds();if(due.length){startQuiz({title:"오답 클리닉 · 오늘 복습",kind:"오답 클리닉",ids:due.slice(0,20)});return}
     const wait=srsIds().sort((a,b)=>progress.stats[a].due.localeCompare(progress.stats[b].due)).slice(0,20);if(wait.length)toast("오늘 복습은 끝났어요. 예정된 문제를 미리 풀어요");startQuiz({title:"오답 클리닉 · 미리 복습",kind:"오답 클리닉",ids:wait})},
   figq:()=>startQuiz({title:"도면 문제",kind:"집중 훈련",ids:shuffle(BANK.filter(q=>q.ty==="도면")).slice(0,15).map(q=>q.id)}),
   hard:()=>startQuiz({title:"심화 문제",kind:"집중 훈련",ids:shuffle(BANK.filter(q=>q.d===3)).slice(0,15).map(q=>q.id)}),
   font:()=>{progress.font=b.dataset.k;applyFont();saveProgress();render()},
   export:exportData,import:()=>{const i=$("#impfile");i.value="";i.click()},
   import0:()=>{pendingImport=null;closeSheet()},
   import2:()=>{if(!pendingImport)return;progress=pendingImport;pendingImport=null;closeSheet();applyFont();saveProgress();render();toast("기록을 가져왔어요")},
   pal:()=>{Q.pal=!Q.pal;Q.palS=Math.floor(Q.idx/20);drawQuiz(false)},pals:()=>{Q.palS=+b.dataset.s;drawQuiz(false)},
   calc:()=>startQuiz({title:"계산 문제",kind:"집중 훈련",ids:shuffle(BANK.filter(isCalc)).slice(0,15).map(q=>q.id)}),
   hot:()=>startQuiz({title:"빈출 개념",kind:"집중 훈련",ids:shuffle(BANK.filter(q=>TH[q.c]?.hot)).slice(0,20).map(q=>q.id)}),
   new:()=>startQuiz({title:"안 푼 문제",kind:"집중 훈련",ids:shuffle(BANK.filter(q=>!progress.stats[q.id])).slice(0,15).map(q=>q.id)}),
   theory:()=>openTheory(b.dataset.k),close:closeSheet,
   tq:()=>startQuiz({title:TH[b.dataset.k].t,kind:"개념 문제",ids:shuffle(QS_OF[b.dataset.k]||[])}),
   ls:()=>{learnS=+b.dataset.i;render()},lm:()=>{learnMode=b.dataset.m;render()},
   mon:()=>{calMonth=new Date(calMonth.getFullYear(),calMonth.getMonth()+ +b.dataset.d,1);render()},
   exd:()=>{progress.examDate=b.dataset.d;saveProgress();render()},
   reset:()=>{resetArm=true;render()},reset0:()=>{resetArm=false;render()},
   reset2:()=>{const keep={examDate:progress.examDate,font:progress.font};progress={...blank(),...keep};resetArm=false;saveProgress();render();toast("기록을 지웠어요")},
   ans:()=>answer(+b.dataset.oi),
   next:()=>{if(Q.mode!=="exam"&&Q.idx>=Q.ids.length-1){finishQuiz();return}Q.idx=Math.min(Q.ids.length-1,Q.idx+1);Q.palS=Math.floor(Q.idx/20);drawQuiz()},
   prev:()=>{Q.idx=Math.max(0,Q.idx-1);Q.palS=Math.floor(Q.idx/20);drawQuiz()},go:()=>{Q.idx=+b.dataset.i;drawQuiz()},
   submit:()=>{Q.armed=true;drawQuiz(false);requestAnimationFrame(()=>document.querySelector(".quiz .confirm")?.scrollIntoView({block:"center"}))},
   submit0:()=>{Q.armed=false;drawQuiz(false)},submit2:finishQuiz,
   quit:()=>{if(Q&&!Q.done&&Q.mode==="exam"&&Object.keys(Q.ans).length&&!Q.qarm){Q.qarm=true;toast("한 번 더 누르면 모의고사를 그만둬요");return}quitQuiz()},
   revenge:()=>{const ids=Q.ids.filter(id=>Q.ans[id]!==0);startQuiz({title:"복수전",kind:"오답 클리닉",ids:shuffle(ids)})},
  })[act]?.()});
document.addEventListener("input",e=>{if(e.target.id==="lq"){learnQ=e.target.value;const pos=e.target.selectionStart;render();const i=$("#lq");i.focus();try{i.setSelectionRange(pos,pos)}catch(_){}}});
document.addEventListener("change",e=>{if(e.target.id==="exdate"&&e.target.value){progress.examDate=e.target.value;saveProgress();render();toast("시험일을 바꿨어요")}
  if(e.target.id==="impfile"&&e.target.files?.[0])readImport(e.target.files[0])});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){if(document.querySelector(".sheet"))closeSheet()}});
addEventListener("hashchange",()=>{const h=location.hash.slice(1);if(["home","learn","drill","cal","stats"].includes(h)&&h!==tab){tab=h;render()}});

// ── 새 버전으로 다시 열릴 때 화면 이어 가기
function snap(){try{window.claude?.hot?.snapshot?.(()=>({tab,learnS,learnMode,Q:Q?{...Q}:null}))}catch(e){}}
function boot(d){d=d||{};if(d.tab)tab=d.tab;if(d.learnS!=null)learnS=d.learnS;if(d.learnMode)learnMode=d.learnMode;
  const raw=lsGet();progress=normalize(raw);if(raw&&!(raw.v>=2))lsWrite();applyFont();render();if(d.Q&&d.Q.ids?.every(id=>BY_ID[id])){Q=d.Q;Q.done?drawResult():drawQuiz()}snap();initStore()}
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data??{});
}
