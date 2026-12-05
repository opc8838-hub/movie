(async function () {
  'use strict';
  const byId = id => document.getElementById(id);
  const canvas = byId('stage'), message = byId('status');
  try {
    const {renderer, scene, camera, makeCase, closeLight, finishArray} = createJewelStudio(canvas);
    const records = window.EDITIONS, frames = window.SHELF_POSES;
    const cases = records.map(makeCase);
    const corner=new THREE.Vector3();
    const count = records.length, pi = Math.PI;
    const wrap = x => ((x % count) + count) % count;
    const distance = x => wrap(x + count / 2) - count / 2;
    const clamp = x => Math.max(0, Math.min(1, x));
    const ease = x => (x = clamp(x), x*x*(3-2*x));
    const mix = (a,b,k) => a+(b-a)*k;
    const clock = () => performance.now()/1000;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const query = new URLSearchParams(location.search), capture=query.has('capture');
    const initial = Math.max(0,records.findIndex(r=>r.slug===query.get('film')));
    const picker = byId('picker'), inspect = byId('inspect'), play = byId('play');
    for (const r of records) picker.add(new Option(String(r.no).padStart(2,'0')+'　'+r.title,r.no-1));
    const available = new Set(), loading = new Map();
    function prepare(i) {
      if (!loading.has(i)) loading.set(i,cases[i].load().then(()=>available.add(i)));
      return loading.get(i);
    }
    // Only the neighbourhood that can project into view needs an initial GPU upload.
    await Promise.all(Array.from({length:24},(_,k)=>prepare(wrap(initial+k-10))));
    // Compile and upload before the presentation clock starts. A first-use
    // shader stall previously consumed part of the opening movement.
    renderer.setSize(64,48,false);cases[initial].root.visible=true;
    await renderer.compileAsync(scene,camera);
    renderer.render(scene,camera);finishArray();renderer.getContext().finish();
    cases[initial].root.visible=false;message.hidden=true;
    let position=initial, goal=initial, speed=0, lastInput=-10;
    let focus=-1, focused=false, lift=0, opened=false, lid=0;
    let yaw=0,pitch=0,yawSpeed=0,pitchSpeed=0,drag=null;
    let started=clock(),last=started,entrance=reduced?2:0,activeTour=false;
    let tourStart=0,tourPrevious=0,tourElapsed=0,tourOrigin=0,uiKey='',preloadCenter=-1;
    const point=new THREE.Vector2(), ray=new THREE.Raycaster();
    const reveal=[178,179,183,186,189,193,195].map(n=>frames[n-177].t);
    function pair(age) {
      if (age>=frames.at(-1).t) return [frames.at(-1),frames.at(-1),0];
      let low=0, high=frames.length-1;
      while(high-low>1){const mid=(low+high)>>1;if(frames[mid].t<=age) low=mid;else high=mid;}
      return [frames[low],frames[high],clamp((age-frames[low].t)/(frames[high].t-frames[low].t))];
    }
    function pose(slot,[a,b,t]) {
      const x=Math.max(0,Math.min(12,slot+6)), i=Math.min(11,Math.floor(x)), u=x-i;
      return a.p[i].map((_,k)=>mix(mix(a.p[i][k],a.p[i+1][k],u),mix(b.p[i][k],b.p[i+1][k],u),t));
    }
    function center(){return wrap(Math.round(position));}
    function stopTour(){if(activeTour){activeTour=false;entrance=2;goal=position;speed=0;}}
    function pull(i) {
      stopTour();if(Math.abs(distance(i-position))>5)position+=distance(i-position);goal=position;speed=0;focus=i;focused=true;opened=false;yaw=0;pitch=0;yawSpeed=pitchSpeed=0;
      prepare(i);
    }
    function putBack(){stopTour();focused=false;opened=false;yawSpeed=pitchSpeed=0;}
    function choose(i) {
      putBack();goal=position+distance(i-position);lastInput=clock();speed=0;
    }
    function step(direction){
      const i=focused?focus:wrap(Math.round(goal));
      choose(wrap(i+direction));
    }
    function startTour(){
      if(activeTour){stopTour();return;}
      activeTour=true;tourPrevious=tourStart=clock();tourElapsed=0;tourOrigin=Math.round(position);
      focused=false;focus=-1;lift=lid=0;opened=false;speed=0;yaw=pitch=yawSpeed=pitchSpeed=0;
    }
    function toggleLid(){stopTour();opened=!opened;}
    function action(){if(focused)toggleLid();else pull(wrap(Math.round(goal)));}
    picker.onchange=()=>choose(Number(picker.value));
    byId('prev').onclick=()=>step(-1);byId('next').onclick=()=>step(1);
    inspect.onclick=action;byId('returnCase').onclick=putBack;play.onclick=startTour;
    document.addEventListener('keydown',e=>{
      if(e.target===picker || e.altKey || e.ctrlKey || e.metaKey)return;
      if(e.key==='Escape'){putBack();return;}
      if(e.key==='ArrowLeft' || e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1);}
    });
    function hit(e) {
      const bounds=canvas.getBoundingClientRect();
      point.set(2*(e.clientX-bounds.left)/bounds.width-1,1-2*(e.clientY-bounds.top)/bounds.height);
      ray.setFromCamera(point,camera);
      const first=ray.intersectObjects(cases.filter(o=>o.root.visible).map(o=>o.root),true)[0];
      if(!first)return -1;
      let obj=first.object;
      while(obj && obj.userData.index===undefined)obj=obj.parent;
      return obj?.userData.index??-1;
    }
    canvas.onpointerdown=e=>{
      if(drag)return;const picked=focused?-1:hit(e);stopTour();drag={id:e.pointerId,picked,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,t:clock(),moved:false};
      canvas.setPointerCapture(e.pointerId);yawSpeed=pitchSpeed=0;
    };
    canvas.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return;
      const now=clock(),dt=Math.max(1/90,now-drag.t),dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)>4)drag.moved=true;
      if(drag.moved){
        if(focused){yaw+=dx*.011;pitch=Math.max(-1.25,Math.min(1.25,pitch+dy*.008));
          yawSpeed=mix(yawSpeed,Math.max(-5,Math.min(5,dx*.011/dt)),.45);
          pitchSpeed=mix(pitchSpeed,Math.max(-3,Math.min(3,dy*.008/dt)),.45);}
        else {goal-=dx*.010-dy*.003;lastInput=now;}
      }
      Object.assign(drag,{x:e.clientX,y:e.clientY,t:now});
    };
    canvas.onpointerup=e=>{
      if(drag?.id!==e.pointerId)return;
      if(clock()-drag.t>.1)yawSpeed=pitchSpeed=0;
      if(!drag.moved){if(focused)toggleLid();else if(drag.picked>=0)pull(drag.picked);}
      drag=null;lastInput=clock();
    };
    canvas.onpointercancel=()=>{drag=null;};
    canvas.addEventListener('wheel',e=>{
      if(focused)return;e.preventDefault();stopTour();
      const raw=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
      goal+=Math.max(-2,Math.min(2,raw*(e.deltaMode===1?.08:.004)));lastInput=clock();
    },{passive:false});
    function updateUI(){
      const i=focused?focus:center(),key=[i,focused,opened,activeTour].join('/');
      if(key===uiKey)return;uiKey=key;
      const r=records[i];
      byId('filmTitle').textContent=r.title;
      byId('credits').textContent='B2W—'+String(r.no).padStart(3,'0')+'  /  '+r.category+'  /  '+r.duration;
      picker.value=String(i);inspect.textContent=focused?(opened?'合上盒盖':'打开盒盖'):'抽出唱片';
      byId('returnCase').hidden=!focused;
      play.textContent=activeTour?'停止演示':'完整演示';play.setAttribute('aria-pressed',String(activeTour));
      byId('hint').textContent=activeTour?'':(focused?'拖动旋转 · 点盒身开合':'滑动浏览 · 点盒脊抽出唱片');
    }
    const showcase=filmShowcase(window.SHOWCASE_POSES);
    let frame;
    function tour(now) {
      // A blocked UI thread cannot present missed frames. Resume the visible
      // gesture where the viewer left it, instead of jumping over the movement.
      const elapsed=Math.max(0,now-tourPrevious);
      tourElapsed=capture?Math.max(0,now-tourStart):tourElapsed+(elapsed>.25?1/60:elapsed);
      tourPrevious=now;frame=showcase.at(tourElapsed);
      const current=tourOrigin+frame.cycle;
      position=frame.shot==='detail'||frame.shot==='black'?current:current+6+frame.roll;goal=position;
      entrance=frame.shot==='shelf'?frame.age:2;
      focused=Boolean(frame.detail);focus=focused?wrap(current):-1;lift=focused?1:0;
      lid=focused?frame.detail[6]:0;opened=lid>.5;
      yaw=focused?frame.detail[4]:0;pitch=focused?frame.detail[3]:0;
    }
    let sizeX=0,sizeY=0,slowCount=0,liveRatio=1;
    function render(ms){
      const now=ms/1000,dt=Math.min(.065,Math.max(0,now-last));last=now;
      if(activeTour)tour(now);
      else {
        entrance+=dt;
        if(!drag && now-lastInput>.19)goal=mix(goal,Math.round(goal),1-Math.exp(-dt*12));
        const d=position-goal,k=11,b=speed+k*d,dec=Math.exp(-k*dt);
        position=goal+(d+b*dt)*dec;speed=(speed-k*b*dt)*dec;
        lift=mix(lift,Number(focused),1-Math.exp(-dt*(reduced?48:6.8)));
        lid=mix(lid,Number(opened),1-Math.exp(-dt*(reduced?48:5.8)));
        if(!focused && lift<.001){focus=-1;lift=0;}
        if(!drag){yaw+=yawSpeed*dt;pitch=Math.max(-1.25,Math.min(1.25,pitch+pitchSpeed*dt));yawSpeed*=Math.exp(-dt*7);pitchSpeed*=Math.exp(-dt*7);}
      }
      const stageW=canvas.clientWidth,stageH=canvas.clientHeight;
      if(!capture && activeTour && dt>.038)slowCount++;
      else slowCount=Math.max(0,slowCount-.28);
      if(slowCount>6 && liveRatio>.67){liveRatio=Math.max(.66,liveRatio-.12);slowCount=0;}
      const ratio=Math.min(devicePixelRatio||1,1.5,1450/stageW,1000/stageH)*(capture?1:liveRatio);
      const w=Math.max(1,Math.round(stageW*ratio)),h=Math.max(1,Math.round(stageH*ratio));
      if(w!==sizeX||h!==sizeY){renderer.setSize(w,h,false);sizeX=w;sizeY=h;}
      const aspect=stageW/Math.max(1,stageH);camera.aspect=aspect;
      const shelfLens=Math.tan(pi/8)/Math.min(1,aspect/.78);
      const caseLens=Math.max(.235,mix(.245,.357,lid)/aspect);
      const showLens=Math.max(Math.tan(16*pi/180), (focused?.327:.235)/aspect);
      const lens=activeTour && frame.shot!=='shelf'?showLens:mix(shelfLens,caseLens,lift);
      camera.fov=2*Math.atan(lens)*180/pi;camera.updateProjectionMatrix();
      const nearby=center();
      if(nearby!==preloadCenter){
        preloadCenter=nearby;
        for(let k=-7;k<=7;k++)prepare(wrap(nearby+k)).catch(fail);
      }
      closeLight.value=lift;
      const poses=pair(entrance);
      cases.forEach((o,i)=>{
        const j=distance(i-position),isFocus=i===focus;
        const arrayShot=activeTour && (frame.shot==='wave'||frame.shot==='skew'||frame.shot==='arc');
        const inRow=arrayShot?(j>=-6 && j<=10):Math.abs(j)<6.48;
        o.root.visible=available.has(i) && !(activeTour && frame.shot==='black') && ((inRow && lift<.998)||isFocus);
        if(!o.root.visible)return;
        if(!activeTour && !isFocus && !arrayShot && entrance<reveal[Math.min(6,Math.round(Math.abs(j)))]){o.root.visible=false;return;}
        const p=arrayShot?showcase.row(frame,j):activeTour&&frame.shot==='shelf'?showcase.shelfPose(entrance,j):pose(j,poses);
        const revealed=arrayShot?showcase.exposure(frame,j):1;
        if(!p||revealed<=0){o.root.visible=false;return;}
        o.root.userData.crop=null;
        // The silhouettes recovered from monocular footage do not uniquely
        // determine depth. Keep the observed order wherever two jackets overlap.
        o.root.userData.band=arrayShot && frame.shot!=='arc'?Math.round(j)+6:null;
        let scale=1;
        if(isFocus && activeTour){
          for(let k=0;k<6;k++)p[k]=frame.detail[k];
        }else if(isFocus){
          const t=lift;
          p[0]=mix(p[0],-.013,t);p[1]=mix(p[1],.015,t);p[2]=mix(p[2],.35,t);
          p[3]=mix(p[3],pitch-.025*lid,t);p[4]=mix(p[4],yaw,t);p[5]=mix(p[5],0,t);
          scale=mix(1,1.17-.19*lid,t);
        }else{
          p[1]-=lift*2.8;p[2]-=lift*3.6;p[0]+=Math.sign(j)*lift*.45;scale=1-.40*lift;
        }
        // Recover the moving band of light reflected in the silver backs during entry.
        const [before,after,blend]=poses;
        const x=Math.max(0,Math.min(12,j+6)),left=Math.min(11,Math.floor(x));
        const level=f=>mix(f.back[left]??44,f.back[left+1]??44,x-left);
        o.back.material.uniforms.shelfLight.value=isFocus||arrayShot?-1:mix(level(before),level(after),blend)/255;
        const opening=isFocus?lid:0;
        o.body.position.x=.924*opening;o.hinge.rotation.y=-pi*opening;
        o.root.position.set(p[0],p[1],p[2]);o.root.rotation.set(p[3],p[4],p[5],'ZXY');o.root.scale.setScalar(scale);
        if(revealed<1){
          // The reference deals overlapping jackets downward. Expose each
          // rigid face from its top edge as it clears the previous jacket.
          let hi=-Infinity,lo=Infinity;
          for(const x of [-1.10,1.10])for(const y of [-.945,.945])for(const z of [-.11,.11]){
            corner.set(x,y,z).applyQuaternion(o.root.quaternion).add(o.root.position);
            const v=.5+.5*corner.y/((6.55-corner.z)*lens);hi=Math.max(hi,v);lo=Math.min(lo,v);
          }
          o.root.userData.crop=Math.max(0,Math.min(h,Math.round(h*mix(hi,lo,revealed))));
        }
      });
      renderer.render(scene,camera);
      if(activeTour && (frame.shot==='skew'||frame.shot==='wave'))finishArray(frame.shot);
      updateUI();
      canvas.dataset.film=records[focused?focus:center()].slug;
      canvas.dataset.view=focused?(lid>.97?'open':'cover'):(activeTour?frame.shot:'shelf');
      canvas.dataset.ready='1';requestAnimationFrame(render);
    }
    function fail(error){message.hidden=false;message.textContent='唱片载入失败，请重新打开页面。';console.error(error);}
    if(query.has('film') && records[initial].slug===query.get('film')){entrance=2;pull(initial);}
    if(query.has('tour') || (!query.has('film') && !query.has('browse') && !reduced))startTour();
    requestAnimationFrame(render);
  } catch(error) {
    message.hidden=false;message.textContent='无法打开三维场景，可从右上角返回样册。';console.error(error);
  }
})();
