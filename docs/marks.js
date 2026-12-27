// Small engraved symbols shared by the cabinet and the front of the house.
const paths = {
  bell:'M6 15c1-2 1-4 1-7a5 5 0 0110 0c0 3 0 5 1 7l2 2H4l2-2ZM10 20q2 3 4 0M12 3V1m-5 12h10M10 7l-1 2',
  star:'M12 2l2.3 7.7L22 12l-7.7 2.3L12 22l-2.3-7.7L2 12l7.7-2.3Z M5 5l2 2m12-2-2 2M5 19l2-2m12 2-2-2',
  gear:'M9 4l.8-2h4.4l.8 2 2 1.2 2.2-.3 2.1 3.8L20 10.8v2.4l1.3 2.1-2.1 3.8L17 19l-2 1-.8 2H9.8L9 20l-2-1-2.2.1-2.1-3.8L4 13.2v-2.4L2.7 8.7l2.1-3.8L7 5.2ZM16 12a4 4 0 11-8 0 4 4 0 018 0Z',
  ingot:'M2 15l3-7 10-3 6 3 1 7-11 4-9-4ZM5 8l6 3 10-3M11 11v8M7 14l-2-1',
  ore:'M3 12l4-7 8-2 6 5-1 10-7 3-8-2-2-7ZM7 5l4 5 5-2-1-5M11 10l-3 6 5 5m3-13 4 10',
  tool:'M3 19 14 8l2 2L5 21H3ZM9 6l4-4 8 8-4 4zM7 5l3-3M18 16l4-4',
  furnace:'M11 2Q20 9 20 14A8 8 0 014 14L7 8q0 4 3 3Q13 7 11 2ZM10 20Q8 17 12 13Q17 18 13 21',
  mold:'M2 9h20l-2 7-8 3-8-3zM6 20h12M8 2l3 4 1-2 2 2 2-4M5 12h11',
  orbit:'M20 12A8 8 0 114 12a8 8 0 0116 0ZM16 5q6-3 6 0c0 5-15 17-19 15q-3-2 3-7M11 9l2 2-2 2-2-2Z',
  split:'M15 5a3 3 0 11-6 0 3 3 0 116 0ZM8 18a3 3 0 11-6 0 3 3 0 116 0ZM22 18a3 3 0 11-6 0 3 3 0 116 0ZM8 13l4-4 4 4',
  flip:'M4 13a4 4 0 015-6l11 6a2.6 2.6 0 01-2 5L4 13ZM6 10h.4',
  note:'M10 16V5l10-2v11M10 16a4 3 0 11-8 1 4 3 0 018-1ZM20 14a4 3 0 11-8 1 4 3 0 018-1ZM10 9l10-2',
  sound:'M3 9h4l5-5v16l-5-5H3zM15 8q4 4 0 8M18 5q7 7 0 14',
  mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
  close:'M5 5l14 14M19 5 5 19',
  back:'M11 5l-7 7 7 7M4 12h17',
  down:'M5 9l7 7 7-7',
  arrow:'M4 12h16m-7-7 7 7-7 7',
  play:'M6 3l14 9-14 9z',
  pause:'M8 5H6v14h3V5ZM17 5h-2v14h3V5Z',
  help:'M22 12a10 10 0 11-20 0 10 10 0 1120 0ZM9 9a3 3 0 115 2q-2 1-2 3M12 17h.2',
  book:'M12 6C7 3 4 4 2 5v14q6-2 10 0 5-2 10 0V5q-4-2-10 1v13',
  launch:'M12 19V3m-6 6 6-6 6 6M5 14v5m14-5v5m-10 3h6',
  nudge:'M7 5l-5 5 5 5M17 5l5 5-5 5M9 10h6M5 19h14',
  lock:'M6 10V8a6 6 0 0112 0v2M4 10h16v11H4zM12 14v3',
  ok:'M4 12l5 5L20 6',
  clock:'M22 12a10 10 0 11-20 0 10 10 0 1120 0ZM12 6v6l4 3',
  reset:'M3 10a9 9 0 112 8M3 4v6h6',
  download:'M12 3v13l-5-5m5 5 5-5M3 16v5h18v-5',
  upload:'M12 16V3l-5 5m5-5 5 5M3 16v5h18v-5',
  pin:'M13 2l9 9-3 1-4 3-1 5L4 10l5-1 3-4ZM9 15 2 22',
  menu:'M4 6h16M4 12h16M4 18h16',
  pad:'M3 9q2-6 7-3h4q5-3 7 3l1 8q-1 5-6 0l-1-2H9l-1 2q-5 5-6 0zM6 10h5m-2.5-2.5v5M16 11h.1M18.5 8h.1',
  coffee:'M3 8h15v6q0 6-7 6H9q-6 0-6-6ZM18 10q5-2 4 2t-4 3M7 5q1-2 0-3m4 3q1-2 0-3m4 3q1-2 0-3',
  external:'M13 4h7v7m-9 2 9-9M9 5H4v15h15v-5'
}
export const mark=(name,size=22)=>'<svg viewBox="0 0 24 24" aria-hidden="true" width="'+size+'" height="'+size+'" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+(paths[name]||paths.star)+'"/></svg>'
export function decorate(root=document){
  for(const el of root.querySelectorAll('[data-icon]'))el.innerHTML=mark(el.dataset.icon,el.dataset.size||22)
}
export const wordmark='<span class="sunrule" aria-hidden="true"><i></i>'+mark('star',24)+'<i></i></span><span class="starbell">Starbell</span><span class="foundry">Foundry</span>'
