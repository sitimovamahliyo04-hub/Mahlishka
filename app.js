"use strict";
{
const C=window.COURSE,D=window.DIALOGS,R=window.RULES,QUICK=window.QUICK,SITU=window.SITU;
const CHAIN=[...new Map(window.CHAIN.map(([r,u])=>[r,u])).entries()];
const $=(s,el=document)=>el.querySelector(s),$$=(s,el=document)=>[...el.querySelectorAll(s)];
const acc=s=>s.replace(/'/g,"́");
const plain=s=>s.replace(/['́]/g,"");
const norm=s=>plain(s).toLowerCase().replace(/ё/g,"е").replace(/[^а-я\s-]/g," ").split(/[\s-]+/).filter(Boolean);
const esc=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=(a,n)=>shuf(a).slice(0,n);
const LS={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const dayStr=(o=0)=>{const d=new Date();d.setDate(d.getDate()+o);return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()};
const GOAL=50;

/* ---------- holat ---------- */
let S=Object.assign({xp:0,streak:0,last:"",td:"",txp:0,done:{},box:{},best:{},rate:0.9},LS.get("slg",{}));
const save=()=>LS.set("slg",S);
if(S.td!==dayStr()){S.td=dayStr();S.txp=0}
if(S.last&&S.last!==dayStr()&&S.last!==dayStr(-1))S.streak=0;
const hdr=()=>{$("#hXp").textContent=S.xp;$("#hStreak").textContent=S.streak;$("#goalFill").style.width=Math.min(100,100*S.txp/GOAL)+"%";$("#goalTxt").textContent=S.txp>=GOAL?"Bugungi maqsad bajarildi! ✓":`Bugungi maqsad: ${S.txp} / ${GOAL} XP`};
const toast=t=>{const e=$("#toast");e.textContent=t;e.classList.add("on");clearTimeout(toast.h);toast.h=setTimeout(()=>e.classList.remove("on"),1600)};
const addXP=n=>{if(!n)return;const before=S.txp;S.xp+=n;S.txp+=n;
 if(S.last!==dayStr()){S.streak=S.last===dayStr(-1)?S.streak+1:1;S.last=dayStr()}
 save();hdr();toast(before<GOAL&&S.txp>=GOAL?"🎉 Kunlik maqsad bajarildi!":"+"+n+" XP")};
const boxKey=s=>plain(s);
const mark=(ru,ok)=>{const k=boxKey(ru);S.box[k]=ok?(S.box[k]||0)+1:0;save()};
hdr();

/* ---------- ovoz ---------- */
let voice=null;
const pickVoice=()=>{const v=(window.speechSynthesis?.getVoices()||[]).filter(v=>/^ru/i.test(v.lang));voice=v.find(v=>/google|milena|yuri|katya/i.test(v.name))||v[0]||null};
if(window.speechSynthesis){pickVoice();speechSynthesis.onvoiceschanged=pickVoice}
const speak=(t,r)=>new Promise(res=>{if(!window.speechSynthesis)return res();
 speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(plain(t));u.lang="ru-RU";if(voice)u.voice=voice;u.rate=r||S.rate;u.onend=u.onerror=()=>res();speechSynthesis.speak(u);
 setTimeout(res,9000)});
const stopVoice=()=>{try{speechSynthesis.cancel()}catch(e){}};
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let rec=null;
const listen=()=>new Promise((res,rej)=>{if(!SR)return rej("no");stopVoice();const r=new SR();rec=r;r.lang="ru-RU";r.interimResults=false;r.maxAlternatives=4;
 r.onresult=e=>res([...e.results[0]].map(a=>a.transcript));r.onerror=e=>rej(e.error);r.onend=()=>rej("end");try{r.start()}catch(e){rej("no")}});
const stopListen=()=>{try{rec&&rec.abort()}catch(e){}rec=null};
const compare=(target,alts)=>{const t=norm(target);let best={s:-1};for(const a of alts){const h=new Set(norm(a));const m=t.map(w=>h.has(w));const s=Math.round(100*m.filter(Boolean).length/t.length);if(s>best.s)best={s,m,heard:a}}return best};
const hasAny=(alts,keys)=>alts.some(a=>{const w=norm(a);return keys.some(k=>w.includes(k.replace(/ё/g,"е")))});
const IC={play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l13 8-13 8z"/></svg>',spk:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 010 6M19 6a8 8 0 010 12"/></svg>',mic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3a3 3 0 013 3v6a3 3 0 01-6 0V6a3 3 0 013-3zM5 11a7 7 0 0014 0M12 18v3"/></svg>'};
const NOMIC="Mikrofon ishlamadi. Ovoz chiqarib ayting va o'zingizni baholang.";

/* ---------- navigatsiya ---------- */
let curTab="kurs",timers=[];
const clearTimers=()=>{timers.forEach(clearInterval);timers.forEach(clearTimeout);timers=[]};
const show=v=>{clearTimers();stopListen();stopVoice();$$(".view").forEach(x=>x.classList.toggle("on",x.id==="v-"+v));scrollTo(0,0)};
const go=v=>{curTab=v;$$("#tabs button").forEach(b=>b.classList.toggle("on",b.dataset.v===v));show(v);(RENDER[v]||(()=>{}))();LS.set("slg-tab",v)};
$$("#tabs button").forEach(b=>b.onclick=()=>go(b.dataset.v));
const play=html=>{show("play");$("#v-play").innerHTML=`<button class="back" id="bk">← Orqaga</button>`+html;$("#bk").onclick=()=>go(curTab)};
const unlocked=i=>i===0||(S.done[i-1]||0)>=70;
const openLessons=()=>C.map((_,i)=>i).filter(unlocked);
const allWords=()=>openLessons().flatMap(i=>C[i].w);
const allPhr=()=>openLessons().flatMap(i=>C[i].p);

/* ---------- KURS ---------- */
const stars=p=>p>=90?"★★★":p>=80?"★★☆":p>=70?"★☆☆":"";
const renderKurs=()=>{const cur=C.findIndex((_,i)=>!(S.done[i]>=70));
 $("#v-kurs").innerHTML=`${deferred?`<button class="review" id="inst"><span class="ico">📲</span><span><b>Ilovani o'rnatish</b><br><small>Telefon ekraniga ikonka bilan qo'shing</small></span></button>`:""}
 <button class="review" id="rev"><span class="ico">🔁</span><span><b>Kunlik takrorlash</b><br><small>O'tilgan so'z va iboralar, qiyinlari tez-tez qaytadi</small></span></button>
 <h2>Kurs: A1 → A2</h2><p class="hint" style="margin-top:0">Har bir dars: yangi so'zlar, grammatika, iboralar va mashq. 70% to'plasangiz keyingi dars ochiladi.</p>
 <div class="path">${C.map((L,i)=>{const u=unlocked(i),d=S.done[i]>=70;return`<button class="les ${d?"done":i===cur?"cur":""} ${u?"":"lock"}" data-i="${i}" ${u?"":"aria-disabled=true"}><span class="n">${d?"✓":u?i+1:"🔒"}</span><span><b>${i+1}. ${esc(L.t)}</b><small>${esc(L.d)}</small></span><span class="stars">${stars(S.done[i]||0)}</span></button>`}).join("")}</div>`;
 $$(".les").forEach(b=>b.onclick=()=>{const i=+b.dataset.i;if(!unlocked(i))return toast("Avval oldingi darsni tugating");openLesson(i)});
 $("#rev").onclick=()=>runEx(buildReview(),"Kunlik takrorlash",p=>{});
 $("#inst")&&($("#inst").onclick=doInstall)};

const openLesson=i=>{const L=C[i];
 play(`<h2>${i+1}. ${esc(L.t)}</h2><p class="hint" style="margin-top:0">So'zlarni bosing va tinglang. Keyin ovoz chiqarib takrorlang.</p>
 <h3>Yangi so'zlar</h3><div class="words">${L.w.map(([r,t,u])=>`<button class="word" data-s="${esc(r)}"><span class="r">${esc(acc(r))}</span><span class="t">${esc(t)}</span><span class="u">${esc(u)}</span></button>`).join("")}</div>
 <div class="card gram" style="margin-top:14px"><h3>📘 ${esc(L.g.h)}</h3><p style="margin:6px 0 0">${esc(L.g.x)}</p><div class="ex">${L.g.e.map(([r,u])=>`<div><button class="btn" style="min-height:36px;padding:0 10px" data-s="${esc(r)}">▶</button> <b>${esc(r)}</b> · ${esc(u)}</div>`).join("")}</div></div>
 <h3>Iboralar</h3>${L.p.map(([r,t,u])=>`<button class="phr" data-s="${esc(r)}"><span style="color:var(--blue)">${IC.spk.replace("<svg",'<svg width="22" height="22"')}</span><span><span class="r">${esc(acc(r))}</span><span class="u">${esc(t)} · ${esc(u)}</span></span></button>`).join("")}
 <button class="btn p wide" id="startEx" style="margin-top:10px;min-height:54px">Mashqni boshlash →</button>`);
 $$("[data-s]",$("#v-play")).forEach(b=>b.onclick=()=>speak(b.dataset.s));
 $("#startEx").onclick=()=>runEx(buildLesson(i),L.t,p=>{if(p>(S.done[i]||0)){S.done[i]=p;save()}if(p>=70&&i+1<C.length&&!(S.done[i+1]))toast("🔓 Keyingi dars ochildi!")})};

const buildLesson=i=>{const L=C[i],ws=L.w,ps=L.p,out=[];
 pick(ws,3).forEach(w=>out.push({k:"hear",ru:w[0],uz:w[2],o:pick(ws.filter(x=>x!==w),3).map(x=>x[2])}));
 pick(ws,2).forEach(w=>out.push({k:"pick",ru:w[0],uz:w[2],o:pick(ws.filter(x=>x!==w),3).map(x=>x[0])}));
 pick(ps,2).forEach(p=>out.push({k:"order",ru:p[0],uz:p[2]}));
 out.push({k:"order",ru:L.g.e[0][0],uz:L.g.e[0][1]});
 pick(ps,2).forEach(p=>out.push({k:"say",ru:p[0],tr:p[1],uz:p[2]}));
 return shuf(out.slice(0,-2)).concat(out.slice(-2))};
const buildReview=()=>{const ws=allWords(),ps=allPhr(),w8=a=>a.flatMap(x=>Array(Math.max(1,4-(S.box[boxKey(x[0])]||0))).fill(x));
 const W=w8(ws),P=w8(ps),out=[],seen=new Set(),take=(A)=>{for(let t=0;t<20;t++){const x=A[Math.floor(Math.random()*A.length)];if(!seen.has(x[0])){seen.add(x[0]);return x}}return A[0]};
 for(let n=0;n<3;n++){const w=take(W);out.push({k:"hear",ru:w[0],uz:w[2],o:pick(ws.filter(x=>x!==w),3).map(x=>x[2])})}
 for(let n=0;n<3;n++){const w=take(W);out.push({k:"pick",ru:w[0],uz:w[2],o:pick(ws.filter(x=>x!==w),3).map(x=>x[0])})}
 for(let n=0;n<2;n++){const p=take(P);out.push({k:"order",ru:p[0],uz:p[2]})}
 for(let n=0;n<2;n++){const p=take(P);out.push({k:"say",ru:p[0],tr:p[1],uz:p[2]})}
 return shuf(out)};

/* ---------- mashq ijrochisi ---------- */
const runEx=(items,title,onEnd)=>{let q=[...items],i=0,first=0,missed=new Set();const total=items.length;
 const next=()=>{if(i>=q.length)return finish();render(q[i])};
 const answer=(it,ok,fbHtml)=>{const fb=$("#fb");fb.className="fb on "+(ok?"good":"bad");
  fb.innerHTML=(ok?`<b style="color:var(--ok)">To'g'ri! 👏</b>`:`<b style="color:var(--red)">Xato.</b>`)+(fbHtml||"")+`<div class="row"><button class="btn ${ok?"ok":"p"} wide" id="cont">Davom etish</button></div>`;
  if(ok&&!missed.has(it))first++;if(!ok&&!missed.has(it)){missed.add(it);q.push(it)}mark(it.ru,ok);
  $("#cont").onclick=()=>{i++;next()};$("#cont").focus();fb.scrollIntoView({block:"nearest",behavior:"smooth"})};
 const head=()=>`<div class="prog"><div class="bar"><i style="width:${Math.round(100*Math.min(i,total)/q.length)}%"></i></div><span class="hearts">${Math.min(i+1,q.length)} / ${q.length}</span></div>`;
 const render=it=>{
  if(it.k==="hear"){const opts=shuf([it.uz,...it.o]);
   play(head()+`<p class="q">Tinglang va ma'nosini tanlang</p><button class="bigplay" id="pl">${IC.spk}</button><p class="center"><button class="btn" id="slow">🐢 Sekin</button></p><div class="opts">${opts.map(o=>`<button class="opt">${esc(o)}</button>`).join("")}</div><div class="fb" id="fb"></div>`);
   $("#pl").onclick=()=>speak(it.ru);$("#slow").onclick=()=>speak(it.ru,0.55);speak(it.ru);
   $$(".opt").forEach(b=>b.onclick=()=>{$$(".opt").forEach(x=>{x.disabled=true;if(x.textContent===it.uz)x.classList.add("right")});const ok=b.textContent===it.uz;if(!ok)b.classList.add("wrong");answer(it,ok,`<div class="w">${esc(acc(it.ru))}</div>`)})}
  else if(it.k==="pick"){const opts=shuf([it.ru,...it.o]);
   play(head()+`<p class="q">Ruscha qanday bo'ladi?</p><div class="card"><p class="ru" style="font-family:'PT Sans'">${esc(it.uz)}</p></div><div class="opts">${opts.map(o=>`<button class="opt ru-o" data-r="${esc(o)}">${esc(acc(o))}</button>`).join("")}</div><div class="fb" id="fb"></div>`);
   $$(".opt").forEach(b=>b.onclick=()=>{$$(".opt").forEach(x=>{x.disabled=true;if(x.dataset.r===it.ru)x.classList.add("right")});const ok=b.dataset.r===it.ru;if(!ok)b.classList.add("wrong");speak(it.ru);answer(it,ok)})}
  else if(it.k==="order"){const words=plain(it.ru).split(/\s+/);const extra=pick(allPhr().flatMap(p=>plain(p[0]).split(/\s+/)).filter(w=>!words.includes(w)),Math.min(2,Math.max(0,7-words.length)));
   const tiles=shuf([...words,...extra]);let built=[];
   play(head()+`<p class="q">Gapni ruscha tuzing</p><div class="card"><p style="font-size:20px;margin:0">${esc(it.uz)}</p></div><div class="slots" id="slots"></div><div class="bank" id="bank">${tiles.map((w,j)=>`<button class="tile" data-j="${j}">${esc(w)}</button>`).join("")}</div><div class="row"><button class="btn p wide" id="chk" disabled>Tekshirish</button></div><div class="fb" id="fb"></div>`);
   const draw=()=>{$("#slots").innerHTML=built.map((j,n)=>`<button class="tile" data-n="${n}">${esc(tiles[j])}</button>`).join("");$$("#bank .tile").forEach(b=>b.classList.toggle("used",built.includes(+b.dataset.j)));$("#chk").disabled=!built.length;
    $$("#slots .tile").forEach(b=>b.onclick=()=>{built.splice(+b.dataset.n,1);draw()})};
   $$("#bank .tile").forEach(b=>b.onclick=()=>{if(!built.includes(+b.dataset.j)){built.push(+b.dataset.j);speak(tiles[+b.dataset.j],1);draw()}});
   $("#chk").onclick=()=>{const ok=norm(built.map(j=>tiles[j]).join(" ")).join(" ")===norm(it.ru).join(" ");$("#chk").disabled=true;$$(".tile").forEach(t=>t.disabled=true);speak(it.ru);answer(it,ok,ok?"":`<div class="w">${esc(acc(it.ru))}</div>`)};draw()}
  else if(it.k==="say"){
   play(head()+`<p class="q">Tinglang va ovoz chiqarib ayting</p><div class="card"><p class="ru">${esc(acc(it.ru))}</p><p class="tr">${esc(it.tr)}</p><p class="uz">${esc(it.uz)}</p></div><div class="row"><button class="btn" id="pl">▶ Tinglash</button><button class="btn" id="slow">🐢 Sekin</button></div><button class="mic" id="mic" aria-label="Gapirish">${IC.mic}</button><p class="center hint">Mikrofonni bosing va gapiring</p><div class="row"><button class="btn wide" id="skip">Hozir gapira olmayman</button></div><div class="fb" id="fb"></div>`);
   $("#pl").onclick=()=>speak(it.ru);$("#slow").onclick=()=>speak(it.ru,0.55);speak(it.ru);
   $("#skip").onclick=()=>{i++;next()};
   $("#mic").onclick=async()=>{const m=$("#mic");m.classList.add("rec");try{const a=await listen();const b=compare(it.ru,a);m.classList.remove("rec");
     const ok=b.s>=70;const w=plain(it.ru).split(/\s+/);answer(it,ok,`<div class="score">${b.s}%</div><div class="w">${w.map((x,n)=>`<span class="${b.m[n]?"g":"b"}">${esc(x)}</span>`).join(" ")}</div><p class="hint">Eshitildi: «${esc(b.heard)}»</p>`)}
    catch(e){m.classList.remove("rec");const fb=$("#fb");fb.className="fb on";fb.innerHTML=`<p style="margin:0 0 8px">${NOMIC}</p><div class="row"><button class="btn ok" id="sy">Ha, to'g'ri aytdim</button><button class="btn" id="sn">Qiynaldim</button></div>`;
     $("#sy").onclick=()=>answer(it,true);$("#sn").onclick=()=>answer(it,false)}}}
 };
 const finish=()=>{const p=Math.round(100*first/total),xp=10+first*2;addXP(xp);onEnd(p);
  play(`<div class="result"><div style="font-size:54px">${p>=90?"🏆":p>=70?"🎉":"💪"}</div><div class="big">${p}%</div><p style="font-size:26px;color:var(--gold);margin:6px 0">${stars(p)||"☆☆☆"}</p><h2>${p>=70?"Barakalla!":"Yana bir urinib ko'ring"}</h2><p class="hint">${esc(title)} · +${xp} XP</p><div class="row"><button class="btn p wide" id="again">Qayta mashq</button><button class="btn wide" id="home">Kursga qaytish</button></div></div>`);
  $("#again").onclick=()=>runEx(items.map(x=>({...x})),title,onEnd);$("#home").onclick=()=>go("kurs")};
 next()};

/* ---------- O'YINLAR ---------- */
const GAMES=[
 ["chain","🔗","So'z zanjiri","Oxirgi harfga so'z ayting. Bot bilan navbatma-navbat. Lug'atni tez esga olishni o'rgatadi.","color-mix(in srgb,var(--red) 16%,var(--bg))"],
 ["quick","⚡","Tez javob","Savolga 10 soniyada ovoz bilan javob bering. Haqiqiy suhbat tezligiga o'rgatadi.","color-mix(in srgb,var(--gold) 20%,var(--bg))"],
 ["situ","🎭","Vaziyat","Hayotiy vaziyat: kafe, do'kon, shifokor. O'zingiz gap tuzib ayting.","color-mix(in srgb,var(--blue) 16%,var(--bg))"],
 ["race","🏁","Gap poygasi","60 soniyada iloji boricha ko'p gap tuzing.","color-mix(in srgb,var(--ok) 16%,var(--bg))"],
 ["mem","🃏","Juftini top","Ruscha so'zni tarjimasi bilan juftlang. Har bir so'z ovoz bilan.","color-mix(in srgb,var(--mute) 18%,var(--bg))"]];
const renderGames=()=>{$("#v-games").innerHTML=`<h2>O'yinlar</h2><p class="hint" style="margin-top:0">Gapirish va tinglashni o'yin orqali mashq qiling. O'yinlar o'tilgan darslar so'zlaridan foydalanadi.</p>
 <div class="games">${GAMES.map(([id,ic,t,d,bg])=>`<button class="game" data-g="${id}"><span class="gi" style="background:${bg}">${ic}</span><span><b>${t}</b><small>${d}</small></span><span class="best">${S.best[id]?"🏅 "+S.best[id]:""}</span></button>`).join("")}</div>
 ${SR?"":`<div class="note">Bu brauzerda ovozni tanish yo'q. O'yinlarda javobni yozib yoki o'zingizni baholab o'ynaysiz. To'liq ovozli o'yin uchun ilovani Android'da Chrome orqali o'rnating.</div>`}`;
 $$(".game").forEach(b=>b.onclick=()=>({chain:gChain,quick:gQuick,situ:gSitu,race:gRace,mem:gMem})[b.dataset.g]())};
const setBest=(id,v)=>{if(v>(S.best[id]||0)){S.best[id]=v;save();return true}return false};
const over=(id,score,xp,again,extra="")=>{addXP(xp);const rec=setBest(id,score);
 play(`<div class="result"><div style="font-size:54px">${rec?"🏅":"🎮"}</div><div class="big">${score}</div><p class="hint">${rec?"Yangi rekord!":"Rekord: "+(S.best[id]||0)} · +${xp} XP</p>${extra}<div class="row"><button class="btn p wide" id="again">Yana o'ynash</button><button class="btn wide" id="home">O'yinlarga qaytish</button></div></div>`);
 $("#again").onclick=again;$("#home").onclick=()=>go("games")};
const timerBar=(sec,onEnd)=>{const t0=Date.now();const el=$("#tm i");const h=setInterval(()=>{const left=sec-(Date.now()-t0)/1000;if(el)el.style.width=Math.max(0,100*left/sec)+"%";const n=$("#tmn");if(n)n.textContent=Math.ceil(Math.max(0,left));if(left<=0){clearInterval(h);onEnd()}},100);timers.push(h);return()=>{clearInterval(h);return Math.max(0,sec-(Date.now()-t0)/1000)}};

/* So'z zanjiri */
const firstL=w=>w[0]==="ё"?"е":w[0];
const lastL=w=>{w=w.replace(/ё/g,"е");for(let k=w.length-1;k>=0;k--)if(!"ьъый".includes(w[k])||k===0)return w[k];return w.at(-1)};
const gChain=()=>{const used=new Set();let need="",score=0,lives=3,stop=null,busy=false;const dict=new Map(CHAIN.map(([r,u])=>[r.replace(/ё/g,"е"),u]));
 play(`<h2>🔗 So'z zanjiri</h2><div class="big3"><div><b id="sc">0</b>so'z</div><div><span class="letter" id="lt">?</span><br>harf</div><div><b id="lv">❤️❤️❤️</b>jon</div></div><div class="timer" id="tm"><i></i></div><div class="chain" id="ch"></div><div class="fb" id="fb"></div><button class="mic" id="mic" aria-label="So'z aytish">${IC.mic}</button><div class="inrow"><input id="inp" lang="ru" placeholder="yoki yozing: слово" autocomplete="off" autocapitalize="off"><button class="btn p" id="send">→</button></div><p class="hint">Qoida: so'z oldingi so'zning oxirgi harfi bilan boshlansin (ь, ъ, ы, й hisobga olinmaydi). So'zlar takrorlanmaydi. Har navbatga 25 soniya.</p>`);
 const bub=(w,me)=>{const u=dict.get(w)||"";$("#ch").insertAdjacentHTML("beforeend",`<div class="bub ${me?"me":""}"><div class="r">${esc(w)}</div>${u?`<div class="u">${esc(u)}</div>`:""}</div>`);$("#ch").scrollTop=1e6};
 const msg=(t,bad)=>{const f=$("#fb");f.className="fb on "+(bad?"bad":"good");f.textContent=t};
 const life=()=>{lives--;$("#lv").textContent="❤️".repeat(Math.max(0,lives))+"🤍".repeat(3-Math.max(0,lives));if(lives<=0){end();return true}return false};
 const end=()=>{stop&&stop();stopListen();over("chain",score,5+score*3,gChain,`<p>Siz ${score} ta so'z aytdingiz.</p>`)};
 const botTurn=async(from)=>{if(!$("#ch"))return;const L=from?lastL(from):"";const opts=CHAIN.filter(([r])=>!used.has(r.replace(/ё/g,"е"))&&(!L||firstL(r.replace(/ё/g,"е"))===L));
  if(!opts.length){msg("Bot so'z topa olmadi. Siz yutdingiz! 🏆");score+=5;return end()}
  const [w]=opts[Math.floor(Math.random()*opts.length)];const wn=w.replace(/ё/g,"е");used.add(wn);bub(wn,false);need=lastL(wn);$("#lt").textContent=need.toUpperCase();
  await speak(w);if(!$("#ch"))return;stop=timerBar(25,()=>{msg("Vaqt tugadi!",true);if(!life())botTurn("")})};
 const tryWord=cands=>{if(busy)return;const ws=cands.map(a=>norm(a)[0]).filter(Boolean);if(!ws.length)return msg("Eshitilmadi, qaytadan ayting.",true);
  const w=ws.find(x=>firstL(x)===need&&!used.has(x)&&x.length>1);
  if(!w){const x=ws[0];msg(used.has(x)?`«${x}» oldin aytilgan.`:`«${x}» «${need.toUpperCase()}» harfi bilan boshlanmaydi.`,true);life();return}
  stop&&stop();busy=true;used.add(w);bub(w,true);score++;$("#sc").textContent=score;msg(dict.get(w)?`Zo'r! ${w} = ${dict.get(w)}`:"Zo'r!",false);
  timers.push(setTimeout(()=>{busy=false;botTurn(w)},700))};
 $("#mic").onclick=async()=>{const m=$("#mic");m.classList.add("rec");try{const a=await listen();tryWord(a)}catch(e){if(!SR)msg("Bu yerda mikrofon yo'q: so'zni yozing.",true)}finally{m.classList.remove("rec")}};
 const sendTxt=()=>{const v=$("#inp").value.trim();if(v){tryWord([v]);$("#inp").value=""}};$("#send").onclick=sendTxt;$("#inp").onkeydown=e=>{if(e.key==="Enter")sendTxt()};
 botTurn("")};

/* Tez javob */
const gQuick=()=>{const qs=pick(QUICK,8);let n=0,score=0,good=0;
 const round=async()=>{if(n>=qs.length)return over("quick",score,5+good*4,gQuick,`<p>${good} / ${qs.length} savolga javob berdingiz.</p>`);
  const [q,uz,keys,ans]=qs[n];
  play(`<h2>⚡ Tez javob</h2><div class="prog"><div class="bar"><i style="width:${100*n/qs.length}%"></i></div><span>${n+1}/${qs.length} · ${score} ball</span></div><div class="card center"><p class="ru">${esc(acc(q))}</p><button class="btn" id="tu">Tarjimasini ko'rish</button><p class="uz" id="uz" hidden>${esc(uz)}</p></div><div class="timer" id="tm"><i></i></div><p class="center" style="margin:0"><b id="tmn" style="font-size:22px">10</b> soniya</p><button class="mic" id="mic" aria-label="Javob berish">${IC.mic}</button><div class="row"><button class="btn wide" id="rep">▶ Savolni qayta eshitish</button></div><div class="fb" id="fb"></div>`);
  $("#tu").onclick=()=>{$("#uz").hidden=false;$("#tu").hidden=true};$("#rep").onclick=()=>speak(q);
  let done=false,stop;
  const res=(ok,heard)=>{if(done)return;done=true;const left=stop?stop():0;stopListen();const pts=ok?10+Math.round(left):0;score+=pts;if(ok)good++;
   const f=$("#fb");f.className="fb on "+(ok?"good":"bad");f.innerHTML=`${ok?`<b style="color:var(--ok)">Ajoyib! +${pts}</b>`:`<b style="color:var(--red)">Bu safar bo'lmadi</b>`}${heard?`<p class="hint">Eshitildi: «${esc(heard)}»</p>`:""}<p style="margin:6px 0 0">Namuna javob:</p><div class="w">${esc(acc(ans))}</div><div class="row"><button class="btn" id="pa">▶ Tinglash</button><button class="btn p" id="nx">Keyingi →</button></div>`;
   $("#pa").onclick=()=>speak(ans);$("#nx").onclick=()=>{n++;round()};speak(ans)};
  const hear=async()=>{const m=$("#mic");m.classList.add("rec");try{const a=await listen();m.classList.remove("rec");const ok=hasAny(a,keys)||norm(a[0]).length>=3;if(ok||norm(a[0]).length)res(ok,a[0])}catch(e){m.classList.remove("rec");if(!SR&&!done){const f=$("#fb");f.className="fb on";f.innerHTML=`<p style="margin:0 0 8px">${NOMIC}</p><div class="row"><button class="btn ok" id="sy">Javob berdim</button><button class="btn" id="sn">Bilmadim</button></div>`;$("#sy").onclick=()=>res(true);$("#sn").onclick=()=>res(false)}}};
  $("#mic").onclick=hear;
  await speak(q);if(done||!$("#tm"))return;stop=timerBar(10,()=>{if(!done)res(false)});if(SR)hear()};
 round()};

/* Vaziyat */
const gSitu=()=>{const qs=pick(SITU,5);let n=0,tot=0;
 const round=()=>{if(n>=qs.length){const p=Math.round(tot/qs.length);return over("situ",p,5+Math.round(p/5),gSitu,`<p>O'rtacha natija: ${p}%</p>`)}
  const s=qs[n];
  play(`<h2>🎭 Vaziyat</h2><div class="prog"><div class="bar"><i style="width:${100*n/qs.length}%"></i></div><span>${n+1}/${qs.length}</span></div><div class="card"><p class="q" style="margin:0">Vazifa:</p><p style="font-size:21px;margin:4px 0 0;font-weight:700">${esc(s.t)}</p></div><div class="row"><button class="btn" id="hint">💡 Yordamchi so'zlar</button><button class="btn" id="ex">👀 Namunani ko'rish</button></div><p id="hw" class="hint" hidden></p><button class="mic" id="mic" aria-label="Gapirish">${IC.mic}</button><p class="center hint">Ruscha gapiring. Kalit so'zlarni ishlatsangiz, ball olasiz.</p><div class="fb" id="fb"></div>`);
  $("#hint").onclick=()=>{const h=$("#hw");h.hidden=false;h.textContent="Kalit so'zlar: "+s.k.map(g=>g[0]).join(", ")};
  $("#ex").onclick=()=>{const h=$("#hw");h.hidden=false;h.innerHTML=`Namuna: <b style="font-family:'PT Serif'">${esc(acc(s.a))}</b>`;speak(s.a)};
  const res=(p,heard)=>{tot+=p;const f=$("#fb");f.className="fb on "+(p>=67?"good":"bad");f.innerHTML=`<div class="score">${p}%</div>${heard?`<p class="hint">Eshitildi: «${esc(heard)}»</p>`:""}<p style="margin:4px 0 0">Namuna javob:</p><div class="w">${esc(acc(s.a))}</div><div class="row"><button class="btn" id="pa">▶ Tinglash</button><button class="btn p" id="nx">Keyingi →</button></div>`;
   $("#pa").onclick=()=>speak(s.a);$("#nx").onclick=()=>{n++;round()};$("#mic").disabled=true};
  $("#mic").onclick=async()=>{const m=$("#mic");m.classList.add("rec");try{const a=await listen();m.classList.remove("rec");let best=0,h=a[0];for(const x of a){const c=s.k.filter(g=>hasAny([x],g)).length;if(c>best){best=c;h=x}}res(Math.round(100*best/s.k.length),h)}
   catch(e){m.classList.remove("rec");const f=$("#fb");f.className="fb on";f.innerHTML=`<p style="margin:0 0 8px">${NOMIC}</p><div class="row"><button class="btn ok" id="sy">Yaxshi aytdim</button><button class="btn" id="sm">Qisman</button><button class="btn" id="sn">Ayta olmadim</button></div>`;$("#sy").onclick=()=>res(100);$("#sm").onclick=()=>res(50);$("#sn").onclick=()=>res(0)}}};
 round()};

/* Gap poygasi */
const gRace=()=>{const ps=shuf(allPhr().concat(openLessons().flatMap(i=>C[i].g.e.map(([r,u])=>[r,"",u]))));let n=0,score=0;
 play(`<h2>🏁 Gap poygasi</h2><div class="big3"><div><b id="sc">0</b>gap</div><div><b id="tmn">60</b>soniya</div></div><div class="timer" id="tm"><i></i></div><div class="card"><p id="uz" style="font-size:20px;margin:0"></p></div><div class="slots" id="slots"></div><div class="bank" id="bank"></div><div class="row"><button class="btn wide" id="skip">O'tkazib yuborish</button></div>`);
 let tiles=[],built=[],cur;
 const load=()=>{cur=ps[n++%ps.length];tiles=shuf(plain(cur[0]).split(/\s+/));built=[];$("#uz").textContent=cur[2];draw()};
 const draw=()=>{$("#slots").innerHTML=built.map((j,k)=>`<button class="tile" data-n="${k}">${esc(tiles[j])}</button>`).join("");$("#bank").innerHTML=tiles.map((w,j)=>`<button class="tile ${built.includes(j)?"used":""}" data-j="${j}">${esc(w)}</button>`).join("");
  $$("#slots .tile").forEach(b=>b.onclick=()=>{built.splice(+b.dataset.n,1);draw()});
  $$("#bank .tile").forEach(b=>b.onclick=()=>{built.push(+b.dataset.j);if(built.length===tiles.length){if(norm(built.map(j=>tiles[j]).join(" ")).join(" ")===norm(cur[0]).join(" ")){score++;$("#sc").textContent=score;speak(cur[0],1.05);mark(cur[0],true);load()}else{$("#slots").style.borderColor="var(--red)";setTimeout(()=>{$("#slots")&&($("#slots").style.borderColor="");built=[];draw()},500)}}else draw()})};
 $("#skip").onclick=load;load();timerBar(60,()=>over("race",score,5+score*3,gRace,`<p>60 soniyada ${score} ta gap tuzdingiz.</p>`))};

/* Juftini top */
const gMem=()=>{const ws=pick(allWords(),6);const cards=shuf(ws.flatMap((w,i)=>[{i,ru:1,t:acc(w[0]),s:w[0]},{i,ru:0,t:w[2]}]));let sel=null,moves=0,left=ws.length,t0=Date.now();
 play(`<h2>🃏 Juftini top</h2><p class="hint" style="margin-top:0">Ruscha so'zni bosing (ovozi chiqadi), keyin uning tarjimasini toping.</p><div class="big3"><div><b id="mv">0</b>urinish</div><div><b id="lf">${left}</b>qoldi</div></div><div class="mem">${cards.map((c,k)=>`<button class="mc ${c.ru?"ru-c":""}" data-k="${k}">${esc(c.t)}</button>`).join("")}</div>`);
 $$(".mc").forEach(b=>b.onclick=()=>{const k=+b.dataset.k,c=cards[k];if(b.classList.contains("gone"))return;if(c.ru)speak(c.s);
  if(sel===null){sel=k;b.classList.add("sel");return}if(sel===k){sel=null;b.classList.remove("sel");return}
  const a=cards[sel],ab=$(`.mc[data-k="${sel}"]`);moves++;$("#mv").textContent=moves;
  if(a.i===c.i&&a.ru!==c.ru){[ab,b].forEach(x=>{x.classList.remove("sel");x.classList.add("gone")});left--;$("#lf").textContent=left;
   if(!left){const sec=Math.round((Date.now()-t0)/1000),sc=Math.max(10,120-moves*5-sec);setTimeout(()=>over("mem",sc,15,gMem,`<p>${moves} urinish, ${sec} soniya.</p>`),500)}}
  else{[ab,b].forEach(x=>x.classList.add("err"));setTimeout(()=>[ab,b].forEach(x=>x.classList.remove("err","sel")),500)}sel=null})};

/* ---------- SUHBAT ---------- */
let dk="Kafeda",me=1,hide=false,pos=-1;
const renderDlg=()=>{$("#v-dlg").innerHTML=`<h2>Suhbat mashqi</h2><p class="hint" style="margin-top:0">Rolni tanlang. Ilova suhbatdoshning gapini o'qiydi, siz o'zingiznikini ovoz chiqarib aytasiz. «Matnimni yashirish» bilan yoddan gapiring.</p>
 <div class="chips" id="dcats"></div><div class="row"><button class="btn" id="role"></button><button class="btn" id="hideme"></button></div><div class="dlg" id="dlg"></div>
 <div class="row"><button class="btn p" id="dgo">▶ Boshlash</button><button class="btn" id="dstep">Keyingi qator</button><button class="btn" id="drec">🎙 Aytdim, tekshir</button></div><div class="fb" id="dfb"></div>`;
 const cats=()=>{$("#dcats").innerHTML=Object.keys(D).map(c=>`<button class="chip ${c===dk?"on":""}" data-c="${esc(c)}">${esc(c)}</button>`).join("");$$("#dcats .chip").forEach(b=>b.onclick=()=>{dk=b.dataset.c;pos=-1;cats();draw()})};
 const mine=i=>i%2===me;
 const draw=()=>{$("#dfb").className="fb";$("#dlg").innerHTML=D[dk].map(([w,ru,uz],i)=>`<button class="msg ${mine(i)?"me":""} ${mine(i)&&hide&&i>=pos?"hide":""} ${i===pos?"cur":""}" data-i="${i}"><div class="who">${mine(i)?"Siz":esc(acc(w))}</div><div class="r">${esc(acc(ru))}</div><div class="u">${esc(uz)}</div></button>`).join("");
  $$("#dlg .msg").forEach(m=>m.onclick=()=>speak(D[dk][+m.dataset.i][1]));$("#role").textContent="Mening rolim: "+(me?"B":"A");$("#hideme").textContent="Matnimni yashirish: "+(hide?"ha":"yo'q")};
 const step=async()=>{pos++;if(pos>=D[dk].length){pos=-1;draw();$("#dfb").className="fb on good";$("#dfb").textContent="Suhbat tugadi! Rolni almashtirib qayta urinib ko'ring.";addXP(8);return}
  draw();$("#dlg .cur")?.scrollIntoView({block:"center",behavior:"smooth"});
  if(!mine(pos)){await speak(D[dk][pos][1]);if($("#dlg"))step()}else{$("#dfb").className="fb on";$("#dfb").textContent="Sizning navbatingiz: qatorni ovoz chiqarib ayting, keyin «Aytdim, tekshir» yoki «Keyingi qator»ni bosing."}};
 $("#dgo").onclick=()=>{pos=-1;step()};$("#dstep").onclick=step;
 $("#drec").onclick=async()=>{const i=pos>=0&&mine(pos)?pos:D[dk].findIndex((_,j)=>mine(j));const t=D[dk][i][1],f=$("#dfb");f.className="fb on";f.textContent="Gapiring...";
  try{const a=await listen();const b=compare(t,a);f.className="fb on "+(b.s>=70?"good":"bad");f.innerHTML=`<div class="score">${b.s}%</div><div class="w">${plain(t).split(/\s+/).map((x,n)=>`<span class="${b.m[n]?"g":"b"}">${esc(x)}</span>`).join(" ")}</div>`;if(b.s>=70&&pos>=0)setTimeout(step,1200)}
  catch(e){f.textContent=NOMIC}};
 $("#role").onclick=()=>{me=1-me;pos=-1;draw()};$("#hideme").onclick=()=>{hide=!hide;draw()};cats();draw()};

/* ---------- TALAFFUZ va sozlamalar ---------- */
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent),standalone=matchMedia("(display-mode: standalone)").matches||navigator.standalone;
const renderMore=()=>{$("#v-more").innerHTML=`<h2>Talaffuz</h2><p class="hint" style="margin-top:0">O'zbek tilida yo'q yoki boshqacha aytiladigan tovushlar. So'zni bosing va tinglang.</p>
 ${R.map(([h,p,ex])=>`<div class="rule"><h3>${esc(h)}</h3><p>${esc(p)}</p><div class="exw">${ex.map(w=>`<button data-w="${esc(w)}">${esc(acc(w))}</button>`).join("")}</div></div>`).join("")}
 <h2>Sozlamalar</h2>
 <div class="set"><span>Ovoz tezligi</span><input type="range" id="rate" min="0.5" max="1.1" step="0.1" value="${S.rate}" aria-label="Ovoz tezligi"><span id="rv">${S.rate}</span></div>
 ${standalone?"":deferred?`<button class="btn p wide" id="inst2">📲 Ilovani telefonga o'rnatish</button>`:isIOS?`<div class="note">iPhone'ga o'rnatish: Safari'da «Ulashish» ⬆️ tugmasini bosing, so'ng «Bosh ekranga qo'shish»ni tanlang.</div>`:`<div class="note">O'rnatish: Chrome menyusi ⋮ → «Ilovani o'rnatish» yoki «Bosh ekranga qo'shish».</div>`}
 <div class="note">Rus ovozi eshitilmasa: telefon Sozlamalari → Til → Matnni nutqqa (TTS) bo'limidan rus tilini yuklab oling.</div>
 <div class="row"><button class="btn wide" id="reset">Natijalarni o'chirish</button></div>
 <p class="hint"><a href="privacy.html" style="color:var(--blue)">Maxfiylik siyosati</a> · Слушаю и говорю v1.0</p>`;
 $$("[data-w]",$("#v-more")).forEach(b=>b.onclick=()=>speak(b.dataset.w,0.7));
 $("#rate").oninput=e=>{S.rate=+e.target.value;$("#rv").textContent=S.rate;save()};
 $("#inst2")&&($("#inst2").onclick=doInstall);
 $("#reset").onclick=()=>{if(confirm("Barcha natijalar, XP va ochilgan darslar o'chiriladi. Davom etasizmi?")){localStorage.removeItem("slg");location.reload()}}};

const RENDER={kurs:renderKurs,games:renderGames,dlg:renderDlg,more:renderMore};

/* ---------- o'rnatish (PWA) ---------- */
let deferred=null;
addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferred=e;if(curTab==="kurs"&&$("#v-kurs").classList.contains("on"))renderKurs()});
const doInstall=async()=>{if(!deferred)return;deferred.prompt();await deferred.userChoice;deferred=null;RENDER[curTab]()};
addEventListener("appinstalled",()=>toast("Ilova o'rnatildi! 🎉"));
if("serviceWorker" in navigator&&location.protocol!=="file:")addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));

go(LS.get("slg-tab","kurs"));
}
