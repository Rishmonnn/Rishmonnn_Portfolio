/*
 * The hole: thousands of light trails falling in along a spiral, drawn with
 * WebGL2. This file only knows how to draw one frame from a set of numbers.
 * What those numbers are at each scroll position is decided in director.js.
 */
const rgb = (hex) =>
  `vec3(${[1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(4))})`;

// Same colours as the top of index.css, plus a pale blue for the brightest
// trails
const PALETTE = {
  onyx: rgb("#01010d"),
  indigo: rgb("#6331fb"),
  white: rgb("#ffffff"),
  pale: rgb("#b4dcff"),
};

// White-hot next to the hole, cooling through pale blue and indigo to a dark
// electric blue
const HEAT = `
  vec3 heat(float t) {
    vec3 c = mix(vec3(0.02, 0.10, 0.78), ${PALETTE.indigo} * 1.3, smoothstep(0.06, 0.4, t));
    c = mix(c, ${PALETTE.pale}, smoothstep(0.34, 0.72, t));
    return mix(c, ${PALETTE.white}, smoothstep(0.72, 1.0, t));
  }
`;

const SPIRAL = `
  uniform float uFlow, uRot, uPull, uPitch, uRoll, uDist, uLift, uTrail, uArms, uZoom;
  uniform vec2 uRes, uCore;
  uniform vec3 uBand; // the lit stream: how far out, which way, how bright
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
    vec2 q = mat2(cos(uRoll), sin(uRoll), -sin(uRoll), cos(uRoll)) * vec2(p.x, y);
    return vec4(uZoom * q.x / a + uCore.x * z, uZoom * q.y + uCore.y * z, 0.0, z);
  }

  float radius(float logr) { return RMIN * exp(logr); }
  // In a deep funnel only the very bottom is hot, or all you'd see is white
  float hot(float r) { return exp(-r * mix(1.25, 4.2, clamp(uPull - 0.1, 0.0, 1.0))); }
  // The side turning towards you looks brighter, the side turning away dimmer
  float beam(float ang) { return 1.0 + 0.5 * cos(ang) * cos(uPitch); }
  // 1 in the middle of the lit stream, and a little less round the far side
  float lit(float r, float ang) {
    float d = (r - uBand.x) / (0.07 + 0.13 * uBand.x);
    return uBand.z * exp(-d * d) * (0.7 + 0.3 * cos(ang - uBand.y));
  }
  // Nothing shines inside the hole. Its edge moves down as the funnel deepens
  float edge(float life) {
    float deep = clamp(uPull - 0.1, 0.0, 1.0);
    return smoothstep(mix(0.9, 1.0, deep), mix(0.8, 0.97, deep), life);
  }
`;

const STREAK_VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec2 aCorner;  // x: 0 tail .. 1 head, y: -1 .. 1
  layout(location=1) in vec4 aSeed;    // life, angle, height, brightness
  layout(location=2) in vec2 aMore;    // speed, tint
  uniform float uDpr, uDim, uGas;     // uGas 1: wide and faint, the glow between trails
  out float vA; out float vSide; out float vHeat;
  ${SPIRAL}
  void main() {
    float life = fract(aSeed.x + uFlow * aMore.x);
    float logr = SPAN * pow(1.0 - life, 0.62);
    float ang = aSeed.y + uRot - logr * WIND;
    float r = radius(logr);
    float len = uTrail * (0.25 + aSeed.w * 1.1) * (1.0 + 0.5 * uGas);
    float back = (1.0 - aCorner.x) * len;
    float e = 0.02;
    vec4 a = project(logr + back / WIND, ang - back, aSeed.z);
    vec4 b = project(logr + (back + e) / WIND, ang - back - e, aSeed.z);
    vec2 dir = (a.xy / a.w - b.xy / b.w) * uRes;
    vec2 n = normalize(vec2(-dir.y, dir.x) + 1e-5);
    float px = (0.42 + aSeed.w * aSeed.w * 0.75) * clamp(2.2 / a.w, 0.6, 3.2) * uDpr;
    px *= mix(0.4, 1.0, aCorner.x); // thin at the tail
    px = mix(px, min((0.05 + 0.07 * aSeed.w) * r * 0.75 / a.w, 0.09) * uRes.y, uGas);
    a.xy += n * aCorner.y * px / uRes * 2.0 * a.w;
    gl_Position = a;
    float arm = 0.5 + 0.5 * cos(5.0 * (ang - uRot + logr * (WIND + 1.5)) );
    float x = aCorner.x;
    float line = (0.12 + 0.88 * pow(aSeed.w, 3.0)) * pow(x, 1.4) * smoothstep(1.0, 0.93, x)
       * smoothstep(0.02, 0.16, a.w);
    float gas = 0.1 * sin(3.1416 * x) * smoothstep(0.15, 0.7, a.w);
    vA = mix(line, gas, uGas) * smoothstep(0.0, 0.06, life) * edge(life)
       * mix(0.6, 1.35, hot(r)) * beam(ang)
       * mix(1.0, 0.08 + 1.5 * arm * arm, uArms) * uDim
       * (1.0 - 0.35 * uBand.z + 3.2 * lit(r, ang));
    vSide = aCorner.y;
    vHeat = hot(r) * 0.74 + aMore.y * aMore.y * 0.55 * (1.0 - 0.6 * uGas) + 0.14 * (beam(ang) - 1.0)
       + 0.34 * lit(r, ang);
  }`;

const STREAK_FS = `#version 300 es
  precision mediump float;
  in float vA; in float vSide; in float vHeat;
  uniform highp float uGas;
  out vec4 o;
  ${HEAT}
  void main() {
    float soft = 1.0 - vSide * vSide;
    o = vec4(heat(vHeat), vA * mix(soft, soft * soft, uGas));
  }`;

// Loose dust drifting with the trails, above and below them. Close to the
// camera each grain turns into a large soft dot, like a lens out of focus.
const DUST_VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec4 aSeed;    // life, angle, height, size
  uniform float uDpr, uDust;
  out float vA; out float vHeat;
  ${SPIRAL}
  void main() {
    float life = fract(aSeed.x + uFlow);
    float logr = SPAN * pow(1.0 - life, 0.62);
    float h = aSeed.z * abs(aSeed.z);
    float ang = aSeed.y + uRot - logr * WIND;
    vec4 a = project(logr, ang, h * 0.5);
    gl_Position = a;
    // A great many faint specks, and now and then a bright one
    float rare = pow(aSeed.w, 7.0), light = fract(aSeed.w * 53.0);
    float size = (0.0013 + 0.0046 * rare) * uRes.y / max(a.w, 0.05);
    float most = 26.0 * uDpr, least = 1.3 * uDpr;
    gl_PointSize = clamp(size, least, most) + uDpr;
    // The bigger it looks, the fainter, and grains too small to draw dim too
    vA = uDust * min(size / least, 1.0) * (0.06 + 0.94 / (1.0 + pow(size / (8.0 * uDpr), 2.0)))
       * (0.16 + 0.84 * max(light * light * light, rare)) * beam(ang) * mix(0.75, 1.5, hot(radius(logr)))
       * smoothstep(0.0, 0.08, life) * edge(life) * smoothstep(0.04, 0.2, a.w)
       * (1.0 + 2.5 * lit(radius(logr), ang));
    vHeat = hot(radius(logr)) * 0.5 + 0.2 + 0.6 * fract(aSeed.w * 7.0);
  }`;

const DUST_FS = `#version 300 es
  precision mediump float;
  in float vA; in float vHeat; out vec4 o;
  ${HEAT}
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    o = vec4(heat(vHeat), vA * (1.0 - smoothstep(0.35, 1.0, r)));
  }`;

const QUAD_VS = `#version 300 es
  layout(location=0) in vec2 p; out vec2 v;
  void main() { v = p; gl_Position = vec4(p, 0.0, 1.0); }`;

const HASH = `
  // Integer hash: the usual sin() one lines the stars up in visible rows
  float hash(vec2 p) {
    uvec2 q = uvec2(p) * uvec2(1597334677u, 3812015801u);
    uint n = (q.x ^ q.y) * 1597334677u;
    n = (n ^ (n >> 15)) * 2246822519u;
    return float((n ^ (n >> 13)) >> 8) / 16777216.0;
  }
`;

// The cloud pattern: a cube of it, drawn once, slice by slice, that repeats
// without a seam. Red is the broad shapes, green the round puffs on them.
const PATTERN_FS = `#version 300 es
  precision highp float;
  in vec2 v; out vec4 o; uniform float uSlice;
  ${HASH}
  float at(vec3 cell, float period, float salt) {
    cell = mod(cell, period);
    return hash(vec2(cell.x + cell.z * 64.0, cell.y + salt * 64.0));
  }
  float noise(vec3 p, float n) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    vec2 e = vec2(0.0, 1.0);
    return mix(
      mix(mix(at(i, n, n), at(i + e.yxx, n, n), f.x), mix(at(i + e.xyx, n, n), at(i + e.yyx, n, n), f.x), f.y),
      mix(mix(at(i + e.xxy, n, n), at(i + e.yxy, n, n), f.x), mix(at(i + e.xyy, n, n), at(i + e.yyy, n, n), f.x), f.y),
      f.z);
  }
  // 1 at the middle of each puff, falling away to the gaps between them
  float puff(vec3 p, float n) {
    vec3 i = floor(p), f = fract(p);
    float d = 1.0;
    for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec3 g = vec3(x, y, z);
      vec3 c = g + vec3(at(i + g, n, n + 1.0), at(i + g, n, n + 2.0), at(i + g, n, n + 3.0)) - f;
      d = min(d, dot(c, c));
    }
    return 1.0 - sqrt(d);
  }
  void main() {
    vec3 p = vec3(v * 0.5 + 0.5, uSlice);
    float broad = noise(p * 4.0, 4.0) * 0.55 + noise(p * 8.0, 8.0) * 0.28 + noise(p * 16.0, 16.0) * 0.17;
    float puffs = puff(p * 4.0, 4.0) * 0.6 + puff(p * 8.0, 8.0) * 0.27 + puff(p * 16.0, 16.0) * 0.13;
    o = vec4(broad, puffs, 0.0, 1.0);
  }`;

/*
 * A layer of cloud above the disc, seen by the same camera and turning around
 * the same axis, so it winds into the hole as you fall. Each line of sight is
 * walked through the layer in steps, which is what gives the clouds depth, and
 * the light comes from the hole below. They are soft, so they are drawn small
 * (see CLOUD_SCALE) and stretched.
 */
const CLOUD_FS = `#version 300 es
  precision highp float;
  in vec2 v; out vec4 o;
  uniform vec2 uRes, uCore;
  uniform float uPitch, uRoll, uDist, uLift, uZoom, uTurn, uTwist, uPixel, uTile;
  uniform mediump sampler3D uPattern;
  // The layer floats LOW above the camera, so the view never ends up inside it
  const float LOW = 0.48, DEEP = 0.9, STEPS = 14.0;
  float pair(vec2 p) { p = floor(p); return fract(p.x * 0.5 + p.y * p.y * 0.75); }

  // h is how far up the layer p is, 0 to 1
  float density(vec3 p, float h, float blur) {
    // Turn with the sky, and further round the closer to the middle
    float a = uTurn - uTwist * log(length(p.xz) + 0.6);
    vec3 q = vec3(mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xz, h * 1.17 + 1.5) * uTile;
    float broad = textureLod(uPattern, q, blur).r;
    float puffs = textureLod(uPattern, q * 2.7 + 0.3, blur + 1.2).g;
    float body = (broad - 0.475) * 3.4 - 1.1 * pow(abs(2.0 * h - 1.0), 2.5);
    return clamp((body + (puffs - 0.5) * 1.5) * 2.4, 0.0, 1.0);
  }
  void main() {
    o = vec4(0.0);
    vec2 at = (v - uCore) / uZoom * vec2(uRes.x / uRes.y, 1.0);
    at = mat2(cos(uRoll), -sin(uRoll), sin(uRoll), cos(uRoll)) * at;
    float s = sin(uPitch), c = cos(uPitch);
    vec3 eye = vec3(0.0, uDist * s + uLift, uDist * c);
    vec3 dir = vec3(at.x, at.y * c - s, -at.y * s - c);
    if (dir.y < 0.02) return; // looking below the horizon
    float t = LOW / dir.y;
    float stride = min(DEEP / dir.y, 3.2) / STEPS;
    // So few steps would show, so each pixel in a 4 by 4 block starts at its
    // own sixteenth of a step, and SOFTEN_FS then averages the block
    t += stride * (pair(gl_FragCoord.xy * 0.5) * 0.25 + pair(gl_FragCoord.xy));

    float clear = 1.0;
    vec3 sum = vec3(0.0);
    for (float i = 0.0; i < STEPS; i++) {
      vec3 p = eye + dir * t;
      float h = (t * dir.y - LOW) / DEEP;
      float blur = log2(max(t * uPixel * uTile * 64.0, 1.0));
      float d = density(p, h, blur);
      if (d > 0.01) {
        vec3 down = -normalize(p);
        float behind = density(p + down * 0.16, h + down.y * 0.16 / DEEP, blur)
          + density(p + down * 0.38, h + down.y * 0.38 / DEEP, blur + 0.5);
        float lit = exp(-behind * 1.25) * (1.0 - 0.6 * h);
        float near = 1.0 / (1.0 + dot(p.xz, p.xz) * 0.12);
        vec3 col = mix(vec3(0.008, 0.03, 0.17), ${PALETTE.indigo} * 0.62, lit * (0.3 + 0.7 * near));
        col += ${PALETTE.pale} * lit * lit * lit * (0.06 + 0.8 * near * near);
        float a = 1.0 - exp(-d * stride * 9.0);
        sum += col * a * clear;
        clear *= 1.0 - a;
        if (clear < 0.02) break;
      }
      t += stride;
    }
    // Thin out towards the horizon. The colour is already multiplied by alpha.
    o = vec4(sum, 1.0 - clear) * smoothstep(0.02, 0.4, dir.y);
  }`;

const SOFTEN_FS = `#version 300 es
  precision highp float;
  in vec2 v; out vec4 o; uniform sampler2D uRaw;
  void main() {
    // Each read lands between four pixels, so these four cover all sixteen
    vec2 px = 1.0 / vec2(textureSize(uRaw, 0)), at = v * 0.5 + 0.5;
    o = 0.25 * (texture(uRaw, at + px * vec2(-1.5, -1.5)) + texture(uRaw, at + px * vec2(0.5, -1.5))
      + texture(uRaw, at + px * vec2(-1.5, 0.5)) + texture(uRaw, at + px * vec2(0.5, 0.5)));
  }`;

const SKY_FS = `#version 300 es
  precision highp float;
  in vec2 v; out vec4 o; uniform vec2 uRes; uniform float uDpr, uCloud, uStars, uNight; uniform sampler2D uClouds;
  ${HASH}  void main() {
    vec3 c = mix(vec3(0.015, 0.05, 0.24), ${PALETTE.onyx}, smoothstep(-1.0, 0.3, v.y));
    vec2 spot = gl_FragCoord.xy / (3.0 * uDpr), cell = floor(spot);
    float round = 1.0 - smoothstep(0.15, 0.5, length(spot - cell - 0.5));
    c += step(mix(0.9988, 0.9966, uNight), hash(cell)) * (0.2 + 0.8 * hash(cell + 7.0)) * round * uStars;
    vec4 cloud = texture(uClouds, v * 0.5 + 0.5);
    c = c * (1.0 - cloud.a * uCloud) + cloud.rgb * uCloud;
    c += (hash(gl_FragCoord.xy) - 0.5) * 0.012; // dither, so the gradient doesn't band
    o = vec4(c, 1.0);
  }`;

const GLOW_FS = `#version 300 es
  precision highp float;
  in vec2 v; out vec4 o; uniform vec2 uRes, uGlowAt; uniform float uGlow, uNear, uFlash;
  void main() {
    vec2 d = (v - uGlowAt) * vec2(uRes.x / uRes.y, 1.0);
    float r = length(d);
    float q = r / uNear; // it is a place down there, so it grows as you get closer
    float g = uGlow * (0.05 / (q * q * 6.0 + 0.05) + uGlow * 0.3 * exp(-q * 2.2));
    // The flash opens from the core outwards, and covers the corners at 1
    float far = length(vec2(uRes.x / uRes.y, 1.0) + abs(uGlowAt)), edge = 0.5 + 2.4 * uFlash;
    float reach = uFlash * (far + edge);
    float open = uFlash > 0.0 ? 1.0 - smoothstep(reach - edge, reach, r) : 0.0;
    open = pow(open, 1.9);
    float a = 1.0 - (1.0 - open) * exp(-g * 1.4);
    // White thins out through pale blue to indigo, or it would turn grey over onyx
    vec3 c = mix(${PALETTE.indigo}, ${PALETTE.pale}, smoothstep(0.15, 0.8, a));
    o = vec4(mix(c, ${PALETTE.white}, smoothstep(0.78, 1.0, a)), a);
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

const SEGMENTS = 16;
const GAS = 420; // wide faint ribbons of glowing gas
const CLOUD_SCALE = 0.45; // of the size on the page

export function createEngine(canvas, count, grains) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) return null; // the CSS background behind the canvas shows instead

  const streak = program(gl, STREAK_VS, STREAK_FS);
  const dust = program(gl, DUST_VS, DUST_FS);
  const pattern = program(gl, QUAD_VS, PATTERN_FS);
  const clouds = program(gl, QUAD_VS, CLOUD_FS);
  const soften = program(gl, QUAD_VS, SOFTEN_FS);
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

  const specks = gl.createVertexArray();
  gl.bindVertexArray(specks);
  // Most of it drifts loose, a third gathers in long loose streams
  const around = () => Math.random() + Math.random() + Math.random() - 1.5;
  const streams = Array.from({ length: 110 }, () => [
    Math.random(), Math.random() * Math.PI * 2, 0.05 + Math.random() * 0.12, 0.08 + Math.random() * 0.22,
  ]);
  buffer(Array.from({ length: grains }, (_, i) => {
    const [life, angle, long, wide] = streams[i % streams.length];
    return i % 3
      ? [Math.random(), Math.random() * Math.PI * 2, Math.random() * 2 - 1, Math.random()]
      : [(life + around() * long + 1) % 1, angle + around() * wide, around() * 0.6, Math.random()];
  }).flat());
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

  const quad = gl.createVertexArray();
  gl.bindVertexArray(quad);
  buffer([-1, -1, 1, -1, -1, 1, 1, 1]);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  // Unit 0 holds the finished clouds, 1 their pattern, 2 a spare picture
  // for softening them
  const texture = (unit, kind, wrap, shrink) => {
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(kind, tex);
    for (const [key, value] of [
      [gl.TEXTURE_MIN_FILTER, shrink], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap], [gl.TEXTURE_WRAP_R, wrap],
    ]) gl.texParameteri(kind, key, value);
    return tex;
  };
  const PATTERN = 64;
  const cloudPattern = texture(1, gl.TEXTURE_3D, gl.REPEAT, gl.LINEAR_MIPMAP_LINEAR);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, PATTERN, PATTERN, PATTERN, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const slices = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, slices);
  gl.viewport(0, 0, PATTERN, PATTERN);
  gl.useProgram(pattern.p);
  for (let i = 0; i < PATTERN; i++) {
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, cloudPattern, 0, i);
    gl.uniform1f(pattern.at.uSlice, (i + 0.5) / PATTERN);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); // the quad is still bound
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(slices);
  gl.generateMipmap(gl.TEXTURE_3D);

  const [finished, spare] = [0, 2].map((unit) => ({
    unit,
    image: texture(unit, gl.TEXTURE_2D, gl.CLAMP_TO_EDGE, gl.LINEAR),
    target: gl.createFramebuffer(),
  }));

  let w = 1;
  let h = 1;
  let dpr = 1;
  let cw = 1;
  let ch = 1;
  let frame = 0;
  let share = 1; // how much of it all gets drawn, see pace.js
  let sharp = 2; // most pixels per pixel

  return {
    ease(level) {
      ({ share, sharp } = level);
    },
    resize(width, height) {
      dpr = Math.min(window.devicePixelRatio || 1, sharp);
      w = canvas.width = Math.round(width * dpr);
      h = canvas.height = Math.round(height * dpr);
      gl.viewport(0, 0, w, h);
      cw = Math.max(1, Math.round(width * CLOUD_SCALE));
      ch = Math.max(1, Math.round(height * CLOUD_SCALE));
      frame = 0;
      for (const { unit, image, target } of [finished, spare]) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cw, ch, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, target);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, image, 0);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    draw(s) {
      gl.disable(gl.BLEND);
      // The clouds turn slowly enough that every other frame will do
      if (s.cloud > 0.003 && frame++ % 2 === 0) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, finished.target);
        gl.viewport(0, 0, cw, ch);
        gl.useProgram(clouds.p);
        gl.uniform1i(clouds.at.uPattern, 1);
        gl.uniform2f(clouds.at.uRes, w, h);
        gl.uniform2f(clouds.at.uCore, s.x, s.y);
        for (const [name, value] of [
          ["uPitch", s.pitch], ["uRoll", s.roll], ["uDist", s.dist], ["uLift", s.lift], ["uZoom", s.zoom],
          ["uTurn", s.rot * 0.32], ["uTwist", s.twist],
          ["uPixel", 2 / (ch * s.zoom)],
          ["uTile", w < h ? 0.36 : 0.225], // smaller clouds where less sky fits
        ]) gl.uniform1f(clouds.at[name], value);
        gl.bindVertexArray(quad);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        // Softened twice, over to the spare picture and back
        gl.useProgram(soften.p);
        for (const [from, to] of [[finished, spare], [spare, finished]]) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, to.target);
          gl.uniform1i(soften.at.uRaw, from.unit);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, w, h);
      }

      gl.useProgram(sky.p);
      gl.uniform2f(sky.at.uRes, w, h);
      gl.uniform1f(sky.at.uDpr, dpr);
      // Clouds by day, more stars by night
      gl.uniform1f(sky.at.uCloud, s.cloud * (0.78 - 0.33 * s.night));
      gl.uniform1f(sky.at.uNight, s.night);
      // Looking down the funnel there is no sky to have stars in
      gl.uniform1f(sky.at.uStars, Math.min(Math.max(1.5 - Math.abs(s.pitch + s.lift) * 1.2, 0), 1));
      gl.bindVertexArray(quad);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      for (const { p, at } of [streak, dust]) {
        gl.useProgram(p);
        gl.uniform2f(at.uRes, w, h);
        gl.uniform2f(at.uCore, s.x, s.y);
        gl.uniform3f(at.uBand, ...s.band);
        for (const [name, value] of [
          ["uFlow", s.flow], ["uRot", s.rot], ["uPull", s.pull], ["uPitch", s.pitch], ["uRoll", s.roll],
          ["uDist", s.dist], ["uLift", s.lift], ["uTrail", s.trail], ["uArms", s.arms],
          ["uZoom", s.zoom], ["uDpr", dpr], ["uDim", s.dim * share ** -0.3], ["uDust", s.dust * share ** -0.3],
        ]) if (at[name]) gl.uniform1f(at[name], value);
      }
      gl.useProgram(streak.p);
      gl.bindVertexArray(trails);
      for (const [gas, much] of [[1, GAS], [0, Math.round(count * share)]]) {
        gl.uniform1f(streak.at.uGas, gas);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEGMENTS + 1) * 2, much);
      }
      gl.useProgram(dust.p);
      gl.bindVertexArray(specks);
      gl.drawArrays(gl.POINTS, 0, Math.round(grains * share));

      if (s.glow > 0.001 || s.flash > 0.001) {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(glow.p);
        gl.uniform2f(glow.at.uRes, w, h);
        gl.uniform2f(glow.at.uGlowAt, s.coreX, s.coreY);
        gl.uniform1f(glow.at.uGlow, s.glow);
        gl.uniform1f(glow.at.uNear, s.near);
        gl.uniform1f(glow.at.uFlash, s.flash);
        gl.bindVertexArray(quad);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    },
  };
}
