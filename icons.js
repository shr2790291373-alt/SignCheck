const paths={
help:'<circle cx="12" cy="12" r="9"/><path d="M9.3 9a2.8 2.8 0 1 1 4 2.6c-1.1.6-1.3 1.1-1.3 2M12 17h.01"/>',
info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9h.01"/>',
upload:'<path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4M12 15V3m-5 5 5-5 5 5"/>',
cloud:'<path d="M6.5 17H6a5 5 0 0 1-.3-10A7 7 0 0 1 19 9a4 4 0 0 1-1 8h-.5M12 21V11m-4 4 4-4 4 4"/>',
download:'<path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3M12 3v12m-5-5 5 5 5-5"/>',
lock:'<rect x="4.5" y="10" width="15" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
shield:'<path d="M12 2c2 2 5 3 8 4v6c0 4-3 7-8 10-5-3-8-6-8-10V6c3-1 6-2 8-4Z"/><path d="m8.5 12 2.3 2.4 4.8-5"/>',
bookmark:'<path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z"/><path d="M10 8h4"/>',
chevron:'<path d="m6 9 6 6 6-6"/>',
doc:'<path d="M6 2.5h8l5 5V20a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 20V4A1.5 1.5 0 0 1 6 2.5Z"/><path d="M14 3v5h5M8.5 12h7m-7 4h5"/>',
paste:'<rect x="9" y="2" width="6" height="4" rx="1"/><path d="M8 4H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2M8 11h8m-8 5h5"/>',
edit:'<path d="m16 4 4 4-12 12-5 1 1-5Zm0 0 2-2a1 1 0 0 1 1.4 0L22 4.6A1 1 0 0 1 22 6l-2 2"/>',
trash:'<path d="M3 6h18M9 6V3h6v3M5.5 6l1 14a1.2 1.2 0 0 0 1.2 1h8.6a1.2 1.2 0 0 0 1.2-1l1-14M10 10v7m4-7v7"/>',
scan:'<path d="M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3M2 12h20M8 8h8m-8 8h5"/>',
undo:'<path d="m8 5-5 5 5 5M3 10h12a5 5 0 0 1 0 10h-3"/>',
link:'<path d="m9 15 6-6m-4-2 2-2a4.3 4.3 0 0 1 6 6l-2 2m-4 4-2 2a4.3 4.3 0 0 1-6-6l2-2"/>',
copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2"/>',
bulb:'<path d="M9 17v-1c0-2-4-3-4-7a7 7 0 0 1 14 0c0 4-4 5-4 7v1Zm1 4h4"/>',
x:'<path d="m6 6 12 12M18 6 6 18"/>'
};
export function icons(scope=document){
 for(const el of scope.querySelectorAll('[data-ico]')){
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.setAttribute('viewBox','0 0 24 24');
   svg.setAttribute('aria-hidden','true');
   svg.innerHTML=paths[el.dataset.ico];
   el.prepend(svg);
 }
}
