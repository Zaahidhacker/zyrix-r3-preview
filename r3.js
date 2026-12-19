/* Zyrix R3 — vanilla. One rAF scroll loop; transform/opacity only; gated WebGL. */
(() => {
'use strict';
const $=(s,c=document)=>c.querySelector(s), $$=(s,c=document)=>[...c.querySelectorAll(s)];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const fine=matchMedia('(hover:hover) and (pointer:fine)');
const saveData=navigator.connection?.saveData===true;
const lowHW=(navigator.hardwareConcurrency||8)<=2 && (navigator.deviceMemory||8)<=2;
const lite=reduced.matches||saveData||lowHW;
if(lite)document.documentElement.dataset.lite='';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const fmt=n=>Math.round(n).toLocaleString('en-US');
function toast(msg){const t=$('#toast');t.textContent=msg;t.hidden=false;clearTimeout(t._h);t._h=setTimeout(()=>t.hidden=true,2600);}

/* lazy WebGL bundles (kept Three.js gear flight + OGL dot-silk) */
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.append(s);});}
const self=document.currentScript;
if(!lite && innerWidth>730){
  const go=()=>{loadScript(self.dataset.wavesSrc).catch(()=>{});loadScript(self.dataset.flightSrc).catch(()=>{});};
  'requestIdleCallback' in window?requestIdleCallback(go,{timeout:1200}):setTimeout(go,350);
}

/* heading word split + reveals */
$$('.mask-h').forEach(h=>{const walk=n=>{[...n.childNodes].forEach(c=>{if(c.nodeType===3){const f=document.createDocumentFragment();c.textContent.split(/(\s+)/).forEach(w=>{if(!w.trim()){f.append(w);return;}const s=document.createElement('span');s.className='w';s.textContent=w;f.append(s);});c.replaceWith(f);}else if(c.nodeType===1)walk(c);});};walk(h);
  $$('.w',h).forEach((w,i)=>w.style.transitionDelay=Math.min(i*28,140)+'ms');});
const revealEls=$$('.reveal,.mask-h');
let revealIO=null;
/* Failsafe reveals only elements at/above the viewport (or just below it);
   below-fold elements keep their IntersectionObserver scroll reveal. */
const revealNear=()=>revealEls.forEach(el=>{if(el.classList.contains('in'))return;
  const r=el.getBoundingClientRect();
  if(r.top<innerHeight*1.05){el.classList.add('in');revealIO?.unobserve(el);}});
if('IntersectionObserver' in window){
  revealIO=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');revealIO.unobserve(e.target);}}),{threshold:.01,rootMargin:'0px 0px 14% 0px'});
  revealEls.forEach(el=>{const r=el.getBoundingClientRect();
    if(r.top<innerHeight&&r.bottom>0)el.classList.add('in');else revealIO.observe(el);});
  setTimeout(revealNear,1200);
  /* Anchor jumps land instantly with the target already readable: pre-reveal
     the target (container + heading words, no transition/delay), jump without
     smooth-scroll transit, then instant-reveal anything else now in view.
     Normal slow scroll keeps the IntersectionObserver motion untouched. */
  const instantReveal=el=>{el.classList.add('instant','in');revealIO?.unobserve(el);};
  const instantInView=()=>revealEls.forEach(el=>{
    if(el.classList.contains('in'))return;
    const r=el.getBoundingClientRect();
    if(r.top<innerHeight&&r.bottom>0)instantReveal(el);});
  const revealTarget=()=>{const id=location.hash.slice(1);
    const t=id&&document.getElementById(id);if(!t)return;
    revealEls.forEach(el=>{if(el===t||t.contains(el))instantReveal(el);});
    /* hashchange / anchor-load: land instantly too, no smooth-scroll transit */
    const rootEl=document.documentElement,prev=rootEl.style.scrollBehavior;
    rootEl.style.scrollBehavior='auto';
    t.scrollIntoView({behavior:'instant',block:'start'});
    rootEl.style.scrollBehavior=prev;
    instantInView();};
  addEventListener('hashchange',revealTarget);
  $$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
    const id=a.getAttribute('href').slice(1);if(!id)return;
    const t=document.getElementById(id);if(!t)return;
    e.preventDefault();
    revealEls.forEach(el=>{if(el===t||t.contains(el))instantReveal(el);});
    const rootEl=document.documentElement,prev=rootEl.style.scrollBehavior;
    rootEl.style.scrollBehavior='auto';
    t.scrollIntoView({behavior:'instant',block:'start'});
    rootEl.style.scrollBehavior=prev;
    history.pushState(null,'','#'+id);
    instantInView();
  }));
  revealTarget();
  /* Programmatic / scrollbar jumps (large one-frame delta) also land readable;
     small-delta slow scrolling keeps its reveal motion. */
  let revealTick=false,lastRevealY=scrollY;
  addEventListener('scroll',()=>{if(revealTick)return;revealTick=true;
    requestAnimationFrame(()=>{revealTick=false;
      const jumped=Math.abs(scrollY-lastRevealY)>innerHeight*.9;
      lastRevealY=scrollY;
      if(jumped)instantInView();else revealNear();});},{passive:true});
}else revealEls.forEach(el=>el.classList.add('in'));

/* counters */
const cio=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;cio.unobserve(e.target);
  const el=e.target,end=+el.dataset.count,pre=el.dataset.prefix||'',suf=el.dataset.suffix||'',t0=performance.now();
  if(reduced.matches){el.textContent=pre+fmt(end)+suf;return;}
  const tick=t=>{const p=clamp((t-t0)/1400,0,1),ease=1-Math.pow(1-p,3);el.textContent=pre+fmt(end*ease)+suf;if(p<1)requestAnimationFrame(tick);};
  requestAnimationFrame(tick);}),{threshold:.5});
$$('[data-count]').forEach(el=>cio.observe(el));

/* nav: sliding highlight, letter swap, flyout, shrink */
const nav=$('.primary-nav'),hl=$('.nav-highlight');
$$('.primary-nav a').forEach(a=>{
  a.innerHTML=[...a.textContent].map(ch=>`<span class="swap-wrap"><span class="swap-char">${ch===' '?'&nbsp;':ch}</span></span>`).join('');
  a.addEventListener('pointerenter',()=>{hl.style.opacity=1;hl.style.left=a.offsetLeft+'px';hl.style.width=a.offsetWidth+'px';
    $$('.swap-char',a).forEach((c,i)=>{c.style.transitionDelay=(i*22)+'ms';c.style.transform='translateY(-2px)';});
    if(a.textContent.includes('Capabilities'))$('#navFlyout').hidden=false;});
  a.addEventListener('pointerleave',()=>{$$('.swap-char',a).forEach(c=>c.style.transform='');});
});
$$('.primary-nav a').forEach(a=>a.addEventListener('focus',()=>{
  if(a.textContent.includes('Capabilities'))$('#navFlyout').hidden=false;}));
nav.addEventListener('focusout',e=>{if(!nav.contains(e.relatedTarget)&&!$('#navFlyout').contains(e.relatedTarget))$('#navFlyout').hidden=true;});
nav.addEventListener('pointerleave',()=>{hl.style.opacity=0;setTimeout(()=>{if(!$('#navFlyout').matches(':hover'))$('#navFlyout').hidden=true;},260);});
$('#navFlyout').addEventListener('pointerleave',()=>$('#navFlyout').hidden=true);

/* mobile menu */
const menu=$('#mobileMenu'),menuBtn=$('#menuBtn');
function setMenu(open){menu.hidden=!open;menuBtn.setAttribute('aria-expanded',open);document.body.style.overflow=open?'hidden':'';if(open)$('#menuClose').focus();}
menuBtn.addEventListener('click',()=>setMenu(true));
$('#menuClose').addEventListener('click',()=>setMenu(false));
$$('#mobileMenu a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));
addEventListener('keydown',e=>{if(e.key==='Escape'){setMenu(false);$('#briefPopover').hidden=true;const bb=$('#briefBackdrop');if(bb)bb.hidden=true;document.body.style.overflow='';}});

/* pointer systems: spotlight, tilt/glare, magnet, cursor */
if(fine.matches && !reduced.matches){
  $$('.spot,.spotlight-btn').forEach(el=>el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect();
    el.style.setProperty('--mx',((e.clientX-r.left)/r.width*100)+'%');el.style.setProperty('--my',((e.clientY-r.top)/r.height*100)+'%');}));
  $$('.tilt').forEach(el=>{el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect();
      const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
      el.style.transform=`perspective(1000px) rotateY(${x*7}deg) rotateX(${-y*7}deg) translateY(-3px)`;});
    el.addEventListener('pointerleave',()=>el.style.transform='');});
  $$('.magnet').forEach(el=>{el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect();
      el.style.transform=`translate(${(e.clientX-r.left-r.width/2)*.22}px,${(e.clientY-r.top-r.height/2)*.32}px)`;});
    el.addEventListener('pointerleave',()=>el.style.transform='');});
  const dot=$('.cursor-dot'),ring=$('.cursor-ring'),label=$('.cursor-ring em');
  let mx=innerWidth/2,my=innerHeight/2,rx=mx,ry=my;
  addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY;document.querySelector('.cursor').classList.add('on');dot.style.transform=`translate(${mx}px,${my}px)`;});
  (function cursorLoop(){rx=lerp(rx,mx,.16);ry=lerp(ry,my,.16);ring.style.transform=`translate(${rx}px,${ry}px)`;requestAnimationFrame(cursorLoop);})();
  $$('a,button,[data-cursor]').forEach(el=>{el.addEventListener('pointerenter',()=>{const t=el.dataset?.cursor;label.textContent=t||'';ring.classList.toggle('big',!!t);});
    el.addEventListener('pointerleave',()=>ring.classList.remove('big'));});
  /* footer magnetic letters */
  $$('#footerWord span').forEach(s=>{s.addEventListener('pointerenter',()=>s.style.transform='translateY(-14px) scale(1.04)');
    s.addEventListener('pointerleave',()=>s.style.transform='');});
}

/* scramble / encrypt */
const GLYPHS='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@$';
function scramble(el,final){if(reduced.matches)return;let frame=0;clearInterval(el._sc);
  el._sc=setInterval(()=>{frame++;el.textContent=[...final].map((ch,i)=>i<frame/2||ch===' '?ch:GLYPHS[Math.random()*GLYPHS.length|0]).join('');
    if(frame/2>=final.length){el.textContent=final;clearInterval(el._sc);}},34);}
$$('[data-scramble]').forEach(el=>{const f=el.textContent;el.closest('a').addEventListener('pointerenter',()=>scramble(el,f));});
$$('.encrypt').forEach(el=>{const span=$('span',el),f=el.dataset.encrypt;
  el.addEventListener('pointerenter',()=>scramble(span,f));});

/* services hover image reveal / trail */
const preview=$('#indexPreview'),pimg=$('img',preview);
if(fine.matches){$$('#indexList a').forEach(a=>{a.addEventListener('pointerenter',()=>{pimg.src=a.dataset.img;preview.classList.add('on');});
    a.addEventListener('pointerleave',()=>preview.classList.remove('on'));});
  $('#indexList').addEventListener('pointermove',e=>{preview.style.left=(e.clientX+26)+'px';preview.style.top=(e.clientY-110)+'px';
    preview.style.transform=`rotate(${clamp(e.movementX*.25,-7,7)}deg)`;});}

/* marquee + ribbon velocity/inertia */
function makeMarquee(track,pauseBtn,speed){if(!track)return null;
  track.innerHTML+=track.innerHTML;let x=0,paused=false,boost=0;
  pauseBtn?.addEventListener('click',()=>{paused=!paused;pauseBtn.setAttribute('aria-pressed',paused);
    pauseBtn.textContent=paused?pauseBtn.textContent.replace('Pause','Play'):pauseBtn.textContent.replace('Play','Pause');});
  return{step(vel){if(paused||reduced.matches)return;boost=lerp(boost,clamp(vel*.55,-26,26),.06);
    x-=speed+boost;const half=track.scrollWidth/2;if(-x>=half)x+=half;if(x>0)x-=half;
    track.style.transform=`translateX(${x}px) skewX(${clamp(-boost*.22,-5,5)}deg)`;}};}
const marquee=makeMarquee($('#marqueeTrack'),$('#marqueePause'),.85);
const ribbon=makeMarquee($('#ribbonTrack'),$('#ribbonPause'),.55);

/* process tabs */
const stepText=['Agree on the pages, features, price and timeline.','Review the design, then test the site and its integrations.','Approve the build, launch it and receive your production files.'];
const tabs=$$('.tabs button'),glide=$('.tabs-glide');
let tabLockUntil=0;
function setStep(i,manual){if(manual)tabLockUntil=Date.now()+9000;
  tabs.forEach((t,j)=>t.setAttribute('aria-selected',i===j));
  const t=tabs[i];glide.style.left=t.offsetLeft+'px';glide.style.width=t.offsetWidth+'px';
  const p=$('#processPanel');p.style.opacity=0;setTimeout(()=>{p.textContent=stepText[i];p.style.opacity=1;},reduced.matches?0:160);}
tabs.forEach((t,i)=>t.addEventListener('click',()=>setStep(i,true)));requestAnimationFrame(()=>setStep(0));

/* scroll-reveal paragraph words */
const srt=$('#scrollRevealText');
if(srt)srt.innerHTML=srt.textContent.trim().split(/\s+/).map(w=>`<span class="w">${w}</span>`).join(' ');
const srtWords=srt?$$('.w',srt):[];

/* ---- charts: one config drives results + dashboard ---- */
const CHART={market:[{n:'Starter',m:30000,z:15000},{n:'Business',m:60000,z:30000},{n:'Commerce',m:150000,z:75000},{n:'Custom',m:300000,z:150000}],
 dash:{7:{stats:[['Orders','128','+12.4%',1],['Revenue (LKR)','486,200','+9.1%',1],['WhatsApp leads','74','+18.0%',1],['Avg. order (LKR)','3,798','-1.2%',0]],line:[12,18,15,24,21,30,36],delta:'+12.4%'},
       30:{stats:[['Orders','512','+21.7%',1],['Revenue (LKR)','1.94M','+16.3%',1],['WhatsApp leads','301','+24.5%',1],['Avg. order (LKR)','3,789','+0.8%',1]],line:[40,52,47,66,61,80,95,88,104,118],delta:'+21.7%'},
       90:{stats:[['Orders','1,438','+34.2%',1],['Revenue (LKR)','5.46M','+29.8%',1],['WhatsApp leads','862','+41.0%',1],['Avg. order (LKR)','3,797','+1.9%',1]],line:[90,120,108,150,142,190,176,230,262,310],delta:'+34.2%'}}};
const mc=$('#marketChart'),tip=$('#chartTooltip');let chartMode='bars';
function renderMarket(){const max=300000;
  mc.innerHTML=CHART.market.map(d=>`<div class="bar-row"><span class="mono">${d.n}</span><div class="bar-pair">
   <div class="bar market" data-v="Market estimate — LKR ${fmt(d.m)}${d.n==='Custom'?'+':''}" style="width:0" data-w="${d.m/max*82}"></div>
   <div class="bar zyrix" data-v="Zyrix — LKR ${fmt(d.z)}${d.n==='Custom'?'+':''} · ${d.n==='Starter'?'5 days':d.n==='Business'?'7–10 days':d.n==='Commerce'?'10–14 days':'scoped'}" style="width:0" data-w="${d.z/max*82}"><span>${fmt(d.z)}${d.n==='Custom'?'+':''}</span></div>
   </div></div>`).join('');
  requestAnimationFrame(()=>$$('.bar',mc).forEach((b,i)=>setTimeout(()=>b.style.width=b.dataset.w+'%',i*90)));
  $$('.bar',mc).forEach(b=>{b.addEventListener('pointermove',e=>{tip.hidden=false;tip.textContent=b.dataset.v;
      tip.style.left=(e.clientX+14)+'px';tip.style.top=(e.clientY+14)+'px';});
    b.addEventListener('pointerleave',()=>tip.hidden=true);});}
renderMarket();
function renderMarketLine(){const W=640,H=300,pad=54,max=320000;
  const X=i=>pad+i*(W-pad*1.4)/(CHART.market.length-1),Y=v=>H-44-(v/max)*(H-92);
  const line=key=>CHART.market.map((d,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(d[key]).toFixed(1)).join(' ');
  const pts=(key,cls,label,dy)=>CHART.market.map((d,i)=>`<circle cx="${X(i)}" cy="${Y(d[key])}" r="6" class="${cls}"><title>${label} ${d.n} — LKR ${fmt(d[key])}${d.n==='Custom'?'+':''}</title></circle><text x="${X(i)}" y="${Y(d[key])+dy}" text-anchor="middle" class="chart-pt-label">${fmt(d[key]/1000)}k${d.n==='Custom'?'+':''}</text>`).join('');
  mc.innerHTML=`<svg class="chart-line-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Line chart of market estimate versus Zyrix price by package">
   ${[0,100000,200000,300000].map(v=>`<line x1="${pad}" x2="${W-pad*.4}" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(247,245,242,.09)"/><text x="${pad-8}" y="${Y(v)+4}" text-anchor="end" class="chart-pt-label">${v/1000}k</text>`).join('')}
   <path d="${line('m')}" fill="none" stroke="#8f8d8b" stroke-width="3" stroke-dasharray="7 6" stroke-linecap="round"/>
   <path d="${line('z')}" fill="none" stroke="#ff6b3d" stroke-width="3.5" stroke-linecap="round"/>
   <style>.chart-pt-label{fill:#c3c1bf;font:12px 'JetBrains Mono',monospace}.pt-m{fill:#101113;stroke:#8f8d8b;stroke-width:2.5}.pt-z{fill:#101113;stroke:#ff8c23;stroke-width:2.5}</style>
   ${pts('m','pt-m','Market estimate',-14)}${pts('z','pt-z','Zyrix',26)}
   ${CHART.market.map((d,i)=>`<text x="${X(i)}" y="${H-14}" text-anchor="middle" class="chart-pt-label">${d.n.toUpperCase()}</text>`).join('')}</svg>`;}
$('#chartTypeBtn').addEventListener('click',e=>{chartMode=chartMode==='bars'?'line':'bars';
  e.target.textContent='View: '+(chartMode==='bars'?'Bars':'Line');e.target.setAttribute('aria-pressed',chartMode!=='bars');
  mc.style.transform='none';
  if(chartMode==='line')renderMarketLine();else renderMarket();
  toast(chartMode==='line'?'Line view — market estimate vs Zyrix':'Bar view — market estimate vs Zyrix');});
/* donut + heatmap */
const dio=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){$('#donutFg').style.strokeDashoffset=157;dio.disconnect();}}),{threshold:.4});
dio.observe($('.donut-card'));
(()=>{const h=$('#heatmap');let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  h.innerHTML=Array.from({length:84},(_,i)=>{const day=i%7,hour=(i/7|0);const peak=Math.exp(-((hour-6)**2)/9)*(day<5?1:.55);
    return `<i style="--a:${(.06+peak*.85*rnd()).toFixed(2)}"></i>`;}).join('');})();

/* dashboard */
function renderDash(period){const d=CHART.dash[period];
  $('#statGrid').innerHTML=d.stats.map(s=>`<div class="stat-card"><span class="mono">${s[0]}</span><strong>${s[1]}</strong><span class="delta-chip ${s[3]?'':'down'}">${s[2]}</span></div>`).join('');
  $('#dashDelta').textContent=d.delta;
  const pts=d.line,max=Math.max(...pts)*1.15,W=560,H=180;
  const xy=pts.map((v,i)=>[i/(pts.length-1)*(W-30)+15,H-18-(v/max)*(H-44)]);
  const path=xy.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
  $('#dashChart').innerHTML=`<defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff4d29" stop-opacity=".38"/><stop offset="1" stop-color="#ff4d29" stop-opacity="0"/></linearGradient></defs>
   ${[0,1,2,3].map(i=>`<line x1="15" x2="${W-15}" y1="${30+i*42}" y2="${30+i*42}" stroke="rgba(247,245,242,.08)"/>`).join('')}
   <path d="${path} L${W-15} ${H-14} L15 ${H-14} Z" fill="url(#ag)"/>
   <path class="dash-line" d="${path}" fill="none" stroke="#ff6b3d" stroke-width="3" stroke-linecap="round"/>
   ${xy.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="#101113" stroke="#ff8c23" stroke-width="2.5"><title>${Math.round(p[1])} (illustrative)</title></circle>`).join('')}`;
  const line=$('.dash-line');if(line&&!reduced.matches){const L=line.getTotalLength();
    line.style.strokeDasharray=L;line.style.strokeDashoffset=L;line.getBoundingClientRect();
    line.style.transition='stroke-dashoffset 1.2s cubic-bezier(.23,1,.32,1)';line.style.strokeDashoffset=0;}
  $('#dashRows').innerHTML=[['#1042','WhatsApp','PayHere','12,450','Paid'],['#1041','Store','LankaQR','8,900','Paid'],
   ['#1040','WhatsApp','Card','21,300','Paid'],['#1039','Store','PayHere','5,650','Pending']]
   .map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td class="num">${r[3]}</td><td><span class="status ${r[4]==='Pending'?'pend':''}">${r[4]}</span></td></tr>`).join('');}
renderDash(7);
$$('[data-period]').forEach(b=>b.addEventListener('click',()=>{
  $$('[data-period]').forEach(x=>x.setAttribute('aria-pressed',x===b));
  const grid=$('#statGrid');grid.classList.add('skeleton');
  setTimeout(()=>{grid.classList.remove('skeleton');renderDash(b.dataset.period);},reduced.matches?0:380);}));
$$('[data-view]').forEach(b=>b.addEventListener('click',()=>{
  $$('[data-view]').forEach(x=>x.setAttribute('aria-pressed',x===b));
  $('#dashCard').classList.toggle('mobile-view',b.dataset.view==='mobile');}));

/* pricing odometer + jelly toggle */
function buildOdometer(el,value){const str=fmt(value);
  el.innerHTML=[...str].map(ch=>/\d/.test(ch)
    ?`<span class="digit">${Array.from({length:10},(_,i)=>`<i>${i}</i>`).join('')}</span>`:`<span>${ch}</span>`).join('');
  requestAnimationFrame(()=>{let di=0;$$('.digit',el).forEach(d=>{const digit=str.replace(/\D/g,'')[di++];
    d.style.transform=`translateY(-${digit*1.18}em)`;});});}
$$('.odometer').forEach(el=>buildOdometer(el,+el.dataset.full));
const jellyThumb=$('.jelly-thumb'),jellyBtns=$$('.jelly-toggle button');
function setJelly(btn){jellyBtns.forEach(b=>b.setAttribute('aria-pressed',b===btn));
  jellyThumb.style.left=btn.offsetLeft+'px';jellyThumb.style.width=btn.offsetWidth+'px';
  const split=btn.dataset.mode==='split';
  $$('.odometer').forEach(el=>buildOdometer(el,+(split?el.dataset.split:el.dataset.full)));
  $('#pricingModeNote').textContent=split?'50% TO START · 50% ON DELIVERY — AMOUNTS SHOWN ARE THE FIRST HALF':'ONE-TIME · LKR 15,000–150,000+';
  if(location.hash!=='#pricing')history.replaceState(null,'','#pricing');}
jellyBtns.forEach(b=>b.addEventListener('click',()=>setJelly(b)));
requestAnimationFrame(()=>{const b=jellyBtns[0];jellyThumb.style.left=b.offsetLeft+'px';jellyThumb.style.width=b.offsetWidth+'px';});

/* concepts: filter/layout/shuffle/dialog/counter */
const stackWrap=$('#stackWrap'),cards=$$('.stack-card');
const visibleCards=()=>$$('.stack-card',stackWrap).filter(c=>!c.hidden);
function conceptFeedback(msg){stackWrap.classList.remove('flash');void stackWrap.offsetWidth;
  stackWrap.classList.add('flash');setTimeout(()=>stackWrap.classList.remove('flash'),750);
  stackWrap.scrollIntoView({behavior:reduced.matches?'auto':'smooth',block:'start'});
  if(msg)toast(msg);}
function updateConceptMeta(current){const vis=visibleCards();
  const cur=clamp(current??0,0,Math.max(0,vis.length-1));
  $('#conceptCounter').textContent=String(vis.length?cur+1:0).padStart(2,'0')+' / '+String(vis.length).padStart(2,'0');
  $('#conceptDots').innerHTML=vis.map((_,i)=>`<i class="${i===cur?'on':''}"></i>`).join('');}
updateConceptMeta(0);
$$('[data-filter]').forEach(b=>b.addEventListener('click',()=>{
  $$('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',x===b));
  cards.forEach(c=>c.hidden=b.dataset.filter!=='all'&&c.dataset.kind!==b.dataset.filter);
  const n=visibleCards().length;updateConceptMeta(0);
  conceptFeedback('Showing '+n+' concept'+(n===1?'':'s')+(b.dataset.filter==='all'?'':' — '+b.textContent.trim()));}));
$$('[data-layout]').forEach(b=>b.addEventListener('click',()=>{
  $$('[data-layout]').forEach(x=>x.setAttribute('aria-pressed',x===b));stackWrap.dataset.layout=b.dataset.layout;
  updateConceptMeta(0);conceptFeedback(b.textContent.trim()+' layout — '+visibleCards().length+' concepts');}));
$('#shuffleBtn').addEventListener('click',()=>{const vis=visibleCards();if(vis.length<2)return;
  stackWrap.classList.add('shuffling');
  setTimeout(()=>{let order=[...vis];
    do{for(let i=order.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[order[i],order[j]]=[order[j],order[i]];}}
    while(order.every((c,i)=>c===vis[i]));
    order.forEach(c=>stackWrap.append(c));
    stackWrap.classList.remove('shuffling');updateConceptMeta(0);
    conceptFeedback('Shuffled — '+$('h3',order[0]).textContent+' now leads the deck');
  },reduced.matches?0:260);});
const dlg=$('#conceptDialog');let dlgIdx=0;
function openConcept(i){dlgIdx=(i+cards.length)%cards.length;const c=cards[dlgIdx];
  $('#dialogTitle').textContent=$('h3',c).textContent;
  const img=$('#dialogImg');img.src=$('img',c).src;img.alt=$('img',c).alt;
  if(!dlg.open)dlg.showModal();}
$$('.concept-open').forEach((b,i)=>b.addEventListener('click',()=>openConcept(i)));
$('#dialogClose').addEventListener('click',()=>dlg.close());
$('#dialogPrev').addEventListener('click',()=>openConcept(dlgIdx-1));
$('#dialogNext').addEventListener('click',()=>openConcept(dlgIdx+1));
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();});
/* compare slider */
const cmp=$('#compareRange'),cmpFrame=$('#compareFrame');
cmp.addEventListener('input',()=>cmpFrame.style.setProperty('--split',cmp.value+'%'));

/* FAQ accordion */
$$('.faq-item>button').forEach(btn=>btn.addEventListener('click',()=>{
  const item=btn.parentElement,open=item.classList.contains('open');
  $$('.faq-item').forEach(i=>{i.classList.remove('open');$('button',i)?.setAttribute('aria-expanded','false');});
  if(!open){item.classList.add('open');btn.setAttribute('aria-expanded','true');}}));

/* copy email + QR */
$('#copyEmail').addEventListener('click',async e=>{const btn=e.target;
  try{await navigator.clipboard.writeText(btn.dataset.copy);btn.textContent='Copied ✓';toast('Copied to clipboard');}
  catch{toast('Copy failed — long-press the address');}
  setTimeout(()=>btn.textContent='Copy email',2200);});
(()=>{const host=$('.qr-code');if(!host)return;
  try{if(typeof window.qrcode!=='function')throw 0;const qr=window.qrcode(0,'M');
    qr.addData(host.dataset.qr);qr.make();
    host.innerHTML=qr.createSvgTag({cellSize:4,margin:0});}
  catch{$('.whatsapp-qr').hidden=true;}})();

/* ---- AI assistant scripted demo ---- */
const ANSWERS={
 store:{steps:['Reading your goal','Matching a package','Checking payments','Drafting your plan'],state:'searching',
  text:'For an online store, Commerce is the fit: products and inventory, PayHere, LankaQR and card payments, plus an orders dashboard. Delivery is 10–14 days.',
  card:'<strong>Commerce — LKR 75,000</strong><br>Market estimate LKR 150,000 · 10–14 days<br>50% to start (LKR 37,500) · 50% on delivery'},
 price:{steps:['Loading packages','Comparing market rates','Drafting your plan'],state:'thinking',
  text:'One-time pricing, half the 2026 market rate: Starter LKR 15,000 (one page, 5 days), Business LKR 30,000 (five pages, 7–10 days), Commerce LKR 75,000 (store, 10–14 days), Custom LKR 150,000+ (ordering and web apps, scoped).',
  card:'<strong>From LKR 15,000</strong><br>50% TO START · 50% ON DELIVERY'},
 time:{steps:['Checking build queue','Estimating scope','Drafting your plan'],state:'thinking',
  text:'Starter launches in 5 days. Business takes 7–10 days, Commerce 10–14 days, and Custom is scoped to your project. Your free plan arrives within 24 hours of messaging us.',
  card:'<strong>5 days</strong> — Starter delivery<br>Response within 24 hours'},
 pay:{steps:['Checking payment options','Drafting your plan'],state:'searching',
  text:'You pay 50% to start and 50% after approval, before launch and handover. Your customers can pay by PayHere, LankaQR and cards on Commerce and Custom builds.',
  card:'<strong>50 / 50</strong><br>Pay 50% to start, 50% after approval'}};
const PERSONAS={
 Planner:{greet:'Planner here — I turn goals into a package, timeline and next step. What are you building?',
  steps:['Reading your goal','Sequencing the build','Drafting your plan'],
  body:{store:'Here is the sequence I would run: scope the catalogue first, review the design, test PayHere, LankaQR and card checkout, then launch. Commerce covers the whole path in 10–14 days.',
   price:'Start with the smallest package that covers your goal — you can grow into the next tier later. Every tier is one-time, fixed in writing before we start.',
   time:'The plan: agree scope today, review the design, test the integrations, launch on the agreed date. Starter is the fastest path at 5 days.',
   pay:'The plan protects you: 50% to start design, and the balance only after you approve the build, before launch and handover.'},
  extra:{store:'<ol class="plan-steps"><li>Scope catalogue + price, in writing</li><li>Design review</li><li>Test payments + WhatsApp ordering</li><li>Launch in 10–14 days</li></ol>',
   price:'<ol class="plan-steps"><li>Pick the tier that fits the goal</li><li>Fixed scope + total, in writing</li><li>50% to start · 50% after approval</li></ol>',
   time:'<ol class="plan-steps"><li>Free plan within 24 hours</li><li>Starter live in 5 days</li><li>Business 7–10 · Commerce 10–14 days</li></ol>',
   pay:'<ol class="plan-steps"><li>50% to start design</li><li>Approve the finished build</li><li>Balance, then launch + handover</li></ol>'}},
 Pricing:{greet:'Pricing here — exact LKR figures, market comparison, no vague quotes. Ask me what it costs.',
  steps:['Loading exact prices','Comparing market estimates','Totalling your halves'],
  body:{store:'Commerce is LKR 75,000 against a LKR 150,000 market estimate — you keep LKR 75,000. Your first half is LKR 37,500, the second half only after approval.',
   price:'Every tier is exactly half its market estimate, one-time. No monthly package fee hiding underneath.',
   time:'Faster also costs less here: Starter is LKR 15,000 and 5 days; each bigger tier adds scope, not just days.',
   pay:'Split in two: half to start, half after approval. On Commerce that is LKR 37,500 + LKR 37,500 — nothing more for the agreed scope.'},
  extra:{store:'<table class="price-table"><tr><th>Commerce</th><th>Market</th><th>Zyrix</th></tr><tr><td>Online store</td><td><s>LKR 150,000</s></td><td><strong>LKR 75,000</strong></td></tr><tr><td>To start</td><td>—</td><td>LKR 37,500</td></tr></table>',
   price:'<table class="price-table"><tr><th>Package</th><th>Market</th><th>Zyrix</th></tr><tr><td>Starter</td><td><s>30,000</s></td><td><strong>15,000</strong></td></tr><tr><td>Business</td><td><s>60,000</s></td><td><strong>30,000</strong></td></tr><tr><td>Commerce</td><td><s>150,000</s></td><td><strong>75,000</strong></td></tr><tr><td>Custom</td><td><s>300,000+</s></td><td><strong>150,000+</strong></td></tr></table>',
   time:'<table class="price-table"><tr><th>Package</th><th>Price (LKR)</th><th>Delivery</th></tr><tr><td>Starter</td><td>15,000</td><td>5 days</td></tr><tr><td>Business</td><td>30,000</td><td>7–10 days</td></tr><tr><td>Commerce</td><td>75,000</td><td>10–14 days</td></tr></table>',
   pay:'<table class="price-table"><tr><th>Stage</th><th>Share</th><th>When</th></tr><tr><td>Start</td><td>50%</td><td>Design begins</td></tr><tr><td>Balance</td><td>50%</td><td>After approval</td></tr></table>'}},
 Builder:{greet:'Builder here — I talk stack, integrations and what actually gets built. Ask me how it works.',
  steps:['Checking integrations','Mapping the build','Drafting your plan'],
  body:{store:'What gets built: product catalogue and inventory, checkout wired to PayHere, LankaQR and cards, WhatsApp ordering, and an admin dashboard for orders.',
   price:'Price follows build scope — pages, store features and integrations — fixed in writing. Technical SEO and analytics are included in the build, not sold as extras.',
   time:'Build order: design review first, then the site and its integrations are tested — WhatsApp, payments, analytics — before anything launches.',
   pay:'Customer payments run through PayHere, LankaQR and cards on Commerce and Custom. Your own payment to Zyrix stays 50% to start, 50% after approval.'},
  extra:{store:'<ul class="spec-list"><li><span>Catalogue</span>Products + inventory</li><li><span>Checkout</span>PayHere · LankaQR · cards</li><li><span>Orders</span>Admin dashboard + WhatsApp</li></ul>',
   price:'<ul class="spec-list"><li><span>Included</span>Technical SEO + analytics</li><li><span>Design</span>Custom, mobile-first, no templates</li><li><span>Handover</span>Your production files</li></ul>',
   time:'<ul class="spec-list"><li><span>Phase 1</span>Design review</li><li><span>Phase 2</span>Build + integration tests</li><li><span>Phase 3</span>Approve, launch, hand over</li></ul>',
   pay:'<ul class="spec-list"><li><span>Gateways</span>PayHere · LankaQR · cards</li><li><span>Leads</span>WhatsApp ordering flow</li><li><span>Terms</span>50% start · 50% on approval</li></ul>'}}};
let persona='Planner',aiBusy=false,context=12;
$$('[data-persona]').forEach(b=>b.addEventListener('click',()=>{persona=b.dataset.persona;
  $$('[data-persona]').forEach(x=>x.setAttribute('aria-pressed',x===b));
  $('#aiStatus').textContent=persona+' persona — answers change with the persona';
  const first=$('#aiThread .msg-bot p');
  if(first&&$('#aiThread').children.length===1)first.textContent=PERSONAS[persona].greet;
  toast(persona+' persona — ask a question to hear the difference');}));
function addMsg(html,who){const d=document.createElement('div');d.className='msg msg-'+who;d.innerHTML=html;
  $('#aiThread').append(d);d.scrollIntoView({behavior:reduced.matches?'auto':'smooth',block:'nearest'});return d;}
const wait=ms=>new Promise(r=>setTimeout(r,reduced.matches?10:ms));
async function ask(key,label){if(aiBusy)return;aiBusy=true;
  const a=ANSWERS[key]||ANSWERS.price,orb=$('#aiOrb'),status=$('#aiStatus'),stepsEl=$('#aiSteps');
  addMsg(`<p>${label}</p>`,'user');
  orb.dataset.state=a.state;status.textContent=(a.state==='searching'?'Searching packages…':'Thinking…');
  stepsEl.hidden=false;stepsEl.innerHTML=PERSONAS[persona].steps.map(s=>`<li>${s}</li>`).join('');
  const items=$$('li',stepsEl);
  for(const li of items){li.classList.add('on');await wait(420);li.classList.remove('on');li.classList.add('done');}
  orb.dataset.state='writing';status.textContent='Writing your plan…';
  const msg=addMsg('<p></p>','bot'),p=$('p',msg);
  const fullText=PERSONAS[persona].body[key]||a.text;const words=fullText.split(' ');
  for(let i=0;i<words.length;i+=3){p.textContent=words.slice(0,i+3).join(' ');await wait(46);}
  p.textContent=fullText;
  msg.insertAdjacentHTML('beforeend',`${PERSONAS[persona].extra[key]||''}<div class="answer-card">${a.card}</div>
   <div class="approve-card"><span>Send this plan request to Zyrix on WhatsApp?</span>
   <button class="btn btn-orange btn-sm approve-btn" type="button">Approve</button></div>`);
  const card=$('.approve-card',msg);
  $('.approve-btn',card).addEventListener('click',()=>{card.classList.add('done');
    card.innerHTML='<span>Approved in demo — in the real build this opens WhatsApp to +94 72 055 1707.</span> <a class="btn btn-orange btn-sm" href="https://wa.me/94720551707?text=Hi%20Zyrix%2C%20I%27d%20like%20a%20free%20project%20plan.">Open WhatsApp</a>';});
  orb.dataset.state='done';status.textContent='Done — '+persona+' persona, scripted demo, real prices';
  context=clamp(context+22,0,100);$('#contextFill').style.width=context+'%';
  setTimeout(()=>{orb.dataset.state='idle';},2600);aiBusy=false;}
$$('[data-q]').forEach(b=>b.addEventListener('click',()=>ask(b.dataset.q,b.textContent.trim())));
$('#aiForm').addEventListener('submit',e=>{e.preventDefault();const v=$('#aiInput').value.trim();if(!v)return;
  $('#aiInput').value='';const s=v.toLowerCase();
  const key=/store|shop|sell|commerce/.test(s)?'store':/pay|payment|deposit|half/.test(s)?'pay':/fast|long|time|launch|day/.test(s)?'time':'price';
  ask(key,v.replace(/</g,'&lt;'));});

/* brief popover */
const brief=$('#briefPopover');
const briefBackdrop=$('#briefBackdrop');
$('#briefOpen').addEventListener('click',()=>{brief.hidden=false;briefBackdrop.hidden=false;document.body.style.overflow='hidden';$('#briefName').focus();});
function closeBrief(){brief.hidden=true;briefBackdrop.hidden=true;document.body.style.overflow='';}
briefBackdrop.addEventListener('click',closeBrief);
$('#briefClose').addEventListener('click',closeBrief);
$('#briefForm').addEventListener('submit',e=>{e.preventDefault();
  const name=$('#briefName').value.trim(),goal=$('#briefGoal').value.trim(),err=$('#briefError');
  if(!goal){err.hidden=false;err.textContent='Tell us what you would like to build — one line is enough.';$('#briefGoal').focus();return;}
  err.hidden=true;
  const text=`Hi Zyrix, I'd like a free project plan.\nPackage: ${$('#briefPackage').value}\nBusiness: ${name||'—'}\nGoal: ${goal}\nExisting website: ${$('#briefExisting').checked?'Yes':'No'}`;
  $('#briefPreview').textContent=text;
  $('#briefWhats').href='https://wa.me/94720551707?text='+encodeURIComponent(text);
  $$('.brief-step').forEach(s=>s.hidden=s.dataset.step!=='2');
  $$('.stepper li').forEach(li=>li.classList.toggle('on',li.dataset.s==='2'));});
$('#briefEdit').addEventListener('click',()=>{$$('.brief-step').forEach(s=>s.hidden=s.dataset.step!=='1');
  $$('.stepper li').forEach(li=>li.classList.toggle('on',li.dataset.s==='1'));});
$('#briefCopy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('#briefPreview').textContent);toast('Brief copied.');}
  catch{toast('Copy failed — select the text manually');}});

/* agent island */
const island=$('#agentIsland'),islandActions=$('.island-actions');
let islandOpenY=null,islandTimer=null;
function closeIsland(){islandActions.hidden=true;$('#islandToggle').setAttribute('aria-expanded','false');
  islandOpenY=null;clearTimeout(islandTimer);}
$('#islandToggle').addEventListener('click',()=>{const open=islandActions.hidden;
  if(open){islandActions.hidden=false;$('#islandToggle').setAttribute('aria-expanded','true');
    islandOpenY=scrollY;clearTimeout(islandTimer);islandTimer=setTimeout(closeIsland,4500);}
  else closeIsland();});

/* island auto-hide: never occlude pricing (Custom price) */
(()=>{const grid=$('.pricing-grid');if(!grid||!island)return;
  new IntersectionObserver(es=>es.forEach(e=>{
    island.classList.toggle('island-hidden',e.isIntersecting);
    if(e.isIntersecting)closeIsland();
  }),{threshold:0,rootMargin:'-8% 0px -8% 0px'}).observe(grid);})();

/* contact dot grid canvas */
(()=>{const canvas=$('.contact-grid');if(!canvas||lite||!fine.matches)return;const ctx=canvas.getContext('2d');
  let w,h,pts=[],mx=-999,my=-999,running=false;
  function size(){const r=canvas.parentElement.getBoundingClientRect();w=canvas.width=r.width;h=canvas.height=r.height;
    pts=[];for(let x=26;x<w;x+=34)for(let y=26;y<h;y+=34)pts.push([x,y]);}
  size();addEventListener('resize',size);
  canvas.parentElement.addEventListener('pointermove',e=>{const r=canvas.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top;});
  function draw(){if(!running)return;ctx.clearRect(0,0,w,h);
    for(const[x,y]of pts){const d=Math.hypot(x-mx,y-my),a=clamp(1-d/220,0,1);
      ctx.fillStyle=`rgba(255,${100+a*60|0},41,${.07+a*.75})`;
      ctx.beginPath();ctx.arc(x,y,1.4+a*2.6,0,7);ctx.fill();}
    requestAnimationFrame(draw);}
  new IntersectionObserver(es=>es.forEach(e=>{running=e.isIntersecting&&!document.hidden;if(running)draw();})).observe(canvas);})();

/* ---- single damped scroll loop ---- */
let lastY=scrollY,vel=0,smoothY=scrollY;
const progressBar=$('.scroll-progress i'),navPill=$('#navPill'),heroArt=$('.hero-art'),
 heroCopy=$('.hero-copy'),dash=$('#dashCard'),beamFill=$('#beamFill'),beamDot=$('#beamDot'),
 processGrid=$('.process-grid'),steps=$$('.process-step'),mobileBar=$('#mobileWaBar'),
 promiseCards=$$('.promise-card'),stackCards=cards;
function frame(){
  const y=scrollY;vel=lerp(vel,y-lastY,.12);lastY=y;smoothY=lerp(smoothY,y,.14);
  const max=document.documentElement.scrollHeight-innerHeight;
  progressBar.style.width=(max>0?y/max*100:0)+'%';
  navPill.classList.toggle('shrunk',y>90);
  if(islandOpenY!==null&&Math.abs(y-islandOpenY)>520)closeIsland();
  const contactEl=$('#contact'),footerEl=$('.footer');
  const nearEnd=(contactEl&&contactEl.getBoundingClientRect().top<innerHeight*.72)||
    (footerEl&&footerEl.getBoundingClientRect().top<innerHeight);
  mobileBar.classList.toggle('show',y>innerHeight*.85&&!nearEnd);
  marquee?.step(vel);ribbon?.step(vel);
  if(!reduced.matches){
    const hp=clamp(smoothY/innerHeight,0,1);
    if(heroArt)heroArt.style.transform=`translateY(${hp*90}px) scale(${1+hp*.14}) rotate(${hp*2}deg)`;
    if(heroCopy){heroCopy.style.transform=`translateY(${hp*-46}px)`;heroCopy.style.opacity=1-hp*.55;}
    /* dashboard container-scroll flatten */
    const dr=dash.getBoundingClientRect(),dp=clamp((innerHeight-dr.top)/(innerHeight*.95),0,1);
    dash.style.transform=`rotateX(${(1-dp)*14}deg) translateY(${(1-dp)*40}px)`;
    /* tracing beam + active process step */
    const pr=processGrid.getBoundingClientRect();
    const pp=clamp((innerHeight*.62-pr.top)/Math.max(1,pr.height-innerHeight*.3),0,1);
    beamFill.style.height=(pp*100)+'%';beamDot.style.top=`calc(${pp*100}% - 6px)`;
    const active=clamp(Math.floor(pp*3.001),0,2);
    steps.forEach((s,i)=>s.classList.toggle('active',i===active));
    if(steps[active]&&Date.now()>tabLockUntil&&frame._lastStep!==active){frame._lastStep=active;
      tabs.forEach((t,j)=>t.setAttribute('aria-selected',active===j));
      glide.style.left=tabs[active].offsetLeft+'px';glide.style.width=tabs[active].offsetWidth+'px';
      $('#processPanel').textContent=stepText[active];}
    /* scroll-reveal words */
    if(srtWords.length){const r=srt.getBoundingClientRect();
      const p=clamp((innerHeight*.92-r.top)/(innerHeight*.42),0,1);
      const n=Math.floor(p*srtWords.length);
      srtWords.forEach((w,i)=>w.style.opacity=i<n?1:.38);}
    /* promise fan */
    const fan=$('#promiseFan');if(fan){const r=fan.getBoundingClientRect();
      const p=clamp((innerHeight-r.top)/(innerHeight*.8),0,1);
      promiseCards.forEach((c,i)=>{if(c.matches(':hover'))return;
        c.style.transform=`rotate(${(i-1.5)*3.2*(1-p)}deg) translateY(${(1-p)*44}px)`;});}
    /* concept stack scale-down + counter/dots */
    if(stackWrap.dataset.layout==='stack'){const vis=visibleCards();let current=0;
      vis.forEach((c,i)=>{const r=c.getBoundingClientRect();
        const p=clamp((140-r.top)/420,0,1);
        c.style.transform=`scale(${1-p*.055}) translateY(${p*-8}px)`;
        c.style.filter=`brightness(${1-p*.28})`;
        if(r.top<innerHeight*.55)current=i;});
      if(frame._conceptCur!==current||frame._conceptN!==vis.length){
        frame._conceptCur=current;frame._conceptN=vis.length;updateConceptMeta(current);}}
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();
