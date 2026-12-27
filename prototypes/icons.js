// Hình vẽ và biểu tượng riêng của các mẫu, không cần thư viện.
const picture = (view, content, attrs = '') =>
  `<svg viewBox="0 0 ${view}" aria-hidden="true" focusable="false" ${attrs}>${content}</svg>`;
const lineIcons = {
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  edit:'M4 7v14h14V15M4 7V3h8m-4 13 1-4L19 2l3 3-10 10zM16 5l3 3',
  trophy:'M6 3h12v5a6 6 0 0 1-12 0zM6 5H2v2a5 5 0 0 0 5 5M18 5h4v2a5 5 0 0 1-5 5m-5 2v4m-5 3h10l-2-3H9z',
  bars:'M4 20V10h4v10m2 0V4h4v16m2 0v-7h4v7M2 20h20',
  sun:'M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  moon:'M20.6 14.2A9 9 0 0 1 9.8 3.4a9 9 0 1 0 10.8 10.8Z',
  arrow:'M3 12h17m-7-7 7 7-7 7', up:'M5 19 19 5M6 5h13v13', next:'M9 5l7 7-7 7', down:'M5 9l7 7 7-7',
  left:'M21 12H4m7-7-7 7 7 7', close:'M6 6l12 12M6 18 18 6', check:'M4 12l5 5L20 6',
  user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
  peers:'M10 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM1 20v-1a6 6 0 0 1 12 0v1M15 5a3 3 0 1 1 0 6m2 3a6 6 0 0 1 5 6',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  flag:'M5 22V3m0 1c5-4 9 4 16 0v10c-7 4-11-4-16 0',
  time:'M21 13a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM9 1h6m-3 0v3m0 4v5l3 2M18 6l2-2',
  calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18m-14 4h2m4 0h2M7 17h2',
  repeat:'M4 6v6h6M4 12a8 8 0 1 1 3 6', play:'M6 4l13 8-13 8z',
  bolt:'M14 2 4 14h7l-1 8 10-12h-7z', tick:'M21 12A9 9 0 1 1 12 3M8 11l4 4L21 5',
  list:'M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3',
  info:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 11v6m0-10v.6',
  star:'M12 2l3.2 6.6 7.3.9-5.3 5 1.3 7.4-6.5-3.5-6.5 3.5 1.3-7.4-5.3-5 7.3-.9Z'
};
function icon(key) {
  return picture('24 24', `<path d="${lineIcons[key]}"/>`, 'class="ico" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"');
}
const sports = [
  'M10 47 32 10l22 37H10ZM25 39l7-13 7 13z',
  'M22 21 10 32l12 11m20-22 12 11-12 11M37 14 27 50',
  'M11 25h42L32 13 11 25Zm6 6v10m10-10v10m10-10v10m10-10v10M10 48h44',
  'M22 12h20m-16 0v14L14 45q-2 6 4 6h28q6 0 4-6L38 26V12M20 36h24m-16 7h.6m7 2h.6',
  'M10 16h44v26H32L20 51v-9H10zM24 34l5-12 5 12m-8-3h6m8-7v10',
  'M51 31a19 19 0 1 1-38 0 19 19 0 1 1 38 0M13 31h38M32 12q-16 18 0 38 16-20 0-38',
  'M32 13v36M21 50h22M11 20l21-3 21 3M17 21 9 36h16l-8-15M47 21l-8 15h16l-8-15M9 36q8 11 16 0m14 0q8 11 16 0'
];
// Chân dung minh họa.
function portrait(n) {
  const skin = ['#ffcd98','#ffb883','#b97757','#ffc591','#f1a872'][n];
  const bg = ['#ffbf52','#b6d5ff','#ff9987','#95e3bc','#ebc6ff'][n];
  const hair = ['M7 25Q4 6 19 8L18 4Q44 1 41 26L32 16Q25 23 14 19L9 29Z',
    'M5 35Q0 6 23 5T42 36L36 41 33 20l-5-6-1 6H13l-1 17Z',
    'M10 25Q3 21 6 15T13 9Q16 3 22 5Q26 0 33 6Q42 6 41 15Q47 20 37 27L33 17Q18 22 13 18Z',
    'M8 31Q1 13 18 7Q13-3 27 1T34 9Q47 12 39 33L35 20 21 14 12 23Z',
    'M6 26Q4 6 23 6Q44 6 40 31L33 17Q24 23 13 19L10 28Z'][n];
  return picture('48 48', `<path fill="${bg}" d="M0 0h48v48H0z"/><path fill="#22324b" d="${hair}"/><path fill="${skin}" d="M19 32v8l-9 8h28l-9-8v-8z"/><circle cx="24" cy="24" r="14" fill="${skin}"/><path fill="#262539" d="${hair}M15 49l-8-1q2-8 11-9 6 6 12 0 10 1 11 10Z"/><path stroke="#212339" stroke-linecap="round" stroke-width="2.5" d="M18 25v1m11-1v1"/><path stroke="#212339" stroke-linecap="round" stroke-width="1.6" d="M21 31q3 3 6 0" fill="none"/>`, 'class="avatar"');
}
