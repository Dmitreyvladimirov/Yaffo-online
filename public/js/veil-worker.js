// Draws the last picture of one look turning into the other: a front of light runs from the lantern, colours change behind it, the
// picture sways and sparks rise for as long as the loading takes. On { open } a round window grows and the new city shows through.
const F = `precision highp float; varying vec2 v; uniform sampler2D T; uniform vec2 C,A; uniform float t,o,mg;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y); }
float sparks(vec2 p,float s,float sp){ p*=s; p.y+=t*sp; p.x+=.35*sin(p.y*.7+t*.6); vec2 i=floor(p),f=fract(p)-.5; float k=h(i); vec2 c=vec2(h(i+7.)-.5,h(i+3.)-.5)*.6; float d=length(f-c); return step(.72,k)*(.0016/(d*d+.0012))*smoothstep(.45,.1,d)*(.55+.45*sin(t*(3.+5.*k)+k*40.)); }
void main(){
  vec2 q=(v-C)*A; float d=length(q), e=smoothstep(0.,1.6,t), R=t*.75-.05; vec3 gl=mix(vec3(.42,.52,.58),vec3(1.,.7,.3),mg);
  float a=e*.10*exp(-d*1.6)*sin(t*.55); mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a)); vec2 p=m*q; float nn=n(q*3.+vec2(t*.22,-t*.17)), n2=n(q*3.4+vec2(-t*.19,t*.21)+9.);
  p+=(vec2(nn,n2)-.5)*.034*e; p*=1.-.035*e*(.6+.4*sin(t*.8)); p-=normalize(q+1e-4)*.022*exp(-pow((d-R)*7.,2.))*step(d,3.);
  vec3 c=texture2D(T,clamp(C+p/A,0.,1.)).rgb; float l=dot(c,vec3(.3,.59,.11)), w=smoothstep(R,R-.3,d);
  vec3 night=mix(vec3(.015,.10,.15),vec3(.10,.42,.46),smoothstep(0.,.45,l)); night=mix(night,vec3(1.,.74,.40),smoothstep(.38,.9,l)); vec3 dayc=mix(vec3(l),c,.35)*vec3(.98,1.02,1.06)+.05;
  c=mix(c,mix(dayc,mix(c*c*1.5,night,.62),mg),w*.85);
  float front=exp(-pow(max(0.,abs(d-R)-.004)*16.,1.2)), again=0.; for(int i=0;i<3;i++){ float r=mod(t*.5+float(i)*.75,2.25); again+=exp(-pow((d-r)*13.,2.))*(1.-r/2.25)*smoothstep(1.6,3.2,t); }
  c+=gl*front*1.1*step(R,2.6)+gl*again*.22; float g=.75+.25*sin(t*2.1)+.12*sin(t*5.7); c+=gl*(exp(-d*9.)*.95+exp(-d*2.6)*.13)*g*smoothstep(0.,.5,t);
  float rays=pow(.5+.5*sin(atan(q.y,q.x)*9.+t*.5+3.*n(q*1.5+t*.1)),3.)*exp(-d*2.6); c+=gl*rays*.2*e;
  float s=sparks(q,7.,.55)+sparks(q+3.7,11.,.9)*.8+sparks(q-1.9,17.,1.3)*.6; c+=mix(gl,vec3(1.,.93,.8),.35)*s*e*w; c*=1.-.28*e*smoothstep(.5,1.3,d)*mg;
  float al=1.; if(o>0.){ float k=o*o*(1.7-.7*o), r=k*2.7-.12, y=d+(n(q*5.+t*.3)-.5)*.13; al=smoothstep(r-.05,r+.03,y); float ed=exp(-pow((y-r)*11.,2.))*(1.-smoothstep(.75,1.,o)); c=c*al+gl*ed*1.2+mix(gl,vec3(1.),.4)*s*ed*1.5; al=max(al,min(1.,ed*.55)); }
  gl_FragColor=vec4(min(c,1.),al);
}`;
let G,
  U = {},
  t0,
  op = 0,
  S,
  told = 0;
const next = self.requestAnimationFrame ? (f) => requestAnimationFrame(f) : (f) => setTimeout(f, 16);
const draw = () => {
  const now = Date.now();
  let o = 0;
  if (op) {
    S.sum += Math.min(45, now - S.at);
    S.at = now;
    o = Math.min(1, S.sum / 2600);
  }
  G.uniform1f(U.t, (now - t0) / 1000);
  G.uniform1f(U.o, o);
  G.clear(16384);
  G.drawArrays(4, 0, 3);
  if (!told++) postMessage('ready');
  if (o >= 1) {
    postMessage('done');
    return;
  }
  next(draw);
};
onmessage = (e) => {
  const d = e.data;
  if (d.open) {
    op = 1;
    S = { sum: 1, at: Date.now() };
    postMessage('open');
    return;
  }
  G = d.c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!G) return;
  const P = G.createProgram(),
    sh = (k, s) => {
      const x = G.createShader(k);
      G.shaderSource(x, s);
      G.compileShader(x);
      G.attachShader(P, x);
      return x;
    };
  sh(35633, 'attribute vec2 p; varying vec2 v; void main(){ v=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }');
  const f = sh(35632, F);
  G.linkProgram(P);
  if (!G.getProgramParameter(P, 35714)) throw new Error(G.getShaderInfoLog(f) || 'veil');
  G.useProgram(P);
  G.bindBuffer(34962, G.createBuffer());
  G.bufferData(34962, new Float32Array([-1, -1, 3, -1, -1, 3]), 35044);
  const a = G.getAttribLocation(P, 'p');
  G.enableVertexAttribArray(a);
  G.vertexAttribPointer(a, 2, 5126, false, 0, 0);
  G.bindTexture(3553, G.createTexture());
  for (const [k, v] of [
    [10242, 33071],
    [10243, 33071],
    [10241, 9729],
    [10240, 9729],
  ])
    G.texParameteri(3553, k, v);
  G.texImage2D(3553, 0, 6408, 6408, 5121, d.m);
  for (const k of ['t', 'o', 'mg', 'C', 'A']) U[k] = G.getUniformLocation(P, k);
  const W = d.c.width,
    H = d.c.height,
    s = Math.max(W, H);
  G.viewport(0, 0, W, H);
  G.uniform2f(U.C, d.at[0], d.at[1]);
  G.uniform2f(U.A, W / s, H / s);
  G.uniform1f(U.mg, d.magic ? 1 : 0);
  G.clearColor(0, 0, 0, 0);
  t0 = d.t0 || Date.now();
  draw();
};
