/* CDM Finance — Recuerdos de Sweet Amoris. Cargar después de perfil.js. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id), app=$('app-section'), home=$('home-view'), menu=$('main-menu'), letters=window.cdmMemoryLetters;
 if(!app||!home||!menu||!letters||typeof showView!=='function'||$('memories-view'))return;
 const chars=['Nathaniel','Castiel','Lysandro','Kentin','Armin'];
 const albums={Nathaniel:'Cartas que nunca envié',Castiel:'Acordes del pasado',Lysandro:'Versos de nuestra historia',Kentin:'Desde aquel primer día',Armin:'Partida guardada'};
 const icons={Nathaniel:'✉',Castiel:'♫',Lysandro:'❧',Kentin:'☆',Armin:'✦'};
 const categories={cotidiano:'Cotidiano',romance:'Romántico',nostalgia:'Sweet Amoris',finanzas:'Finanzas',humor:'Humor',especial:'Fecha especial'};
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const btn=(text,fn,cls='cdm-memory-button')=>{const b=el('button',cls,text);b.type='button';b.addEventListener('click',fn);return b;};
 const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
 const dateLabel=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)?s.split('-').reverse().join('/'):'Fecha no disponible';
 const memoryState=()=>{const x=profileSettings.memoryAlbum;return x&&typeof x==='object'&&!Array.isArray(x)?x:{};};
 const entries=c=>{const raw=memoryState()[c];if(!raw||typeof raw!=='object'||Array.isArray(raw))return {};const valid=new Set(letters[c].map(m=>m.id));return Object.fromEntries(Object.entries(raw).filter(([id,date])=>valid.has(id)&&typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)));};
 function textOf(m){const name=typeof companionProfileName==='function'?companionProfileName():'';return name?m.text.replaceAll('{nombre}',()=>name):m.text.replace(/,\s*\{nombre\}/g,'').replace(/\{nombre\},\s*/g,'').replaceAll('{nombre}','');}
 const view=el('section','cdm-section');view.id='memories-view';view.hidden=true;home.after(view);
 const head=el('header','card cdm-memory-head');head.append(el('div','cdm-memory-ornament','✧ ─── ♡ ─── ✧'),el('h2','','Recuerdos de Sweet Amoris ♡'),el('p','description','Hay historias que el tiempo nunca consigue borrar.'));view.append(head);
 const body=el('div','cdm-memory-body');view.append(body);
 const nav=btn('♡ Recuerdos',()=>showView('memories'),'');nav.dataset.cdmView='memories';const before=menu.querySelector('[data-cdm-view="settings"]');menu.insertBefore(nav,before||null);
 let viewed=null, filter='all', rank='all', busy=false, failedOwner=null, latest=null, owner=null;
 function syncOwner(){if(owner!==currentUserId){owner=currentUserId;viewed=chars.includes(selectedCharacter)?selectedCharacter:chars[0];filter='all';rank='all';latest=null;failedOwner=null;busy=false;}}
 function choose(c){const e=entries(c),day=today(),values=Object.values(e);if(values.includes(day))return null;
  const remaining=letters[c].filter(m=>!e[m.id]);if(!remaining.length)return null;
  const ordinary=remaining.filter(m=>m.category!=='especial');const special=remaining.filter(m=>m.category==='especial');
  const md=day.slice(5),first=values.slice().sort()[0];
  const specialDays={'Cumpleaños':typeof profileSettings.birthday==='string'&&profileSettings.birthday.slice(5)===md,'Navidad':md==='12-25','San Valentín':md==='02-14','Aniversario':!!first&&first.slice(5)===md&&first.slice(0,4)!==day.slice(0,4),'Año nuevo':md==='01-01'};
  const occasion=special.find(m=>specialDays[m.title]);if(occasion)return occasion;
  // Las fechas especiales también estarán disponibles al terminar la colección normal.
  if(!ordinary.length)return special[0]||null;
  const n=Object.keys(e).length+1;const preferred=n%13===0?'Legendario':n%7===0?'Raro':n%3===0?'Poco frecuente':'Común';
  const candidates=ordinary.filter(m=>m.rank===preferred);const pool=candidates.length?candidates:ordinary;
  return pool[Math.floor(Math.random()*pool.length)];
 }
 async function persist(uid){let ok=false;try{const data=getFinanceData();localStorage.setItem('otomeFinance_'+uid,JSON.stringify(data));ok=await saveDataToCloud(data);}catch(e){console.warn('CDM Recuerdos: error de guardado',e);}if(currentUserId===uid&&owner===uid){busy=false;failedOwner=ok?null:uid;if(!view.hidden)draw();}return ok;}
 function unlock(c,announce=false){syncOwner();if(!currentUserId||busy||failedOwner===currentUserId||app.hidden||c!==selectedCharacter||!chars.includes(c))return false;const m=choose(c);if(!m)return false;
  const uid=currentUserId;profileSettings={...profileSettings,memoryAlbum:{...memoryState(),[c]:{...entries(c),[m.id]:today()}}};latest={character:c,id:m.id};busy=true;
  if(announce){const message=$('companion-message');if(message)message.textContent=textOf(m);const icon=$('mood-notification-icon'),notice=$('mood-notification-text'),box=$('mood-notification');if(icon)icon.textContent='✉';if(notice)notice.textContent=c+' te ha enviado un recuerdo';if(box)box.hidden=false;}
  if(!view.hidden)draw();void persist(uid);return true;
 }
 function draw(){syncOwner();body.replaceChildren();if(!currentUserId)return;const c=chars.includes(viewed)?viewed:chars[0],e=entries(c),all=letters[c],count=Object.keys(e).length,total=all.length;
  const tabs=el('nav','cdm-memory-tabs');tabs.setAttribute('aria-label','Álbum por compañero');for(const n of chars){const b=btn(icons[n]+' '+n,()=>{viewed=n;filter='all';rank='all';draw();});b.setAttribute('aria-pressed',String(c===n));tabs.append(b);}body.append(tabs);
  const cover=el('section','card cdm-memory-cover');const art=el('div','cdm-memory-portrait');const image=el('img');image.alt=c;image.src=`images/${c.toLowerCase()}.png`;image.onerror=()=>art.replaceChildren(el('span','',icons[c]));art.append(image);const info=el('div','cdm-memory-cover-info');info.append(el('small','description','Mi álbum con '+c),el('h3','',albums[c]),el('p','description',`${count} de ${total} recuerdos · Tu colección se conserva al cambiar de compañero.`));const progress=el('progress','cdm-memory-progress');progress.max=total;progress.value=count;progress.setAttribute('aria-label',`${count} de ${total} recuerdos`);info.append(progress);cover.append(art,info);body.append(cover);
  const letter=el('section','card cdm-memory-letter');letter.append(el('h3','','Una carta para ti ♡'));
  if(latest?.character===c&&e[latest.id]){const m=all.find(x=>x.id===latest.id);if(m){letter.append(el('small','description',m.rank+' · '+m.title),el('p','cdm-memory-quote',textOf(m)),el('small','description','— '+c));}}
  const feedback=el('p','description');feedback.setAttribute('role','status');
  if(busy)feedback.textContent='Guardando tu recuerdo…';else if(failedOwner===currentUserId)feedback.textContent='No se pudo sincronizar. No cierres la página hasta volver a guardar.';else if(c!==selectedCharacter)feedback.textContent='Puedes leer esta colección. Elige a este compañero en Configuración para recibir sus nuevas cartas.';else if(count===total)feedback.textContent='Colección completa. Puedes releer todos tus recuerdos cuando quieras.';else if(Object.values(e).includes(today()))feedback.textContent='Ya recibiste una carta hoy. Tu álbum estará aquí cuando quieras volver.';else feedback.textContent='Hay una carta disponible. Es gratuita y no requiere ningún movimiento financiero.';
  letter.append(feedback);if(failedOwner===currentUserId&&!busy)letter.append(btn('Reintentar guardado',()=>{busy=true;draw();void persist(currentUserId);}));else if(!busy&&c===selectedCharacter&&count<total&&!Object.values(e).includes(today()))letter.append(btn('Abrir carta ♡',()=>unlock(c),'main-button cdm-memory-open'));
  body.append(letter);
  const controls=el('section','card cdm-memory-controls');const filters=el('div','cdm-memory-tabs');for(const [key,label] of [['all','Todos'],['open','Desbloqueados'],['locked','Pendientes']]){const b=btn(label,()=>{filter=key;draw();});b.setAttribute('aria-pressed',String(filter===key));filters.append(b);}const label=el('label','cdm-memory-select','Tipo de recuerdo');const select=el('select');for(const [key,name] of [['all','Todos'],...Object.entries(categories),...['Común','Poco frecuente','Raro','Legendario','Especial'].map(x=>[x,x])]){const opt=el('option','',name);opt.value=key;select.append(opt);}select.value=rank;select.addEventListener('change',()=>{rank=select.value;draw();});label.append(select);controls.append(filters,label);body.append(controls);
  const grid=el('div','cdm-memory-grid');const filtered=all.filter(m=>(filter==='all'||(filter==='open'?!!e[m.id]:!e[m.id]))&&(rank==='all'||m.rank===rank||m.category===rank));
  for(const m of filtered){const opened=!!e[m.id];const card=el('article','card cdm-memory-card');card.dataset.rank=m.rank;card.classList.toggle('locked',!opened);const stamp=el('span','cdm-memory-stamp',opened?icons[c]:'🔒');stamp.setAttribute('aria-hidden','true');card.append(stamp,el('small','cdm-memory-rank',m.rank),el('h3','',opened?m.title:'Recuerdo por descubrir'));
   if(opened){const detail=el('details','cdm-memory-detail');detail.append(el('summary','','Leer recuerdo'),el('p','cdm-memory-quote',textOf(m)),el('small','description','— '+c+' · '+dateLabel(e[m.id])));card.append(detail);}else card.append(el('p','description','Una página que aún está por escribirse.'));grid.append(card);
  }if(!filtered.length)grid.append(el('p','description','No hay recuerdos en este filtro.'));body.append(grid,el('p','description cdm-memory-footer','Diálogos originales de fans · Sin compras ni rachas · No es contenido oficial de Beemoov. ♡'));
 }
 const priorView=showView;showView=function(v){if(v!=='memories'){view.hidden=true;return priorView(v);}if(!currentUserId||app.hidden)return;const r=priorView('home');home.hidden=true;view.hidden=false;app.dataset.cdmView='memories';for(const b of menu.querySelectorAll('[data-cdm-view]')){const active=b===nav;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}$('nav-finance')?.classList.remove('active');$('nav-business')?.classList.remove('active');syncOwner();viewed=chars.includes(selectedCharacter)?selectedCharacter:chars[0];filter='all';rank='all';draw();return r;};
 $('mood-notification')?.addEventListener('click',()=>{if(!view.hidden)showView('home');},true);
 const priorScreen=showScreen;showScreen=function(s){const r=priorScreen(s);if(s!=='app'||app.hidden){view.hidden=true;body.replaceChildren();owner=null;viewed=null;latest=null;failedOwner=null;busy=false;}else syncOwner();return r;};
 // El intervalo original de 90 minutos llama a este gancho. No se crean temporizadores extra.
 window.cdmMemories={maybeSurprise(){if(!currentUserId||app.hidden||!profileAllows('surprises')||Math.random()>=.2)return false;return unlock(selectedCharacter,true);}};
})();
