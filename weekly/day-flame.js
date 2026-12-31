/* Ôn tập 11 · artwork from pa3-chua-du.svg and pa3-da-du.svg.
   All animation is local to this instance. No scoring, account or quota logic. */
(() => {
  'use strict';
  const clamp = n => Math.min(1,Math.max(0,n));
  const smooth = n => n*n*(3-2*n);
  const phase = (t,start,length) => clamp((t-start)/length);
  const ease = (t,start,length) => smooth(phase(t,start,length));
  const wave = (t,start,length) => Math.sin(Math.PI*phase(t,start,length));
  const set = (element, key, val) => element.setAttribute(key,val);
  const pose = (node,opacity,transform='') => {
    set(node,'opacity',clamp(opacity));
    set(node,'transform',transform);
  };
  const around = (x,y,rotation,sx,sy=sx) =>
    `translate(${x} ${y}) rotate(${rotation}) scale(${sx} ${sy}) translate(${-x} ${-y})`;

  // Keep the original silhouettes at rest. During ignition only the upper
  // Bezier controls sway. The root stays anchored to the same point.
  function flameTip(outer,inner,w,h) {
    set(outer,'d',`M11.6 22C6.8 22 4.2 18.8 4.2 14.6
      4.2 9.4 ${8.8+w*.7} ${4.6+h} ${15.2+w} ${2+h}
      C${14.4+w*.77} ${4.6+h} ${14.5+w*.55} 6.5 15.2 7.8
      C16.5 7.2 17.8 6.4 ${18.8-.26*w} ${5.4-h*.65}
      C19.8 7.8 20.2 10.6 20 13.6 19.7 18.6 16.4 22 11.6 22Z`);
    set(inner,'d',`M11.6 19.7c-3.2 0-4.9-2.3-4.9-5.2
      C6.7 11.4 9.5 8.7 ${13.4+w*.66} ${7.1+h*.55}
      C13.3 9.1 14.2 10.3 15.4 10.9 16.9 12.1 17.4 13.7 17.2 15.4
      16.9 18 14.7 19.7 11.6 19.7Z`);
  }
  const star = 'M0 -1Q.21 -.2 1 0Q.21 .2 0 1Q-.21 .2 -1 0Q-.21 -.2 0 -1Z';
  const colors = ['#ff653f','#ffe15b','#fffaf0','#2155f3','#ffac32','#fffaf0'];
  const runTime = {pending:1280,complete:1980,lost:2040,restored:2540};
  function create(host) {
    // Static, trusted SVG only. No input from the quiz is parsed as markup.
    host.innerHTML = `<svg viewBox="-7 -5 38 31" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="width:100%;height:100%;display:block;overflow:visible">
      <ellipse data-part="ground" cx="12" cy="23.75" rx="7.7" ry=".83" fill="var(--mark-shadow,#142447)" opacity=".19"/>
      <ellipse data-part="impact" cx="12" cy="23.3" rx="6" ry=".73" stroke="#d9f6ff" stroke-width=".28"/>
      <g data-part="mist" stroke="var(--smoke,#50698a)" stroke-width=".53">
        <path d="M10.5 15Q9.4 13.9 10.6 12.6T10.9 10"/>
        <path d="M13.7 15.3Q12.8 14.4 14 13.1T14.3 10.5" transform="translate(.1 2) scale(1 .84)"/>
      </g>
      <g data-part="fx"></g>
      <g data-part="outline" stroke="var(--streak-muted,#52617a)" stroke-width="2">
        <path pathLength="1" d="M17.2 9.2C18.8 10.9 19.6 12.9 19.5 15.1C19.2 19.2 16 22 11.6 22C7 22 4.4 19 4.4 15C4.4 10.9 7.6 7.6 12.2 5.6C11.9 7.4 12.3 8.7 13.3 9.5"/>
        <path d="M14.8 4.6L16.4 3.4" stroke-dasharray="1.8 2.4"/>
        <circle cx="11.8" cy="15.2" r="2.7" stroke-width="1.85"/>
      </g>
      <g data-part="heat">
        <path fill="#fc795f" stroke="#142447" stroke-width="2"/>
        <path fill="#ffce65"/>
      </g>
      <g data-part="sparks">
        <path d="M4.8 4.4Q5.3 6 7 6.5 5.3 7 4.8 8.6 4.3 7 2.6 6.5 4.3 6 4.8 4.4ZM19.8 2Q20.2 3.3 21.5 3.7 20.2 4.1 19.8 5.4 19.4 4.1 18.1 3.7 19.4 3.3 19.8 2Z" fill="#ffce65"/>
        <path d="M9.6 3.6 8.4 2.1m11.8 7.3 1.3-.7" stroke="#fc795f" stroke-width="1.7"/>
      </g>
      <g data-part="smoke" stroke="var(--smoke,#627697)">
        <path pathLength="1" stroke-width=".7" d="M12 20C6 15 19 13 12 8S12 1 13 -2"/>
        <path pathLength="1" stroke-width=".45" d="M14 20C10 18 19 14 16 11S15 8 17 5"/>
      </g>
      <path data-part="tick" pathLength="1" d="M8.5 14.3 11.1 17l5.2-6.5" stroke="var(--tick-ink,#142447)" stroke-width="2.3"/>
    </svg>`;
    const part = name => host.querySelector('[data-part='+name+']');
    const outline=part('outline'), heat=part('heat'), tick=part('tick'), smoke=part('smoke');
    const [line, fleck, ring] = outline.children;
    const [outer,inner] = heat.children;
    const mist=part('mist'), impact=part('impact');
    const fx=part('fx'), ground=part('ground'), sparks=part('sparks');
    const particles = Array.from({length:22},(_,i)=>{
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');
      set(path,'d',i%3===0 ? star : i%3===1 ? 'M-.27 -.82H.27V.82H-.27Z' : 'M0 -1Q1 .45 0 .8Q-1 .45 0 -1');
      fx.append(path);
      return path;
    });
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame=0, state='', elapsed=0, previous=0, rate=1;
    function burst(t,loss,restore) {
      particles.forEach((node,i)=>{
        const sign=i%2?-1:1;
        const k=(i*17%23)/23;
        const dust=loss&&i<10;
        const start=loss?(dust?1080:240):restore?1090:390;
        const q=phase(t,start+(i*47%205)*(dust? .22 : 1),dust?380+180*k:loss?740:960+345*k);
        if(q===0||q===1) {set(node,'opacity',0);return;}
        const spread=1-(1-q)**2;
        const x=12+sign*(dust?3+(4+k*3)*spread:loss?1+5*k+Math.sin(q*6+i):3+(6+7*k)*spread);
        const y=dust?23-4*q*(1-q)*(1.1+3*k):loss?18-k*5-12*q:15-(32+25*(i*7%19)/19)*q+35*q*q;
        const spin=(i%3?i*50+q*sign*300:q*24);
        const size=(dust? .52 : loss ? .38 : .64+.46*k)*Math.sin(Math.PI*q)**.55;
        set(node,'fill',dust?'#f8faff':loss?'#ff914b':colors[i%6]);
        pose(node,Math.min(q*9,1)*(1-ease(q,.65,.35)),`translate(${x} ${y}) rotate(${spin}) scale(${size})`);
      });
    }
    function draw(t) {
      const pending=state==='pending', loss=state==='lost', restore=state==='restored';

      const blink=wave(t,90,700);
      let y=0,sx=1,sy=1,rot=0,alpha=1,ink=1,check=1;
      let tx=0,ty=0,turn=0,zoom=1,wind=0,light=0,accent=0;
      const angle=Math.atan2(6.5,5.2)*180/Math.PI;
      // The vertex of the tick is the hinge. After rotation its long arm lies
      // horizontally. Recenter its footprint, accounting for the round caps.
      const fallX=-2.98, fallY=5.65;
      const outlineAlpha=pending?1:state==='complete'?1-ease(t,80,215):0;
      pose(outline,outlineAlpha);
      pose(smoke,0);
      pose(impact,0);
      pose(mist,loss ? .82*ease(t,1550,450):restore ? .82*(1-ease(t,0,270)):0);
      const close=loss?ease(t,620,740):restore?1-ease(t,174,560):0;
      const scale=1+close*.46;
      if(pending) {
        alpha=check=0;
        const write=ease(t,0,680);
        set(line,'stroke-dasharray','1 1');
        set(line,'stroke-dashoffset',1-write);
        pose(fleck,ease(t,510,120),around(15.6,4,0,1+wave(t,510,360)*.5));
        pose(ring,ease(t,350,160),around(11.8,15.2,0,1-ease(640-t,0,290)+.28*wave(t,560,320)));
        pose(outline,1,around(11.6,22,blink*3,1,1-.055*blink));
      } else if(state==='complete') {
        pose(line,1);set(line,'stroke-dashoffset',0);pose(fleck,1);
        pose(ring,1,around(11.8,15.2,0,1-ease(t,0,235)));
        pose(outline,outlineAlpha,around(11.6,22,0,1+.1*wave(t,0,260),1-.16*wave(t,0,260)));
        alpha=ease(t,135,175);
        sx=.48+.52*ease(t,130,360)+.095*wave(t,400,260);
        sy=.07+.93*ease(t,130,355)+.12*wave(t,360,265)-.045*wave(t,625,155);
        y=-1.35*wave(t,270,410);
        rot=-5*wave(t,150,330)+3*wave(t,480,270);
        ink=ease(t,400,360);check=ease(t,400,90);
        zoom=1+.18*wave(t,652,265);
        ty=y; accent=wave(t,470,790);
        wind=wave(t,175,1540)*1.2; light=wave(t,290,565);
      } else if(loss) {
        // The last tongue of fire flicks up, then collapses to an ember.
        const snuff=ease(t,205,500);
        sx=1-.12*wave(t,0,320)-.91*snuff;
        sy=1+.085*wave(t,0,325)-.97*snuff;
        rot=7*wave(t,60,450)-9*wave(t,510,220);
        wind=wave(t,0,680)*1.85;
        alpha=1-ease(t,485,235);
        pose(smoke,1);
        Array.from(smoke.children).forEach((p,i)=>{
          const u=phase(t,540+125*i,1350-145*i);
          set(p,'stroke-dasharray','.33 1.2');set(p,'stroke-dashoffset',.33-1.34*u);
          pose(p,.86*Math.sin(Math.PI*u),`translate(${Math.sin(u*6.28)*1.05} ${-u*1.15})`);
        });
        const q=phase(t,645,435);
        const a=phase(t,1080,258),b=phase(t,1338,142);
        const hop=4*a*(1-a),tap=4*b*(1-b);
        tx=fallX*ease(t,650,488)+.28*hop;
        const ripple=phase(t,1080,560);
        pose(impact,Math.sin(Math.PI*ripple),around(12,23.3,0,.53+1.56*ripple));
        ty=fallY*q*q-1.1*hop-.27*tap;
        turn=-8*wave(t,422,286)+angle*q*q-12*hop-3*tap;
      } else if(restore) {
        const rise=ease(t,235,423);
        tx=fallX*(1-rise);
        ty=fallY*(1-rise)-1.6*wave(t,362,433)+.38*wave(t,795,142);
        turn=angle*(1-rise)+6*wave(t,20,220)-9*wave(t,468,267)+3*wave(t,735,147);
        const lit=ease(t,828,440);
        alpha=ease(t,812,170);
        sx=.13+.87*lit+.1*wave(t,1130,287);
        sy=.02+.98*lit+.14*wave(t,1100,302)-.04*wave(t,1402,220);
        rot=-6*wave(t,860,465)+3*wave(t,1325,280);
        wind=1.65*wave(t,823,1512);
        accent=wave(t,1110,833); light=wave(t,950,590);
        zoom=1+.14*wave(t,1110,330);
      }
      pose(heat,alpha,`translate(0 ${y}) ${around(11.6,22,rot,sx,sy)}`);
      flameTip(outer,inner,wind*Math.sin(t*.018),wind*.36*Math.cos(t*.022));
      pose(inner,1,around(11.6,19.7,0,1+light*.075,1+light*.13));
      pose(tick,check,around(12,23.8,0,scale)+` translate(${tx} ${ty}) ${around(11.1,17,turn,zoom)}`);
      set(tick,'stroke-dasharray','1 1');set(tick,'stroke-dashoffset',1-ink);
      pose(sparks,accent,around(12,11,0,.78+.44*(restore?ease(t,1110,833):ease(t,470,790))));
      set(ground,'rx',loss?7.7-1.7*ease(t,500,580)+wave(t,1080,240):restore?6+1.7*ease(t,290,860):7.7+y*.78);
      if(!pending) burst(t,loss,restore);
      else if(t===0 || t>=runTime.pending) for(const node of particles)set(node,'opacity',0);
    }
    function update(time) {
      elapsed=Math.min(runTime[state],elapsed+(time-previous)*rate);
      previous=time;
      draw(elapsed);
      frame=elapsed<runTime[state]?requestAnimationFrame(update):0;
    }
    function finish() {
      cancelAnimationFrame(frame);frame=0;
      if(state) draw(elapsed=runTime[state]);
    }
    function play(next,animate=true) {
      if(!Object.hasOwn(runTime,next)) return;
      cancelAnimationFrame(frame);
      state=next;host.dataset.pose=next;
      if(!animate || motion.matches) return finish();
      previous=performance.now();elapsed=0;
      draw(0);frame=requestAnimationFrame(update);
    }
    motion.addEventListener('change',finish);
    return {play,finish,setSpeed(n){rate=n===.5 ? .5 : 1;}};
  }
  window.createDayFlame=create;
})();
