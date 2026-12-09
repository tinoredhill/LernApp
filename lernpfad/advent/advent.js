/* Adventskalender «Die Spur des Chlouse-Sacks» · Lernpfad 9a
   Inhalte sind verschluesselt (daten.json): Tag n mit dem Codewort von Tag n-1,
   die Aufloesung von Tag n mit dem Codewort von Tag n (PBKDF2-SHA256, AES-GCM).
   Fortschritt bleibt nur auf diesem Geraet. */
'use strict';
const $=s=>document.querySelector(s),NS='http://www.w3.org/2000/svg';
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY='lernpfad-advent-v1';
const FARBEN=[['rot','Rot','#e5484d'],['blau','Blau','#3e8ef7'],['gruen','Grün','#2fbf71'],['gelb','Gelb','#f5c542']];
const LOCK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const CHECK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const STAR='<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5-4.9-4.5 6.6-.8z" fill="#f5c542" stroke="#7a5a00" stroke-width="1.2" stroke-linejoin="round"/></svg>';
/* Etikett-Lage je Station: [dx,dy,anker] */
const LP={1:[0,-58,'middle'],2:[-28,22,'end'],3:[-28,-4,'end'],4:[28,-12,'start'],5:[0,-52,'middle'],6:[30,8,'start'],7:[28,12,'start'],8:[24,30,'start'],9:[-22,-12,'end'],10:[28,-10,'start'],11:[0,42,'middle'],12:[28,-4,'start'],13:[-28,30,'end'],14:[28,6,'start']};
let D=null,store={cw:{}};
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&s.cw&&typeof s.cw==='object')store=s}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(store))}catch(e){}};
/* Sperre: nach 2 Fehlversuchen 60 Sekunden Pause, Zaehler pro Tag, lokal gespeichert */
const MAXF=2,PAUSE=60000;let pauseUhr=null;
const fehlVon=n=>{if(!store.fehl||typeof store.fehl!=='object')store.fehl={};return store.fehl[n]||{c:0,bis:0}};
const rest=n=>Math.max(0,(fehlVon(n).bis||0)-Date.now());
function fehlZaehlen(n){const f=fehlVon(n);f.c=(f.c||0)+1;if(f.c>=MAXF){f.c=0;f.bis=Date.now()+PAUSE}store.fehl[n]=f;save();return rest(n)>0}
function fehlWeg(n){if(store.fehl&&store.fehl[n]){delete store.fehl[n];save()}}
function pause(n,fb,bt,inp){clearInterval(pauseUhr);const sl=$('#sl');
 const tick=()=>{if(!document.body.contains(fb)){clearInterval(pauseUhr);return}const r=rest(n);
  if(r<=0){clearInterval(pauseUhr);bt.disabled=false;inp.disabled=false;if(sl)sl.disabled=false;fb.innerHTML='<div class="fb ok"><b>Weiter geht’s!</b>Ihr könnt es jetzt nochmals versuchen.</div>';return}
  bt.disabled=true;inp.disabled=true;if(sl)sl.disabled=true;
  fb.innerHTML='<div class="fb no pause"><b>Kurze Pause, das Schloss muss sich erholen.</b>Zweimal hat es nicht gepasst. Prüft in der Zwischenzeit nochmals alle vier Teile. Weiter in <span class="countdown">'+Math.ceil(r/1000)+'</span> Sekunden.</div>'};
 tick();pauseUhr=setInterval(tick,1000)}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function norm(s){return String(s||'').normalize('NFC').toUpperCase().replace(/Ä/g,'AE').replace(/Ö/g,'OE').replace(/Ü/g,'UE').replace(/ß/g,'SS').replace(/[^A-Z0-9]/g,'')}
function heute(){const p={};new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Zurich',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).forEach(x=>p[x.type]=x.value);return p.year+'-'+p.month+'-'+p.day}
/* Krypto */
const enc=new TextEncoder(),dec=new TextDecoder();
const ub=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function oeffnen(blob,wort){
 try{const base=await crypto.subtle.importKey('raw',enc.encode(norm(wort)),'PBKDF2',false,['deriveKey']);
  const k=await crypto.subtle.deriveKey({name:'PBKDF2',salt:ub(blob.s),iterations:D.iter,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt']);
  const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:ub(blob.i)},k,ub(blob.d));return JSON.parse(dec.decode(pt))}catch(e){return null}}
/* Zustand eines Tages: done, open, datum (noch nicht dran), kette (Codewort vom Vortag fehlt) */
function stand(t){if(store.cw[t.n])return 'done';if(heute()<t.datum)return 'datum';if(t.n>1&&!store.cw[t.n-1])return 'kette';return 'open'}
const nameVon=t=>t.n===6?'?':t.name;
function el(t,a,p){const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
function trail(pts){let d=`M${pts[0].x} ${pts[0].y}`;for(let i=0;i<pts.length-1;i++){const p0=pts[i-1]||pts[i],p1=pts[i],p2=pts[i+1],p3=pts[i+2]||p2,t=.18;
 d+=` C${(p1.x+(p2.x-p0.x)*t).toFixed(1)} ${(p1.y+(p2.y-p0.y)*t).toFixed(1)} ${(p2.x-(p3.x-p1.x)*t).toFixed(1)} ${(p2.y-(p3.y-p1.y)*t).toFixed(1)} ${p2.x} ${p2.y}`}return d}
const geh=n=>{location.hash='#tag-'+n};
function karte(){
 $('#v-tag').hidden=true;$('#v-karte').hidden=false;
 $('#trail').setAttribute('d',trail(D.tage));
 const S=$('#stations'),L=$('#labels'),LD=$('#leads');S.innerHTML='';L.innerHTML='';LD.innerHTML='';
 const info=D.tage.map(t=>({t,z:stand(t)}));
 info.forEach(({t,z})=>{const open=z==='open',done=z==='done',w=t.n===6;
  const g=el('g',{class:'st'+(open?' open':'')+(done?' done':'')+(w?' wende':''),'data-n':t.n,tabindex:'0',role:'button','aria-label':`Tag ${t.n}: ${nameVon(t)}, ${open?'offen':done?'geschafft':'gesperrt'}`},S);
  if(open)el('circle',{class:'puls',cx:t.x,cy:t.y,r:17},g);
  el('circle',{class:'dot',cx:t.x,cy:t.y,r:open?17:13},g);
  const nr=el('text',{class:'nr',x:t.x,y:t.y},g);nr.textContent=w?'?':t.n;
  if(!open&&!done){const k=el('g',{class:'lock',transform:`translate(${t.x+7} ${t.y+5})`},g);el('rect',{x:0,y:4,width:11,height:8,rx:1.5},k);el('path',{d:'M2.5 4V2.5a3 3 0 0 1 6 0V4'},k)}
  el('circle',{class:'hit',cx:t.x,cy:t.y,r:26},g);
  g.onclick=()=>geh(t.n);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();geh(t.n)}};
 });
 /* Etiketten ohne Ueberlappung setzen: Wunschlage zuerst, sonst die erste freie Lage */
 const BASIS=[[24,-4,'start'],[-24,-4,'end'],[0,-36,'middle'],[0,34,'middle'],[20,-28,'start'],[20,24,'start'],[-20,-28,'end'],[-20,24,'end']];
 const KAND=n=>[LP[n]].concat(BASIS,BASIS.map(([x,y,a])=>[x*1.9,y*1.7,a]),BASIS.map(([x,y,a])=>[x*2.8,y*2.4,a]),BASIS.map(([x,y,a])=>[x*3.8,y*3.2,a]));
 const platz=[],pad=4,ov=(a,b)=>Math.max(0,Math.min(a.x2,b.x2)-Math.max(a.x1,b.x1))*Math.max(0,Math.min(a.y2,b.y2)-Math.max(a.y1,b.y1));
 const reihe=info.slice().sort((a,b)=>(b.z==='open')-(a.z==='open')||a.t.n-b.t.n);
 reihe.forEach(({t,z})=>{const open=z==='open',done=z==='done',w=t.n===6;
  const lg=el('g',{class:'lbl'+(open?' open':'')+(done?' done':''),'data-n':t.n},L);
  const r=el('rect',{rx:7},lg),t1=el('text',{},lg),t2=el('text',{class:'d'},lg);
  t1.textContent=nameVon(t);
  t2.textContent=open?t.kurz+' · offen':done?t.kurz+' ✓':z==='kette'?t.kurz+' · gesperrt':(w?'ab '+t.kurz+' · Ort geheim':'ab '+t.kurz);
  let best=null;
  for(const [dx,dy,an] of KAND(t.n)){const lx=t.x+dx,ly=t.y+dy;
   [t1,t2].forEach((e,i)=>{e.setAttribute('x',lx);e.setAttribute('y',ly+i*17);e.setAttribute('text-anchor',an)});
   const bb=lg.getBBox(),R={x1:bb.x-7,y1:bb.y-4,x2:bb.x+bb.width+7,y2:bb.y+bb.height+4};
   let k=0;if(R.x1<4||R.y1<4||R.x2>996||R.y2>666)k+=1e6;
   platz.forEach(q=>k+=ov(R,{x1:q.x1-pad,y1:q.y1-pad,x2:q.x2+pad,y2:q.y2+pad})*10);
   D.tage.forEach(u=>{const rr=u.n===t.n?(open?20:16):17;k+=ov(R,{x1:u.x-rr,y1:u.y-rr,x2:u.x+rr,y2:u.y+rr})*(u.n===t.n?40:40)});
   if(!best||k<best.k)best={k,dx,dy,an,R};if(k===0)break}
  const lx=t.x+best.dx,ly=t.y+best.dy;[t1,t2].forEach((e,i)=>{e.setAttribute('x',lx);e.setAttribute('y',ly+i*17);e.setAttribute('text-anchor',best.an)});
  const R=best.R;platz.push(R);r.setAttribute('x',R.x1);r.setAttribute('y',R.y1);r.setAttribute('width',R.x2-R.x1);r.setAttribute('height',R.y2-R.y1);
  const cx=Math.max(R.x1,Math.min(t.x,R.x2)),cy=Math.max(R.y1,Math.min(t.y,R.y2));
  if(Math.hypot(cx-t.x,cy-t.y)>(open?20:16))el('line',{class:'lead',x1:t.x,y1:t.y,x2:cx,y2:cy},LD);
  lg.onclick=()=>geh(t.n);
 });
 $('#days').innerHTML=D.tage.map(t=>{const z=stand(t),nm=esc(nameVon(t));
  return z==='open'?`<button class="day open" data-n="${t.n}"><b>${t.kurz}</b><small>${nm}<br>offen</small></button>`
  :z==='done'?`<button class="day done" data-n="${t.n}"><b>${t.kurz}</b><small>${CHECK} ${nm}</small></button>`
  :`<button class="day" data-n="${t.n}" aria-label="${nm}, gesperrt"><b>${t.kurz}</b><small>${LOCK} ${nm}</small></button>`}).join('');
 document.querySelectorAll('#days .day').forEach(b=>b.onclick=()=>geh(+b.dataset.n));
 document.title='Adventskalender · Die Spur des Chlouse-Sacks';
}
function kopf(t,unter){return `<header class="xhead"><a class="back" href="#karte" aria-label="Zurück zur Karte">‹</a><div><div class="xbrand"><i></i>Tag ${t.n} · ${t.wt}, ${t.lang}</div><h1>${esc(unter.h1)}</h1><p id="utitel"${unter.p?'':' hidden'}>${esc(unter.p||'')}</p></div></header>`}
function zeigen(h){$('#v-karte').hidden=true;$('#v-tag').hidden=false;$('#tag').innerHTML=h;window.scrollTo(0,0)}
async function tag(n){
 const t=D.tage[n-1],z=stand(t);
 if(z==='datum')return sperre(t,'datum');
 const wort=n===1?D.start:store.cw[n-1];
 if(!wort)return sperre(t,'kette');
 zeigen(kopf(t,{h1:nameVon(t),p:''})+'<div class="panel wait"><i></i>Der Brief wird geöffnet …</div>');
 const I=await oeffnen(t.inhalt,wort);
 if(location.hash!=='#tag-'+n)return;
 if(!I){if(n>1){delete store.cw[n-1];save()}return sperre(t,'kette')}
 document.title=`Tag ${n} · ${I.ort}`;
 const brief=I.brief.map((p,i)=>`<p${i===I.brief.length-1&&p.length<40&&!/[.!?:»]$/.test(p)?' class="sig"':''}>${p}</p>`).join('');
 const cipher=n===1||n===6;
 let h=kopf(t,{h1:I.ort,p:I.titel})
  +`<article class="letter"><h2>${esc(I.absender)}</h2>${brief}</article>`
  +`<div class="panel"><div class="hinweis">${STAR}<div><b class="k">Hinweis</b>${I.hinweis}</div></div></div>`
  +(I.material?`<div class="panel mat"><h2 class="x">Material</h2>${material(I.material,n)}</div>`:'')
  +`<div class="panel"><h2 class="x">Die vier Rätselteile</h2><div class="parts">${FARBEN.map(([k,nm,c])=>`<div class="part${cipher&&/^<code>[^<]*<\/code>$/.test(I.teile[k])?' cipher':''}" style="--pc:${c}"><h3><i></i>Teil ${nm}</h3><p>${I.teile[k]}</p></div>`).join('')}</div>${I.zusatz?`<div class="zusatz"><svg viewBox="0 0 24 24" fill="none" stroke="#f5c542" stroke-width="2" aria-hidden="true"><path d="M4 5h16v10H9l-5 4z"/></svg><div><b class="k">${esc(I.zusatz.von)}</b><p>«${esc(I.zusatz.text)}»</p></div></div>`:''}<div id="loes"></div></div>`;
 zeigen(h);aktiv(I.material,n);
 if(store.cw[n]){const L=await oeffnen(t.loesung,store.cw[n]);if(L)return erfolg(t,L,store.cw[n]);delete store.cw[n];save()}
 formular(t);
}
function weiter(t){const nx=D.tage[t.n];if(!nx)return `<div class="schloss-btn"><a class="btn sec" href="#karte">Zur Karte</a></div>`;
 return heute()>=nx.datum?`<div class="schloss-btn"><a class="btn" href="#tag-${nx.n}">Weiter zu Tag ${nx.n}: ${esc(nameVon(nx))} ›</a></div>`
 :`<p class="next"><svg viewBox="0 0 24 24" fill="none" stroke="#f5c542" stroke-width="2.2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>Der nächste Ort öffnet am ${nx.wt}, ${nx.lang}.</p>`}
function vorab(t){const nx=D.tage[t.n];return nx&&heute()<nx.datum?weiter(t):''}
function formular(t){
 $('#loes').innerHTML=`<form class="code" id="cf" autocomplete="off"><label for="cw">Codewort</label><div class="row"><input id="cw" name="cw" type="text" inputmode="text" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="Codewort eingeben"><button type="submit">Prüfen</button></div><div id="fb" aria-live="polite"></div>${vorab(t)}</form>`;
 if(rest(t.n)>0)pause(t.n,$('#fb'),$('#cf button[type=submit]'),$('#cw'));
 $('#cf').onsubmit=async e=>{e.preventDefault();const v=$('#cw').value,fb=$('#fb'),bt=$('#cf button[type=submit]');
  if(rest(t.n)>0){pause(t.n,fb,bt,$('#cw'));return}
  if(!norm(v)){fb.innerHTML='<div class="fb no"><b>Noch nicht ganz.</b>Bitte zuerst ein Codewort eingeben.</div>';return}
  bt.disabled=true;bt.textContent='Prüfe …';fb.innerHTML='';
  const L=await oeffnen(t.loesung,v);bt.disabled=false;bt.textContent='Prüfen';
  if(!L){if(fehlZaehlen(t.n)){pause(t.n,fb,bt,$('#cw'));return}fb.innerHTML='<div class="fb no"><b>Noch nicht ganz.</b>Prüft, ob ihr alle vier Teile gelöst habt, und versucht es nochmals. Nach einem weiteren falschen Versuch gibt es eine kurze Pause.</div>';return}
  fehlWeg(t.n);store.cw[t.n]=norm(v);save();erfolg(t,L,store.cw[t.n]);$('#loes').scrollIntoView({behavior:RM?'auto':'smooth',block:'start'})};
}
function erfolg(t,L,cw){
 $('#loes').innerHTML=`<div class="fb ok" id="ok"><b>${CHECK.replace('<svg','<svg style="width:20px;height:20px;vertical-align:-4px;margin-right:6px"')}Das Codewort stimmt: ${esc(cw)}</b>${L.erklaerung.map(p=>`<p>${p}</p>`).join('')}${L.vorschau?`<div class="vorschau"><b>Vorschau:</b> ${L.vorschau}</div>`:''}</div>`
 +(L.buchstabe?`<div class="lebkuchen"><div class="lk" aria-hidden="true">${esc(L.buchstabe)}</div><div><b>Lebkuchen-Buchstabe: ${esc(L.buchstabe)}</b><span>Schreibt ihn aufs Plakat!</span></div></div>`:'')+weiter(t);
 const sl=$('#sl');if(sl)sl.closest('.schloss-btn').hidden=true;
 if(L.titel){const u=$('#utitel');if(u){u.textContent=L.titel;u.hidden=false}}
}
function sperre(t,art){
 const vt=D.tage[t.n-2];
 let h=kopf(t,{h1:nameVon(t),p:'Dieser Ort ist noch gesperrt.'})+`<div class="panel sperre">${LOCK.replace('currentColor','#f5c542')}`;
 if(art==='datum')h+=`<h2>${t.n===6?'?':esc(t.name)} öffnet am ${t.wt}, ${t.lang}.</h2><p>${t.n>1?`Dann braucht ihr auch das Codewort von Tag ${t.n-1}.`:'Dann beginnt die Spur.'}</p><a class="btn sec" href="#karte">Zur Karte</a>`;
 else h+=`<h2>Zuerst das Codewort von Tag ${vt.n}</h2><p>Dieser Ort öffnet, sobald ihr das Codewort von Tag ${vt.n} (${esc(nameVon(vt))}) gefunden habt. Habt ihr es schon, zum Beispiel auf einem anderen Gerät? Dann gebt es hier ein.</p>
  <form class="code" id="kf" autocomplete="off"><label for="kw">Codewort von Tag ${vt.n}</label><div class="row"><input id="kw" type="text" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="Codewort eingeben"><button type="submit">Freischalten</button></div><div id="kfb" aria-live="polite"></div></form>
  <p style="margin-top:16px"><a class="btn sec" href="#tag-${vt.n}">Zu Tag ${vt.n}: ${esc(nameVon(vt))}</a></p>`;
 zeigen(h+'</div>');document.title=`Tag ${t.n} · gesperrt`;
 const f=$('#kf');if(f&&rest(vt.n)>0)pause(vt.n,$('#kfb'),f.querySelector('button'),$('#kw'));
 if(f)f.onsubmit=async e=>{e.preventDefault();const v=$('#kw').value,fb=$('#kfb'),bt=f.querySelector('button');
  if(rest(vt.n)>0){pause(vt.n,fb,bt,$('#kw'));return}
  if(!norm(v)){fb.innerHTML='<div class="fb no"><b>Noch nicht ganz.</b>Bitte zuerst ein Codewort eingeben.</div>';return}
  bt.disabled=true;bt.textContent='Prüfe …';const L=await oeffnen(vt.loesung,v);bt.disabled=false;bt.textContent='Freischalten';
  if(!L){if(fehlZaehlen(vt.n)){pause(vt.n,fb,bt,$('#kw'));return}fb.innerHTML=`<div class="fb no"><b>Noch nicht ganz.</b>Das ist nicht das Codewort von Tag ${vt.n}. Versucht es nochmals.</div>`;return}
  fehlWeg(vt.n);store.cw[vt.n]=norm(v);save();tag(t.n)};
}
/* Material */
function material(m,n){
 if(m.typ==='zettel')return `<p class="mt">Geheimtext vom Tatort, in vier Viertel zerrissen:</p><div class="zettel">${m.stuecke.map((s,i)=>`<div class="zet" style="--pc:${FARBEN[i][2]}" aria-label="Viertel ${FARBEN[i][1]}">${esc(s)}</div>`).join('')}</div>`;
 if(m.typ==='schloss')return `<p class="mt">Zahlenschloss: Jede Farbe stellt ihre Ziffer ein, dann öffnet ihr das Schloss.</p><div class="schloss">${FARBEN.map(([k,nm,c],i)=>`<div class="rad" style="--pc:${c}"><button type="button" data-r="${i}" data-d="1" aria-label="${nm} höher">▲</button><output id="r${i}">0</output><button type="button" data-r="${i}" data-d="-1" aria-label="${nm} tiefer">▼</button><small>${nm}</small></div>`).join('')}</div><div class="schloss-btn"><button type="button" class="btn" id="sl">Schloss öffnen</button></div>`;
 if(m.typ==='elferuhr')return uhr(m.felder,11,'Die Elfer-Uhr')+`<p class="regel">${m.text}</p>`;
 if(m.typ==='zifferblatt')return uhr(m.felder,12,'Zifferblatt')+`<p class="regel">Regel: ${m.text}</p>`;
 if(m.typ==='messlatte')return messlatte(m.marken);
 if(m.typ==='winkelscheibe')return winkel(m.felder);
 if(m.typ==='kmtafeln')return `<p class="mt">Kilometertafeln im Tunnel, von km 0 (${esc(m.start)}) bis km ${m.tafeln.length-1} (${esc(m.ende)}):</p><div class="km"><div class="p"><small>Nordportal</small><b style="font-size:1rem">Erstfeld</b></div>${m.tafeln.map(([k,b])=>`<div><small>km ${k}</small><b>${b}</b></div>`).join('')}<div class="p"><small>Südportal</small><b style="font-size:1rem">Bodio</b></div></div>`;
 if(m.typ==='notiz')return `<div class="hinweis"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" fill="#fbf4e2" stroke="#8e2620" stroke-width="3"/><circle cx="24" cy="24" r="12" fill="#f3e6c4" stroke="#8e2620" stroke-width="2"/><circle cx="24" cy="24" r="3" fill="#8e2620"/><path d="M24 3v9M24 36v9M3 24h9M36 24h9" stroke="#8e2620" stroke-width="2"/></svg><div>${m.text}</div></div>`;
 if(m.typ==='reihe'){const st=(store['reihe'+n]&&store['reihe'+n].length===m.stuecke.length)?store['reihe'+n]:(m.start||m.stuecke.map((x,i)=>i));
  return `<p class="mt">${m.art==='figuren'?'Vier Figuren mit Hut-Nummer.':m.text} Mit den Pfeilen könnt ihr die Reihenfolge ausprobieren.</p><div class="reihe" id="reihe">${st.map((i,p)=>{const [nm,nr]=m.stuecke[i];
   return `<div class="fig">${m.art==='figuren'?figur(i,nr):''}<b>${esc(nm)}</b>${m.art==='figuren'?`<span class="nr" aria-label="Hut-Nummer ${nr}">${nr}</span>`:`<span class="nr">Nr. ${nr}</span>`}<span class="mv"><button type="button" data-p="${p}" data-d="-1" aria-label="${esc(nm)} nach links"${p===0?' disabled':''}>◀</button><button type="button" data-p="${p}" data-d="1" aria-label="${esc(nm)} nach rechts"${p===st.length-1?' disabled':''}>▶</button></span></div>`}).join('')}</div>${m.art==='figuren'?`<p class="regel">${m.text}</p>`:''}`}
 return '';
}
function aktiv(m,n){if(!m)return;
 if(m.typ==='schloss'){const z=[0,0,0,0],cw=store.cw[n];if(cw&&/^\d{4}$/.test(cw))cw.split('').forEach((c,i)=>z[i]=+c);
  const show=()=>z.forEach((v,i)=>$('#r'+i).textContent=v);show();
  document.querySelectorAll('.rad button').forEach(b=>b.onclick=()=>{const i=+b.dataset.r;z[i]=(z[i]+(+b.dataset.d)+10)%10;show()});
  const sl=$('#sl');sl.onclick=()=>{const f=$('#cf');if(!f)return;$('#cw').value=z.join('');f.requestSubmit?f.requestSubmit():f.dispatchEvent(new Event('submit',{cancelable:true}))};
  if(store.cw[n])sl.closest('.schloss-btn').hidden=true}
 if(m.typ==='reihe'){const box=$('#reihe');box.onclick=e=>{const b=e.target.closest('button[data-p]');if(!b)return;
  const st=(store['reihe'+n]&&store['reihe'+n].length===m.stuecke.length)?store['reihe'+n].slice():(m.start||m.stuecke.map((x,i)=>i)).slice(),p=+b.dataset.p,q=p+(+b.dataset.d);
  if(q<0||q>=st.length)return;[st[p],st[q]]=[st[q],st[p]];store['reihe'+n]=st;save();$('.panel.mat').innerHTML='<h2 class="x">Material</h2>'+material(m,n);aktiv(m,n)}}
}
function uhr(f,N,titel){const R=150,c=200;let s=`<svg class="svgmat" viewBox="0 0 400 400" role="img" aria-label="${titel} mit ${N} Feldern"><circle cx="${c}" cy="${c}" r="190" fill="#fbf4e2" stroke="#8e2620" stroke-width="6"/><circle cx="${c}" cy="${c}" r="8" fill="#8e2620"/>`;
 if(N===11)s+=`<path d="M${c+52} ${c-78} A94 94 0 0 1 ${c+92} ${c+10}" fill="none" stroke="#c7322c" stroke-width="5" marker-end="url(#pf)"/><defs><marker id="pf" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c7322c"/></marker></defs><text x="${c}" y="${c+44}" text-anchor="middle" font-size="17" fill="#8e2620" font-weight="700">vorwärts</text>`;
 f.forEach(([k,b])=>{const a=(k%N)/N*2*Math.PI,x=c+R*Math.sin(a),y=c-R*Math.cos(a);
  s+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="33" fill="#fff" stroke="#2a1d0c" stroke-width="2.5"/><text x="${x.toFixed(1)}" y="${(y-8).toFixed(1)}" text-anchor="middle" font-size="15" fill="#6b5a3a" font-weight="700">${k}</text><text x="${x.toFixed(1)}" y="${(y+18).toFixed(1)}" text-anchor="middle" font-size="27" fill="#1a1200" font-weight="800" font-family="Georgia,serif">${b}</text>`});
 return s+'</svg>'}
function messlatte(mk){const L=40,x0=30,w=40;let s=`<svg class="svgmat breit" viewBox="0 0 880 172" role="img" aria-label="Messlatte von 0 bis 20 cm mit Buchstaben"><rect x="12" y="62" width="856" height="78" rx="8" fill="#f3d27a" stroke="#7a5a00" stroke-width="3"/>`;
 for(let mm=0;mm<=200;mm++){const x=x0+mm*4.1,h=mm%10===0?34:mm%5===0?22:12;s+=`<line x1="${x.toFixed(1)}" y1="62" x2="${x.toFixed(1)}" y2="${62+h}" stroke="#3a2a00" stroke-width="${mm%10===0?2.4:1.2}"/>`}
 for(let cm=0;cm<=20;cm++){const x=x0+cm*41;s+=`<text x="${x}" y="128" text-anchor="middle" font-size="17" font-weight="700" fill="#3a2a00">${cm}</text>`}
 mk.forEach(([cm,b])=>{const x=x0+cm*41;s+=`<rect x="${x-15}" y="12" width="30" height="36" rx="6" fill="#fff" stroke="#2a1d0c" stroke-width="2"/><text x="${x}" y="39" text-anchor="middle" font-size="24" font-weight="800" font-family="Georgia,serif" fill="#1a1200">${b}</text><line x1="${x}" y1="48" x2="${x}" y2="62" stroke="#2a1d0c" stroke-width="2"/>`});
 return s+`<text x="868" y="162" text-anchor="end" font-size="15" font-weight="700" fill="#c9d3ee">Angaben in cm</text></svg>`}
function winkel(f){const c=230;let s=`<svg class="svgmat" viewBox="0 0 460 460" role="img" aria-label="Winkelscheibe von 0 bis 350 Grad mit Buchstaben"><circle cx="${c}" cy="${c}" r="222" fill="#fbf4e2" stroke="#8e2620" stroke-width="5"/><circle cx="${c}" cy="${c}" r="118" fill="#f3e6c4" stroke="#8e2620" stroke-width="2"/>`;
 for(let g=0;g<360;g+=5){const a=g*Math.PI/180,r1=118,r2=g%10===0?134:126;s+=`<line x1="${(c+r1*Math.sin(a)).toFixed(1)}" y1="${(c-r1*Math.cos(a)).toFixed(1)}" x2="${(c+r2*Math.sin(a)).toFixed(1)}" y2="${(c-r2*Math.cos(a)).toFixed(1)}" stroke="#8e2620" stroke-width="${g%10===0?2:1}"/>`}
 f.forEach(([g,b])=>{const a=g*Math.PI/180,xg=c+158*Math.sin(a),yg=c-158*Math.cos(a),xb=c+196*Math.sin(a),yb=c-196*Math.cos(a);
  s+=`<text x="${xg.toFixed(1)}" y="${yg.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="11" font-weight="700" fill="#6b5a3a" transform="rotate(${g>90&&g<270?g-180:g} ${xg.toFixed(1)} ${yg.toFixed(1)})">${g}°</text><text x="${xb.toFixed(1)}" y="${yb.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="22" font-weight="800" font-family="Georgia,serif" fill="#1a1200">${b}</text>`});
 s+=`<circle cx="${c}" cy="${c}" r="6" fill="#8e2620"/><line x1="${c}" y1="${c}" x2="${c}" y2="${c-108}" stroke="#c7322c" stroke-width="4" stroke-linecap="round"/><text x="${c}" y="${c+40}" text-anchor="middle" font-size="15" fill="#8e2620" font-weight="700">0° oben, im</text><text x="${c}" y="${c+60}" text-anchor="middle" font-size="15" fill="#8e2620" font-weight="700">Uhrzeigersinn</text></svg>`;
 return s}
function figur(i,nr){/* einfache Figuren mit Hut und Nummer */
 const k=[['#b23a48','#f2c9a0'],['#3d5a80','#e8b98f'],['#222833','#f0c8a2'],['#3f7d4e','#f3cfab']][i%4];
 let x=`<svg viewBox="0 0 86 110" aria-hidden="true"><ellipse cx="43" cy="106" rx="26" ry="3" fill="#0006"/>`;
 const kl=i===3?{h:0.86}:{h:1};const y0=i===3?12:0;
 x+=`<g transform="translate(0 ${y0}) scale(1 ${kl.h})"><path d="M24 104 V62 Q24 50 43 50 Q62 50 62 62 V104Z" fill="${k[0]}"/>`;
 if(i===0)x+=`<path d="M30 46 Q24 60 28 68 M56 46 Q62 60 58 68" stroke="#6b3b1e" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="60" y="60" width="16" height="12" rx="2" fill="#fff" stroke="#333" transform="rotate(-12 68 66)"/>`;
 if(i===1)x+=`<path d="M66 64 L74 100" stroke="#c9ced8" stroke-width="4" stroke-linecap="round"/><path d="M62 66 L72 62" stroke="#8a6d1f" stroke-width="4" stroke-linecap="round"/>`;
 if(i===2)x+=`<path d="M34 54 Q43 70 52 54" stroke="#f5c542" stroke-width="3" fill="none"/><circle cx="43" cy="70" r="5" fill="#f5c542"/>`;
 x+=`<circle cx="43" cy="38" r="13" fill="${k[1]}"/><rect x="25" y="20" width="36" height="6" rx="3" fill="#1b1b1b"/><rect x="31" y="4" width="24" height="18" rx="3" fill="#1b1b1b"/><text x="43" y="17.5" text-anchor="middle" font-size="12" font-weight="800" fill="#f5c542">${nr}</text></g></svg>`;
 return x}
/* Szene */
function sterne(){const sv=$('#stars');if(!sv)return;let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;let h='';
 for(let i=0;i<220;i++){const x=rnd()*1000,y=rnd()*900,r=rnd()<.12?1.8:rnd()*1.1+.4,o=(.45+rnd()*.55).toFixed(2);h+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="#fff" opacity="${o}"/>`}sv.innerHTML=h}
function schnee(){if(RM)return;const c=$('#snow'),x=c.getContext('2d');let W,H,F=[];
 const rs=()=>{W=c.width=innerWidth;H=c.height=innerHeight;F=Array.from({length:Math.round(W*H/16000)},()=>({x:Math.random()*W,y:Math.random()*H,r:Math.random()*2+.8,v:Math.random()*.5+.3,s:Math.random()*6.28}))};rs();addEventListener('resize',rs);
 (function tick(){x.clearRect(0,0,W,H);x.fillStyle='rgba(255,255,255,.75)';for(const f of F){f.y+=f.v;f.s+=.01;f.x+=Math.sin(f.s)*.3;if(f.y>H){f.y=-5;f.x=Math.random()*W}x.beginPath();x.arc(f.x,f.y,f.r,0,6.283);x.fill()}requestAnimationFrame(tick)})()}
function route(){const m=location.hash.match(/^#tag-(\d+)$/);if(m&&D.tage[+m[1]-1])tag(+m[1]);else{karte();window.scrollTo(0,0)}}
function fehler(t){$('#v-karte').hidden=true;$('#v-tag').hidden=false;$('#tag').innerHTML=`<header class="xhead"><a class="back" href="../" aria-label="Zurück zum Lernpfad">‹</a><div><div class="xbrand"><i></i>Lernpfad · Adventskalender</div><h1>Die Spur des Chlouse-Sacks</h1></div></header><div class="panel sperre"><h2>Das hat nicht geklappt</h2><p>${t}</p><a class="btn sec" href="../">Zum Lernpfad</a></div>`}
sterne();schnee();
if(!(window.crypto&&crypto.subtle))fehler('Der Adventskalender braucht eine sichere Verbindung (https). Bitte über den Lernpfad-Link öffnen.');
else fetch('daten.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{D=d;addEventListener('hashchange',route);route()}).catch(()=>fehler('Die Daten konnten nicht geladen werden. Prüft die Internetverbindung und ladet die Seite neu.'));
if('serviceWorker' in navigator)navigator.serviceWorker.register('../sw.js').catch(()=>{});
