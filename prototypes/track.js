// Sách chạy nước rút. Nét viền và dải băng dùng chung ở trang chủ và bảng điểm.
const art = (() => {
  const ink='#101b3b', blue='#225aff', lime='#dbff4e';
  const star='M0-17Q2-2 15 0Q2 2 0 17Q-2 2-15 0Q-2-2 0-17Z';
  const runner=picture('360 256',`
    <g stroke="${ink}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
      <path d="M149 63C104 6 70 50 22 19Q50 51 75 50Q44 58 19 46Q51 82 105 66L132 83Z" fill="${lime}"/>
      <path d="M56 49q44 14 74 12" fill="none" stroke-width="3"/>
      <g fill="none" stroke-width="18">
        <path d="M155 155Q146 240 68 168M184 159Q237 111 258 207M128 102Q71 70 53 121M218 109Q268 173 300 98"/>
      </g>
      <g fill="#fffef4">
        <path d="M282 96q-4-15 8-29l14-16q8-6 14 0 10-1 13 8 8 0 10 10 11 7 2 18l-14 14q-10 11-27 8Z"/>
        <path d="M290 86q-3-25 19-21l12 5q12 7-1 13l-10 1q1 10-7 13M331 59l-9 10m19 1-8 8m-15-28-9 12" fill="none" stroke-width="3.4"/>
        <path d="M277 99q-4-6 3-12l27 21q1 12-8 10Z"/>
        <path d="M41 115q-18-3-26 11l-9 13q-3 11 7 14-1 11 9 11 6 10 15 5 14 4 22-18l3-13Z"/>
        <path d="m43 104 28 16q3 6-5 12l-30-16q-2-6 7-12Z"/>
        <path d="M50 130q-11 2-17 16-3 10 9 8l6-7m-35 6 6-12m3 23 6-12" fill="none" stroke-width="3.5"/>
        <path d="M65 147 91 171l-14 21-31-21Z"/>
        <path d="m232 185 23-7 10 27-22 6Z"/>
      </g>
      <g fill="${lime}">
        <path d="M68 144 42 134Q25 154 23 198q0 22 19 20l14-18 17-10-9-17q-13-10 4-29Z" transform="translate(7 15) rotate(14 45 168)"/>
        <path d="M240 206q16-2 23-12 5-3 10 4 8 7 24 7 24 0 26 18-21 17-81 16-11-13-2-33Z"/>
      </g>
      <path d="M263 209q8 3 14-9m-2 11q9 1 12-7m-23-14-20 6M70 192l-11 2m12 9-11 2" fill="none" stroke-width="3.6"/>
      <path d="M240 230q58 1 81-13l4 11q-25 16-83 13ZM49 149q-28 38-21 73l-8-3q-8-33 22-73Z" fill="#fff"/>
      <path d="M117 54 251 33l-24 135-121 22-22-17Z" fill="#0b2455"/>
      <path d="M241 61 220 160l-118 20-15-10 114-33Z" fill="#a2c6ff"/>
      <path d="M113 55q1-7 10-9l129-19q8-1 7 8l-26 121-134 22q-12 2-14-8Z" fill="#fffdf1"/>
      <path d="M114 54q3-6 12-8l13-1-27 124-18 7q-11 0-9-9Z" fill="${blue}"/>
      <path d="M102 91 110 59l149-23-7 30Z" fill="${lime}"/>
      <path d="M105 82 253 58" fill="none" stroke-width="2.5"/>
      <path d="M167 95q9 3 22 2m24-2q10-2 18-11" fill="none" stroke-width="6"/>
      <path d="M177 104v8m44-12-1 8" stroke-width="9"/>
      <path d="M174 130q18 3 39-11-6 34-39 11Z" fill="${ink}" stroke-width="3"/>
      <path d="m145 118 9-2m-11 9 9-2" stroke="#ff754b" stroke-width="4"/>
      <path d="m117 149 19-4m-21 11 12-3" stroke-width="2.5"/>
    </g>
    <g fill="${lime}"><path d="${star}" transform="translate(62 81) scale(.72)"/><path d="${star}" transform="translate(288 166)"/><path d="${star}" transform="translate(164 228) scale(.7)"/></g>
    <path d="M3 103h21M102 224H45m86 11H85M285 20h44m-59 11h26" stroke="white" stroke-width="4" stroke-linecap="round"/>`,'class="runner"');
  const cup=picture('300 230',`
    <g transform="rotate(9 146 110)" stroke="${ink}" stroke-width="6" stroke-linejoin="round">
      <path d="M97 49H39Q22 116 108 126m94-77h58q16 67-67 77" fill="none" stroke-width="25"/>
      <path d="M97 49H39Q22 116 108 126m94-77h58q16 67-67 77" fill="none" stroke-width="13" stroke="#ffbe32"/>
      <path fill="#ffb525" d="M133 133h33v29l19 17v15h-77v-15l25-17Z"/>
      <path fill="#ffdb56" d="M72 30h153c-3 55-15 119-76 119S76 85 72 30Z"/>
      <path fill="#f49e16" d="M199 31h23q-4 94-58 110 34-26 35-110Z" stroke="none"/>
      <rect x="63" y="18" width="171" height="24" rx="10" fill="#ffdf62"/>
      <path d="M87 53q4 40 19 52m-26-77h60" stroke-linecap="round" stroke="white" stroke-width="8"/>
      <path d="m148 55 11 20 23 5-17 16 3 23-20-12-21 12 3-23-17-16 23-5Z" fill="${lime}" stroke-width="4"/>
      <path d="M98 181h102l11 31H87Z" fill="#eff3ff"/><path d="M120 196h53"/>
    </g><g fill="${lime}"><path d="${star}" transform="translate(38 158)"/><path d="${star}" transform="translate(273 49)"/><path d="${star}" transform="translate(234 199) scale(.7)"/></g>`,'class="cup"');
  const flag=picture('96 84', Array.from({length:5},(_,i)=>Array.from({length:6},(_,j)=>`<path fill="${(i+j)%2?'#fff':'#101b3b'}" d="M${16*j} ${i*16}h16v16H${16*j}z"/>`).join('')).join(''),'class="finish"');
  const lanes=picture('1100 300',`<g fill="none" stroke="currentColor" stroke-width="2.5">${Array.from({length:9},(_,i)=>`<path d="M${80+i*70} 345C490 ${108+i*34} ${800+i*30} ${300+i*25} ${870+55*i} -80"/>`).join('')}</g>`,'class="lanes" preserveAspectRatio="none"');
  const mark=picture('46 36','<path fill="currentColor" d="M8 4h16l-8 28H0zM28 4h16l-8 28H20z"/><path d="M0 15h11m-11 6h8" stroke="var(--base)" stroke-width="3"/>');
  function subject(i) {
    return picture('84 90',`<path d="M4 18 42 3l38 15-5 42-33 26L9 60Z" fill="var(--team)" stroke="var(--rim)" stroke-width="3.5"/>
      <path d="M10 22 42 10l32 12-5 35-27 21-27-21Z" fill="none" stroke="var(--crest)" stroke-width="2" opacity=".8"/>
      <path d="M10 22 42 10v68L15 57Z" fill="white" opacity=".11"/>
      <path d="${sports[i]}" transform="translate(13 12) scale(.91)" stroke="var(--crest)" stroke-width="4.1" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="m36 66 6-4 6 4-6 5Z" fill="var(--crest)"/>`,'class="subject-art"');
  }
  return {mark,subject,hero:lanes+flag+runner,weekly:lanes+flag+cup,score:lanes+cup,side:runner,avatar:portrait};
})();
