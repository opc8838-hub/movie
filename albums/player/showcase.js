// Monocular pose fits are sampled on the source clock. The desktop recording
// supplies the presentation timestamps and the shot boundaries.
function filmShowcase(data) {
  const cd=window.DESKTOP_CD,cal=window.SHOWCASE_CALIBRATION,entry=window.SHOWCASE_ENTRY;
  const F=244/Math.tan(16*Math.PI/180),lens=244/Math.tan(Math.PI/8);
  const shots=['skew','wave','shelf','arc','wave','black','detail'];
  const starts=[0,1.6,3.133333,4.433333,5.983333,10.825,11.491667,19.033333];
  const born={},fold=jewelMotionCurve(window.WAVE_FOLD,.027),tracks={},basis={},detailPath=jewelMotionCurve(data.detail,.030);
  const mix=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u);
  function ease(t){t=Math.max(0,Math.min(1,t));return t*t*t*(10+t*(-15+6*t));}
  function screen([x,y,z,...r]){const d=6.55-z;return [360+F*x/d,244-F*y/d,Math.log(d),...r];}
  function world([x,y,l,...r]){const d=Math.exp(l);return [(x-360)*d/F,(244-y)*d/F,6.55-d,...r];}
  for(const name of ['skew','wave','arc']){
    const keys=Object.keys({...entry[name],...cal[name]}).map(Number).sort((a,b)=>a-b);
    basis[name]=keys;tracks[name]={};
    for(const k of keys){
      const a=cal[name]?.[k]||[],rows=a.concat((entry[name][k]||[]).filter(r=>!a.length||r[0]>a.at(-1)[0]));
      if(name==='skew')born[k]=rows[0][0];
      const edge=name==='skew'||(name==='arc'&&k===1)?'right':'bottom';
      // The lead of a stagger may not start before the previous jacket.
      const release=name==='skew'?Math.max(0,rows[0][0]-.105):0;
      tracks[name][k]=jewelMotionCurve(rows,name==='skew'?.035:.050,name==='skew'?null:edge,F,release);
    }
  }
  const shelves=[],sf=window.SHELF_POSES,reveals=[178,179,183,186,189,193,195];
  for(let i=0;i<13;i++)shelves.push(jewelMotionCurve(sf.slice(reveals[Math.abs(i-6)]-177).map(f=>[f.t,...f.p[i]]),.028,'bottom',lens));
  function shelfPose(age,slot){const s=Math.max(0,Math.min(12,slot+6)),i=Math.min(11,Math.floor(s));return mix(shelves[i](age),shelves[i+1](age),s-i);}
  const waveClock=jewelMotionCurve(cal.waveClock,.035),travel=jewelMotionCurve(cal.travel,.045);
  function at(elapsed){
    const cycle=Math.floor((elapsed+1e-9)/cd.end),t=Math.round((elapsed-cycle*cd.end)*1e6)/1e6;
    let i=0;while(i<6&&t>=cd.shots[i+1])i++;
    let a=cd.cuts[i],b=cd.cuts[i+1]-1;
    while(b-a>1){const m=(a+b)>>1;if(cd.clock[m][0]<=t)a=m;else b=m;}
    const p=cd.clock[a],q=cd.clock[b];
    const ref=Math.max(starts[i],Math.min(starts[i+1],p[1]+(q[1]-p[1])*(t-p[0])/(q[0]-p[0])));
    const second=i===4;
    const age=second?waveClock(ref)[0]+Math.max(0,ref-cal.waveClock.at(-1)[0]):ref-starts[i];
    return {shot:shots[i],age,cycle,second,roll:second?-travel(ref)[0]:0,detail:i===6?detailPath(ref):null};
  }
  function row(st,s){
    const shot=st.shot,keys=basis[shot];if(!keys)return null;
    if(!st.rail){
      const t=st.age,rail={};for(const k of keys)rail[k]=screen(tracks[shot][k](t));
      if(shot==='skew'){
        const w=ease((t-.43)/.36);
        for(const k of [-1,1])rail[k]=mix(rail[k],mix(rail[k-1],rail[k+1],.5),w);
        // Hang all opening jackets upright. Stagger, spacing and camera depth
        // still come from the measured tracks; the printed edges stay level.
        for(const k of keys){rail[k][3]=0;rail[k][4]=0;rail[k][5]=0;}
      }else if(shot==='wave'){
        const hubs=fold(t),w=ease((t-.22)/.12)*(1-ease((t-.89)/.22));
        for(let k=-6;k<=6;k++){
          if(k< -4)rail[k]=rail[-4].slice();
          const i=2*(k+6),m=k< -4?1:w;
          rail[k][0]+=(hubs[i]-rail[k][0])*m;
          rail[k][1]+=(hubs[i+1]-rail[k][1])*m;
          if(k<=-2){
            // At the curl the leading jewel cases are nearly edge-on. They
            // progressively turn face-up as each printed jacket clears the bend.
            const u=Math.min(1,(k+6)/5),z=ease((t-.37)/.20)*(1-ease((t-.77)/.16));
            const orientation=[-.37-.27*u,-1.16+.39*u,-.18-.24*u];
            for(let j=0;j<3;j++)rail[k][3+j]+=(orientation[j]-rail[k][3+j])*z;
            rail[k][2]+=(Math.log(9.6)-rail[k][2])*z*.7;
          }
        }
        rail[1]=mix(rail[1],mix(rail[0],rail[2],.5),ease((t-.42)/.34));
        // Continue the same spiral below the crop for entering jackets.
        for(let k=7;k<=10;k++){
          rail[k]=mix(rail[5],rail[6],k-5);
          rail[k][1]=rail[6][1]+(k-6)*Math.max(40,rail[6][1]-rail[5][1]);
          rail[k][2]=rail[6][2]+.035*(k-6);
        }
      }
      st.rail=rail;
    }
    const min=shot==='wave'?-6:keys[0],max=shot==='wave'?10:keys.at(-1),r=st.rail;
    if(s<min||s>max)return null;
    const i=Math.floor(s);if(Math.abs(s-i)<1e-9)return world(r[i]);
    return world(jewelHermite(r[Math.max(min,i-1)],r[i],r[i+1],r[Math.min(max,i+2)],s-i));
  }
  function exposure(st,s){
    if(st.shot!=='skew')return 1;
    const k=Math.round(s);if(!(k in born))return 0;
    return ease((st.age-born[k]+(k===7?.055:.024))/.068);
  }
  return {at,row,shelfPose,exposure};
}
