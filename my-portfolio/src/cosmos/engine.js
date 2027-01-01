/*
 * The hole: thousands of light trails falling in along a spiral, drawn with
 * WebGL2. This file only knows how to draw one frame from a set of numbers.
 * What those numbers are at each scroll position is decided in director.js.
 */
const rgb = (hex) =>
  `vec3(${[1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(4))})`;

// Same three colours as the top of index.css, plus a pale indigo for the
// brightest trails
const PALETTE = {
  onyx: rgb("#01010d"),
  indigo: rgb("#6331fb"),
  white: rgb("#ffffff"),
  pale: rgb("#d9ccff"),
};

const SPIRAL = `
  uniform float uFlow, uRot, uPull, uPitch, uDist, uLift, uTrail, uArms, uZoom;
  uniform vec2 uRes, uCore;
  const float RMIN = 0.05;
  const float SPAN = 4.25;   // log(outer radius / inner radius)
  const float WIND = 4.6;    // how tightly the spiral winds

  vec4 project(float logr, float ang, float h) {
    float r = RMIN * exp(logr);
    // The sheet is flat far away and plunges near the middle
    vec3 p = vec3(cos(ang) * r, h * r - uPull * 0.3 / (r + 0.1), sin(ang) * r);
    p.y -= uLift;
    float s = sin(uPitch), c = cos(uPitch);
    float z = uDist - (p.y * s + p.z * c);
    float y = p.y * c - p.z * s;
    float a = uRes.x / uRes.y;
    return vec4(uZoom * p.x / a + uCore.x * z, uZoom * y + uCore.y * z, 0.0, z);
  }
`;

const STREAK_VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec2 aCorner;  // x: 0 tail .. 1 head, y: -1 .. 1
  layout(location=1) in vec4 aSeed;    // life, angle, height, brightness
  layout(location=2) in vec2 aMore;    // speed, tint
  uniform float uDpr, uDim;
  out float vA; out float vSide; out float vTint;
  ${SPIRAL}
  void main() {
    float life = fract(aSeed.x + uFlow * aMore.x);
    float logr = SPAN * pow(1.0 - life, 0.62);
    float ang = aSeed.y + uRot - logr * WIND;
    float len = uTrail * (0.25 + aSeed.w * 1.1);
    float back = (1.0 - aCorner.x) * len;
    float e = 0.02;
    vec4 a = project(logr + back / WIND, ang - back, aSeed.z);
    vec4 b = project(logr + (back + e) / WIND, ang - back - e, aSeed.z);
    vec2 dir = (a.xy / a.w - b.xy / b.w) * uRes;
    vec2 n = normalize(vec2(-dir.y, dir.x) + 1e-5);
    float px = (0.42 + aSeed.w * aSeed.w * 0.75) * clamp(2.2 / a.w, 0.6, 2.2) * uDpr;
    a.xy += n * aCorner.y * px / uRes * 2.0 * a.w;
    gl_Position = a;
    float arm = 0.5 + 0.5 * cos(5.0 * (ang - uRot + logr * (WIND + 1.5)) );
    vA = smoothstep(0.0, 0.06, life) * smoothstep(1.0, 0.84, life)
       * (0.12 + 0.88 * pow(aSeed.w, 3.0))
       * mix(1.0, 0.08 + 1.5 * arm * arm, uArms)
       * pow(aCorner.x, 1.4) * smoothstep(0.02, 0.35, a.w) * uDim;
    vSide = aCorner.y;
    vTint = aMore.y;
  }`;

const STREAK_FS = `#version 300 es
  precision mediump float;
  in float vA; in float vSide; in float vTint;
  out vec4 o;
  void main() {
    float edge = 1.0 - vSide * vSide;
    // Mostly indigo, some pale, about one in six white
    vec3 c = mix(${PALETTE.indigo} * 1.3, ${PALETTE.pale}, smoothstep(0.4, 0.95, vTint));
    if (vTint < 0.16) c = ${PALETTE.white};
    o = vec4(c, vA * edge);
  }`;

const QUAD_VS = `#version 300 es
  layout(location=0) in vec2 p; out vec2 v;
  void main() { v = p; gl_Position = vec4(p, 0.0, 1.0); }`;

const SKY_FS = `#version 300 es
  precision highp float;
  in vec2 v; out vec4 o; uniform vec2 uRes; uniform float uDpr;
  // Integer hash: the usual sin() one lines the stars up in visible rows
  float hash(vec2 p) {
    uvec2 q = uvec2(p) * uvec2(1597334677u, 3812015801u);
    uint n = (q.x ^ q.y) * 1597334677u;
    n = (n ^ (n >> 15)) * 2246822519u;
    return float((n ^ (n >> 13)) >> 8) / 16777216.0;
  }
  void main() {
    vec3 c = mix(vec3(0.07, 0.035, 0.2), ${PALETTE.onyx}, smoothstep(-1.0, 0.3, v.y));
    vec2 cell = floor(gl_FragCoord.xy / (3.0 * uDpr));
    float h = hash(cell);
    c += step(0.9988, h) * (0.12 + 0.5 * hash(cell + 7.0));
    c += (hash(gl_FragCoord.xy) - 0.5) * 0.012; // dither, so the gradient doesn't band
    o = vec4(c, 1.0);
  }`;

const GLOW_FS = `#version 300 es
  precision highp float;
  in vec2 v; out vec4 o; uniform vec2 uRes, uGlowAt; uniform float uGlow, uFlash;
  void main() {
    vec2 d = (v - uGlowAt) * vec2(uRes.x / uRes.y, 1.0);
    float r = length(d);
    float g = uGlow * (0.05 / (r * r * 6.0 + 0.05) + uGlow * 0.5 * exp(-r * 2.2));
    // The flash opens from the core outwards, so it never greys the whole screen
    float open = smoothstep(r * 0.6, r * 0.6 + 0.7, uFlash * 2.6);
    float a = max(1.0 - exp(-g * 1.4), open);
    // Indigo where it thins out, or white over onyx turns grey
    o = vec4(mix(${PALETTE.indigo}, ${PALETTE.white}, smoothstep(0.05, 0.85, a)), a);
  }`;

function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(p) || "Shader failed to link");
  }
  const at = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const { name } = gl.getActiveUniform(p, i);
    at[name] = gl.getUniformLocation(p, name);
  }
  return { p, at };
}

const SEGMENTS = 10;

export function createEngine(canvas, count) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) return null; // the CSS background behind the canvas shows instead

  const streak = program(gl, STREAK_VS, STREAK_FS);
  const sky = program(gl, QUAD_VS, SKY_FS);
  const glow = program(gl, QUAD_VS, GLOW_FS);

  const buffer = (data) => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  };

  const trails = gl.createVertexArray();
  gl.bindVertexArray(trails);
  const strip = [];
  for (let i = 0; i <= SEGMENTS; i++) strip.push(i / SEGMENTS, -1, i / SEGMENTS, 1);
  buffer(strip);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const seeds = [];
  for (let i = 0; i < count; i++) {
    seeds.push(
      Math.random(),
      Math.random() * Math.PI * 2,
      (Math.random() - 0.5) * 0.09,
      Math.random(),
      Math.round(1 + Math.random() * 2), // whole numbers keep the flow seamless
      Math.random(),
    );
  }
  buffer(seeds);
  for (const [loc, size, offset] of [[1, 4, 0], [2, 2, 16]]) {
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 24, offset);
    gl.vertexAttribDivisor(loc, 1);
  }

  const quad = gl.createVertexArray();
  gl.bindVertexArray(quad);
  buffer([-1, -1, 1, -1, -1, 1, 1, 1]);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  let w = 1;
  let h = 1;
  let dpr = 1;

  return {
    resize(width, height) {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.width = Math.round(width * dpr);
      h = canvas.height = Math.round(height * dpr);
      gl.viewport(0, 0, w, h);
    },
    draw(s) {
      gl.disable(gl.BLEND);
      gl.useProgram(sky.p);
      gl.uniform2f(sky.at.uRes, w, h);
      gl.uniform1f(sky.at.uDpr, dpr);
      gl.bindVertexArray(quad);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.useProgram(streak.p);
      gl.uniform2f(streak.at.uRes, w, h);
      gl.uniform2f(streak.at.uCore, s.x, s.y);
      for (const [name, value] of [
        ["uFlow", s.flow], ["uRot", s.rot], ["uPull", s.pull], ["uPitch", s.pitch],
        ["uDist", s.dist], ["uLift", s.lift], ["uTrail", s.trail], ["uArms", s.arms],
        ["uZoom", s.zoom], ["uDpr", dpr], ["uDim", s.dim],
      ]) gl.uniform1f(streak.at[name], value);
      gl.bindVertexArray(trails);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEGMENTS + 1) * 2, count);

      if (s.glow > 0.001 || s.flash > 0.001) {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(glow.p);
        gl.uniform2f(glow.at.uRes, w, h);
        gl.uniform2f(glow.at.uGlowAt, s.coreX, s.coreY);
        gl.uniform1f(glow.at.uGlow, s.glow);
        gl.uniform1f(glow.at.uFlash, s.flash);
        gl.bindVertexArray(quad);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    },
  };
}
