/* CDM Finance: navegación y vistas de lectura. Cargar después de themes.js. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const app = $('app-section'), home = $('finance-view');
  const ids = ['dash-movement','dash-history','dash-goals','dash-summary','dash-notifications'];
  if (!app || !home || $('home-view') || ids.some(id => !$(id)) || !home.querySelector('.dash-quick') || typeof openMovementModal !== 'function' || typeof render !== 'function') { console.warn('CDM: no se pudo activar secciones; se conserva la interfaz anterior.'); return; }
  const node = (tag, cls, text) => {const e=document.createElement(tag); if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
  const button = (text, action, cls='cdm-view-link') => {const b=node('button',cls,text);b.type='button';b.addEventListener('click',action);return b;};
  const head = (title,desc) => {const h=node('header','card cdm-page-head');h.append(node('h2','',title),node('p','description',desc));return h;};
  home.id='home-view';
  function page(id,title,desc) {const p=node('section','cdm-section');p.id=id;p.hidden=true;p.append(head(title,desc));home.after(p);return p;}
  const finance=page('finance-view','Mis finanzas ♡','Registra, edita y consulta tus ingresos y gastos.');
  const savings=page('savings-view','Mis ahorros ♡','Organiza tus metas y sigue su progreso.');
  const stats=page('statistics-view','Estadísticas ♡','Consulta tus movimientos por moneda y período.');
  const settings=page('settings-view','Configuración ♡','Personaliza tu experiencia y tus notificaciones.');
  const moveCard=$('dash-movement');
  // Los campos originales ya están en el diálogo. La página conserva un único acceso.
  moveCard.hidden=true;
  finance.append(moveCard,$('dash-history'));
  finance.querySelector('header').append(button('＋ Registrar movimiento',()=>openMovementModal(null,'expense'),'main-button cdm-page-action'));
  savings.append($('dash-goals'));
  settings.append($('dash-notifications'));
  const themeNote=node('section','card');themeNote.append(node('h2','','Tema visual'),node('p','description','Puedes cambiar el tema desde el selector de la barra superior. El cambio no afecta tus datos.'));settings.prepend(themeNote);settings.prepend(settings.querySelector('header'));
  const menu=$('main-menu');
  const map={home:'home-view',finance:'finance-view',accounts:'accounts-view',savings:'savings-view',statistics:'statistics-view',settings:'settings-view',business:'business-view',debts:'debts-view',share:'share-view',about:'about-view'};
  for (const b of app.querySelectorAll('[data-dash-jump]')) {const view={ 'dash-goals':'savings','dash-summary':'statistics','dash-movement':'movement'}[b.dataset.dashJump];if(!view)continue;b.removeAttribute('data-dash-jump');b.addEventListener('click',()=>view==='movement'?openMovementModal(null,'expense'):showView(view));if(view!=='movement')b.dataset.cdmView=view;}
  if(menu){const b=button('⚙ Configuración',()=>showView('settings'),'');b.dataset.cdmView='settings';menu.append(b);for(const m of menu.querySelectorAll('button')){const match=(m.getAttribute('onclick')||'').match(/showView\(['"](\w+)['"]\)/);if(match)m.dataset.cdmView=match[1];}}
  // Inicio: vistas de lectura, no formularios duplicados.
  function preview(title,view,id,area){const card=node('section','card cdm-preview');card.style.gridArea=area;const top=node('div','cdm-preview-head');top.append(node('h2','',title),button('Ver todo ›',()=>showView(view)));const list=node('div','cdm-preview-list');list.id=id;card.append(top,list);home.append(card);return list;}
  const goalPreview=preview('Mis metas ♡','savings','cdm-home-goals','goals');
  const recentPreview=preview('Movimientos recientes','finance','cdm-home-movements','history');
  const price=(n,code)=>{try{return new Intl.NumberFormat('es',{style:'currency',currency:code,currencyDisplay:'code'}).format(n);}catch{return `${code} ${n}`;}};
  function line(label,detail,value,cls=''){const row=node('div','cdm-preview-row'),info=node('div','cdm-preview-info');info.append(node('strong','',label),node('small','description',detail));row.append(info,node('strong',cls,value));return row;}
  function refreshHome(){goalPreview.replaceChildren();recentPreview.replaceChildren();if(!currentUserId)return;for(const g of goals.slice(0,3)){const saved=Number(g.saved)||0,target=Number(g.target)||0,pct=target>0?Math.max(0,Math.min(100,saved/target*100)):0;const r=node('div','cdm-goal-preview');r.append(line(g.name||'Objetivo',`${price(saved,currency)} de ${price(target,currency)}`,`${Math.round(pct)}%`));const track=node('div','cdm-stat-track'),bar=node('span','cdm-stat-fill');bar.style.width=pct+'%';track.append(bar);r.append(track);goalPreview.append(r);}if(!goals.length)goalPreview.append(node('p','description','Todavía no tienes objetivos de ahorro.'));
    const recent=movements.slice().reverse().sort((a,b)=>movementISO(b.date).localeCompare(movementISO(a.date))).slice(0,4);for(const m of recent){const inc=m.type==='income';recentPreview.append(line(m.description||'Movimiento',`${movementAccountName(m)} · ${movementDateLabel(m.date)}`,`${inc?'+':'−'} ${price(Number(m.amount)||0,movementCurrency(m))}`,inc?'green':'red'));}if(!recent.length)recentPreview.append(node('p','description','Todavía no hay movimientos.'));}
  // Estadísticas: presentación independiente, sin alterar movimientos ni saldos.
  const controls=node('section','card cdm-stat-controls');
  const filters=node('div','cdm-stat-filters');
  filters.innerHTML='<label>Moneda<select id="cdm-stat-currency"></select></label><label>Desde<input type="date" id="cdm-stat-from"></label><label>Hasta<input type="date" id="cdm-stat-to"></label>';
  const statNote=node('p','description cdm-stat-note');
  statNote.setAttribute('role','status');
  const filterFoot=node('div','cdm-stat-filter-foot');
  filterFoot.append(statNote,button('Limpiar fechas',()=>{$('cdm-stat-from').value='';$('cdm-stat-to').value='';refreshStats();}));
  controls.append(filters,filterFoot);stats.append(controls);
  const kpis=node('div','cdm-stat-kpis');stats.append(kpis);
  function kpi(title,detail,id){const card=node('section','card cdm-stat-kpi');const value=node('strong','cdm-stat-number');value.id=id;card.append(node('span','description',title),value,node('small','description',detail));kpis.append(card);return value;}
  const incValue=kpi('Ingresos','Entradas del período','cdm-stat-income');
  const expValue=kpi('Gastos','Salidas del período','cdm-stat-expenses');
  const netValue=kpi('Balance','Ingresos menos gastos','cdm-stat-net');
  incValue.classList.add('green');expValue.classList.add('red');
  // Mantener los IDs del resumen original: script.js los actualiza en render().
  const summary=$('dash-summary');summary.hidden=true;stats.append(summary);
  const grid=node('div','cdm-stat-grid');stats.append(grid);
  function statCard(title,detail,cls=''){const c=node('section','card cdm-stat-card '+cls);c.append(node('h2','',title),node('p','description',detail));const body=node('div','cdm-stat-list');c.append(body);grid.append(c);return body;}
  const cats=statCard('Gastos por categoría','Distribución de los gastos del período.');
  const comparison=statCard('Ingresos y gastos','Comparación del período seleccionado.');
  const byMonth=statCard('Evolución mensual','Hasta los últimos 12 meses con movimientos.','cdm-stat-wide');
  const byAccount=statCard('Movimientos por cuenta','Importe neto por cuenta, no saldo actual.','cdm-stat-wide');
  let statCode=null;
  const palette=['var(--primary-2)','#D678A6','#67B3A5','#D6A352','#799BDD','#B29BD8','#DB856C','#78A96B','#C39B78','#86A2AD'];
  function categoryChart(sorted,total,code){
    if(!total){cats.append(node('p','description cdm-chart-empty','No hay gastos en este período.'));return;}
    const wrap=node('div','cdm-donut-wrap'),donut=node('div','cdm-donut'),center=node('div','cdm-donut-center');
    donut.setAttribute('aria-hidden','true');
    let end=0;const segments=[];
    const legend=node('div','cdm-donut-legend');
    sorted.forEach(([name,value],i)=>{const color=palette[i%palette.length],next=end+value/total*100;segments.push(`${color} ${end}% ${next}%`);end=next;const row=node('div','cdm-legend-row');const swatch=node('span','cdm-swatch');swatch.style.background=color;swatch.setAttribute('aria-hidden','true');const detail=node('div','cdm-legend-info');detail.append(node('strong','',name),node('small','description',price(value,code)));row.append(swatch,detail,node('strong','',`${(value/total*100).toLocaleString('es',{maximumFractionDigits:1})}%`));legend.append(row);});
    donut.style.background=`conic-gradient(${segments.join(',')})`;center.append(node('small','description','Total gastos'),node('strong','',price(total,code)));donut.append(center);wrap.append(donut,legend);cats.append(wrap);
  }
  function legendForBars(){const l=node('div','cdm-bar-legend');for(const [name,cls] of [['Ingresos','income'],['Gastos','expense']]){const item=node('span','');item.append(node('i','cdm-bar-swatch '+cls),document.createTextNode(name));l.append(item);}return l;}
  function barColumn(label,value,max,code,kind){const col=node('div','cdm-bar-column');const shaft=node('div','cdm-bar-shaft');const fill=node('div','cdm-chart-bar '+kind);fill.style.height=(max?Math.max(0,value/max*100):0)+'%';fill.title=`${label}: ${price(value,code)}`;shaft.append(fill);col.append(node('strong','cdm-bar-value '+(kind==='income'?'green':'red'),price(value,code)),shaft,node('span','cdm-bar-label',label));return col;}
  function compareChart(inc,exp,code){if(!inc&&!exp){comparison.append(node('p','description cdm-chart-empty','No hay movimientos en este período.'));return;}const plot=node('div','cdm-compare-chart');const max=Math.max(inc,exp);plot.append(barColumn('Ingresos',inc,max,code,'income'),barColumn('Gastos',exp,max,code,'expense'));comparison.append(plot);}
  function monthChart(months,code){const entries=[...months].sort(([a],[b])=>a.localeCompare(b)).slice(-12);if(!entries.length){byMonth.append(node('p','description cdm-chart-empty','No hay movimientos con fecha en este período.'));return;}const max=Math.max(0,...entries.flatMap(([,m])=>[m.inc,m.exp]));const scroll=node('div','cdm-month-scroll'),plot=node('div','cdm-month-chart');plot.style.gridTemplateColumns=`repeat(${entries.length},minmax(126px,1fr))`;for(const [month,v] of entries){const group=node('div','cdm-month-group'),pair=node('div','cdm-month-pair');for(const [key,kind,label] of [['inc','income','Ingresos'],['exp','expense','Gastos']]){const shaft=node('div','cdm-bar-shaft');const fill=node('div','cdm-chart-bar '+kind);fill.style.height=(max?v[key]/max*100:0)+'%';fill.title=`${month} · ${label}: ${price(v[key],code)}`;shaft.append(fill);pair.append(shaft);}const monthLabel=new Intl.DateTimeFormat('es',{month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(month+'-01T00:00:00Z'));const values=node('div','cdm-month-values');values.append(node('small','green','+ '+price(v.inc,code)),node('small','red','− '+price(v.exp,code)));group.append(pair,node('strong','',monthLabel),values);plot.append(group);}scroll.append(plot);byMonth.append(legendForBars(),scroll);}
  function refreshStats(){
    const select=$('cdm-stat-currency');const codes=new Set([currency,...movements.map(movementCurrency),...accounts.map(a=>a.currency||'ARS'),...cdmCurrencies.keys()]);const code=statCode&&codes.has(statCode)?statCode:currency;
    if(select.options.length!==codes.size||![...select.options].every(o=>codes.has(o.value))){select.replaceChildren(...[...codes].map(c=>new Option(`${c} · ${cdmCurrencies.get(c)?.name||c}`,c)));}select.value=code;
    const from=$('cdm-stat-from').value,to=$('cdm-stat-to').value;const invalid=from&&to&&from>to;
    const items=invalid?[]:movements.filter(m=>{const d=movementISO(m.date);return movementCurrency(m)===code&&(!from||(d&&d>=from))&&(!to||(d&&d<=to))&&Number.isFinite(Number(m.amount))&&Number(m.amount)>=0&&['income','expense'].includes(m.type);});
    let inc=0,exp=0;const categories=new Map(),accountGroups=new Map(),months=new Map();
    for(const m of items){const v=Number(m.amount),incoming=m.type==='income';if(incoming)inc+=v;else{exp+=v;const cat=m.category||'Sin categoría';categories.set(cat,(categories.get(cat)||0)+v);}const k=m.accountId==null?'none':String(m.accountId);if(!accountGroups.has(k))accountGroups.set(k,{name:movementAccountName(m),inc:0,exp:0});accountGroups.get(k)[incoming?'inc':'exp']+=v;const month=movementISO(m.date).slice(0,7);if(/^\d{4}-(0[1-9]|1[0-2])$/.test(month)){if(!months.has(month))months.set(month,{inc:0,exp:0});months.get(month)[incoming?'inc':'exp']+=v;}}
    incValue.textContent=price(inc,code);expValue.textContent=price(exp,code);netValue.textContent=price(inc-exp,code);netValue.classList.toggle('green',inc-exp>0);netValue.classList.toggle('red',inc-exp<0);
    $('summary-income').textContent=price(inc,code);$('summary-expenses').textContent=price(exp,code);const all=inc+exp;for(const [id,v] of [['income',inc],['expense',exp]]){const p=all?v/all*100:0;$(id+'-bar').style.width=p+'%';$(id+'-percentage').textContent=Math.round(p)+'%';}
    summary.querySelector('.description').textContent=`${code} · Proporción de ingresos y gastos del período`;
    statNote.textContent=invalid?'La fecha inicial no puede ser posterior a la final.':`${items.length} ${items.length===1?'movimiento':'movimientos'} · Sin conversiones entre monedas.`;
    statNote.classList.toggle('red',!!invalid);
    for(const c of [cats,comparison,byAccount,byMonth])c.replaceChildren();
    categoryChart([...categories].filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]),exp,code);compareChart(inc,exp,code);monthChart(months,code);
    for(const g of accountGroups.values()){const row=line(g.name,`Ingresos: ${price(g.inc,code)} · Gastos: ${price(g.exp,code)}`,price(g.inc-g.exp,code),g.inc>=g.exp?'green':'red');byAccount.append(row);}
    if(!accountGroups.size)byAccount.append(node('p','description','No hay movimientos por cuenta.'));
  }
  controls.addEventListener('change',e=>{if(e.target===$('cdm-stat-currency'))statCode=e.target.value;refreshStats();});
  // El botón de privacidad también oculta importes en las vistas previas de Inicio.
  $('dash-eye')?.addEventListener('click',()=>{home.classList.toggle('cdm-private',app.querySelector('.dash-balance')?.dataset.private==='true');});
  let active='home';
  showView=function(view){if(!map[view]||!$(map[view]))return; if(view!=='accounts'&&!$('account-modal')?.hidden&&$('account-modal'))closeAccountModal();for(const id of Object.values(map)){const p=$(id);if(p)p.hidden=id!==map[view];}active=view;app.dataset.cdmView=view;for(const b of menu?.querySelectorAll('button[data-cdm-view]')||[]){const selected=b.dataset.cdmView===view;b.classList.toggle('active',selected);if(selected)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}menu?.classList.remove('open');$('menu-toggle')?.setAttribute('aria-expanded','false');$('nav-finance')?.classList.toggle('active',view==='home'||view==='finance');$('nav-business')?.classList.toggle('active',view==='business');if(view==='accounts')renderAccounts();if(view==='finance'){refreshMovementFilters();renderMovementHistory();}if(view==='home')refreshHome();if(view==='statistics')refreshStats();window.scrollTo({top:0,behavior:'auto'});};
  const originalRender=render;render=function(...args){const result=originalRender.apply(this,args);refreshHome();refreshStats();return result;};
  const originalShowScreen=showScreen;showScreen=function(screen){const result=originalShowScreen(screen);if(screen==='app'){statCode=null;$('cdm-stat-from').value='';$('cdm-stat-to').value='';showView('home');}else{goalPreview.replaceChildren();recentPreview.replaceChildren();statCode=null;}return result;};
  $('mood-notification')?.addEventListener('click',()=>{if(active!=='home')showView('home');},true);
  // Si el HTML tiene la navegación inferior anterior, la primera pestaña abre Inicio.
  const nav=$('nav-finance');if(nav){const n=nav.cloneNode(true);nav.replaceWith(n);n.querySelector('small').textContent='Inicio';n.addEventListener('click',()=>showView('home'));}
  showView('home');if(currentUserId){refreshHome();refreshStats();}
})();
