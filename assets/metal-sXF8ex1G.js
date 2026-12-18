const b=`#version 300 es
uniform vec2 turn;
uniform float tension;
uniform float aspect;
out vec3 normal;
out vec3 position;
out vec2 uv;
const float TAU = 6.2831853;

vec3 spine(float t) {
  float r = 1.05 + (.26 + tension * .38) * cos(3. * t);
  return vec3(r * cos(2. * t), r * sin(2. * t), .56 * sin(3. * t));
}

vec3 surface(float t, float a) {
  vec3 center = spine(t);
  vec3 tangent = normalize(spine(t + .002) - spine(t - .002));
  vec3 side = normalize(cross(tangent, vec3(0.,0.,1.)));
  vec3 up = cross(tangent, side);
  float twist = t * 3. + tension * 2.;
  float radius = .285 + .065 * cos(6. * t) + .032 * cos(3. * a + twist);
  return center + radius * (side * cos(a) + up * sin(a));
}

vec3 rotate(vec3 p) {
  vec2 c = cos(turn), s = sin(turn);
  p.xz = mat2(c.x, s.x, -s.x, c.x) * p.xz;
  p.yz = mat2(c.y, s.y, -s.y, c.y) * p.yz;
  return p;
}

void main() {
  uv = vec2(float(gl_VertexID / 49) / 288., float(gl_VertexID % 49) / 48.);
  float t = uv.x * TAU, a = uv.y * TAU;
  position = rotate(surface(t, a));
  vec3 tangent = surface(t + .003, a) - surface(t - .003, a);
  vec3 rim = surface(t, a + .003) - surface(t, a - .003);
  normal = rotate(normalize(cross(rim,tangent)));
  float w = 1. - position.z / 8.;
  gl_Position = vec4(position.xy / (1.98 * max(vec2(aspect,1.),vec2(1.,1./aspect))), -position.z*.25, w);
}`,E=`#version 300 es
precision highp float;
uniform float blue;
in vec3 position;
in vec3 normal;
in vec2 uv;
out vec4 color;
void main() {
  vec3 n = normalize(normal);
  vec3 view = normalize(vec3(0,0,8)-position);
  vec3 r = reflect(-view,n);
  float h = r.y + .27 * sin(r.x*5. + r.z*1.5);
  float horizon = smoothstep(-.09,.09,h);
  float box = smoothstep(.58,.66,h) - smoothstep(.76,.95,h);
  float line = exp(-65. * abs(h+.32));
  float soft = pow(max(0.,dot(r,normalize(vec3(-.9,.4,.35)))),6.);
  float rim = pow(1.-abs(dot(n,view)), 3.);
  vec3 silver = mix(vec3(.1,.12,.19),vec3(.9,.94,1.),horizon);
  silver *= .6+.38*cos(9.*h);
  silver += vec3(.34,.39,.54)*smoothstep(.45,1.,-h);
  vec3 cobalt = vec3(.014,.03,.25)+vec3(.04,.17,1.)*horizon;
  vec3 alloy = mix(silver,cobalt,blue);
  alloy += vec3(1.)*(box*.81 + line + soft*.7 + rim*.41);
  alloy += vec3(.04,.07,.65) * pow(max(0.,r.x),7.);
  alloy *= .82 + .18 * smoothstep(-1.,.6,position.z);
  float grain = fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  color = vec4(alloy + .025 * (grain-.5),1.);
}`;function x(t){const e=t.getContext("webgl2",{alpha:!0,antialias:!0});if(!e)return null;const s=e.createProgram();for(const[i,n]of[[e.VERTEX_SHADER,b],[e.FRAGMENT_SHADER,E]]){const r=e.createShader(i);e.shaderSource(r,n),e.compileShader(r),e.attachShader(s,r),e.deleteShader(r)}if(e.linkProgram(s),!e.getProgramParameter(s,e.LINK_STATUS))return null;e.useProgram(s);const m=[];for(let i=0;i<288;i++)for(let n=0;n<48;n++){const r=i*49+n;m.push(r,r+1,r+49,r+1,r+50,r+49)}e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ELEMENT_ARRAY_BUFFER,new Uint16Array(m),e.STATIC_DRAW),e.enable(e.DEPTH_TEST);const u=i=>e.getUniformLocation(s,i),v=u("turn"),p=u("tension"),h=u("blue"),l=u("aspect");return(i,n,r,c)=>{e.viewport(0,0,t.width,t.height),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),e.uniform1f(l,t.width/t.height),e.uniform2f(v,i,n),e.uniform1f(p,r),e.uniform1f(h,c),e.drawElements(e.TRIANGLES,m.length,e.UNSIGNED_SHORT,0)}}function A(t){let e=x(t);const s=t.closest(".matter"),m=s.querySelector("#still"),u=s.querySelector("#polish"),v=s.querySelector("input"),p=matchMedia("(prefers-reduced-motion: reduce)");let h=!1,l=!p.matches,i=0,n=.24,r=-.25,c,w=0,g=0;function y(o){if(g=0,!h||!e||document.hidden)return;l&&!c&&(n+=Math.min(65,o-w)*23e-5),w=o;const f=p.matches||!l?0:s.getBoundingClientRect().top/innerHeight*.64;e(n+f,r,v.valueAsNumber/100,i),l&&!c&&a()}function a(){!g&&h&&(g=requestAnimationFrame(y))}function d(){s.classList.toggle("no-gl",!e),m.textContent=l?"Pausar":"Girar",a()}new ResizeObserver(()=>{const o=Math.min(devicePixelRatio,1.6,1200/Math.max(1,t.clientWidth));t.width=Math.round(t.clientWidth*o),t.height=Math.round(t.clientHeight*o),a()}).observe(t),new IntersectionObserver(([o])=>{h=o.isIntersecting,a()}).observe(t),document.addEventListener("visibilitychange",a),p.addEventListener("change",()=>{l=!p.matches,d()}),t.addEventListener("webglcontextlost",o=>{o.preventDefault(),e=null,d()}),t.addEventListener("webglcontextrestored",()=>{e=x(t),d()}),m.onclick=()=>{l=!l,d()},u.onclick=()=>{i=1-i,u.setAttribute("aria-pressed",String(!!i)),a()},v.oninput=a,t.onpointerdown=o=>{!o.isPrimary||o.button!==0||(t.setPointerCapture(o.pointerId),c={x:o.clientX,y:o.clientY,yaw:n,pitch:r})},t.onpointermove=o=>{c&&(n=c.yaw+(o.clientX-c.x)*.011,r=c.pitch+(o.clientY-c.y)*.009,a())},t.onlostpointercapture=()=>{c=null,a()},t.onkeydown=o=>{const f=o.key;f.startsWith("Arrow")&&(o.preventDefault(),n+=(+(f==="ArrowRight")-+(f==="ArrowLeft"))*.18,r+=(+(f==="ArrowDown")-+(f==="ArrowUp"))*.18,a())},d()}export{A as sculpture};
