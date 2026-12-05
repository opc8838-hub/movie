/* Three.js jewel case geometry and studio lighting from the CD collection study. */
function createJewelStudio(c) {
"use strict";
const T=window.THREE,PI=Math.PI,TAU=PI*2;
const renderer=new T.WebGLRenderer({canvas:c,alpha:false,antialias:true,powerPreference:"high-performance"});
renderer.setClearColor(0x010102);renderer.outputColorSpace=T.SRGBColorSpace;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.08,80);camera.position.z=6.55;
const cyclorama=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 depthTest:false,depthWrite:false,vertexShader:'varying vec2 coord; void main(){coord=position.xy;gl_Position=vec4(position.xy,.9999,1.);}',
 fragmentShader:'varying vec2 coord; void main(){vec2 q=coord*vec2(1.24,1.7);gl_FragColor=vec4(vec3(.003,.016,.04)*exp(-3.8*dot(q,q)),1.);}'
}));cyclorama.frustumCulled=false;cyclorama.renderOrder=-1000;scene.add(cyclorama);
const gl=renderer.getContext();let lastBand;
function depthBand(b){if(lastBand===b)return;lastBand=b;
 if(b==null){gl.depthRange(0,1);return;}
 const near=.012+Math.max(0,Math.min(b,14))*.067;gl.depthRange(near,near+.065);}
let crop=null;
function leadingEdge(y){if(y===crop)return;crop=y;
 if(y==null){renderer.setScissorTest(false);return;}
 renderer.setScissor(0,y,c.width,Math.max(0,c.height-y));renderer.setScissorTest(true);}
cyclorama.onBeforeRender=()=>{leadingEdge(null);depthBand(null);};
// The top and bottom of the two deep arrays fall outside the focus plane.
// Sample the resolved colour buffer so the case edges and the print soften together.
const optical=new T.Scene(),origin2=new T.Vector2(),units={lowerBlur:{value:.011},sensor:{value:null},px:{value:new T.Vector2()}};
const lensPass=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:units,depthTest:false,depthWrite:false,
 vertexShader:'varying vec2 pos;void main(){pos=.5+.5*position.xy;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 pos;uniform vec2 px;uniform float lowerBlur;uniform sampler2D sensor;
 void main(){float edge=1.-smoothstep(.006,.15,pos.y);
 float rad=(lowerBlur*edge*edge+.006*smoothstep(.86,1.,pos.y))/px.y;
 vec3 c=texture2D(sensor,pos).rgb;
 if(rad>.1){c*=.14;for(int i=0;i<16;i++){float a=float(i)*2.39996;
 vec2 d=vec2(cos(a),sin(a))*sqrt((float(i)+.5)/16.)*rad*px;
 c+=.05375*texture2D(sensor,pos+d).rgb;}}
 gl_FragColor=vec4(c,1.);}`}));
lensPass.frustumCulled=false;optical.add(lensPass);
function finishArray(shot){
 units.lowerBlur.value=shot==='wave'?0:.011;
 const w=c.width,h=c.height;let frame=units.sensor.value;
 if(!frame || frame.image.width!==w || frame.image.height!==h){
  if(frame)frame.dispose();frame=new T.FramebufferTexture(w,h);
  frame.minFilter=frame.magFilter=T.LinearFilter;units.sensor.value=frame;units.px.value.set(1/w,1/h);
 }
 leadingEdge(null);renderer.copyFramebufferToTexture(origin2,frame);depthBand(null);renderer.render(optical,camera);
}
const envData=new Float32Array(256*128*4);
for(let y=0;y<128;y++)for(let x=0;x<256;x++){let u=x/256,v=y/128;
 function card(X,Y,W,H){return Math.exp(-Math.pow((u-X)/W,6)-Math.pow((v-Y)/H,6))}
 const a=card(.22,.67,.076,.14)*3.2,b=card(.71,.57,.019,.21)*5.8,d=card(.48,.85,.22,.035)*4.6,e=card(.94,.31,.074,.026)*2.4;
 const strip=card(.75,.50,.013,.095)*3.2+card(.53,.79,.09,.020)*4.8;
 let n=(y*256+x)*4;envData.set([.07+a+b*.94+d+e+strip,.075+a*.94+b*.98+d+e*.83+strip*.985,.083+a*.90+b*1.05+d+e*.72+strip*.96,1],n)}
let env=new T.DataTexture(envData,256,128,T.RGBAFormat,T.FloatType);env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true;
const pm=new T.PMREMGenerator(renderer),envRT=pm.fromEquirectangular(env);scene.environment=envRT.texture;env.dispose();pm.dispose();
scene.add(new T.HemisphereLight(0xf7f6ef,0x444a50,1));let key=new T.DirectionalLight(0xfff9ed,2);key.position.set(-4,6,5);scene.add(key);
function tex(im){let t=new T.Texture(im);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;return t}
function physical(color,metalness,roughness,extra={}){return new T.MeshStandardMaterial({color,metalness,roughness,...extra})}
const rim=physical(0x99999b,.82,.19,{envMapIntensity:.83}),mold=physical(0xa5a5a6,.60,.14),dark=physical(0x252529,.28,.41),hub=physical(0x353438,.50,.26);
// Finite studio strip lights seen in the curved moulding. The reflected ray
// intersects a world-space card; a moving box changes the reflected position.
function polish(mat,gain,glazing=false,clearWall=false){
 mat.onBeforeCompile=sh=>{
 sh.vertexShader='varying vec3 vMould; varying vec3 vStudioPos;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vMould=position;vStudioPos=(modelMatrix*vec4(transformed,1.)).xyz;');
 sh.fragmentShader='varying vec3 vMould; varying vec3 vStudioPos;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 wn=inverseTransformDirection(normal,viewMatrix);
 vec3 wr=reflect(normalize(vStudioPos-cameraPosition),wn);
 float gFront=0.,gHigh=0.,gRear=0.;
 if(wr.z>.04){vec2 q=vStudioPos.xy+wr.xy*((7.-vStudioPos.z)/wr.z);
 gFront=(1.-smoothstep(.27,.66,abs(q.x)))*(1.-smoothstep(2.45,3.4,abs(q.y)));
 gFront+=.7*(1.-smoothstep(.15,.60,abs(q.x-3.30)))*(1.-smoothstep(2.5,3.3,abs(q.y-.5)));}
 if(wr.z<-.06){vec2 q=vStudioPos.xy+wr.xy*((-5.5-vStudioPos.z)/wr.z);
 float pair=1.-smoothstep(.13,.32,abs(q.x-1.15));
 pair+=.28*(1.-smoothstep(.13,.40,abs(q.x+1.47)));
 pair+=.40*(1.-smoothstep(.12,.27,abs(q.x-2.51)));
 gRear=pair*(1.-smoothstep(.49,.85,abs(abs(q.y)-.20)));
 ${clearWall?"gRear+=1.60*(1.-smoothstep(.08,.22,abs(q.x-1.53)))*(1.-smoothstep(.22,.43,abs(q.y+.65)))*smoothstep(-.064,-.032,vMould.z);":""}}
 if(abs(wr.y)>.06){vec2 q=vStudioPos.xz+wr.xz*((sign(wr.y)*4.8-vStudioPos.y)/wr.y);
 gHigh=(1.-smoothstep(1.15,2.35,abs(q.x-.35)))*(1.-smoothstep(.35,1.40,abs(q.y-1.6)));}
 outgoingLight+=vec3(1.,.986,.96)*(gFront+gHigh*.93+gRear*1.18)*${gain.toFixed(3)}*${glazing?"(1.-smoothstep(.011,.055,min(.980-abs(vMould.x),.925-abs(vMould.y))))":"1."};
 ${clearWall?"diffuseColor.a=mix(.21,.998,smoothstep(.08,1.04,gFront+gRear+gHigh));":""}
 #include <opaque_fragment>`);};
 mat.customProgramCacheKey=()=>'studio strips '+gain+glazing+clearWall;return mat}
polish(rim,.98);polish(mold,.88);polish(hub,.74);
const glass=new T.MeshPhysicalMaterial({color:0xd9d6d0,roughness:.035,metalness:0,ior:1.52,transmission:1,thickness:.045,transparent:true,opacity:.66,envMapIntensity:.38,clearcoat:.08,clearcoatRoughness:.12});
const collectionGlass=new T.MeshPhysicalMaterial({color:0x86817b,roughness:.15,metalness:.28,clearcoat:.42,clearcoatRoughness:.12,envMapIntensity:.77,transparent:true,opacity:.22,depthWrite:false});
polish(collectionGlass,.86,true);polish(glass,.67,true);
const scratches=document.createElement('canvas');scratches.width=scratches.height=512;const pen=scratches.getContext('2d');pen.fillStyle='#363636';pen.fillRect(0,0,512,512);let grain=830;function dust(){grain=Math.imul(1664525,grain)+1013904223>>>0;return grain/4294967296}
for(let j=0;j<480;j++){let x=dust()*512,y=dust()*512,ang=dust()*TAU,len=1+dust()**3*19;pen.strokeStyle='rgba(225,225,225,'+(.12+dust()*.52)+')';pen.lineWidth=.45+dust()*.55;pen.beginPath();pen.moveTo(x,y);pen.quadraticCurveTo(x+len*.5*Math.cos(ang+.10),y+len*.5*Math.sin(ang+.10),x+len*Math.cos(ang),y+len*Math.sin(ang));pen.stroke()}
let rough=new T.CanvasTexture(scratches);rough.wrapS=rough.wrapT=T.RepeatWrapping;glass.roughness=.23;glass.roughnessMap=rough;collectionGlass.roughnessMap=rough;
const trayGlass=new T.MeshStandardMaterial({color:0x686768,roughness:.25,metalness:.40,transparent:true,opacity:.14,depthWrite:false});
// Rectangular reflector seen at glancing incidence. Both leaves see the same
// reflector in world space, so the highlight can travel across the hinge.
const closeLight={value:0},cal=window.SHOWCASE_CALIBRATION;
function addReflector(mat){
 const prior=mat.onBeforeCompile,cache=mat.customProgramCacheKey();
 mat.onBeforeCompile=function(sh,r){
   prior.call(this,sh,r);sh.uniforms.uClose=closeLight;
   sh.vertexShader='varying vec3 foilWorld; varying vec3 foilAxis;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nfoilWorld=(modelMatrix*vec4(transformed,1.)).xyz;foilAxis=normalize(modelMatrix[2].xyz);');
   const [d,x,w,s,y,h,t,amp]=cal.lamp.map(n=>n.toFixed(5));
   sh.fragmentShader='uniform float uClose; varying vec3 foilWorld; varying vec3 foilAxis;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 rayFoil=reflect(normalize(foilWorld-cameraPosition),normalize(foilAxis));
   vec2 onCard=foilWorld.xy+rayFoil.xy*((-${d}-foilWorld.z)/min(-.05,rayFoil.z));
   vec2 drop=clamp((abs(onCard-vec2(${x},${y}))-vec2(${w},${h}))/vec2(${s},${t}),-30.,30.);
   float halo=uClose*smoothstep(.68,.95,-rayFoil.z)*${amp}/((1.+exp(drop.x))*(1.+exp(drop.y)));
   halo=clamp(halo,0.,1.);
   outgoingLight=mix(outgoingLight,vec3(.94,.932,.922),halo);
   diffuseColor.a=mix(diffuseColor.a,.995,halo);
   #include <opaque_fragment>`);
 };
 mat.customProgramCacheKey=()=>cache+' fitted reflector';
}
addReflector(collectionGlass);addReflector(trayGlass);
// Interpolate measured angular harmonics with the viewing direction. No movie
// frames are present in this texture. Each texel stores an RGB coefficient.
const N=160,coeff=new Float32Array(22*N*4),knots=cal.silver;
for(let h=0;h<N;h++){
 const k=h/(N-1);let i=0;while(i<knots.length-2 && knots[i+1][0]<k)i++;
 const a=knots[i],b=knots[i+1],u=Math.min(1,Math.max(0,(k-a[0])/(b[0]-a[0])));
 for(let j=0;j<22;j++)for(let c=0;c<3;c++){const t=1+Math.floor(j/11);
 coeff[(h*22+j)*4+c]=a[t][j%11][c]*(1-u)+b[t][j%11][c]*u;}
}
const metalField=new T.DataTexture(coeff,22,N,T.RGBAFormat,T.FloatType);
metalField.magFilter=metalField.minFilter=T.LinearFilter;metalField.needsUpdate=true;
function bevel(w,h,d,b=.017){let shape=new T.Shape(),x=w/2-b,y=h/2-b,r=.025;
 shape.moveTo(-x+r,-y);shape.lineTo(x-r,-y);shape.quadraticCurveTo(x,-y,x,-y+r);shape.lineTo(x,y-r);shape.quadraticCurveTo(x,y,x-r,y);shape.lineTo(-x+r,y);shape.quadraticCurveTo(-x,y,-x,y-r);shape.lineTo(-x,-y+r);shape.quadraticCurveTo(-x,-y,-x+r,-y);
 let g=new T.ExtrudeGeometry(shape,{depth:d-2*b,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:b,bevelThickness:b,curveSegments:4});g.translate(0,0,-(d-2*b)/2);return g}
const V=(x,y,z)=>new T.Vector3(x,y,z);
function fuse(parts){let arr=[],norm=[],uv=[];for(let g of parts){if(g.index)g=g.toNonIndexed();arr.push(...g.attributes.position.array);norm.push(...g.attributes.normal.array);uv.push(...g.attributes.uv.array)}let out=new T.BufferGeometry();for(let [k,a,n] of [["position",arr,3],["normal",norm,3],["uv",uv,2]])out.setAttribute(k,new T.Float32BufferAttribute(a,n));return out}
function box(w,h,d,x,y,z){return new T.BoxGeometry(w,h,d).translate(x,y,z)}
function wire(w,h,z,t){return [new T.CylinderGeometry(t*.56,t*.56,w,7).rotateZ(PI/2).translate(0,h/2,z),new T.CylinderGeometry(t*.56,t*.56,w,7).rotateZ(PI/2).translate(0,-h/2,z),new T.CylinderGeometry(t*.56,t*.56,h,7).translate(w/2,0,z),new T.CylinderGeometry(t*.56,t*.56,h,7).translate(-w/2,0,z)]}
function scoop(r,x,y,z,rot){
 let points=[],uv=[],indices=[];const profile=[[r-.019,-.009],[r-.014,-.006],[r-.006,.009],[r+.001,.014],[r+.008,.010],[r+.015,-.006],[r+.018,-.009]];
 for(let j=0;j<=38;j++){const u=j/38,a=rot+(u-.5)*PI*1.13,tip=.18+.82*Math.sin(PI*u)**.4;
 for(let i=0;i<profile.length;i++){const [rad,dep]=profile[i],rr=r+(rad-r)*tip;points.push(x+rr*Math.cos(a),y+rr*Math.sin(a),z+dep*tip);uv.push(u,i/6);
 if(j&&i){let n=j*7+i;indices.push(n-8,n,n-1,n-8,n-7,n)}}}
 const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(points,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g}
function circle(r,pipe,x,y,z,arc=TAU,rot=0){return new T.TorusGeometry(r,pipe,5,Math.ceil(80*arc/TAU),arc).rotateZ(rot).translate(x,y,z)}
const wallMaterial=new T.MeshPhysicalMaterial({color:0x8c8c89,metalness:.17,roughness:.11,
 clearcoat:.58,envMapIntensity:.8,transparent:true,opacity:.30,depthWrite:false});
polish(wallMaterial,.98,false,true);
const walls=[];
let shellParts=wire(2.148,1.845,-.082,.015),moldParts=[circle(.884,.013,.079,0,-.030)],lidParts=wire(1.940,1.824,.010,.013);
for(let sign of [-1,1]){
 walls.push(bevel(2.12,.141,.027,.006).rotateX(PI/2).translate(-.002,sign*.919,-.024));
 lidParts.push(box(1.88,.009,.014,0,sign*.907,-.012));
 shellParts.push(new T.CylinderGeometry(.005,.005,2.08,8).rotateZ(PI/2).translate(0,sign*.915,.045));
 for(let side of [-1,1]){let cx=.079+side*.65,cy=sign*.64,theta=Math.atan2(sign,side);moldParts.push(scoop(.166,cx,cy,-.027,theta),circle(.182,.004,cx,cy,-.042,PI*1.10,theta-PI*.55),circle(.154,.005,cx,cy,-.043,PI*.97,theta-PI*.485));}
 for(let x of [-.7,.64])lidParts.push(box(.088,.034,.041,x,sign*.89,-.015));
 shellParts.push(new T.CylinderGeometry(.042,.042,.135,18).translate(-.928,sign*.838,.054));}
// A folded spine has a clear rail on both sides and a sealed cap at either end.
const collarParts=wire(.185,1.848,0,.009);
for(let sign of [-1,1]){
 // Broad rolled cap with several normal directions, rather than a flat tab.
 let face=bevel(.180,.031,.025,.0045);face.translate(0,sign*.909,0);collarParts.push(face);
}
const collar=fuse(collarParts).rotateY(-PI/2).translate(-1.078,.001,0);
const ribParts=[];for(let k=0;k<12;k++)ribParts.push(box(.004,1.74,.007,-1.058+k*.009,0,.081));
const geometries={walls:fuse(walls),base:bevel(2.16,1.86,.045,.012),lid:bevel(1.96,1.85,.024,.007),frame:fuse([...shellParts,collar,...ribParts]),mold:fuse(moldParts),lidRim:fuse(lidParts),ribs:fuse(ribParts),ring:new T.RingGeometry(.124,.866,112),hub:fuse([...Array.from({length:12},(_,k)=>box(.012,.042,.014,0,.077,.030).rotateZ(k*TAU/12)),...Array.from({length:13},(_,k)=>box(.011,.035,.012,0,.085,-.030).rotateZ(k*TAU/13)),circle(.132,.005,0,0,-.027),new T.CylinderGeometry(.122,.123,.050,48).rotateX(PI/2),circle(.131,.012,0,0,.028)]),spine:new T.PlaneGeometry(.168,1.79),fold:new T.PlaneGeometry(.155,1.79)};
const planeUv=geometries.ring.attributes.uv,pos=geometries.ring.attributes.position;for(let j=0;j<pos.count;j++)planeUv.setXY(j,.5+pos.getX(j)/1.732,.5+pos.getY(j)/1.732);
const rear=new T.ShaderMaterial({uniforms:{shelfLight:{value:-1},metalField:{value:metalField}},side:T.BackSide,vertexShader:`varying float normalView; varying vec2 xy;varying vec3 eye;varying vec3 reflected;void main(){xy=position.xy/.866;vec3 origin=modelMatrix[3].xyz-modelMatrix[0].xyz*1.003;normalView=-dot(normalize(cameraPosition-origin),normalize(modelMatrix[2].xyz));vec3 p=(modelMatrix*vec4(position,1.)).xyz;vec3 v=cameraPosition-p;reflected=reflect(-normalize(v),normalize(modelMatrix[2].xyz));eye=vec3(dot(v,modelMatrix[0].xyz),dot(v,modelMatrix[1].xyz),dot(v,modelMatrix[2].xyz));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`precision highp float;uniform float shelfLight;uniform sampler2D metalField;varying float normalView;varying vec2 xy;varying vec3 eye;varying vec3 reflected;void main(){vec3 v=normalize(eye);float r=length(xy),a=atan(xy.y,xy.x),k=abs(v.z);float t=a+.95*v.x-.62*v.y+.14*r;float glow=pow(abs(cos(2.*t+.33*sin(t))),3.);vec3 hue=.5+.5*cos(8.*sin(t*1.8)+2.5*r+v.x*2.+vec3(0.,2.1,4.2));vec3 silver=vec3(.094,.096,.107)+.31*pow(k,2.8)+.025*r;vec3 ray=normalize(reflected);
float strip=(1.-smoothstep(.025,.094,abs(ray.x+.048)))*(1.-smoothstep(.055,.119,abs(ray.y+.104)))*smoothstep(.94,.99,-ray.z);
vec3 col=silver+smoothstep(.53,.98,k)*glow*(hue-.24)*.58+strip*vec3(.91,.90,.87);
if(shelfLight<0. && normalView>0.){
 float kk=clamp(normalView,0.,1.)*159./160.+.5/160.;
 vec3 lo=texture2D(metalField,vec2(.5/22.,kk)).rgb,hi=texture2D(metalField,vec2(11.5/22.,kk)).rgb;
 for(int j=1;j<=5;j++){float n=float(j),p=cos(n*a),q=sin(n*a),i=2.*n-.5;
 lo+=texture2D(metalField,vec2(i/22.,kk)).rgb*p+texture2D(metalField,vec2((i+1.)/22.,kk)).rgb*q;
 hi+=texture2D(metalField,vec2((i+11.)/22.,kk)).rgb*p+texture2D(metalField,vec2((i+12.)/22.,kk)).rgb*q;}
 vec3 studio=mix(lo,hi,clamp((r-.51)/.34,-.3,1.25))+.003*cos(470.*r);
 studio=mix(vec3(dot(studio,vec3(.2126,.7152,.0722))),studio,1.16);
 col=mix(col,clamp(studio,0.,1.),smoothstep(0.,.045,normalView)*(1.-smoothstep(.78,.98,normalView)));
}
if(shelfLight>=0.){
 // Calibrated light on the silver annulus; keep the hub and the radial finish distinct.
 float level=clamp((shelfLight-.035)*1.06,0.,1.);
 col=vec3(level)*(vec3(.986,.985,1.)+.026*cos(2.*t))+.010*(r-.55);
}
if(r<.37)col=mix(vec3(.075,.077,.085),col,smoothstep(.348,.37,r));if(r<.283){float sheen=.36+.20*cos(a-.6)+.065*sin(40.*a+.8*sin(r*92.));
col=vec3(.10+sheen*smoothstep(.13,.16,r))*(1.-.22*smoothstep(.24,.282,r));
col+=.20*(1.-smoothstep(.004,.014,abs(r-.257)));}if(shelfLight<0. && normalView>0. && r<.355){float rim=.08*exp(-pow((r-.29)*145.,2.))+.055*exp(-pow((r-.33)*190.,2.));
 float l=.094+.025*(.5+.5*cos(64.*a))*smoothstep(.23,.26,r)+rim+.14*exp(-9.*normalView);
 col=mix(vec3(l,l*.99,l*1.035),col,smoothstep(.285,.355,r));}gl_FragColor=vec4(col,1.);}`});
function mesh(parent,g,m,x=0,y=0,z=0){let o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o}

const jacketGeometry=new T.PlaneGeometry(1.783,1.783);
const discEdge=new T.CylinderGeometry(.866,.866,.014,112,1,true).rotateX(PI/2);
const silverEdge=physical(0xa4a5ac,.84,.24);
const spineBlock=new T.BoxGeometry(.153,1.806,.16);
function makeCase(record,index) {
 const root=new T.Group(),body=new T.Group(),hinge=new T.Group(),leaf=new T.Group();
 scene.add(root);root.add(body);body.add(hinge);hinge.add(leaf);
 hinge.position.set(-.916,0,.076);leaf.position.x=.98;
 mesh(body,geometries.base,trayGlass,0,0,-.070);
 mesh(body,geometries.frame,rim);mesh(body,geometries.walls,wallMaterial);
 mesh(body,geometries.mold,mold);mesh(body,spineBlock,dark,-.995,0,0);
 mesh(leaf,geometries.lidRim,rim);
 const pane=mesh(leaf,geometries.lid,collectionGlass);
 const paper=()=>new T.MeshBasicMaterial({color:0xfbfaf7});
 function printedFace(mat){
  mat.onBeforeCompile=sh=>{
   sh.vertexShader='varying vec3 paperN;varying vec3 paperP;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\npaperN=normalize(mat3(modelMatrix)*vec3(0.,0.,1.));paperP=(modelMatrix*vec4(transformed,1.)).xyz;');
   sh.fragmentShader='varying vec3 paperN;varying vec3 paperP;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 pn=normalize(paperN),pv=normalize(cameraPosition-paperP);
   float incidence=max(0.,dot(pn,pv)),key=max(0.,dot(pn,normalize(vec3(-.34,.63,.85))));
   outgoingLight*=.58+.25*incidence+.20*key;
   #include <opaque_fragment>`);};return mat;
 }
 const spine=paper(),front=printedFace(paper()),inside=printedFace(paper()),disc=printedFace(paper());
 mesh(body,geometries.spine,spine,-1.074,0,0).rotation.y=-PI/2;
 mesh(body,geometries.fold,spine,-.995,0,.081);
 mesh(leaf,jacketGeometry,front,0,0,-.019);
 mesh(leaf,jacketGeometry,inside,0,0,-.022).rotation.y=PI;
 mesh(body,geometries.ring,disc,.079,0,.005);
 mesh(body,discEdge,silverEdge,.079,0,-.002);
 const backMaterial=rear.clone();backMaterial.uniforms.metalField.value=metalField;
 const back=mesh(body,geometries.ring,backMaterial,.079,0,.001);
 mesh(body,geometries.hub,hub,.079,0,.003);
 root.userData.index=index;root.visible=false;
 root.traverse(o=>{if(o.isMesh)o.onBeforeRender=()=>{leadingEdge(root.userData.crop??null);depthBand(root.userData.band??null);};});
 const materials={spine,jacket:front,inside,label:disc};
 let pending;
 function load() {
  if(!pending)pending=Promise.all(Object.entries(materials).map(async ([key,mat])=>{
   const img=new Image();img.src=record[key];await img.decode();
   mat.map=tex(img);renderer.initTexture(mat.map);mat.needsUpdate=true;
  }));
  return pending;
 }
 return {root,body,hinge,pane,load,back};
}
return {renderer,scene,camera,makeCase,closeLight,finishArray};
}
