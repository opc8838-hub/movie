// A measured pose is a sample, not a stop. Fit in seconds so a long source
// exposure has the same influence per millisecond as a short one.
function jewelMotionCurve(rows,sigma,entry,focal=244/Math.tan(16*Math.PI/180),release=0){
 const first=rows[0],last=rows.at(-1),src=rows.map(r=>r.slice()),dims=first.length-1;
 if(entry){
   // Continue backwards to the outside of the frame, including the back rim.
   // Rotate the eight corners before measuring how much of the case is visible.
   const r=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(first[4],first[5],first[6],'ZXY'));
   const deltas=[];for(const x of [-1.09,1.09])for(const y of [-.94,.94])for(const z of [-.102,.105]){
     const v=new THREE.Vector3(x,y,z).applyMatrix4(r),depth=6.55-v.z-first[3];
     deltas.push(entry==='right'?((724-360)*depth/focal-(first[1]+v.x)):((244-493)*depth/focal-(first[2]+v.y)));
   }
   const dx=entry==='right'?Math.max(0,...deltas):Math.min(0,...deltas),dir=entry==='right'?1:2;
   const v=rows[Math.min(4,rows.length-1)],dt=v[0]-first[0],span=Math.abs(dx)*focal/(6.55-first[3]);
   const lead=Math.min(first[0]-release,Math.max(.075,Math.min(.34,span/1050+.055)));
   if(lead>0 && Math.abs(dx)>1e-6){
     const start=first.slice();start[0]-=lead;start[dir]+=dx;
     // Limit the joining tangent to what the approach distance can support.
     const speed=Math.sign(-dx)*Math.min(Math.abs(dx/lead)*2,Math.max(0,(v[dir]-first[dir])/dt*Math.sign(-dx)));
     const extra=[];
     for(let i=0;i<12;i++){const u=i/12,q=start.slice();q[0]+=lead*u;
       q[dir]=start[dir]+(first[dir]-start[dir])*u*u*(3-2*u)+speed*lead*u*u*(u-1);extra.push(q);}
     src.unshift(...extra);
   }
 }
 const uniform=(start,end,fn)=>{const n=Math.max(1,Math.ceil((end-start)*120));return Array.from({length:n+1},(_,i)=>fn(start+(end-start)*i/n));};
 let idx=0;
 const min=entry?0:src[0][0],max=last[0];
 const raw=uniform(min,max,t=>{while(idx<src.length-2&&src[idx+1][0]<t)idx++;
   const a=src[idx],b=src[idx+1],u=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])));
   return a.slice(1).map((v,k)=>v+(b[k+1]-v)*u);});
 const step=(max-min)/(raw.length-1),radius=Math.ceil(3*sigma/step);
 const weights=Array.from({length:2*radius+1},(_,j)=>Math.exp(-.5*((j-radius)*step/sigma)**2));
 const sum=weights.reduce((a,b)=>a+b,0),knots=raw.map((p,i)=>p.map((_,k)=>{
   let x=0;for(let j=-radius;j<=radius;j++)x+=weights[j+radius]*raw[Math.max(0,Math.min(raw.length-1,i+j))][k];return x/sum;}));
 // The endpoints of a reveal must stay outside and a parked case must stay parked.
 const front=knots[0].map((v,k)=>entry?raw[0][k]-v:0),back=knots.at(-1).map((v,k)=>raw.at(-1)[k]-v);
 for(let i=0;i<knots.length;i++){
   const a=Math.exp(-.5*(i*step/sigma)**2),b=Math.exp(-.5*((knots.length-1-i)*step/sigma)**2);
   for(let k=0;k<dims;k++)knots[i][k]+=a*front[k]+b*back[k];
 }
 return t=>{
   if(t<=min)return knots[0].slice();if(t>=max)return knots.at(-1).slice();
   const pos=(t-min)/step,i=Math.min(knots.length-2,Math.floor(pos)),u=pos-i;
   return jewelHermite(knots[Math.max(0,i-1)],knots[i],knots[i+1],knots[Math.min(knots.length-1,i+2)],u);
 };
}
// Continuous slope through each measured slot. Opposite slopes indicate a real
// turning point. The harmonic mean prevents overshooting a lid stop or a depth extremum.
function jewelHermite(a,b,c,d,u){
 const tangent=(p,q)=>p*q<=0?0:2*p*q/(p+q);
 return b.map((x,k)=>{const v=c[k]-x;
   return x+v*u*u*(3-2*u)+tangent(x-a[k],v)*u*(1-u)*(1-u)+tangent(v,d[k]-c[k])*u*u*(u-1);});
}

