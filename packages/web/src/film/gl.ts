/* The film's renderer, on WebGL2. Each shot is a fragment shader that paints the scene in linear light into a half-float picture,
 * a sub-pixel off each frame; temporal anti-aliasing blends it with the frames before (the hero ship carried by its own motion).
 * Then the picture is finished like film: bloom in two sizes, light shafts from the sun, filmic tone, colour grade, vignette and grain.
 * When the machine cannot draw the scene at the screen's size, it is drawn smaller and the temporal pass rebuilds the screen's own
 * resolution from the frames before (temporal upscaling), then sharpens it (RCAS).
 * The GPU's own timer, where there is one, says how long frames take, so the size can follow. */

export type Value = number | readonly number[];
export type Uniforms = Record<string, Value>;
/** How a frame is finished: exposure, bloom, the sun's place on the screen for its shafts, the grade, and fades. */
export interface Finish {
  exposure: number; bloom: number; threshold: number;
  /** The sun on the screen (0..1 from the bottom left), how strong its shafts are, and their colour. */
  sun: [number, number]; shafts: number; shaftColor: [number, number, number];
  /** Lift (shadows), gain (highlights) as colours, saturation, contrast. */
  lift: [number, number, number]; gain: [number, number, number]; saturation: number; contrast: number;
  vignette: number; grain: number; aberration: number; fade: number; flash: number;
  /** How much each new frame counts in the anti-aliasing: more where much moves on its own (a storm sea), so it does not smear. */
  fresh: number;
}

const VERT = `#version 300 es
in vec2 aPos; out vec2 vUv; void main(){ vUv = aPos * .5 + .5; gl_Position = vec4(aPos, 0., 1.); }`;

const BRIGHT = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uSrc; uniform vec2 uTexel; uniform float uThreshold;
void main(){
  vec3 c = vec3(0.);
  for (int i = 0; i < 4; i++) { vec2 d = vec2(i & 1, i >> 1) * 2. - 1.; c += texture(uSrc, vUv + d * uTexel).rgb; }
  c *= .25; c = min(c, vec3(16.));
  float l = max(c.r, max(c.g, c.b)), k = max(l - uThreshold, 0.); k = k * k / (k + .5);
  o = vec4(c * k / max(l, 1e-4), 1.);
}`;

const DOWN = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uSrc; uniform vec2 uTexel;
void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { vec2 d = vec2(i & 1, i >> 1) * 2. - 1.; c += texture(uSrc, vUv + d * uTexel).rgb; } o = vec4(c * .25, 1.); }`;

const BLUR = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uSrc; uniform vec2 uDir;
void main(){
  const float w[3] = float[3](.2270270270, .3162162162, .0702702703); const float f[3] = float[3](0., 1.3846153846, 3.2307692308);
  vec3 c = texture(uSrc, vUv).rgb * w[0];
  for (int i = 1; i < 3; i++) { c += texture(uSrc, vUv + uDir * f[i]).rgb * w[i]; c += texture(uSrc, vUv - uDir * f[i]).rgb * w[i]; }
  o = vec4(c, 1.);
}`;

/** Temporal anti-aliasing and upscaling in one (as FSR 2 or TAAU do): the history is kept at the screen's own resolution, and each frame,
 * drawn smaller and a sub-pixel off, adds its samples where they fall. Over a few frames the screen's every pixel is found, so a scene
 * drawn at half the pixels still comes out at the screen's sharpness. Each output pixel finds its surface in the last frame's camera
 * (the hero ship carried by its own motion); history far from what this frame shows around the pixel is clipped, so what moves stays clean. */
const TAA = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uCur, uHist; uniform vec2 uRes, uSrc, uJ; uniform float uAlpha, uHas;
uniform mat3 uCam, uPrevCam; uniform vec3 uCamPos, uPrevPos; uniform float uFov, uPrevFov;
// the hero ship moves on its own: its pixels (marked by a negative depth) are carried with it from its last pose
uniform vec3 uShipNow, uShipWas; uniform mat3 uShipRNow, uShipRWas;
vec3 toY(vec3 c){ return vec3(.25 * c.r + .5 * c.g + .25 * c.b, .5 * c.r - .5 * c.b, -.25 * c.r + .5 * c.g - .25 * c.b); }
vec3 fromY(vec3 y){ return vec3(y.x + y.y - y.z, y.x + y.z, y.x - y.y - y.z); }
vec3 tm(vec3 c){ return c / (1. + max(c.r, max(c.g, c.b))); }
vec3 itm(vec3 c){ return c / max(1. - max(c.r, max(c.g, c.b)), 1e-3); }
float sat1(float x){ return clamp(x, 0., 1.); }
/** A picture read with Catmull-Rom (five taps) at uv: sharp, where bilinear would soften. */
vec3 cubic(sampler2D t, vec2 uv, vec2 sz){
  vec2 sp = uv * sz, tp = floor(sp - .5) + .5, f = sp - tp;
  vec2 w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f);
  vec2 w12 = w1 + w2, t0 = (tp - 1.) / sz, t3 = (tp + 2.) / sz, t12 = (tp + w2 / w12) / sz;
  vec3 c = texture(t, vec2(t12.x, t0.y)).rgb * w12.x * w0.y + texture(t, vec2(t0.x, t12.y)).rgb * w0.x * w12.y + texture(t, t12).rgb * w12.x * w12.y
         + texture(t, vec2(t3.x, t12.y)).rgb * w3.x * w12.y + texture(t, vec2(t12.x, t3.y)).rgb * w12.x * w3.y;
  return max(c / (w12.x * w0.y + w0.x * w12.y + w12.x * w12.y + w3.x * w12.y + w12.x * w3.y), 0.);
}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes, sp = uv * uSrc, scale = uRes / uSrc;
  // the scene's samples lie at (i + .5 + uJ): the one nearest this output pixel, and how far it is, in output pixels
  ivec2 ic = ivec2(floor(sp - uJ)), lim = ivec2(uSrc) - 1;
  ic = clamp(ic, ivec2(0), lim);
  vec4 c0 = texelFetch(uCur, ic, 0);
  vec3 m1 = vec3(0.), m2 = vec3(0.), acc = vec3(0.); float near = abs(c0.a), wsum = 0., wmax = 0.; bool onShip = c0.a < 0.;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
    ivec2 q = clamp(ic + ivec2(i, j), ivec2(0), lim);
    vec4 sm = texelFetch(uCur, q, 0);
    vec3 y = toY(tm(sm.rgb)); m1 += y; m2 += y * y;
    if (abs(sm.a) < near) { near = abs(sm.a); onShip = sm.a < 0.; }
    // each sample weighed by how far it falls from this output pixel, in output pixels (a Gaussian a little under a pixel wide)
    vec2 d = (sp - (vec2(q) + .5 + uJ)) * scale;
    float w = exp(-dot(d, d) * 1.4);
    acc += y * w; wsum += w; wmax = max(wmax, w);
  }
  vec3 mu = m1 / 9., sg = sqrt(max(m2 / 9. - mu * mu, 0.));
  // this frame alone, enlarged: what is shown where there is no history yet
  vec3 up = cubic(uCur, (sp - uJ) / uSrc, uSrc);
  vec2 ndc = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  vec3 rd = normalize(uCam * vec3(ndc * 2. * uFov, 1.));
  vec3 wp = uCamPos + rd * near;
  if (onShip) wp = uShipRWas * (transpose(uShipRNow) * (wp - uShipNow)) + uShipWas;
  vec3 v = transpose(uPrevCam) * (wp - uPrevPos);
  vec2 puv = v.xy / max(v.z, 1e-3) / (2. * uPrevFov) * vec2(uRes.y / uRes.x, 1.) + .5;
  if (uHas < .5 || v.z <= 0. || any(lessThan(puv, vec2(0.))) || any(greaterThan(puv, vec2(1.)))) { o = vec4(up, 1.); return; }
  vec3 h = clamp(toY(tm(cubic(uHist, puv, uRes))), mu - sg, mu + sg);
  // samples right on this pixel count fully; when they all fall between pixels, less, and the enlarged frame makes up the rest
  vec3 c = mix(toY(tm(up)), acc / max(wsum, 1e-4), sat1(wmax));
  o = vec4(itm(fromY(mix(h, c, uAlpha * (.3 + .7 * wmax)))), 1.);
}`;

const SHAFTS = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uSrc; uniform vec2 uSunPos; uniform float uTime;
float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main(){
  vec2 d = (uSunPos - vUv) / 40.; vec2 p = vUv + d * hash(gl_FragCoord.xy + fract(uTime) * 61.); float decay = 1.; vec3 s = vec3(0.);
  for (int i = 0; i < 40; i++) { p += d; s += texture(uSrc, p).rgb * decay; decay *= .95; }
  o = vec4(s / 40., 1.);
}`;

const FINAL = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uScene, uBloomA, uBloomB, uShaft; uniform vec2 uRes; uniform float uTime;
uniform float uExposure, uBloom, uShafts, uSat, uContrast, uVignette, uGrain, uAberration, uFade, uFlash, uSharpen;
uniform vec2 uSunPos; uniform vec3 uShaftColor, uLift, uGain;
float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec3 aces(vec3 x){ x *= .6; return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main(){
  vec2 c = vUv - .5; float r2 = dot(c, c);
  // A little colour fringing towards the corners, as through an old lens.
  vec2 ca = c * r2 * uAberration * .012;
  // Robust contrast-adaptive sharpening, at the screen's own pixels: a negative lobe from the four neighbours, as strong as it can be
  // without overshooting past their darkest and brightest, so detail comes up and edges get no halos.
  ivec2 ip = ivec2(gl_FragCoord.xy), lim = textureSize(uScene, 0) - 1;
  vec3 e = texelFetch(uScene, ip, 0).rgb;
  vec3 b = texelFetch(uScene, clamp(ip + ivec2(0, 1), ivec2(0), lim), 0).rgb, d = texelFetch(uScene, clamp(ip - ivec2(1, 0), ivec2(0), lim), 0).rgb;
  vec3 fx = texelFetch(uScene, clamp(ip + ivec2(1, 0), ivec2(0), lim), 0).rgb, h = texelFetch(uScene, clamp(ip - ivec2(0, 1), ivec2(0), lim), 0).rgb;
  // the limits are found on tone-mapped values (the picture is still in linear light here, with highlights far above one)
  vec3 tb = b / (1. + b), td = d / (1. + d), tf = fx / (1. + fx), th = h / (1. + h);
  vec3 mn = min(min(tb, td), min(tf, th)), mx = max(max(tb, td), max(tf, th));
  vec3 hitMin = mn / (4. * mx + 1e-4), hitMax = (1. - mx) / (4. * mn - 4. - 1e-4);
  vec3 lobeC = max(-hitMin, hitMax);
  float lobe = max(-.1875, min(max(lobeC.r, max(lobeC.g, lobeC.b)), 0.)) * uSharpen;
  vec3 col = max((lobe * (b + d + fx + h) + e) / (4. * lobe + 1.), 0.);
  if (r2 > .06) { float k = clamp((r2 - .06) * 4., 0., 1.); col.r = mix(col.r, texture(uScene, vUv - ca).r, k); col.b = mix(col.b, texture(uScene, vUv + ca).b, k); }
  col += (texture(uBloomA, vUv).rgb * .7 + texture(uBloomB, vUv).rgb * .3) * uBloom;
  // Light shafts: the bright parts smeared towards the sun, stopped by whatever stands in front of it.
  if (uShafts > 0.) {
    float fall = exp(-length((vUv - uSunPos) * vec2(uRes.x / uRes.y, 1.)) * 1.2);
    col += texture(uShaft, vUv).rgb * uShafts * uShaftColor * (.35 + fall);
  }
  col *= uExposure;
  col = aces(col);
  // Grade: lift the shadows towards one colour, tint the highlights another, then saturation and contrast.
  col = pow(col, vec3(1. / 2.2));
  col = col * uGain + uLift * (1. - col);
  float l = dot(col, vec3(.2126, .7152, .0722));
  col = mix(vec3(l), col, uSat);
  col = (col - .5) * uContrast + .5;
  col *= 1. - uVignette * smoothstep(.15, .85, r2 * 1.8);
  // Grain that moves every frame, heavier in the mid-tones, and a dither against banding.
  float g = hash(gl_FragCoord.xy * 1.37 + fract(uTime * 7.31) * 113.) - .5;
  col += g * uGrain * (1. - abs(l - .5) * 1.2);
  col += (hash(gl_FragCoord.xy + 17.) - .5) / 255.;
  col = mix(col, vec3(1.), uFlash);
  col *= 1. - uFade;
  o = vec4(clamp(col, 0., 1.), 1.);
}`;

interface Target { fb: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number }
interface Program { p: WebGLProgram; loc: Map<string, WebGLUniformLocation | null>; ready: () => boolean }

export class Film {
  readonly gl: WebGL2RenderingContext;
  private post: { bright: Program; down: Program; blur: Program; shafts: Program; taa: Program; final: Program };
  private scenes: Program[] = [];
  private textures = new Map<string, { tex: WebGLTexture; unit: number; w: number; h: number }>();
  private t: { scene?: Target; a?: Target; a2?: Target; b?: Target; b2?: Target; s?: Target; h0?: Target; h1?: Target } = {};
  /** The last frame's camera and hero ship, for the anti-aliasing; the frame count drives the jitter. */
  private prev: { cam: Value; pos: Value; fov: Value; ship: Value; shipR: Value; scene: number } | null = null;
  private frame = 0;
  private half: boolean;
  private parallel: { COMPLETION_STATUS_KHR: number } | null;
  /** The GPU's own timer, where the browser has it: how long the last frames really took to draw, whatever pace the display keeps. */
  private timer: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null;
  private queries: WebGLQuery[] = [];
  /** How long frames take on the GPU, in milliseconds (smoothed), or null where it cannot be told. */
  gpuMs: number | null = null;
  /** Anisotropic filtering: its parameter, and the most the GPU allows (at most 16). */
  private aniso: { name: number; max: number } | null;
  /** How much of the screen's resolution the scene is drawn at. */
  quality = 0.7;
  /** Forget the history (a cut to a new shot), and the timings of the last shot. */
  cut() { this.prev = null; this.gpuMs = null; }

  static create(canvas: HTMLCanvasElement): Film | null {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    return gl ? new Film(gl) : null;
  }
  private constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.half = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    this.parallel = gl.getExtension('KHR_parallel_shader_compile') as typeof this.parallel;
    this.timer = gl.getExtension('EXT_disjoint_timer_query_webgl2') as typeof this.timer;
    const an = gl.getExtension('EXT_texture_filter_anisotropic');
    this.aniso = an ? { name: an.TEXTURE_MAX_ANISOTROPY_EXT, max: Math.min(16, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number) } : null;
    // one triangle that covers the screen, for every pass
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.bindVertexArray(gl.createVertexArray());
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.post = { bright: this.program(BRIGHT), down: this.program(DOWN), blur: this.program(BLUR), shafts: this.program(SHAFTS), taa: this.program(TAA), final: this.program(FINAL) };
  }

  /** Compile a shader program; with the parallel extension it builds in the background and `ready` says when. */
  program(frag: string): Program {
    const gl = this.gl, p = gl.createProgram()!;
    const add = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); return s; };
    const vs = add(gl.VERTEX_SHADER, VERT), fs = add(gl.FRAGMENT_SHADER, frag);
    gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p);
    let checked = false;
    const ready = () => {
      if (checked) return true;
      if (this.parallel && !gl.getProgramParameter(p, this.parallel.COMPLETION_STATUS_KHR)) return false;
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        const log = gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(p) || '';
        const lines = frag.split('\n'), at = /0:(\d+)/.exec(log);
        console.error(`film shader: ${log}${at ? `\n> ${lines[Number(at[1]) - 1]}` : ''}`);
        throw new Error('film shader failed');
      }
      gl.deleteShader(vs); gl.deleteShader(fs);
      checked = true;
      return true;
    };
    return { p, loc: new Map(), ready };
  }
  /** Add a shot's scene shader; returns its number. */
  addScene(frag: string) { this.scenes.push(this.program(frag)); return this.scenes.length - 1; }
  /** Whether scene i can be drawn: 'ready', still 'building', or 'failed' (a driver that cannot build it). */
  sceneState(i: number): 'ready' | 'building' | 'failed' { try { return this.scenes[i].ready() ? 'ready' : 'building'; } catch { return 'failed'; } }

  /** A texture by name, on its own unit, from a canvas or image, with mipmaps; called again, it takes the source's new picture. */
  upload(name: string, src: HTMLCanvasElement) {
    const gl = this.gl;
    let t = this.textures.get(name);
    const fresh = !t || t.w !== src.width || t.h !== src.height;
    if (!t) { t = { tex: gl.createTexture()!, unit: this.textures.size + 3, w: 0, h: 0 }; this.textures.set(name, t); }
    gl.activeTexture(gl.TEXTURE0 + t.unit); gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    // a new size makes a new texture; the same size is written over in place
    if (fresh) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    if (fresh) {
      t.w = src.width; t.h = src.height;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      // seen at a slant (a sheet on a desk), anisotropic filtering keeps it sharp along its length
      if (this.aniso) gl.texParameterf(gl.TEXTURE_2D, this.aniso.name, this.aniso.max);
    }
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  private target(w: number, h: number, old?: Target): Target {
    const gl = this.gl;
    if (old && old.w === w && old.h === h) return old;
    if (old) { gl.deleteFramebuffer(old.fb); gl.deleteTexture(old.tex); }
    const tex = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, this.half ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, this.half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { fb, tex, w, h };
  }

  private set(pr: Program, name: string, v: Value) {
    const gl = this.gl;
    let l = pr.loc.get(name);
    if (l === undefined) { l = gl.getUniformLocation(pr.p, name); pr.loc.set(name, l); }
    if (l === null) return;
    if (typeof v === 'number') gl.uniform1f(l, v);
    else if (v.length === 2) gl.uniform2f(l, v[0], v[1]);
    else if (v.length === 3) gl.uniform3f(l, v[0], v[1], v[2]);
    else if (v.length === 4) gl.uniform4f(l, v[0], v[1], v[2], v[3]);
    else if (v.length === 9) gl.uniformMatrix3fv(l, false, v as number[]);
  }
  private sampler(pr: Program, name: string, unit: number) {
    let l = pr.loc.get(name);
    if (l === undefined) { l = this.gl.getUniformLocation(pr.p, name); pr.loc.set(name, l); }
    if (l !== null) this.gl.uniform1i(l, unit);
  }
  private pass(pr: Program, out: Target | null, w: number, h: number, inputs: [string, Target][], u: Uniforms) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.fb : null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(pr.p);
    inputs.forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t.tex); this.sampler(pr, n, i); });
    for (const k in u) this.set(pr, k, u[k]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Draw scene i with its uniforms, then finish it to the screen. */
  render(i: number, u: Uniforms, f: Finish, time: number) {
    const gl = this.gl, cv = gl.canvas as HTMLCanvasElement, W = cv.width, H = cv.height;
    const sw = Math.max(64, Math.round(W * this.quality)), sh = Math.max(36, Math.round(H * this.quality));
    const T = this.t;
    T.scene = this.target(sw, sh, T.scene);
    const qw = Math.max(16, sw >> 2), qh = Math.max(9, sh >> 2), ew = Math.max(8, sw >> 3), eh = Math.max(5, sh >> 3);
    T.a = this.target(qw, qh, T.a); T.a2 = this.target(qw, qh, T.a2); T.s = this.target(qw, qh, T.s); T.b = this.target(ew, eh, T.b); T.b2 = this.target(ew, eh, T.b2);
    // the history is kept at the screen's size, whatever size the scene is drawn at
    // (a new scene size keeps it: the samples simply land on it more or less densely)
    const resized = !T.h0 || T.h0.w !== W || T.h0.h !== H;
    T.h0 = this.target(W, H, T.h0); T.h1 = this.target(W, H, T.h1);
    if (resized || this.prev?.scene !== i) this.prev = null;
    // a Halton (2, 3) sequence of sub-pixel offsets, one per frame
    const n = (this.frame++ % 16) + 1, halton = (k: number, b: number) => { let f = 1, r = 0; while (k > 0) { f /= b; r += f * (k % b); k = Math.floor(k / b); } return r; };
    const jit = [halton(n, 2) - 0.5, halton(n, 3) - 0.5];
    // read back the timings that are ready, and time this frame if no more than a few are still out
    const X = this.timer;
    if (X) {
      while (this.queries.length && gl.getQueryParameter(this.queries[0], gl.QUERY_RESULT_AVAILABLE)) {
        const q = this.queries.shift()!, ns = gl.getQueryParameter(q, gl.QUERY_RESULT) as number;
        if (!gl.getParameter(X.GPU_DISJOINT_EXT)) { const ms = ns / 1e6; this.gpuMs = this.gpuMs === null ? ms : this.gpuMs * 0.8 + ms * 0.2; }
        gl.deleteQuery(q);
      }
    }
    const query = X && this.queries.length < 4 ? gl.createQuery() : null;
    if (query) { gl.beginQuery(X!.TIME_ELAPSED_EXT, query); this.queries.push(query); }
    const pr = this.scenes[i];
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.scene.fb); gl.viewport(0, 0, sw, sh); gl.useProgram(pr.p);
    for (const [n2, t] of this.textures) { gl.activeTexture(gl.TEXTURE0 + t.unit); gl.bindTexture(gl.TEXTURE_2D, t.tex); this.sampler(pr, n2, t.unit); }
    this.set(pr, 'uRes', [sw, sh]); this.set(pr, 'uJit', jit);
    for (const k in u) this.set(pr, k, u[k]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const P = this.post;
    // blend into the history (two buffers, read one and write the other); the hero ship's pose rides along for its motion
    const [hin, hout] = this.frame % 2 ? [T.h0, T.h1] : [T.h1, T.h0];
    const ship = u['uShipP[0]'] ?? [0, 0, 0], shipR = u['uShipR[0]'] ?? [1, 0, 0, 0, 1, 0, 0, 0, 1];
    const prev = this.prev ?? { cam: u.uCam, pos: u.uCamPos, fov: u.uFov, ship, shipR, scene: i };
    this.pass(P.taa, hout, W, H, [['uCur', T.scene], ['uHist', hin]], {
      uRes: [W, H], uSrc: [sw, sh], uJ: jit, uHas: this.prev ? 1 : 0, uAlpha: f.fresh, uShipNow: ship, uShipWas: prev.ship, uShipRNow: shipR, uShipRWas: prev.shipR, uCam: u.uCam, uCamPos: u.uCamPos, uFov: u.uFov, uPrevCam: prev.cam, uPrevPos: prev.pos, uPrevFov: prev.fov,
    });
    this.prev = { cam: u.uCam, pos: u.uCamPos, fov: u.uFov, ship, shipR, scene: i };
    const pic = hout;
    this.pass(P.bright, T.a, qw, qh, [['uSrc', pic]], { uTexel: [0.5 / qw, 0.5 / qh], uThreshold: f.threshold });
    this.pass(P.blur, T.a2, qw, qh, [['uSrc', T.a]], { uDir: [1 / qw, 0] });
    this.pass(P.blur, T.a, qw, qh, [['uSrc', T.a2]], { uDir: [0, 1 / qh] });
    this.pass(P.down, T.b, ew, eh, [['uSrc', T.a]], { uTexel: [0.5 / qw, 0.5 / qh] });
    for (let k = 0; k < 2; k++) {
      this.pass(P.blur, T.b2, ew, eh, [['uSrc', T.b]], { uDir: [(1 + k) / ew, 0] });
      this.pass(P.blur, T.b, ew, eh, [['uSrc', T.b2]], { uDir: [0, (1 + k) / eh] });
    }
    if (f.shafts > 0) this.pass(P.shafts, T.s, qw, qh, [['uSrc', T.a]], { uSunPos: f.sun, uTime: time });
    // enlarge to the screen if the scene was drawn smaller, then the final pass sharpens at the screen's own pixels
    // the history is already at the screen's size: the final pass sharpens it a little, a little more where it was drawn smaller
    this.pass(P.final, null, W, H, [['uScene', pic], ['uBloomA', T.a], ['uBloomB', T.b], ['uShaft', T.s]], {
      uSharpen: Math.min(0.8, 0.3 + (W / sw - 1) * 0.35),
      uRes: [W, H], uTime: time, uExposure: f.exposure, uBloom: f.bloom, uShafts: f.shafts, uSunPos: f.sun, uShaftColor: f.shaftColor,
      uLift: f.lift, uGain: f.gain, uSat: f.saturation, uContrast: f.contrast, uVignette: f.vignette, uGrain: f.grain, uAberration: f.aberration, uFade: f.fade, uFlash: f.flash,
    });
    if (query) gl.endQuery(X!.TIME_ELAPSED_EXT);
  }

  dispose() {
    const gl = this.gl;
    for (const t of Object.values(this.t)) if (t) { gl.deleteFramebuffer(t.fb); gl.deleteTexture(t.tex); }
    for (const t of this.textures.values()) gl.deleteTexture(t.tex);
    for (const q of this.queries) gl.deleteQuery(q);
    this.queries = [];
    for (const p of [...this.scenes, ...Object.values(this.post)]) gl.deleteProgram(p.p);
    this.t = {}; this.textures.clear(); this.scenes = [];
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
