/* The film's shared shader code: noise, the sky and its clouds, the ocean, and the galleon. World units are metres, y is up.
 * The galleon is modelled as distances (a signed distance field), so it is lit, shadowed and reflected like a solid thing. */

export const HEAD = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uCamPos; uniform mat3 uCam; uniform float uFov;
uniform vec3 uSun, uSunCol, uZen, uHor, uFogC;
uniform vec4 uSky;          // x sun glow, y sun disc, z cloud cover, w cloud shade
uniform vec4 uSea;          // amplitude (m), 1/wavelength, speed, drag
uniform vec3 uDeep, uSss;
uniform float uFog;         // fog density
uniform vec3 uFlag;         // the player's colour
uniform vec4 uP, uQ;        // shot parameters
uniform sampler2D uEmblem, uTex;
out vec4 fragColor;
#define PI 3.14159265
float sat(float x){ return clamp(x, 0., 1.); }
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float hash13(vec3 p3){ p3 = fract(p3 * .1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
vec2 hash22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), u.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), u.x), u.y); }
float noise3(vec3 p){ vec3 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
  return mix(mix(mix(hash13(i), hash13(i + vec3(1, 0, 0)), u.x), mix(hash13(i + vec3(0, 1, 0)), hash13(i + vec3(1, 1, 0)), u.x), u.y),
             mix(mix(hash13(i + vec3(0, 0, 1)), hash13(i + vec3(1, 0, 1)), u.x), mix(hash13(i + vec3(0, 1, 1)), hash13(i + vec3(1, 1, 1)), u.x), u.y), u.z); }
const mat2 RM = mat2(1.6, 1.2, -1.2, 1.6);
float fbm(vec2 p, int o){ float a = 0., w = .5; for (int i = 0; i < 9; i++) { if (i >= o) break; a += w * noise(p); p = RM * p; w *= .5; } return a; }
float ridged(vec2 p, int o){ float a = 0., w = .5; for (int i = 0; i < 8; i++) { if (i >= o) break; float n = 1. - abs(noise(p) * 2. - 1.); a += w * n * n; p = RM * p; w *= .5; } return a; }
uniform vec2 uJit;          // this frame's sub-pixel offset, for temporal anti-aliasing
/** How far the pixel's surface is (the sky is far): written to alpha, so frames can be reprojected and blended. */
float gDepth = 6e4;
vec3 rayDir(){ vec2 uv = (gl_FragCoord.xy + uJit - .5 * uRes) / uRes.y; return normalize(uCam * vec3(uv * 2. * uFov, 1.)); }
float sdBox(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.); }
float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = sat(dot(pa, ba) / dot(ba, ba)); return length(pa - ba * h) - r; }
float sdCapT(vec3 p, vec3 a, vec3 b, float ra, float rb){ vec3 pa = p - a, ba = b - a; float h = sat(dot(pa, ba) / dot(ba, ba)); return length(pa - ba * h) - mix(ra, rb, h); }
float sdCylY(vec3 p, float r, float h){ vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h); return min(max(d.x, d.y), 0.) + length(max(d, 0.)); }
float sdTri2(vec2 p, vec2 a, vec2 b, vec2 c){
  vec2 e0 = b - a, e1 = c - b, e2 = a - c, v0 = p - a, v1 = p - b, v2 = p - c;
  vec2 pq0 = v0 - e0 * sat(dot(v0, e0) / dot(e0, e0)), pq1 = v1 - e1 * sat(dot(v1, e1) / dot(e1, e1)), pq2 = v2 - e2 * sat(dot(v2, e2) / dot(e2, e2));
  float s = sign(e0.x * e2.y - e0.y * e2.x);
  vec2 d = min(min(vec2(dot(pq0, pq0), s * (v0.x * e0.y - v0.y * e0.x)), vec2(dot(pq1, pq1), s * (v1.x * e1.y - v1.y * e1.x))), vec2(dot(pq2, pq2), s * (v2.x * e2.y - v2.y * e2.x)));
  return -sqrt(d.x) * sign(d.y);
}
vec2 opU(vec2 a, vec2 b){ return a.x < b.x ? a : b; }
`;

/* ---------- sky ---------- */
export const SKY = `
vec3 sky(vec3 rd){
  float y = max(rd.y, 0.);
  vec3 c = mix(uHor, uZen, pow(y, .42));
  float sd = max(dot(rd, uSun), 0.);
  c += uSunCol * (pow(sd, 6.) * .07 + pow(sd, 40.) * .22 + pow(sd, 400.) * 1.2) * uSky.x;
  c += uSunCol * uSky.x * .22 * exp(-y * 12.) * pow(sd, 3.);
  c = mix(c, uHor * .85, smoothstep(0., -.12, rd.y));
  return c;
}
vec3 sunDisc(vec3 rd){ return uSunCol * uSky.y * smoothstep(.99962, .99975, dot(rd, uSun)); }
/** A deck of cloud at height h: its colour and how much of the sky it covers. */
vec4 cloudLayer(vec3 ro, vec3 rd, float h, float scale, vec2 wind, float cover, int oct){
  if (rd.y < .004) return vec4(0.);
  float t = (h - ro.y) / rd.y; vec2 q = (ro.xz + rd.xz * t) * scale + wind * uTime;
  float n = fbm(q, oct);
  float d = smoothstep(cover, cover + .32, n);
  if (d <= 0.) return vec4(0.);
  vec2 sd2 = normalize(uSun.xz + 1e-4);
  float n2 = fbm(q + sd2 * .16, max(oct - 2, 2));
  float lit = sat(.55 + (n - n2) * 5.);
  float sd = max(dot(rd, uSun), 0.);
  vec3 dark = mix(uZen, uHor, .3) * uSky.w * 1.3;
  vec3 col = mix(dark, uSunCol * .22 + uHor * .55, lit * lit);
  col += uSunCol * (pow(sd, 6.) * .5 + pow(sd, 40.) * 1.6) * (1. - d * .8);
  float fade = smoothstep(.0, .14, rd.y) * exp(-t * .00002);
  return vec4(col, d * fade);
}
vec3 skyFull(vec3 ro, vec3 rd, int oct){
  vec3 c = sky(rd) + sunDisc(rd);
  vec4 hi = cloudLayer(ro, rd, 3800., .00018, vec2(.004, .001), uSky.z + .12, oct);
  c = mix(c, hi.rgb, hi.a * .7);
  vec4 lo = cloudLayer(ro, rd, 1400., .00042, vec2(.008, .002), uSky.z, oct);
  c = mix(c, lo.rgb, lo.a);
  return c;
}
vec3 fogColor(vec3 rd){ vec3 h = normalize(vec3(rd.x, max(rd.y, 0.) * .5 + .015, rd.z)); return mix(sky(h), uFogC, .45); }
`;

/* ---------- the ocean ---------- */
export const SEA = `
#define SEA_TOP (uSea.x * .56)
#define SEA_BOT (-uSea.x * .34)
float waves(vec2 p, int n){
  float ang = .4, f = 1., w = 1., s = 0., ws = 0., tm = uTime * uSea.z;
  p *= uSea.y;
  for (int i = 0; i < 48; i++) {
    if (i >= n) break;
    vec2 d = vec2(sin(ang), cos(ang));
    float x = dot(d, p) * f + tm * sqrt(f);
    float e = exp(sin(x) - 1.);
    s += e * w; ws += w;
    p -= d * e * cos(x) * w * uSea.w;
    w *= .81; f *= 1.19; ang += 1232.3999;
  }
  return s / ws;
}
float seaH(vec2 p, int n){ return (waves(p, n) - .45) * uSea.x; }
float seaMarch(vec3 ro, vec3 rd, float tmax, int it){
  float t = 0.;
  if (ro.y > SEA_TOP) { if (rd.y >= 0.) return -1.; t = (ro.y - SEA_TOP) / -rd.y; }
  if (rd.y < 0.) { float tp = -ro.y / rd.y; if (tp > tmax * .5) return tp; }
  float tp = t;
  for (int i = 0; i < 140; i++) {
    if (t > tmax) return -1.;
    vec3 p = ro + rd * t; float d = p.y - seaH(p.xz, it);
    if (d < 0.) {
      float a = tp, b = t;
      for (int j = 0; j < 7; j++) { float m = .5 * (a + b); vec3 q = ro + rd * m; if (q.y - seaH(q.xz, it) < 0.) b = m; else a = m; }
      return .5 * (a + b);
    }
    if (rd.y > 0. && p.y > SEA_TOP) return -1.;
    tp = t;
    t += max(d * .6 / max(abs(rd.y), .07), .015 + t * .001);
  }
  return t;
}
vec3 seaNormal(vec2 p, float e, int it){
  float h = seaH(p, it);
  return normalize(vec3(h - seaH(p + vec2(e, 0.), it), e, h - seaH(p + vec2(0., e), it)));
}
/** The colour of the sea at p: what it reflects (env), the light under its surface, its sun glitter and its foam. */
vec3 seaShade(vec3 p, vec3 n, vec3 rd, float t, vec3 env, float foam){
  float ndv = max(dot(n, -rd), 0.);
  float fr = .02 + .98 * pow(1. - ndv, 5.); fr = min(fr, .75);
  float hgt = sat((p.y - SEA_BOT) / (SEA_TOP - SEA_BOT));
  vec3 amb = mix(uHor, uZen, .5);
  float diff = max(dot(n, uSun), 0.) * .5 + .5;
  vec3 body = uDeep * (amb * .5 + uSunCol * diff * .35);
  vec2 sx = normalize(uSun.xz + 1e-4), vx = normalize(rd.xz + 1e-4);
  float back = pow(max(dot(vx, sx), 0.), 2.);
  body += uSss * uSunCol * pow(hgt, 2.2) * (.25 + .9 * back) * (.6 + .4 * max(uSun.y, 0.) );
  vec3 col = mix(body, env, fr);
  vec3 r = reflect(rd, n);
  float sp = max(dot(r, uSun), 0.);
  col += uSunCol * (pow(sp, 1400.) * 18. + pow(sp, 160.) * .12) * uSky.y * smoothstep(-.05, .05, uSun.y);
  float fm = foam * smoothstep(.5, .95, hgt + (fbm(p.xz * .25 + uTime * .05, 4) - .5) * .5);
  col = mix(col, (amb * .8 + uSunCol * diff * .7) * .95, fm);
  return col;
}
`;

/* ---------- the galleon ---------- */
/* A galleon of about 1620, some 42 m from stern to stem, modelled from its lines: the keel and forefoot, round-bilged sections that
 * narrow with tumblehome towards the deck, a sheer that steps up to the forecastle, quarterdeck and poop, a low beakhead, a leaning
 * transom with its gallery and lanterns; three masts with tops, full sails, a spritsail, shrouds and stays; flags. */
export const SHIP = `
uniform vec3 uShipP[3]; uniform mat3 uShipR[3]; uniform vec4 uShipI[3]; uniform vec3 uShipC[3];
// uShipI: x sails furled 0..1, y scale, z lanterns, w on (1) or not
float gFurl = 0.; float gLamp = 0.;
/** Whether shipMap keeps its bounds: only while marching towards the ship; normals, shadows and occlusion want true distances. */
bool gBounds = false;
vec3 gFlagC = vec3(1.);
vec2 gFlagUv = vec2(0.); float gFlagKind = 0.;
/** The bottom of the hull along its length: flat under the body, rising to the forefoot at the bow and a little at the stern. */
float keelY(float x){ return -3.8 + 3.6 * pow(sat((x - 11.) / 10.5), 2.) + .7 * sat((-x - 16.) / 4.); }
/** Half the breadth of the hull at x, at its widest (a little above the waterline). */
float beamAt(float x){
  float xn = abs(x + 2.) / (x > -2. ? 23.6 : 19.2);
  return x > -2. ? 5.4 * pow(max(1. - pow(xn, 2.2), 0.), .55) : 5.4 * (1. - .3 * pow(xn, 2.5));
}
/** Half the breadth at height y: round down to the keel, drawn in above by the tumblehome. */
float halfBeam(float x, float y){
  float b = beamAt(x), k = keelY(x), y0 = 1.3;
  if (y < y0) { float u = sat((y0 - y) / max(y0 - k, .1)); return b * pow(max(1. - pow(u, 2.4), 0.), 1. / 2.4); }
  // the tumblehome: the sides lean in as they rise
  return b * (1. - .26 * pow(sat((y - y0) / 9.), 1.3));
}
/** The tuck: under the transom the stern narrows to the sternpost, so the run of the hull meets the rudder, not a flat board. */
float tuck(float x, float y){ return mix(1., .38, smoothstep(-13.5, -19.3, x) * pow(sat((3.4 - y) / 6.), .8)); }
/** The top of the side: the waist low amidships, stepping up to the forecastle forward and the quarterdeck and poop aft. */
float sideTop(float x){
  float t = 5.1 + .0035 * x * x;
  t = mix(t, 7.9, smoothstep(10.2, 10.8, x) * (1. - smoothstep(18.6, 19.2, x)));
  t = mix(t, 7.2, smoothstep(-5.4, -6., x));
  t = mix(t, 9.2, smoothstep(-12.6, -13.2, x));
  t = mix(t, 5.6, smoothstep(18.6, 19.2, x));
  return t;
}
/** The line the wales follow: the sheer the hull would have without its castles. */
float sheerLine(float x){ return 3.2 + .0045 * x * x + .05 * max(-x, 0.); }
float stemX(float y){ return 20.6 + 1.6 * sat(y / 6.); }
float sternX(float y){ return 19.3 + .17 * max(y - 1., 0.); }
float hullD(vec3 p){
  float w = halfBeam(p.x, p.y) * tuck(p.x, p.y);
  float sl = sheerLine(p.x);
  // the wales stand out along the sheer
  w += .1 * (smoothstep(.2, .0, abs(p.y - sl + .2)) + smoothstep(.18, .0, abs(p.y - sl + 1.9)));
  float d = abs(p.z) - w;
  d = max(d, p.y - sideTop(p.x));
  d = max(d, keelY(p.x) - p.y);
  d = max(d, p.x - stemX(p.y));
  d = max(d, -p.x - sternX(p.y));
  // decks, each inside its bulwarks, with bulkheads between them
  float inn = abs(p.z) - (w - .3);
  float waist = max(inn, max(sideTop(0.) - 1.25 - p.y, max(-p.x - 5.4, p.x - 10.2)));
  float qd = max(inn, max(7.2 - 1.2 - p.y, max(-p.x - 12.6, p.x + 6.)));
  float poop = max(inn, max(9.2 - 1.1 - p.y, max(-p.x - 18.8, p.x + 13.2)));
  float fc = max(inn, max(7.9 - 1.1 - p.y, max(10.8 - p.x, p.x - 18.6)));
  d = max(d, -min(min(waist, qd), min(poop, fc)));
  return d * .62;
}
/** The beakhead: a narrow spur forward of the stem, its gratings and rails. */
float beakD(vec3 p){
  vec3 q = p - vec3(23.5, 4.6, 0.);
  float k = sat((q.x + 3.) / 7.);
  float d = max(abs(q.z) - mix(1.6, .25, k), max(abs(q.y + q.x * .12) - mix(.9, .35, k), abs(q.x) - 3.5));
  // its head rails, curving up to the forecastle
  d = min(d, sdCap(vec3(p.x, p.y, abs(p.z)), vec3(26., 5.2, .2), vec3(19.4, 7.4, 1.8), .14));
  return d;
}
/** The stern gallery: a shallow balcony across the transom under the windows, with its rail. */
float galleryD(vec3 p){
  float x0 = -sternX(7.6);
  float d = sdBox(p - vec3(x0 - .45, 7.45, 0.), vec3(.45, .12, 2.6));
  d = min(d, sdBox(p - vec3(x0 - .85, 8.05, 0.), vec3(.05, .5, 2.6)));
  return d;
}
/** A square sail hanging from a yard at y1 down to y0, half widths w1 at the head and w0 at the foot, filled forward by the wind. */
float sail(vec3 q, float y0, float y1, float w0, float w1, float b){
  y0 = mix(y0, y1 - .8, gFurl); b *= 1. - gFurl;
  float v = sat((q.y - y0) / (y1 - y0));
  float hw = mix(w0, w1, v);
  float u = clamp(q.z / hw, -1., 1.);
  // the foot rises between the clews
  float foot = y0 + (1. - u * u) * .7 * (1. - gFurl);
  // the head hangs from the yard; the cloth fills out below it, most at mid height
  float ph = PI * (1. - v) * .95, sv = .12 + .88 * sin(ph);
  float bx = b * (1. - u * u) * sv;
  // the cloth is a thin shell bent by its billow: divide by the slope of the bend, or the march steps through it
  float dz = b * (-2. * u / hw) * sv, dy = b * (1. - u * u) * (-.88 * cos(ph) * PI * .95) / (y1 - y0);
  float d = (abs(q.x - .32 - bx) - .06 - gFurl * .4) * inversesqrt(1. + dz * dz + dy * dy);
  d = max(d, max(foot - q.y, q.y - y1));
  d = max(d, abs(q.z) - hw);
  return d * .85;
}
/** A flag from (0, 0) along +x, hanging down h, waving in the wind; uv on its cloth. */
float flagD(vec3 q, float len, float h, float taper, float speed, out vec2 uv){
  float u = sat(q.x / len);
  float wv = (sin(q.x * .9 - uTime * speed) * .4 + sin(q.x * 2.3 - uTime * speed * 1.6) * .12) * u;
  float hh = h * (1. - taper * u);
  float y = q.y + u * u * .5;
  float d = abs(q.z - wv) - .05;
  d = max(d, max(-q.x, q.x - len));
  d = max(d, max(y, -hh - y));
  uv = vec2(u, sat(-y / max(hh, .01)));
  return d * .6;
}
const vec3 MASTS = vec3(11.5, 0., -11.);
float rig(vec3 p){
  float d = 1e3, r = .06, zs = sign(p.z);
  for (int m = 0; m < 3; m++) {
    float mx = MASTS[m], top = m == 0 ? 21. : m == 1 ? 24. : 16.5, hi = m == 0 ? 30. : m == 1 ? 36.5 : 24.;
    if (abs(p.x - mx) > 6.5) { d = min(d, abs(p.x - mx) - 3.); continue; }
    // where the shrouds come down to the chains (sideTop and halfBeam there, worked out once)
    float base = m == 0 ? 7.3 : m == 1 ? 4.5 : 6.6, w = m == 0 ? 4.229 : m == 1 ? 5.472 : 4.933;
    // five shrouds a side down to the chains, and three from the top to the masthead
    for (int i = 0; i < 5; i++) d = min(d, sdCap(p, vec3(mx + float(i - 2) * .9 - .5, base, zs * w), vec3(mx + .1, top, zs * .9), r));
    for (int i = 0; i < 3; i++) d = min(d, sdCap(p, vec3(mx + float(i - 1) * .5, top + .2, zs * (m == 1 ? 2. : 1.6)), vec3(mx, hi - 1.5, zs * .25), r * .8));
  }
  // stays, fore and aft, and the backstays
  d = min(d, sdCap(p, vec3(11.5, 29.5, 0.), vec3(35., 12.6, 0.), r * 1.3));
  d = min(d, sdCap(p, vec3(11.5, 21., 0.), vec3(25.5, 6.2, 0.), r * 1.8));
  d = min(d, sdCap(p, vec3(0., 36., 0.), vec3(11.5, 26.5, 0.), r * 1.2));
  d = min(d, sdCap(p, vec3(0., 24., 0.), vec3(11.5, 8., 0.), r * 1.8));
  d = min(d, sdCap(p, vec3(-11., 23.5, 0.), vec3(0., 20., 0.), r * 1.2));
  d = min(d, sdCap(p, vec3(0., 34., 0.), vec3(-17.5, 8.8, zs * 3.785), r));
  d = min(d, sdCap(p, vec3(11.5, 28., 0.), vec3(4., 4.756, zs * 5.122), r));
  // the braces and sheets of the courses, down to the deck
  d = min(d, sdCap(p, vec3(0.6, 5.6, zs * 11.4), vec3(-7., 7., zs * 4.677), r));
  d = min(d, sdCap(p, vec3(12.1, 7.3, zs * 9.3), vec3(5., 4.987, zs * 4.867), r));
  return d;
}
/** The ship's boat, stowed in the waist. */
float boatD(vec3 p){
  vec3 q = p - vec3(3.5, 4.3, 0.);
  float w = 1.1 * sqrt(max(1. - pow(q.x / 3.6, 2.), 0.));
  float d = max(abs(q.z) - w * sat(1. + q.y * 1.3), max(abs(q.x) - 3.6, max(q.y - .35, -q.y - .75)));
  d = max(d, -max(abs(q.z) - w + .12, max(abs(q.x) - 3.4, .2 - q.y)));
  return d * .7;
}
/** The galleon in its own frame: bow at +x, waterline at y = 0. The second number names the material. */
vec2 shipMap(vec3 p){
  // Parts are only worked out near where they are; elsewhere the distance to their region is kept as a bound (bnd),
  // so that no step of the march can jump over them, though nothing is there to hit.
  float bnd = 1e3;
  vec2 r = vec2(p.y > 12. ? p.y - 10.5 : hullD(p), 1.);
  if (p.x > 18.) r = opU(r, vec2(beakD(p), 1.)); else bnd = min(bnd, 18. - p.x);
  if (p.x < -12.) {
    r = opU(r, vec2(galleryD(p), 7.));
    // the rudder hung on the sternpost, raked like it, from the keel up to the counter
    vec3 rq = p - vec3(-sternX(p.y) - .55, 0., 0.);
    r = opU(r, vec2(sdBox(rq - vec3(0., 1.2, 0.), vec3(.6, 4.6, .14)) - .04, 1.));
  } else bnd = min(bnd, p.x + 12.);
  float wb = max(abs(p.z) - 1.5, abs(p.x - 3.5) - 4.);
  if (wb < 0.) r = opU(r, vec2(boatD(p), 8.)); else bnd = min(bnd, wb);
  float wc = max(abs(p.z) - 1., abs(p.x + 8.5) - 1.);
  if (wc < 0.) r = opU(r, vec2(min(sdCylY(p - vec3(-8.5, 6.6, 0.), .38, .6), sdCylY(p - vec3(-8.5, 6.9, 0.), .62, .12)) - .03, 8.)); else bnd = min(bnd, wc);
  // bowsprit, masts with their tops and caps
  r = opU(r, vec2(sdCapT(p, vec3(18., 5.8, 0.), vec3(36., 12.8, 0.), .45, .16), 2.));
  r = opU(r, vec2(min(sdCapT(p, vec3(11.5, 0., 0.), vec3(11.5, 22.5, 0.), .55, .4), sdCapT(p, vec3(11.5, 20.5, 0.), vec3(11.5, 31.5, 0.), .3, .14)), 2.));
  r = opU(r, vec2(min(sdCapT(p, vec3(0., 0., 0.), vec3(0., 25.5, 0.), .65, .45), sdCapT(p, vec3(0., 23.5, 0.), vec3(0., 38.5, 0.), .34, .14)), 2.));
  r = opU(r, vec2(min(sdCapT(p, vec3(-11., 2., 0.), vec3(-11., 17.5, 0.), .42, .3), sdCapT(p, vec3(-11., 16., 0.), vec3(-11., 25.5, 0.), .22, .1)), 2.));
  vec2 y = vec2(1e3, 2.);
  y.x = min(y.x, sdCylY(p - vec3(11.5, 21., 0.), 1.7, .2) - .05);
  y.x = min(y.x, sdCylY(p - vec3(0., 24., 0.), 2.1, .22) - .05);
  y.x = min(y.x, sdCylY(p - vec3(-11., 16.5, 0.), 1.2, .18) - .04);
  // yards
  if (abs(p.x - 11.9) >= 2.5) bnd = min(bnd, abs(p.x - 11.9) - 2.5); else { y.x = min(y.x, sdCapT(vec3(p.x, p.y, abs(p.z)), vec3(11.9, 15.6, 0.), vec3(11.9, 15.6, 9.4), .26, .12)); y.x = min(y.x, sdCapT(vec3(p.x, p.y, abs(p.z)), vec3(11.9, 26., 0.), vec3(11.9, 26., 6.8), .2, .09)); }
  if (abs(p.x - .4) >= 2.5) bnd = min(bnd, abs(p.x - .4) - 2.5); else { y.x = min(y.x, sdCapT(vec3(p.x, p.y, abs(p.z)), vec3(.4, 18.6, 0.), vec3(.4, 18.6, 11.4), .3, .13)); y.x = min(y.x, sdCapT(vec3(p.x, p.y, abs(p.z)), vec3(.4, 30., 0.), vec3(.4, 30., 7.8), .22, .1)); y.x = min(y.x, sdCapT(vec3(p.x, p.y, abs(p.z)), vec3(.4, 36., 0.), vec3(.4, 36., 4.8), .15, .07)); }
  if (p.x > 26.) y.x = min(y.x, sdCapT(vec3(p.x, p.y, abs(p.z)), vec3(30.6, 10.2, 0.), vec3(30.6, 10.2, 5.6), .17, .08)); else bnd = min(bnd, 26. - p.x);
  y.x = min(y.x, sdCap(p, vec3(-3.5, 11.2, 0.), vec3(-20.5, 28.5, 0.), .17));
  r = opU(r, y);
  // sails
  float s = 1e3;
  if (abs(p.x - 13.5) >= 5.) bnd = min(bnd, abs(p.x - 13.5) - 5.); else { vec3 q = p - vec3(11.9, 0., 0.); s = min(s, sail(q, 7.5, 15.4, 9.6, 9.2, 2.2)); s = min(s, sail(q, 16.1, 25.8, 8.9, 6.6, 1.8)); }
  if (abs(p.x - 2.) >= 5.5) bnd = min(bnd, abs(p.x - 2.) - 5.5); else { vec3 q = p - vec3(.4, 0., 0.); s = min(s, sail(q, 6.4, 18.4, 11.8, 11.2, 2.7)); s = min(s, sail(q, 19.1, 29.8, 10.9, 7.6, 2.2)); s = min(s, sail(q, 30.6, 35.8, 7.4, 4.6, 1.2)); }
  if (p.x > 26.) { vec3 q = p - vec3(30.6, 0., 0.); s = min(s, sail(q, 5.3, 10., 5.9, 5.4, 1.)); }
  if (p.x >= -2. || p.x <= -22.) bnd = min(bnd, max(p.x + 2., -22. - p.x)); else {
    float fz = 1. - gFurl;
    vec2 a = vec2(-20.2, 27.9), b = vec2(-4.6, 12.2), c = vec2(mix(-17.5, -19.8, gFurl), mix(12.2, 27., gFurl));
    float tri = sdTri2(p.xy, a, b, c);
    float zz = p.z - fz * sat(-tri / 3.) * 1.3;
    s = min(s, max(tri, abs(zz) - .07) * .7);
  }
  r = opU(r, vec2(s, gFurl < .99 ? 3. : 2.));
  // flags: a long pennant at the main, flags at the fore and mizzen, the ensign at the stern
  vec2 uv; float f;
  if (p.y <= 24.) bnd = min(bnd, 24. - p.y); else {
  f = flagD(p - vec3(0., 40., 0.), 9., 1.5, .9, 7., uv); if (f < r.x) { r = vec2(f, 4.); gFlagUv = uv; gFlagKind = 0.; }
  f = flagD(p - vec3(11.5, 33.6, 0.), 3.6, 2.4, .0, 8., uv); if (f < r.x) { r = vec2(f, 4.); gFlagUv = uv; gFlagKind = 1.; }
  f = flagD(p - vec3(-11., 27.6, 0.), 3.2, 2.1, .0, 8.5, uv); if (f < r.x) { r = vec2(f, 4.); gFlagUv = uv; gFlagKind = 1.; }
  }
  r = opU(r, vec2(min(min(sdCap(p, vec3(-11., 25., 0.), vec3(-11., 27.8, 0.), .1), sdCap(p, vec3(11.5, 31., 0.), vec3(11.5, 33.8, 0.), .1)), sdCap(p, vec3(0., 38., 0.), vec3(0., 40.2, 0.), .1)), 2.));
  r = opU(r, vec2(sdCap(p, vec3(-20.9, 8.8, 0.), vec3(-22.8, 16.2, 0.), .13), 2.));
  if (p.x < -18.) { f = flagD(vec3(-(p.x + 22.7), p.y - 16., p.z), 5.6, 3.6, .0, 6., uv); if (f < r.x) { r = vec2(f, 4.); gFlagUv = uv; gFlagKind = 2.; } } else bnd = min(bnd, p.x + 18.);
  // the rigging lies within this box: outside it, its distance is at least the box's
  float rb = sdBox(p - vec3(9., 21., 0.), vec3(27.5, 17., 12.));
  r = opU(r, vec2(rb > r.x ? rb : rig(p), 5.));
  // the stern lanterns
  float l = min(length(p - vec3(-21., 10.4, 0.)) - .38, length(vec3(p.x + 20.6, p.y - 10.1, abs(p.z) - 2.3)) - .28);
  r = opU(r, vec2(min(sdCap(p, vec3(-20.6, 9.1, 0.), vec3(-21., 10.1, 0.), .06), sdCap(vec3(p.x, p.y, abs(p.z)), vec3(-20.3, 9.1, 2.3), vec3(-20.6, 9.85, 2.3), .05)), 2.));
  r = opU(r, vec2(l, 6.));
  // material 0: only a bound, never a surface
  if (gBounds && bnd < r.x) r = vec2(bnd, 0.);
  return r;
}
float shipBound(vec3 ro, vec3 rd, out float tf){
  vec3 bmin = vec3(-26., -4.5, -12.5), bmax = vec3(37., 42., 12.5);
  vec3 inv = 1. / rd, t0 = (bmin - ro) * inv, t1 = (bmax - ro) * inv, tl = min(t0, t1), th = max(t0, t1);
  float tn = max(max(tl.x, tl.y), tl.z); tf = min(min(th.x, th.y), th.z);
  return tf < 0. || tn > tf ? -1. : max(tn, 0.);
}
/** March into the galleon in its frame; distance along the ray, or -1. */
float shipMarch(vec3 ro, vec3 rd, float tmax, int steps, float px){
  float tf, t = shipBound(ro, rd, tf);
  if (t < 0.) return -1.;
  tf = min(tf, tmax);
  gBounds = true;
  float hit = -1.;
  for (int i = 0; i < 180; i++) {
    if (i >= steps || t > tf) break;
    vec2 hm = shipMap(ro + rd * t); float h = hm.x;
    if (h < px * t + .003 && hm.y > .5) { hit = t; break; }
    t += max(h, px * t + .003);
  }
  gBounds = false;
  return hit;
}
vec3 shipNormal(vec3 p){ const vec2 e = vec2(.012, -.012);
  return normalize(e.xyy * shipMap(p + e.xyy).x + e.yyx * shipMap(p + e.yyx).x + e.yxy * shipMap(p + e.yxy).x + e.xxx * shipMap(p + e.xxx).x); }
float shipShadow(vec3 p, vec3 l){ float r = 1., t = .2; for (int i = 0; i < 36; i++) { float h = shipMap(p + l * t).x; r = min(r, 10. * h / t); t += clamp(h, .12, 2.5); if (r < .02 || t > 55.) break; } return sat(r); }
float shipAO(vec3 p, vec3 n){ float o = 0., s = 1.; for (int i = 1; i <= 5; i++) { float h = .25 * float(i); o += (h - shipMap(p + n * h).x) * s; s *= .7; } return .35 + .65 * sat(1. - o * .6); }
/** What the galleon is painted with at p (its frame), with its normal: albedo, how much it glows, and whether it is sailcloth. */
vec3 shipAlbedo(vec3 p, vec3 n, float m, out vec3 glow, out float cloth){
  glow = vec3(0.); cloth = 0.;
  if (m < 1.5 || m > 6.5 && m < 7.5) {
    float top = sideTop(p.x), sl = sheerLine(p.x);
    // decks: planks along the ship, pale and worn
    if (n.y > .75 && p.y < top - .4 && p.y > 1.) {
      float pl = smoothstep(.0, .03, abs(fract(p.z * 2.2) - .5) - .46);
      float butt = smoothstep(.0, .03, abs(fract(p.x * .25 + floor(p.z * 2.2) * .37) - .5) - .48);
      vec3 dk = vec3(.15, .12, .09) * (.45 + .55 * pl * butt) * (.7 + .5 * noise(p.xz * vec2(.25, 2.5)));
      // hatch gratings in the waist
      vec2 hq = vec2(p.x - 7.5, p.z);
      if (abs(hq.x) < 1.4 && abs(hq.y) < 1.1 || abs(p.x + 1.8) < 1. && abs(p.z) < .9) { vec2 gq = fract(p.xz * 3.) - .5; dk = max(abs(gq.x), abs(gq.y)) < .32 ? vec3(.03, .02, .015) : vec3(.3, .22, .14); }
      return dk;
    }
    float yy = p.y;
    // the bulkheads at the break of the castles: dark wood, doors, small windows, a gilt rail
    if (abs(n.x) > .7 && (abs(p.x + 5.7) < .7 || abs(p.x + 12.9) < .7 || abs(p.x - 10.5) < .7) && yy > 3.) {
      vec3 c = vec3(.17, .1, .055) * (.8 + .3 * noise(vec2(p.z * 3., yy * 8.)));
      float fl = p.x > 0. ? 6.8 : p.x > -9. ? 3.85 : 6.;
      if (abs(p.z) < .55 && yy < fl + 1.9) c = vec3(.07, .04, .02);
      vec2 wq = vec2(abs(fract(p.z / 1.6) - .5) * 1.6, yy - fl - 1.3);
      if (abs(p.z) > 1. && wq.x < .25 && abs(wq.y) < .25) c = vec3(.08, .09, .1);
      if (abs(yy - top + .15) < .12) c = vec3(.75, .55, .22);
      return c;
    }
    float plank = smoothstep(.0, .05, abs(fract((yy - sl) * 2.6) - .5) - .45);
    vec3 c = vec3(.13, .075, .04) * (.8 + .4 * noise(vec2(p.x * .12, yy * 5.))) * (.78 + .22 * plank);
    // white stuff below the waterline, then a tarred band
    if (yy < .25) c = mix(vec3(.5, .47, .4), vec3(.3, .28, .22), noise(p.xz * 1.5));
    else if (yy < sl - 2.1) c = vec3(.07, .05, .035) * (.8 + .4 * plank);
    // the wales, black
    if (abs(yy - sl + .2) < .2 || abs(yy - sl + 1.9) < .18) c = vec3(.05, .035, .025);
    // above the upper wale: painted in the nation's colour in panels, trimmed in gold
    if (yy > sl + .1 && yy < top - .25) {
      float pan = abs(fract((p.x + 40.) / 2.2) - .5);
      float wear = noise(vec2(p.x * .9, yy * 6.)) * .5 + noise(vec2(p.x * 4., yy * 14.)) * .5;
      vec3 paint = mix(gFlagC * .42, vec3(dot(gFlagC, vec3(.3, .5, .2))) * .4, .25) * (.75 + .35 * wear) * (.85 + .15 * plank);
      c = mix(paint, vec3(.5, .36, .14) * (.8 + .3 * wear), step(.42, pan) * .9);
      if (abs(yy - top + .35) < .1 || abs(yy - sl - .15) < .07) c = vec3(.78, .58, .22);
    }
    // gun ports with their red lids raised, along the line of the deck
    float gy = yy - (sl - 1.05), gx = fract((p.x + 1.6) / 3.2) - .5;
    if (p.x > -15. && p.x < 15. && abs(n.z) > .35) {
      if (abs(gx) < .14 && abs(gy) < .36) { c = vec3(.025, .02, .015); if (length(vec2(gx * 3.2, gy)) < .16) c = vec3(.12, .11, .1); }
      else if (abs(gx) < .17 && gy > .36 && gy < 1.2) c = vec3(.5, .12, .07);
    }
    // the transom: planked, its counter tarred below; windows lit from within, the arms carved and gilt
    if (p.x < -18.6 && n.x < -.4) {
      float tp = smoothstep(.0, .04, abs(fract(yy * 2.4) - .5) - .45);
      c = vec3(.15, .09, .05) * (.75 + .35 * noise(vec2(p.z * 5., yy * 2.))) * (.75 + .25 * tp);
      if (yy < 3.2) c = vec3(.07, .05, .035) * (.8 + .3 * tp);
      if (abs(yy - 5.4) < .14 || abs(yy - 3.35) < .1) c = vec3(.78, .58, .22);
      vec2 wq = vec2(p.z, p.y - 6.2);
      vec2 cell = fract(wq * vec2(.7, .9)) - .5;
      if (abs(p.z) < 3.2 && wq.y > -.2 && wq.y < 1.7 && abs(cell.x) < .34 && abs(cell.y) < .37) c = vec3(.75, .55, .2);
      if (abs(p.z) < 3.2 && wq.y > -.2 && wq.y < 1.7 && abs(cell.x) < .3 && abs(cell.y) < .33) { c = vec3(.08, .1, .12); glow = vec3(1., .62, .28) * gLamp * (1.4 + .3 * noise(vec2(uTime * 3., p.z))); }
      if (abs(wq.y - 2.) < .12 || abs(wq.y + .45) < .12) c = vec3(.78, .58, .22);
    }
    if (m > 6.5) c = abs(fract(p.z * 2.5) - .5) < .18 || p.y > 8.45 ? vec3(.72, .52, .2) : vec3(.06, .045, .03);
    return c;
  }
  if (m < 2.5) return vec3(.3, .2, .12) * (.8 + .3 * noise(p.xy * vec2(1., 8.)));
  if (m < 3.5) {
    cloth = 1.;
    float seam = smoothstep(.0, .06, abs(fract(p.z * .8) - .5) - .42);
    float reef = smoothstep(.0, .05, abs(fract(p.y * .5) - .5) - .47);
    // cloths sewn side by side, reef bands, long soft folds hanging from the yard, and weathering
    // folds run straight down from the yard, a few broad ones a sail; each cloth a slightly different shade
    float fold = noise(vec2(p.z * .55, p.y * .012)) * .7 + noise(vec2(p.z * 1.3 + 7., p.y * .02)) * .3;
    fold = fold * .8 + .2 * hash12(vec2(floor(p.z * .8), floor(p.x)));
    vec3 c = vec3(.86, .8, .68) * (.94 + .06 * seam) * (.93 + .07 * reef) * (.84 + .2 * fbm(p.zy * .3, 4)) * (.9 + .12 * fold);
    c *= mix(vec3(1.), vec3(.93, .9, .84), smoothstep(.4, .9, fbm(p.zy * .08 + 3., 3)));
    // the main course carries the nation's arms
    if (abs(p.x - 2.) < 4.5 && p.y > 6.4 && p.y < 18.4) {
      vec2 e = vec2(-p.z / 10.5 + .5, (p.y - 6.4) / 12.);
      e = (e - .5) * vec2(1.25, 1.05) + .5;
      if (e.x > 0. && e.x < 1. && e.y > 0. && e.y < 1.) { float a = texture(uEmblem, e).a; c = mix(c, gFlagC * .7, a * .85); }
    }
    return c;
  }
  if (m < 4.5) {
    cloth = .8;
    vec2 uv = gFlagUv;
    if (gFlagKind < .5) return gFlagC;
    vec2 e = (uv - .5) * vec2(gFlagKind > 1.5 ? 1.5 : 1.15, 1.2) + .5;
    float a = e.x > 0. && e.x < 1. && e.y > 0. && e.y < 1. ? texture(uEmblem, vec2(e.x, 1. - e.y)).a : 0.;
    return mix(gFlagC * .8, vec3(.95, .92, .85), a);
  }
  if (m < 5.5) return vec3(.07, .05, .035);
  if (m < 6.5) { glow = vec3(1., .7, .35) * gLamp * 6.; return vec3(.2, .15, .1); }
  return vec3(.33, .22, .13) * (.8 + .3 * noise(p.xz * 3.));
}
/** Light the galleon at local point lp with local normal ln, in world light. */
vec3 shipLight(vec3 lp, vec3 ln, mat3 R, vec3 rd, float m, bool cheap){
  vec3 n = R * ln;
  vec3 glow; float cloth;
  vec3 alb = shipAlbedo(lp, ln, m, glow, cloth);
  vec3 lsun = transpose(R) * uSun;
  float sh = cheap ? 1. : shipShadow(lp + ln * .05, lsun);
  float ao = cheap ? 1. : shipAO(lp, ln);
  float dif = max(dot(n, uSun), 0.);
  vec3 amb = mix(uHor, uZen, .5) * (.6 + .4 * n.y) + (uDeep * .6 + uHor * .25) * max(-n.y, 0.) + uSunCol * .04;
  vec3 c = alb * (uSunCol * dif * sh * 1.1 + amb * 1.25 * ao);
  // sailcloth and flags let the light through when the sun is behind them
  float tr = pow(max(dot(rd, uSun), 0.), 3.);
  float thin = .35 + .65 * abs(dot(n, rd));
  // canvas scatters the light through it: what stands between it and the sun only dims the glow a little
  // (seen against the light, the seams between the cloths show darker, and the cloths themselves differ a little)
  float panel = .85 + .15 * hash12(vec2(floor(lp.z * .8), floor(lp.x))), seamL = smoothstep(.0, .08, abs(fract(lp.z * .8) - .5) - .4);
  c += alb * uSunCol * tr * cloth * .75 * thin * (.78 + .22 * sh) * panel * (.9 + .1 * seamL) * (.85 + .15 * noise(lp.zy * vec2(.3, .1)));
  // a rim of light along the edges against the bright sky, and the wet gleam of the hull
  c += uSunCol * pow(1. - max(dot(n, -rd), 0.), 4.) * .14 * ao * (1. - cloth * .5);
  float sp = pow(max(dot(reflect(rd, n), uSun), 0.), 40.);
  c += uSunCol * sp * (m < 1.5 ? .35 : .1) * sh * (1. - cloth);
  return c + glow;
}
/** The nearest galleon along a world ray: its distance, and which. */
float shipsHit(vec3 ro, vec3 rd, float tmax, int steps, float px, out int which, out vec3 lp){
  float best = tmax; which = -1;
  for (int i = 0; i < 3; i++) {
    if (uShipI[i].w < .5) continue;
    float s = uShipI[i].y; mat3 R = uShipR[i];
    vec3 o = transpose(R) * (ro - uShipP[i]) / s, d = transpose(R) * rd;
    gFurl = uShipI[i].x;
    float t = shipMarch(o, d, best / s, steps, px);
    if (t > 0. && t * s < best) { best = t * s; which = i; lp = o + d * t; }
  }
  return which >= 0 ? best : -1.;
}
vec3 shipColor(int i, vec3 lp, vec3 rd, bool cheap){
  gFurl = uShipI[i].x; gLamp = uShipI[i].z; gFlagC = uShipC[i];
  vec3 ln = shipNormal(lp);
  // last, so that it leaves the flag's uv of this very point
  vec2 h = shipMap(lp);
  return shipLight(lp, ln, uShipR[i], rd, h.y, cheap);
}
/** Foam where the sea meets galleon i at world point wp: along the hull, at the bow, and the wake behind. */
float shipFoam(int i, vec3 wp, float speed){
  if (uShipI[i].w < .5) return 0.;
  vec3 q = transpose(uShipR[i]) * (wp - uShipP[i]) / uShipI[i].y;
  if (q.x < -170. || q.x > 30. || abs(q.z) > 45.) return 0.;
  float hw = halfBeam(clamp(q.x, -19.3, 21.), .3);
  float side = abs(q.z) - hw;
  float f = 0.;
  if (q.x > -20. && q.x < 22.) f = smoothstep(2., 0., side) * (.4 + .6 * sat((q.x + 5.) / 25.)) * speed;
  if (q.x > 15. && q.x < 26.) f = max(f, smoothstep(4.5, 0., length(vec2(q.x - 20.5, q.z) * vec2(.55, 1.))) * speed);
  if (q.x < -19.) {
    float a = -q.x - 19., w = 2.6 + a * .1;
    float core = smoothstep(w, w * .2, abs(q.z)) * exp(-a * .025);
    float arm = smoothstep(1. + a * .03, 0., abs(abs(q.z) - (3. + a * .34))) * exp(-a * .028);
    float br = smoothstep(.3, .8, noise(q.xz * vec2(.12, .5) + vec2(uTime * .3, 0.)));
    f = max(f, (core * (.25 + .75 * br) + arm * .3 * br * br) * speed);
  }
  return sat(f) * (.6 + .6 * noise(wp.xz * 1.3 + uTime * .8));
}
`;
