// src/ 조각을 합쳐 index.html 한 파일로 만든다:  node tools/gencalc.mjs && node tools/build.mjs
import {readFileSync as R,writeFileSync as W} from "node:fs";
const src=f=>R(new URL("../src/"+f,import.meta.url),"utf8").trimEnd();
const data=["q0.js","q1.js","q2.js","q3.js","why01.js","why23.js","qn0.js","qn1.js","qn2.js","qn3.js","qcalc.js","theory.js","terms.js","photos.js","figs.js","qfig.js"];
const html=src("head.html")+"\n<script>\n"+data.map(src).join("\n")+"\n</script>\n<script>\n"+src("app.js")+"\n</script>\n</body>\n</html>\n";
W(new URL("../index.html",import.meta.url),html);
console.log("index.html",(html.length/1024).toFixed(0)+"KB (문자 수 기준)");
