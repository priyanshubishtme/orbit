import "./room-walk.css";

// A small, on-demand WebGL room. It does not load external assets or run an
// animation loop. Furniture positions reuse the user's local desk arrangement.
export function roomWalk(parent, { el, btn, signal }, room) {
  const box = el(parent, "section", null, "room-walk room-panel");
  el(box, "h2", "Walk around your room");
  el(box, "p", "Explore a simple 3D room. Move the desk objects above to rearrange the scene.");
  const canvas = el(box, "canvas");
  canvas.tabIndex = 0;
  canvas.ariaLabel = "3D study room. Use W and S to move, and A and D to turn.";
  const status = el(box, "p", "", "walk-status");
  status.role = "status";
  const gl = canvas.getContext("webgl", { antialias: false, preserveDrawingBuffer: true });
  if (!gl) {
    status.textContent = "3D view is unavailable on this device. Desk decoration is still available above.";
    return () => {};
  }
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    return shader;
  };
  let program;
  try {
    program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, `
      attribute vec3 position; attribute vec3 color; varying vec3 shade;
      uniform vec3 eye; uniform float yaw; uniform float aspect;
      void main() {
        vec3 v=position-eye; float c=cos(yaw), s=sin(yaw);
        float x=c*v.x+s*v.z, z=-s*v.x+c*v.z;
        gl_Position=vec4(x/(aspect*0.65),v.y/0.65,-1.02*z-0.20,-z);
        shade=color;
      }`));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, `precision mediump float; varying vec3 shade; void main(){gl_FragColor=vec4(shade,1.0);}`));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  } catch {
    status.textContent = "3D rendering could not start on this device.";
    return () => {};
  }
  const vertices = [];
  function cube(x, y, z, w, h, d, color) {
    const p = [[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],[x,y,z+d],[x+w,y,z+d],[x+w,y+h,z+d],[x,y+h,z+d]];
    for (const [a,b,c,dark] of [[0,2,1,.8],[0,3,2,.8],[4,5,6,1],[4,6,7,1],[0,4,7,.7],[0,7,3,.7],[1,2,6,.85],[1,6,5,.85],[3,7,6,1.1],[3,6,2,1.1],[0,1,5,.65],[0,5,4,.65]])
      for (const i of [a,b,c]) vertices.push(...p[i], ...color.map(v => Math.min(1,v*dark)));
  }
  let x = 0, z = 2.2, yaw = 0;
  const buffer = gl.createBuffer();
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (const [name, offset] of [["position",0],["color",12]]) {
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 24, offset);
  }
  gl.enable(gl.DEPTH_TEST);
  function draw() {
    if (signal.aborted || gl.isContextLost()) return;
    vertices.length = 0;
    const scheme = {
      dusk: [[.63,.46,.37],[.65,.68,.76],[.48,.51,.65],[.54,.57,.69]],
      forest: [[.53,.42,.32],[.65,.77,.68],[.43,.60,.49],[.49,.64,.54]],
      daylight: [[.72,.58,.43],[.81,.84,.76],[.62,.74,.75],[.69,.78,.75]],
    }[room().scene] || [[.63,.46,.37],[.65,.77,.76],[.50,.65,.65],[.56,.68,.66]];
    cube(-3,-.12,-3,6,.12,6,scheme[0]); // floor
    cube(-3,0,-3,6,3,.10,scheme[1]);
    cube(-3,0,-3,.10,3,6,scheme[2]);
    cube(2.9,0,-3,.10,3,6,scheme[3]);
    cube(-1.45,.78,-2.45,2.9,.14,.95,[.55,.33,.24]); // desk
    for (const leg of [-1.35,1.15]) cube(leg,0,-2.35,.18,.78,.18,[.37,.27,.24]);
    cube(-.58,1.03,-2.38,1.16,.70,.07,[.19,.25,.31]); // monitor
    cube(-.10,.92,-2.33,.20,.12,.18,[.25,.31,.34]);
    const place = (key) => { const p = room().decor[key] || [50,38]; return [-1.25 + p[0]/100*2.2, -2.30 + p[1]/100*.50]; };
    let [px,pz] = place("plant"); cube(px,.92,pz,.26,.22,.25,[.75,.45,.34]); cube(px+.03,1.14,pz+.03,.20,.38,.20,[.28,.55,.38]);
    [px,pz] = place("lamp"); cube(px,.92,pz,.24,.06,.24,[.76,.65,.42]); cube(px+.09,.98,pz+.09,.06,.45,.06,[.81,.72,.52]); cube(px,1.40,pz,.28,.10,.25,[.96,.83,.58]);
    [px,pz] = place("books"); cube(px,.92,pz,.38,.08,.28,[.44,.47,.68]); cube(px+.02,1.0,pz,.36,.08,.28,[.85,.64,.49]);
    const width = Math.max(1, canvas.clientWidth), height = Math.max(1, canvas.clientHeight);
    canvas.width = Math.min(1200, Math.round(width)); canvas.height = Math.min(700, Math.round(height));
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clearColor(.10,.16,.20,1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.DYNAMIC_DRAW);
    gl.uniform3f(gl.getUniformLocation(program,"eye"),x,1.45,z);
    gl.uniform1f(gl.getUniformLocation(program,"yaw"),yaw);
    gl.uniform1f(gl.getUniformLocation(program,"aspect"),canvas.width/canvas.height);
    gl.drawArrays(gl.TRIANGLES,0,vertices.length/6);
    status.textContent = `Position ${x.toFixed(1)}, ${z.toFixed(1)}. Use W/S to move and A/D to turn.`;
  }
  function move(action) {
    if (action === "left") yaw -= .2;
    if (action === "right") yaw += .2;
    if (action === "forward" || action === "back") {
      const step = action === "forward" ? .25 : -.25;
      x = Math.max(-2.65,Math.min(2.65,x + Math.sin(yaw)*step));
      z = Math.max(-2.65,Math.min(2.65,z - Math.cos(yaw)*step));
    }
    draw();
  }
  const controls = el(box,"div",null,"row walk-controls");
  for (const [label, action] of [["Turn left","left"],["Forward","forward"],["Back","back"],["Turn right","right"]])
    btn(controls,label,()=>move(action));
  canvas.addEventListener("keydown", event => {
    const action = {w:"forward",s:"back",a:"left",d:"right",ArrowUp:"forward",ArrowDown:"back",ArrowLeft:"left",ArrowRight:"right"}[event.key];
    if (action) { event.preventDefault(); move(action); }
  }, {signal});
  canvas.addEventListener("webglcontextlost", event => { event.preventDefault(); status.textContent = "3D view was interrupted; reopen Study room to retry."; }, {signal});
  const observer = new ResizeObserver(draw); observer.observe(canvas);
  signal.addEventListener("abort",()=>{observer.disconnect();gl.deleteBuffer(buffer);gl.deleteProgram(program)}, {once:true});
  draw();
  return draw;
}
