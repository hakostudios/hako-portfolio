const q=`#version 300 es
precision highp float;
uniform vec2 turn, field;
uniform float time, control, effect, aspect, power;
uniform int steps, sides, count;
out vec3 P, N;
out float shine;
out vec3 record;
const float tau = 6.283185307;
mat2 rot(float a) { float c=cos(a), s=sin(a); return mat2(c,s,-s,c); }
vec3 orient(vec3 p) {
  p.xz=rot(turn.x)*p.xz;
  p.yz=rot(turn.y)*p.yz;
  return p;
}
void project(vec3 p, vec3 n) {
  P=p; N=n;
  float d=1.-p.z*.106;
  gl_Position=vec4(p.xy/(2.05*max(vec2(aspect,1.),vec2(1.,1./aspect))),-p.z*.24,d);
}
void coordinates(out float t, out float a, out float layer) {
  t=tau*float(gl_VertexID/(sides+1))/float(steps);
  a=tau*float(gl_VertexID%(sides+1))/float(sides);
  layer=2.*float(gl_InstanceID)/float(count-1)-1.;
}
`,L=`
uniform bool beads;
// The weave narrows at two meeting points. Attraction acts in the view plane
// so a fingertip can still pull a group of filaments after rotating the bundle.
vec3 path(float t, float u) {
  float q=time*.44;
  float twist=2.*t+q+.56*sin(3.*t-q)+effect*1.8;
  float spread=(.77-.51*control)*(.7+.30*cos(2.*t-q*.68));
  float w=spread*u;
  float r=1.17+.19*cos(3.*t+q*.6)+w*cos(twist);
  vec3 p=vec3(r*cos(t), r*sin(t), .57*sin(2.*t-q*.43)+w*sin(twist));
  p.y*=.64+.16*sin(q+.3);
  p.y+=.46*sin(2.*t+.75+q*.43);
  p.x+=.1*sin(3.*t+q);
  vec3 knot=vec3(1.38*cos(t),.92*sin(2.*t),.79*sin(t+.36));
  knot.yz+=u*(.65-.46*control)*vec2(cos(3.*t+q),sin(3.*t+q));
  p=mix(p,knot,effect);
  p.xy=rot(.48+.13*sin(q))*p.xy;
  p=orient(p);
  vec2 diff=field-p.xy;
  float weight=power*exp(-dot(diff,diff)*.96);
  p.xy+=diff*weight*.85;
  p.z+=weight*(.49+.25*u);
  return p*min(1.,1.86/length(p));
}
void main() {
  float t,a,u;
  coordinates(t,a,u);
  float id=float(gl_InstanceID);
  record=vec3(0.);
  if(beads) {
    float key=fract(id*.618034);
    float speed=mix(.23,.47,key);
    float strand=2.*round(key*float(count-1))/float(count-1)-1.;
    vec3 center=path(time*speed+id*2.4,strand);
    vec3 n=vec3(cos(t)*sin(a*.5),sin(t)*sin(a*.5),cos(a*.5));
    shine=1.;
    project(center+n*(.035+.075*pow(key,3.)),n);
  } else {
    vec3 p=path(t,u);
    vec3 tangent=normalize(path(t+.004,u)-p);
    vec3 side=cross(tangent, vec3(0.,0.,1.));
    if (dot(side,side)<.001) side=cross(tangent,vec3(0.,1.,0.));
    side=normalize(side);
    vec3 n=side*cos(a)+cross(tangent,side)*sin(a);
    float fillet=.5+.5*cos(t*3.+u*2.+time*.72);
    float radius=.009+.009*fillet+.015*pow(abs(u),6.);
    shine=.58+.4*fillet;
    project(p+radius*n,n);
  }
}
`,N=`
void main() {
  float t,a,u;
  coordinates(t,a,u);
  float wave=time;
  float envelope=pow(max(0.,1.-u*u),.64);
  float beat=.5+.5*cos(tau*(wave-abs(u)*1.2));
  float carrier=.5+.5*cos((9.+control*19.)*u-wave*2.1);
  float overtone=cos(u*21.+wave*2.7);
  float delta=abs(u-field.x)*.8-effect;
  float hit=power*exp(-18.*delta*delta);
  float radius=.19+envelope*(.37+.53*carrier+.13*overtone+.14*beat+.46*hit);
  // Rounded bevels and a flat face on each side of the spindle.
  float k=round(a/tau*float(sides));
  float outer=clamp((k-1.)*.25,0.,1.)*1.5707963;
  if(k>5.) outer=clamp((9.-k)*.25,0.,1.)*1.5707963;
  float face=k>5.?-1.:1.;
  float x=.027*cos(outer)*face;
  float r=radius-.027+.027*sin(outer);
  if(k<.5 || k>9.5) r=.085;
  vec2 radial=vec2(cos(t),sin(t));
  record=vec3(radial*r,cos(outer));
  vec3 p=vec3(u*1.69+x,radial*r);
  vec3 n=vec3(face*cos(outer),radial*sin(outer));
  p.yz+=vec2(.08*sin(u*3.6+wave),.035*cos(u*5.-wave))*envelope;
  p=orient(p);
  n=orient(n);
  p.xy=rot(.57)*p.xy;
  n.xy=rot(.57)*n.xy;
  shine=.72+.28*carrier;
  project(p,n);
}
`,D=`#version 300 es
precision highp float;
in vec3 P,N;
in float shine;
in vec3 record;
out vec4 color;
void main() {
  vec3 n=normalize(N), eye=normalize(vec3(0.,0.,9.43)-P);
  vec3 r=reflect(-eye,n);
  float h=r.y+.23*sin(4.*r.x+1.6*r.z)+.085*P.y;
  float rim=pow(1.-clamp(abs(dot(eye,n)),0.,1.),3.);
  float band=smoothstep(-.06,.06,h);
  vec3 c=mix(vec3(.022,.031,.085),vec3(.88,.92,.99),band);
  c*=.68+.32*cos(9.*h);
  c+=vec3(.38,.47,.69)*smoothstep(.3,1.,-h);
  c+=vec3(.03,.07,.72)*pow(max(0.,-r.x),5.);
  c+=vec3(.94,.96,1.)*(smoothstep(.49,.58,h)-smoothstep(.7,.83,h)
      +.93*exp(-65.*abs(h+.24))+.77*pow(max(0.,dot(r,normalize(vec3(-.9,.45,.45)))),8.));
  c+=vec3(.45,.53,.95)*rim;
  c*=mix(.5,1.08,smoothstep(-1.2,1.1,P.z))*shine;
  // Concentric cuts in the faces catch two narrow, opposing softboxes.
  if (record.z>.01) {
    float radius=length(record.xy);
    float axis=dot(record.xy/max(radius,.0001),normalize(vec2(.81,.58)+r.xy*.4));
    float light=pow(abs(axis),8.);
    float grooves=.045*cos(radius*201.)+.035*cos(radius*92.);
    vec3 nickel=vec3(.05,.065,.12)+vec3(.85,.87,1.)*(light*.84+grooves);
    nickel+=vec3(.08,.13,.68)*pow(max(0.,1.-abs(axis)),5.);
    c=mix(c,nickel+.16*min(c,vec3(1.)),.94*smoothstep(.45,1.,record.z));
  }
  color=vec4(c,1.);
}
`;function C(c,n){const e=c.getContext("webgl2",{alpha:!0,antialias:!0});if(!e)return null;const r=e.createProgram();for(const[o,f]of[[e.VERTEX_SHADER,q+(n?L:N)],[e.FRAGMENT_SHADER,D]]){const a=e.createShader(o);e.shaderSource(a,f),e.compileShader(a),e.attachShader(r,a),e.deleteShader(a)}if(e.linkProgram(r),!e.getProgramParameter(r,e.LINK_STATUS))throw Error(e.getProgramInfoLog(r));e.useProgram(r),e.enable(e.DEPTH_TEST);const i={};for(const o of["turn","field","time","control","effect","aspect","power","steps","sides","count","beads"])i[o]=e.getUniformLocation(r,o);function m(o,f,a,s=!1){const b=e.createBuffer(),w=new Uint16Array(o*f*6);let h=0;for(let E=0;E<o;E++)for(let y=0;y<f;y++){const g=E*(f+1)+y,A=g+f+1;w.set([g,A,g+1,A,A+1,g+1],h),h+=6}return e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,b),e.bufferData(e.ELEMENT_ARRAY_BUFFER,w,e.STATIC_DRAW),()=>{e.uniform1i(i.steps,o),e.uniform1i(i.sides,f),e.uniform1i(i.count,a),n&&e.uniform1i(i.beads,s),e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,b),e.drawElementsInstanced(e.TRIANGLES,w.length,e.UNSIGNED_SHORT,0,a)}}const v=matchMedia("(pointer: coarse)").matches,d=n?m(v?132:192,8,v?19:25):m(v?76:112,10,43),p=n&&m(20,12,v?19:25,!0);return({yaw:o,pitch:f,x:a,y:s,time:b,control:w,effect:h,power:E})=>{e.viewport(0,0,c.width,c.height),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),e.uniform2f(i.turn,o,f),e.uniform2f(i.field,a,s),e.uniform1f(i.time,b),e.uniform1f(i.control,w),e.uniform1f(i.effect,h),e.uniform1f(i.power,E),e.uniform1f(i.aspect,c.width/c.height),d(),p&&p()}}function B(c,n){const e=c.getContext("2d"),{sin:r,cos:i,PI:m,exp:v}=Math;return({yaw:d,pitch:p,x:o,y:f,control:a,power:s,effect:b,time:w})=>{const h=Math.min(c.width,c.height)/4.1;e.setTransform(h,0,0,-h,c.width/2,c.height/2),e.clearRect(-c.width/h,-c.height/h,2*c.width/h,2*c.height/h);const E=e.createLinearGradient(-1.1,-1,1.2,1.2);["#39499e","white","#8194cf","white","#4d60b1","white","#6879ae"].forEach((y,g)=>E.addColorStop(g/6,y)),e.strokeStyle=E;for(let y=0;y<=36;y++){const g=y/18-1;e.beginPath();for(let A=0;A<=120;A++){const u=A*m/60;let z,k,T;if(n){const _=(.75-.53*a)*g,P=1.2+_*i(u*2+w*.4);z=P*i(u),k=P*.72*r(u)+(.42+.5*b)*r(2*u+w*.36),T=.55*r(2*u)+_*r(u*2+w*.4)}else{const _=w,P=.2+(1-g*g)*(.7+.38*i((9+a*19)*g-_*2)+.4*s*v(-18*(Math.abs(g-o)*.8-b)**2));z=g*1.7,k=P*i(u),T=P*r(u)}const R=z*r(d)+T*i(d),S=z*i(d)-T*r(d),M=k*i(p)-R*r(p),t=1/(1-.11*(k*r(p)+R*i(p)));let l=(S*.84-M*.54)*t,x=(M*.84+S*.54)*t;const I=n?s*v(-((l-o)**2+(x-f)**2))*.83:0;e.lineTo(l+(o-l)*I,x+(f-x)*I)}e.lineWidth=n?.013:.032,e.stroke()}}}function F(c,n){let e,r,i;function m(){const d=n.valueAsNumber;n.previousElementSibling.value=d+" Hz",n.setAttribute("aria-valuetext",d+" hertz"),e&&i.forEach((p,o)=>{const f=[1,1.5,2.005,1+(d-55)/82.5][o];p.frequency.setTargetAtTime(o===3?f:d*f,e.currentTime,.035)})}function v(){if(!e)return;const d=e;r.gain.setTargetAtTime(0,d.currentTime,.012),setTimeout(()=>d.close().catch(()=>{}),85),e=null,c.setAttribute("aria-pressed","false"),c.textContent="Ouvir"}return c.onclick=async()=>{if(e)return v();try{const d=e=new AudioContext;r=e.createGain(),r.gain.value=0,r.connect(e.destination);const p=e.createGain();if(p.gain.value=.64,p.connect(r),i=[.11,.042,.03,.32].map((o,f)=>{const a=e.createOscillator(),s=e.createGain();return s.gain.value=o,a.connect(s).connect(f===3?p.gain:p),a}),m(),await d.resume(),d!==e)return;i.forEach(o=>o.start()),r.gain.setTargetAtTime(1,e.currentTime,.06),c.setAttribute("aria-pressed","true"),c.textContent="Desligar"}catch{v(),c.textContent="Sem áudio"}},m(),{stop:v,tune:m}}function U(c){let n=c;const e=n.id==="threads",r=n.parentElement,i=r.querySelector("[data-motion]"),m=r.querySelector("input"),v=r.querySelector("[data-weave]"),d=e?null:F(r.querySelector("[data-audio]"),m),p=matchMedia("(prefers-reduced-motion: reduce)"),o={yaw:e?.13:.53,pitch:e?-.26:.24,x:0,y:0,time:0,effect:0,power:0,control:0};let f=!1,a=!p.matches,s,b=0,w=0,h=0,E=0,y=!1;function g(){try{const t=C(n,e);if(t)return n.dataset.renderer="webgl2",t}catch(t){console.warn("WebGL",t.message);const l=n.cloneNode();n.replaceWith(l),n=l}return n.dataset.renderer="lines",B(n,e)}let A=g();function u(){!h&&f&&!document.hidden&&!y&&(h=requestAnimationFrame(z))}function z(t){if(h=0,!f||document.hidden||y)return;const l=E?Math.min(.065,(t-E)/1e3):.016;E=t,a&&!s&&(o.time+=l*(e?1:1+o.control*2));const x=a?1-Math.exp(-l*9):1;e?(o.effect+=(b-o.effect)*x,o.power+=(w-o.power)*x):a&&(o.effect+=l*1.18,o.power=Math.max(0,o.power-l*.76)),A(o),a&&!s&&u()}function k(){cancelAnimationFrame(h),h=E=0,d?.stop()}function T(){o.control=(m.valueAsNumber-Number(m.min))/(Number(m.max)-Number(m.min)),d&&d.tune(),i.textContent=a?"Pausar":"Animar",u()}i.onclick=()=>{a=!a,T()},m.oninput=T;function R(){e?(b=1-b,v.setAttribute("aria-pressed",String(!!b)),v.textContent=b?"Separar":"Entrelaçar"):(o.effect=0,o.power=1,o.time+=.26),u()}v&&(v.onclick=R);function S(t){const l=n.getBoundingClientRect(),x=4.1/Math.min(l.width,l.height);o.x=(t.clientX-l.left-l.width/2)*x,o.y=(l.top+l.height/2-t.clientY)*x,e||(o.x=Math.max(-1,Math.min(1,(o.x*.84+o.y*.54)/1.69))),w=s?1:.76}n.onpointerdown=t=>{!t.isPrimary||t.button!==0||(n.setPointerCapture(t.pointerId),s={id:t.pointerId,x:t.clientX,y:t.clientY,yaw:o.yaw,pitch:o.pitch,moved:!1},S(t),e&&(o.power=1),u())},n.onpointermove=t=>{if(t.isPrimary){if(s){const l=t.clientX-s.x,x=t.clientY-s.y;Math.hypot(l,x)>6&&(s.moved=!0),o.yaw=s.yaw+l*.012,o.pitch=s.pitch+x*.01}else if(!e||!a||p.matches||t.pointerType!=="mouse")return;S(t),u()}};function M(t){s?.id===t.pointerId&&(t.type==="pointerup"&&!s.moved&&R(),s=null,w=0,u())}for(const t of["pointerup","pointercancel","lostpointercapture"])n.addEventListener(t,M);n.onpointerleave=()=>{s||(w=0,u())},n.onkeydown=t=>{t.key==="Enter"||t.key===" "?(t.preventDefault(),t.repeat||R()):t.key.startsWith("Arrow")&&(t.preventDefault(),o.yaw+=.2*((t.key==="ArrowRight")-(t.key==="ArrowLeft")),o.pitch+=.2*((t.key==="ArrowDown")-(t.key==="ArrowUp")),u())},n.addEventListener("webglcontextlost",t=>{t.preventDefault(),y=!0,k()}),n.addEventListener("webglcontextrestored",()=>{A=g(),y=!1,u()}),new ResizeObserver(()=>{const t=n.clientWidth,l=n.clientHeight,x=Math.min(devicePixelRatio,1.65,1200/Math.max(1,t,l));n.width=Math.round(t*x),n.height=Math.round(l*x),u()}).observe(n),new IntersectionObserver(([t])=>{f=t.isIntersecting,f?u():k()},{rootMargin:"-66px 0px 0px"}).observe(r),p.addEventListener("change",()=>{a=!p.matches,T()}),document.addEventListener("visibilitychange",()=>document.hidden?k():u()),window.addEventListener("pagehide",k),window.addEventListener("pageshow",u),T()}export{U as mount};
