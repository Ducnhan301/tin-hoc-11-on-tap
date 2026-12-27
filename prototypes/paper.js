// Nét bút mực của sổ tay. Mỗi hình là một vật dụng được vẽ trên giấy.
const art=(()=>{
  const ink='#203c4d',corn='#ffce64',red='#f17350',blue='#88bce7',sea='#80c39f',paper='#fffaf0';
  const shapes=[
    `<path fill="${corn}" d="M11 69 71 9l4 60Z M39 58l22-22 2 22Z" fill-rule="evenodd"/><path d="M21 65v4m7-4v4m8-4v4m8-4v4m8-4v4m8-4v4m7-4v4" stroke-width="1.5"/>
    <path fill="${red}" d="m17 15 8-4 31 52-1 15-11-9Z"/><path d="m44 69 12-6m-7 11 6-3m-38-49 11-6" fill="none"/>
    <path d="m15 23 6 10m2-6 6 10" stroke-linecap="round"/>`,
    `<path d="M6 52h72L66 70H14Z" fill="${blue}"/><path d="M34 42h15v17H34Z" fill="${paper}"/><rect x="10" y="9" width="65" height="45" rx="6" fill="${paper}"/><rect x="17" y="15" width="51" height="29" rx="3" fill="${sea}"/><path d="m25 24 6 5-6 5m12 0h12M23 61h36m-41 4h28m15-16h5"/>`,
    `<path fill="${red}" d="M14 33h56v33H14Z"/><path fill="${corn}" d="M6 40 41 17l36 23-5 5-30-11-29 11Z"/><path fill="${ink}" d="M24 65V50q0-7 6-7t6 7v15m11 0V50q0-7 6-7t6 7v15"/><path d="M10 65h64v8H10ZM23 18 42 6l19 12Z" fill="${paper}"/><path d="M29 19v6h26v-6Z" fill="${blue}"/><path d="M6 72h70M35 18v6m13-6v6"/>`,
    `<path d="M30 12h24v5l-6 1v20l22 27q4 10-7 10H19Q7 75 13 64l22-27V18l-5-1Z" fill="${paper}"/>
      <path fill="${sea}" d="M24 51q10-4 17 0t18 0l11 15q4 9-6 9H18q-11 0-5-10Z"/><path d="M36 28h8m-8 7h6m-11 9h8m-9 12-8 12" stroke-width="2"/><circle cx="44" cy="61" r="3" fill="${paper}"/><circle cx="60" cy="30" r="5" fill="${blue}"/><circle cx="68" cy="17" r="3" fill="${blue}"/>`,
    `<path d="M11 20 33 18 69 8l7 52-38 13-23 1Z" fill="${red}"/>
      <path d="m7 12 28 2 30-9 6 49-31 12-29-2Z" fill="${paper}"/><path d="m35 14 5 52M18 50l4-24 10 22m-15-7 13-2M45 23l12-4m-11 11 13-4m-12 11 9-3m-8 10 13-4"/>`,
    `<path d="M57 6Q85 30 61 56 47 69 23 58M42 63v9M30 76h24M59 6 20 62" fill="none"/><circle cx="39" cy="34" r="26" fill="${blue}"/>
      <path d="M17 19q8-12 22-11l-1 8-9 5-3 7-10-2ZM48 10l3 9 10 1 4 13-13 1-9-6-6 4-4-7 9-2Zm-12 49-4-11-12-4-3-11 12-3 4 6 7-1 11 10-9 13Z" fill="${sea}" stroke-width="2"/>`,
    `<path fill="${corn}" d="m13 26 29-8 28 4m-28-9v53M25 72l3-7h28l3 7Z"/><path d="m17 26-10 22h22ZM66 23 55 43h22Z" fill="none"/><path fill="${red}" d="M6 47h24Q19 67 6 47ZM54 43h24Q68 64 54 43Z"/><circle cx="42" cy="17" r="5" fill="${corn}"/>`
  ];
  const strokes=`fill="none" stroke="${ink}" stroke-linejoin="round" stroke-linecap="round" stroke-width="3.3"`;
  const subject=i=>picture('84 84',shapes[i],strokes+' class="subject-art"');
  const plane=picture('244 145',`<path d="M4 107q46-67 79-28t-14 31q-23-14 36-44" stroke-dasharray="7 8" stroke-width="2.7"/><path d="M98 42 229 11l-60 107-24-41-25 12 4-29Z" fill="${paper}"/><path fill="${blue}" d="m124 60 105-49-84 66-25 12Z"/><path d="m145 77-8 15 14-7" fill="${red}"/><path d="m196 92 10-11m-6 26 20-16m-99-65-6-10m20 5-2-11"/>`,strokes+' class="plane"');
  const ribbon=picture('164 162',`<path d="M54 77 29 150l27-13 15 16 19-72Z" fill="${red}"/><path d="m99 78 34 68-27-8-15 19-22-72Z" fill="${red}"/>
    <path d="m55 83-16 52m22-52-13 41m50-33 19 40m-24-36 13 32" stroke-width="1.6"/>
    <path d="m78 12 15 6 16 1 7 15 12 11-3 17 2 16-14 10-7 14-16 1-15 8-13-8-16-3-6-14-11-12 4-15-1-16 13-9 7-14 14-2Z" fill="${corn}"/><circle cx="78" cy="61" r="35" fill="${paper}"/><path d="m77 37 9 14 18 4-14 13 2 17-15-9-17 8 4-18-12-14 18 1Z" fill="${red}"/><path d="m119 16 7-8m4 20 13-5M20 30l-8-5m8 18L4 42m133 43 14 6m-22-15 12 2"/>`,strokes+' class="ribbon"');
  const book=picture('68 58',`<path d="m5 7 26 5 27-8 5 41-27 10-28-6z" fill="${red}"/><path d="m3 4 29 6 27-8 3 38-27 9-30-6Z" fill="${paper}"/><path d="M32 11l3 37M11 15l13 3m-13 4 14 3m-13 5 9 2m20-14 11-4m-11 11 11-4m-10 12 9-5"/>`,strokes);
  const calendar=picture('166 158',`<path fill="${paper}" d="M19 24h119v110H19z"/><path fill="${red}" d="M19 24h119v26H19z"/><path d="M34 63h91m-91 18h91m-91 18h91m-91 18h91M55 63v54m24-54v54m24-54v54" stroke-width="2" opacity=".5"/><path d="M44 34V12m24 22V12m25 22V12m23 22V12" stroke-width="8"/><path d="m51 90 21 15 40-43" stroke="${red}" stroke-width="8"/><path d="M124 98q42-28 24 21-12 30-50 21ZM8 43l-7-1m10-11L5 24" fill="${corn}"/>`,strokes+' class="calendar"');
  return {mark:book,subject,hero:plane,weekly:calendar,score:ribbon,side:plane,avatar:portrait};
})();
