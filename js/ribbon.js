// Bent ribbon of cards in raw WebGL (no library). Each card is a 48-segment strip bent along a
// travelling sine; scroll sets the offset, scroll velocity adds bend. Returns null without WebGL.
const VS = `
attribute vec2 aPos;
uniform vec2 uSize; uniform float uX, uBend, uFreq, uPhase, uAspect, uCamZ, uF, uScale;
varying vec2 vUv; varying float vShade;
void main() {
  vUv = vec2(aPos.x + 0.5, 0.5 - aPos.y);
  float x = (uX + aPos.x * uSize.x) * uScale;
  float w = x * uFreq + uPhase;
  float z = uBend * sin(w);
  float y = aPos.y * uSize.y * uScale + uBend * 0.3 * cos(w);
  vShade = 0.78 + 0.22 * (0.5 + 0.5 * cos(w));
  gl_Position = vec4(x * uF / uAspect, y * uF, 0.0, uCamZ - z);
}`;
const FS = `
precision mediump float;
uniform sampler2D uTex; uniform vec2 uCard; uniform float uRadius, uAlpha;
varying vec2 vUv; varying float vShade;
void main() {
  vec2 p = (vUv - 0.5) * uCard;
  vec2 q = abs(p) - (uCard * 0.5 - vec2(uRadius));
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
  float a = (1.0 - smoothstep(-0.006, 0.006, d)) * uAlpha;
  vec3 c = texture2D(uTex, vUv).rgb * vShade;
  gl_FragColor = vec4(c * a, a);
}`;

export function createRibbon(canvas, faces, { onLost } = {}) {
  const gl = canvas.getContext('webgl', { antialias: true, premultipliedAlpha: true, alpha: true });
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);

  // strip geometry: SEG x 1 quads
  const SEG = 48, pos = [], idx = [];
  for (let i = 0; i <= SEG; i++) { const x = i / SEG - 0.5; pos.push(x, 0.5, x, -0.5); }
  for (let i = 0; i < SEG; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'aPos'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (const n of ['uSize', 'uCard', 'uX', 'uBend', 'uFreq', 'uPhase', 'uAspect', 'uCamZ', 'uF', 'uScale', 'uTex', 'uRadius', 'uAlpha']) U[n] = gl.getUniformLocation(prog, n);

  const tex = faces.map(c => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  });

  const CW = 1.6, CH = 1.0, STEP = CW + 0.16, FOV = 30 * Math.PI / 180, F = 1 / Math.tan(FOV / 2);
  const camZ = (CH / 0.46) / 2 * F; // card height = 46% of the canvas height
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
  gl.uniform2f(U.uSize, CW, CH); gl.uniform2f(U.uCard, CW, CH); gl.uniform1f(U.uRadius, 0.05); gl.uniform1f(U.uCamZ, camZ); gl.uniform1f(U.uF, F); gl.uniform1f(U.uFreq, 1.15); gl.uniform1i(U.uTex, 0);

  const state = { intro: 1, progress: 0, vel: 0, bend: 0.22 };
  let aspect = 1, raf = 0, visible = false, lost = false, phase = 0, last = performance.now();

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); aspect = w / h; gl.uniform1f(U.uAspect, aspect);
  }

  function frame(now) {
    raf = visible ? requestAnimationFrame(frame) : 0;
    if (lost) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const target = 0.2 + Math.min(0.45, Math.abs(state.vel) / 4000);
    state.bend += (target - state.bend) * Math.min(1, dt * 4);
    phase += dt * 0.25;
    const offset = state.progress * (faces.length - 1) * STEP, k = state.intro;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(U.uBend, state.bend * k); gl.uniform1f(U.uPhase, phase + offset * 0.9);
    gl.uniform1f(U.uScale, 0.55 + 0.45 * k);
    faces.forEach((_, i) => {
      gl.uniform1f(U.uX, i * STEP - offset);
      gl.uniform1f(U.uAlpha, Math.min(1, 0.25 + k));
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[i]);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    });
  }

  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } });
  io.observe(canvas);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; onLost?.(); });
  window.addEventListener('resize', resize);
  resize();

  return {
    state,
    resize,
    setProgress(p, v = 0) { state.progress = p; state.vel = v; },
    centerIndex() { return Math.max(0, Math.min(faces.length - 1, Math.round(state.progress * (faces.length - 1)))); },
  };
}
