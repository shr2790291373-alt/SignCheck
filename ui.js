const icons={plus:'M12 5v14M5 12h14',arrow:'M4 12h16m-6-6 6 6-6 6',back:'M19 12H5m6-6-6 6 6 6',next:'m9 5 7 7-7 7',folder:'M3 6a2 2 0 012-2h5l2 3h7a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2ZM3 10h18',doc:'M6 3h8l5 5v13H5V3ZM14 3v6h5M9 13h6m-6 4h4',lock:'M5 10h14v11H5ZM8 10V7a4 4 0 018 0v3m-4 5v2',archive:'M3 4h18v5H3zM5 9v11h14V9M10 13h4',clock:'M21 12a9 9 0 11-18 0 9 9 0 0118 0M12 7v5l3 2',home:'M3 10 12 3l9 7v10h-6v-6H9v6H3Z',list:'M4 6h2m3 0h11M4 12h2m3 0h11M4 18h2m3 0h11',check:'m5 12 4 4L19 6',risk:'m12 3 10 17H2zM12 9v5m0 3v.1',talk:'M4 4h16v13H9l-5 4Zm4 5h8m-8 4h4',seal:'M12 2 4 5v6q0 7 8 11 8-4 8-11V5ZM8 11l3 3 5-6',pen:'m4 15 12-12 5 5-12 12-6 1zM14 5l5 5',grid:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',mark:'M5 19V3h10l4 4v5M5 7h7M5 11h5m-5 4h3m2 2 3 3 8-9'};
const ico=(name,size=17)=>`<svg width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
const logo=`<div class="brand">${ico('mark',27)}签前<small>SignCheck</small></div>`;
Object.assign(icons,{spark:'M10 3Q10 12 2 12Q10 12 10 21Q10 12 18 12Q10 12 10 3ZM19 2v6m-3-3h6',close:'M6 6l12 12M6 18 18 6',dots:'M5 12h.1M12 12h.1M19 12h.1',search:'M17 10a7 7 0 11-14 0 7 7 0 0114 0M15 15l6 6',copy:'M9 9h12v12H9zM5 16H3V3h13v3',send:'M12 20V4M5 11l7-7 7 7',clip:'M20 11 11 20A6 6 0 013 12l10-10a4 4 0 016 6L9 18q-4 1-3-3l9-9',out:'M11 4H4v16h7M10 12h11m-5-5 5 5-5 5',less:'M5 12h14',eye:'M2 12Q12-4 22 12 12 28 2 12ZM15 12a3 3 0 11-6 0 3 3 0 016 0',case:'M3 7h18v14H3zM8 7V4h8v3M3 12h18m-9-2v4',map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15',redo:'M4 4v6h6M4 10a8 8 0 11.5 6',down:'m5 9 7 7 7-7',up:'m5 15 7-7 7 7',photo:'M3 5h18v15H3zM3 18l6-7 5 5 3-3 4 4M17 9h.1',target:'M20 12a8 8 0 11-16 0 8 8 0 0116 0M12 1v6m0 10v6M1 12h6m10 0h6'});
const $=q=>document.querySelector(q),app=$('#app'),modal=$('#modal'),toast=$('#toast');
const esc=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const btn=(k,t,cl='',symbol='',extra='')=>`<button type="button" class="btn ${cl}" data-a="${k}" ${extra}>${symbol?ico(symbol,16):''}${t}</button>`;
const ib=(k,t,icon,cl='')=>btn(k,'','quiet square '+cl,icon,`title="${t}" aria-label="${t}"`);
const tag=(s,c='')=>`<span class="pill ${c}">${s}</span>`;
const hint=(t,c='')=>`<div class="hint ${c}">${ico(c?'risk':'seal',17)}<span>${t}</span></div>`;
const iconbox=(i,t='')=>`<span class="iconbox ${t}">${ico(i,19)}</span>`;
const orb=`<span class="orb">${ico('spark',19)}</span>`;
const reply=(s)=>`<div class="turn bot"><div class="bothead">${orb}签小查</div><div class="answer">${s}</div></div>`;
const mine=s=>`<div class="turn user"><div class="bubble">${esc(s)}</div></div>`;
const actionrow=(...t)=>`<div class="turnbtns">${t.join('')}</div>`;
function notify(t){toast.textContent=t;toast.hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>toast.hidden=true,2550)}
function showModal(title,content,wide=false){
 modal.innerHTML=`<div class="between modalhead"><h2 id="modalTitle">${title}</h2>${ib('close','关闭','close')}</div><div class="modalbody">${content}</div>`;
 modal.removeAttribute('aria-label');modal.setAttribute('aria-labelledby','modalTitle');modal.className=wide?'wide':'';if(!modal.open)modal.showModal();modal.scrollTop=0
}
const branch=(a,icoName,name,desc)=>`<button data-a="${a}">${iconbox(icoName)}<div class="grow"><b>${name}</b><small>${desc}</small></div><span class="arrow">${ico('next',16)}</span></button>`;
const marked=s=>esc(s).replace(/【[^】]+】/g,t=>'<em>'+t+'</em>');
let noticeTimer;
