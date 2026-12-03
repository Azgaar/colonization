/* The scene shaders of the opening film, one per shot (the desk serves two): the dawn harbour, the storm, landfall, the first colony,
 * and the candlelit desk of the charter and the chart. They are built on the shared code of lib.ts: noise, sky, sea and the galleon. */
import { HEAD, SEA, SHIP, SKY } from './lib.ts';

const BIRDS = `
vec3 birds(vec3 col, vec2 uv, float n, vec3 ink, float y0){
  for (int i = 0; i < 9; i++) {
    if (float(i) >= n) break;
    float fi = float(i);
    vec2 c = vec2(-1.1 + fract(fi * .377 + uTime * (.018 + .006 * hash12(vec2(fi, 2.)))) * 2.2, y0 + .12 * sin(fi * 1.7) + .015 * sin(uTime * .7 + fi));
    float s = .008 + .006 * hash12(vec2(fi, 9.));
    vec2 q = (uv - c) / s;
    if (abs(q.x) > 1.3 || abs(q.y) > 1.3) continue;
    float flap = sin(uTime * 7. + fi * 2.1);
    float ax = abs(q.x);
    float yw = flap * ax * .55 - .5 * sin(min(ax, 1.) * PI) * (.6 + .4 * flap) + .1;
    float d = abs(q.y - yw) - .16 * (1. - ax) - .04;
    col = mix(col, ink, smoothstep(.1, -.05, d) * step(ax, 1.) * .9);
  }
  return col;
}`;

/** The departure: dawn over an Old World port, the galleon setting its sails, ships at anchor, the city in haze. */
export const HARBOUR = HEAD + SKY + SEA + SHIP + BIRDS + `
float cityH(float x){
  float c = floor(x / 9.), f = fract(x / 9.), r = hash12(vec2(c, 3.1));
  float h = 7. + r * r * 15. + noise(vec2(x * .011, 2.)) * 9.;
  if (hash12(vec2(c, 7.7)) > .45) h += (1. - abs(f - .5) * 2.) * 5.;
  float tc = floor(x / 63.), tf = fract(x / 63.), tr = hash12(vec2(tc, 1.3)), sx = abs(tf - .5) * 63.;
  if (tr > .55 && sx < 2.6) h = max(h, 22. + tr * 18. + (2.6 - sx) * 8.);
  float cx = abs(x + 120.);
  if (cx < 34.) h = max(h, 32. + (1. - cx / 34.) * 9.);
  float tw = min(abs(x + 140.), abs(x + 100.));
  if (tw < 5.) h = max(h, 60. + (5. - tw) * 5.);
  if (abs(x + 120.) < 4.) h = max(h, 52. + (4. - abs(x + 120.)) * 4.);
  if (x > 330. && x < 470.) h = max(h, 21. + step(.5, fract(x / 5.)) * 2.5 + (abs(x - 400.) < 9. ? 14. : 0.));
  // windmills on the rise behind
  float mx = abs(fract((x + 700.) / 210.) - .5) * 210.;
  if (x < -300. && mx < 2.5) h = max(h, 30.);
  return h * smoothstep(-950., -860., x) * smoothstep(520., 470., x) - 1.;
}
vec3 city(vec3 ro, vec3 rd, vec3 col){
  if (rd.z >= 0.) return col;
  float t = (-2300. - ro.z) / rd.z; vec3 p = ro + rd * t;
  float hh = 40. + fbm(vec2(p.x * .0025, 1.), 5) * 150. - 60.;
  if (p.y < hh && p.y > -1.) col = mix(uHor * .3 + vec3(.01, .01, .02), fogColor(rd), 1. - exp(-t * uFog * .9));
  t = (-1250. - ro.z) / rd.z; p = ro + rd * t;
  float h = cityH(p.x);
  // a low shore under the town
  float shore = 3. + noise(vec2(p.x * .02, 4.)) * 3.;
  if (p.y < max(h, shore) && p.y > -2.) {
    vec3 c = vec3(.012, .012, .02) + uSunCol * .004;
    vec2 w = vec2(p.x / 2.3, p.y / 3.2), wi = floor(w), wf = fract(w);
    if (p.y < h - 2.5 && p.y > 1.5 && hash12(wi + 17.) > .84 && abs(wf.x - .5) < .22 && abs(wf.y - .5) < .28) c += vec3(1., .55, .2) * 1.6 * (.5 + .5 * hash12(wi));
    col = mix(c, fogColor(rd), (1. - exp(-t * uFog)) * .8);
  }
  // the beacon on the fort
  vec3 bd = normalize(vec3(400., 40., -1250.) - ro);
  col += vec3(1., .6, .3) * (pow(max(dot(rd, bd), 0.), 60000.) * 30. + pow(max(dot(rd, bd), 0.), 3000.) * .6);
  return col;
}
// sea mist over the water, in the sun
vec3 mist(vec3 col, vec3 ro, vec3 rd, float t){
  float h = exp(-max(ro.y, 0.) * .08) * (1. - exp(-t * .0016 * max(.15, 1. - rd.y * 6.)));
  return mix(col, fogColor(rd) * 1.05, h * .5);
}
void main(){
  vec3 ro = uCamPos, rd = rayDir(); float px = 1.4 * uFov / uRes.y;
  int which; vec3 lp;
  float ts = shipsHit(ro, rd, 2600., 170, px, which, lp);
  float tw = seaMarch(ro, rd, 3000., 10);
  vec3 col;
  if (ts > 0. && (tw < 0. || ts < tw)) {
    gDepth = which == 0 ? -ts : ts; col = shipColor(which, lp, rd, false);
    col = mix(col, fogColor(rd), 1. - exp(-ts * uFog));
    col = mist(col, ro, rd, ts);
  } else if (tw > 0.) {
    vec3 p = ro + rd * tw; gDepth = tw;
    vec3 n = seaNormal(p.xz, max(.015, tw * .001), 36);
    n = normalize(mix(n, vec3(0., 1., 0.), smoothstep(250., 2000., tw) * .6));
    // reflections follow the larger waves only: the fine ripples would break them into jagged steps
    vec3 nr = normalize(mix(seaNormal(p.xz, max(.12, tw * .004), 9), n, .25));
    vec3 r = reflect(rd, nr); r.y = abs(r.y);
    vec3 env = skyFull(p, r, 5);
    env = city(p, r, env);
    int w2; vec3 lp2;
    float tr = shipsHit(p + n * .2, r, 500., 60, px * 3., w2, lp2);
    if (tr > 0.) env = mix(shipColor(w2, lp2, r, true), env, .15);
    col = seaShade(p, n, rd, tw, env, .05);
    float fm = shipFoam(0, p, uP.x);
    vec3 foamC = mix(uHor, uZen, .5) * .7 + uSunCol * .5;
    col = mix(col, foamC, fm * .8);
    col = mix(col, fogColor(rd), 1. - exp(-tw * uFog));
    col = mist(col, ro, rd, tw);
  } else {
    col = skyFull(ro, rd, 7);
    col = city(ro, rd, col);
  }
  vec2 uv = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  col = birds(col, uv, 7., vec3(.02, .015, .02), .28);
  fragColor = vec4(col, min(gDepth, 6e4));
}`;

/** The storm: night, mountains of sea, rain and lightning, the galleon labouring with its lanterns lit. */
export const STORM = HEAD + SKY + SEA + SHIP + `
// uP: x flash, y bolt seed, z rain, w shake; uQ: xyz flash direction, w bolt shown
vec3 stormSky(vec3 ro, vec3 rd, int oct){
  vec3 c = sky(rd);
  float t = (700. - ro.y) / max(rd.y, .015);
  vec2 q = (ro.xz + rd.xz * t) * .0012 + vec2(uTime * .045, uTime * .02);
  float n = fbm(q + vec2(fbm(q * 1.7 + uTime * .04, 4), fbm(q * 1.3 - uTime * .03, 4)) * 1.3, oct);
  vec3 cl = mix(uZen * .5, uHor * 1.5, smoothstep(.25, .85, n));
  float g = pow(max(dot(rd, uQ.xyz), 0.), 5.);
  cl += vec3(.55, .65, .9) * uP.x * (g * 7. * n * n + .6 * n);
  c = mix(c, cl, smoothstep(.0, .09, rd.y));
  // rain and spray hide the horizon in a grey haze
  c = mix(c, uFogC * (1. + uP.x * 2.5), exp(-max(rd.y, 0.) * 22.) * .9);
  // the bolt
  if (uQ.w > .5) {
    vec3 f = uQ.xyz;
    float az = atan(rd.x, -rd.z) - atan(f.x, -f.z), el = rd.y;
    if (el > -.01 && el < f.y + .02) {
      float k = (f.y - el) / max(f.y, .01);
      float path = (fbm(vec2(el * 9., uP.y), 4) - .5) * .09 * k + (fbm(vec2(el * 50., uP.y + 3.), 3) - .5) * .02 * k;
      float d = abs(az - path);
      float px = 2. * uFov / uRes.y;
      c += vec3(.8, .88, 1.) * (smoothstep(px * 1.4, 0., d) * 25. + exp(-d * 90.) * 2.) * uP.x;
      float br = abs(az - path - (el - f.y * .55) * -.35 - (fbm(vec2(el * 40., uP.y + 7.), 3) - .5) * .02);
      if (el < f.y * .55 && el > f.y * .15) c += vec3(.7, .8, 1.) * smoothstep(px, 0., br) * 10. * uP.x;
    }
  }
  return c;
}
vec3 rain(vec3 col, vec2 uv, vec3 lightc){
  float acc = 0.;
  for (int l = 0; l < 4; l++) {
    float fl = float(l), sc = 14. + fl * 11.;
    vec2 q = vec2(uv.x * sc + uv.y * sc * .32, uv.y * sc * .07 + uTime * (2.2 + fl * .7));
    vec2 id = floor(q), f = fract(q);
    float h = hash12(id + fl * 13.);
    float m = smoothstep(.035, 0., abs(f.x - h)) * smoothstep(0., .25, f.y) * smoothstep(.75, .45, f.y) * step(.45, hash12(id + 7.1 + fl));
    acc += m * (.35 + fl * .12);
  }
  return col + acc * lightc * uP.z;
}
void main(){
  vec3 ro = uCamPos, rd = rayDir(); float px = 1.4 * uFov / uRes.y;
  int which; vec3 lp;
  float ts = shipsHit(ro, rd, 1200., 160, px, which, lp);
  float tw = seaMarch(ro, rd, 5000., 9);
  vec3 col;
  vec3 lightc = mix(uZen, uHor, .6) * 2.5 + vec3(.6, .7, 1.) * uP.x * 1.2;
  if (ts > 0. && (tw < 0. || ts < tw)) {
    gDepth = which == 0 ? -ts : ts; col = shipColor(which, lp, rd, false);
    col = mix(col, uFogC, 1. - exp(-ts * uFog));
  } else if (tw > 0.) {
    vec3 p = ro + rd * tw; gDepth = tw;
    vec3 n = seaNormal(p.xz, max(.04, tw * .0018), 28);
    n = normalize(mix(n, vec3(0., 1., 0.), smoothstep(300., 1400., tw) * .5));
    vec3 r = reflect(rd, n); r.y = abs(r.y);
    vec3 env = stormSky(p, r, 4) * mix(1., .35, smoothstep(250., 1200., tw));
    col = seaShade(p, n, rd, tw, env, 1.);
    // wind-torn streaks of foam down the backs of the waves
    float streak = smoothstep(.55, .85, fbm(p.xz * vec2(.035, .22) + vec2(uTime * .3, 0.), 5)) * smoothstep(.2, .7, 1. - n.y + .3);
    // the crests break: white water where the sea stands highest, torn by the wind into patches
    float hgt = sat((p.y - SEA_BOT) / (SEA_TOP - SEA_BOT));
    float crest = smoothstep(.5, .72, hgt + (fbm(p.xz * .06 + vec2(uTime * .25, 0.), 4) - .5) * .35) * smoothstep(.3, .75, fbm(p.xz * vec2(.09, .2) - vec2(uTime * .4, 0.), 4));
    float fm = max(max(streak * .7, crest * .9), shipFoam(0, p, 1.4));
    vec3 foamC = mix(uZen, uHor, .5) * 1.8 + uSunCol * .6;
    col = mix(col, foamC, fm * .75);
    col = mix(col, uFogC * (1. + uP.x * 2.5), 1. - exp(-tw * uFog));
  } else {
    col = stormSky(ro, rd, 6);
  }
  // spray and spindrift in the air near the sea
  float spray = exp(-max(ro.y + rd.y * 30., 0.) * .12) * fbm(vec2(gl_FragCoord.x / uRes.y * 3. + uTime * 1.5, gl_FragCoord.y / uRes.y * 6.), 4);
  col = mix(col, lightc * .4, sat(spray * .35));
  vec2 uv = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  col = rain(col, uv, lightc * .35);
  fragColor = vec4(col, min(gDepth, 6e4));
}`;

/** Landfall: morning after the storm, a green coast rising to misted mountains, a river mouth, smoke from villages in the forest. */
export const LANDFALL = HEAD + SKY + SEA + SHIP + BIRDS + `
float coastZ(float x){ return -520. + 70. * sin(x * .0035 + .8) + 40. * (fbm(vec2(x * .006, 3.), 4) - .5) * 2.; }
float riverX(float z){ return 160. + 60. * sin(z * .004) + 30. * sin(z * .011); }
float landH(vec2 p, int o, out float forest){
  float s = coastZ(p.x) - p.y;     // how far inland
  float h = s < 40. ? -3. + s * .09 : .6 + (s - 40.) * .02;
  float hills = smoothstep(20., 400., s) * (fbm(p * .004, o) * 95. + ridged(p * .0016, o) * 120.);
  float mtn = smoothstep(500., 1800., s) * pow(ridged(p * .00085 + 3.1, o), 1.4) * 520.;
  h += hills + mtn;
  // the river cuts its valley to the sea
  float dr = abs(p.x - riverX(p.y));
  float wdt = 16. + max(-s, 0.) * .2 + smoothstep(0., 80., -s + 60.) * 25.;
  h = mix(h, min(h, -2.5 + max(s, 0.) * .05), smoothstep(wdt * 7., wdt, dr) * smoothstep(-30., 10., s));
  forest = smoothstep(55., 95., s) * smoothstep(wdt * 1.6, wdt * 3., dr) * (1. - smoothstep(380., 700., h));
  h += forest * (7. + 7. * fbm(p * .09, max(o - 3, 2)));
  return h;
}
/** March to the land: at most steps strides of k times the height above it; coarse for a reflection, found with little detail. */
float terrainMarchN(vec3 ro, vec3 rd, float tmax, int steps, float k, bool coarse){
  float t = 1.;
  if (ro.y > 660.) { if (rd.y >= 0.) return -1.; t = (ro.y - 660.) / -rd.y; }
  float f, d = 1., tp = t;
  for (int i = 0; i < 240; i++) {
    if (i >= steps) break;
    vec3 p = ro + rd * t;
    // the march only needs the land's broad shape (the shading adds its detail): a little more near, the least for a reflection
    int o = coarse || t > 400. ? 2 : 3;
    d = p.y - landH(p.xz, o, f);
    if (d < .002 * t) {
      // long strides may land below the surface: find it again between the last two steps
      if (d < 0.) { float a = tp, b = t; for (int j = 0; j < 5; j++) { float m = .5 * (a + b); vec3 q = ro + rd * m; if (q.y - landH(q.xz, o, f) < 0.) b = m; else a = m; } return .5 * (a + b); }
      return t;
    }
    if (t > tmax || (rd.y > 0. && p.y > 660.)) return -1.;
    tp = t;
    t += max(d * k, .5 + t * .002);
  }
  // Out of steps while still close above the ground (a steep valley): count it as ground.
  return d < 40. ? t : -1.;
}
float terrainMarch(vec3 ro, vec3 rd, float tmax){ return terrainMarchN(ro, rd, tmax, 160, .85, false); }
/** How much of the land a reflected ray sees, softly: a hit is all of it, a near miss over a ridge some of it (as a cone of rays
 * from rippled water would), so the hills' image in the sea ends in a soft edge, not a cut-out; th is where it is seen. */
float landMirror(vec3 ro, vec3 rd, out float th){
  float t = 2., f, k = 1e3, tk = 0.; th = -1.;
  for (int i = 0; i < 48; i++) {
    vec3 q = ro + rd * t;
    float d = q.y - landH(q.xz, 2, f);
    if (d < 0.) { th = t; return 1.; }
    float r = d / (t * .035);
    if (r < k) { k = r; tk = t; }
    if (t > 3000. || (rd.y > 0. && q.y > 660.)) break;
    t += max(d * .9, 1. + t * .004);
  }
  th = tk;
  return sat(1. - k);
}
vec3 landShade(vec3 p, float t){
  float f, e = max(.4, t * .0025);
  int o = t < 600. ? 7 : 5;
  float hx = landH(p.xz + vec2(e, 0.), o, f), hz = landH(p.xz + vec2(0., e), o, f);
  // last, so that it leaves the forest's weight of this very point
  float h = landH(p.xz, o, f);
  vec3 n = normalize(vec3(h - hx, e, h - hz));
  float s = coastZ(p.x) - p.z;
  vec3 sand = vec3(.62, .54, .38), grass = vec3(.16, .26, .08), wood = vec3(.035, .075, .03), rock = vec3(.15, .14, .13);
  vec3 alb = mix(sand, grass, smoothstep(46., 60., s + noise(p.xz * .1) * 8.));
  alb = mix(alb, wood * (.7 + .6 * noise(p.xz * .15)), f);
  alb = mix(alb, rock, smoothstep(.75, .55, n.y) * (1. - f * .7));
  if (p.y < .4 && s < 45.) alb = mix(alb, sand * .6, .6);
  // the forest's crowns, one by one where they can still be told apart: each a dome lit on its sunward side, with shade between them
  float ao = mix(1., .55 + .45 * noise(p.xz * .35), f);
  float near = f * (1. - smoothstep(.35, .9, t * uFov * 2. / uRes.y / 4.5));
  if (near > .01) {
    vec2 g = p.xz / 4.5, gi = floor(g), gf = fract(g);
    float d1 = 9.; vec2 o1 = vec2(0.);
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 c = vec2(i, j), o = c + hash22(gi + c) * .8 + .1 - gf; float dd = dot(o, o);
      if (dd < d1) { d1 = dd; o1 = o; }
    }
    float rad = sqrt(d1), dome = sat(1. - rad / .62);
    vec3 cn = normalize(vec3(o1.x, .55 + dome, o1.y) * vec3(-1., 1., -1.));
    n = normalize(mix(n, normalize(n + cn * .6), near * smoothstep(0., .2, dome)));
    ao *= mix(1., .35 + .65 * smoothstep(.0, .45, dome), near);
    alb *= mix(1., .8 + .4 * hash12(floor(g + o1 + gf)), near);
  }
  float dif = max(dot(n, uSun), 0.);
  vec3 amb = mix(uHor, uZen, .6) * (.5 + .5 * n.y);
  vec3 c = alb * (uSunCol * dif * 1.1 + amb * .6) * ao;
  return c;
}
vec3 smoke(vec3 col, vec3 ro, vec3 rd, float tscene){
  for (int i = 0; i < 3; i++) {
    vec3 s = i == 0 ? vec3(-330., 6., -640.) : i == 1 ? vec3(60., 9., -690.) : vec3(320., 10., -600.);
    // the closest the ray comes to the column, which leans with the wind
    for (int j = 0; j < 5; j++) {
      float hgt = float(j) * 30. + 8.;
      vec3 c = s + vec3(pow(hgt, 1.25) * .45, hgt, 0.);
      float tt = dot(c - ro, rd);
      if (tt < 0. || tt > tscene) continue;
      vec3 q = ro + rd * tt;
      float r = 2.5 + hgt * .12;
      float d = length(q - c) / r;
      float dens = exp(-d * d * 2.2) * smoothstep(.3, .85, noise3(q * .09 + vec3(0., -uTime * .8, 0.))) * (1. - float(j) / 7.);
      col = mix(col, uHor * .62 + uSunCol * .03, dens * .1);
    }
  }
  return col;
}
void main(){
  vec3 ro = uCamPos, rd = rayDir(); float px = 1.4 * uFov / uRes.y;
  int which; vec3 lp;
  float ts = shipsHit(ro, rd, 2000., 120, px, which, lp);
  // The sea first: the land is only looked for as far as the water.
  float tw = seaMarch(ro, rd, 5000., 9);
  float tt = terrainMarch(ro, rd, tw > 0. ? tw + 40. : 7000.);
  float tsc = 1e5;
  vec3 col;
  bool shipNear = ts > 0. && (tw < 0. || ts < tw) && (tt < 0. || ts < tt);
  bool landNear = !shipNear && tt > 0. && (tw < 0. || tt < tw);
  if (shipNear) {
    gDepth = which == 0 ? -ts : ts; col = shipColor(which, lp, rd, false);
    col = mix(col, fogColor(rd), 1. - exp(-ts * uFog));
    tsc = ts;
  } else if (landNear) {
    vec3 p = ro + rd * tt; gDepth = tt;
    col = landShade(p, tt);
    float fogA = 1. - exp(-tt * uFog);
    // mist that lies in the valleys
    fogA = max(fogA, (1. - exp(-tt * .0006)) * exp(-max(p.y, 0.) * .02) * .55);
    col = mix(col, fogColor(rd), fogA);
    tsc = tt;
  } else if (tw > 0.) {
    vec3 p = ro + rd * tw; gDepth = tw;
    vec3 n = seaNormal(p.xz, max(.02, tw * .0012), 30);
    n = normalize(mix(n, vec3(0., 1., 0.), smoothstep(300., 2500., tw) * .6));
    vec3 nr = normalize(mix(seaNormal(p.xz, max(.12, tw * .004), 9), n, .25));
    vec3 r = reflect(rd, nr); r.y = abs(r.y);
    vec3 env = skyFull(p, r, 4);
    // the hills mirrored: found coarsely and shaded flat, as a reflection is seen
    // (the mirror is a calmer one than the sky's: ripples only waver the hills' image, they do not break it into islands)
    // a slightly different calm each frame, which the anti-aliasing averages into the soft vertical streaks of a real reflection
    float jr = hash12(gl_FragCoord.xy + uJit * 517.);
    vec3 rf = reflect(rd, normalize(mix(nr, vec3(0., 1., 0.), .6 + .25 * jr))); rf.y = abs(rf.y);
    float th; vec3 hc;
    float cover = landMirror(p + vec3(0., .5, 0.), rf, th);
    if (cover > 0.) {
      vec3 q2 = p + rf * th;
      hc = mix(vec3(.035, .07, .03), vec3(.1, .1, .08), smoothstep(150., 450., q2.y)) * (uSunCol * .4 + mix(uHor, uZen, .6) * .55);
      hc = mix(hc, fogColor(rf), 1. - exp(-th * uFog * 1.4));
      // the image fades out towards the horizon of the mirror, where the sky's reflection takes over
      env = mix(env, hc, cover * smoothstep(.0, .02, rf.y) * .92);
    }
    col = seaShade(p, n, rd, tw, env, .1);
    // shallows: the sand shows through, turquoise, with surf at the edge
    float f; float bed = landH(p.xz, 5, f), depth = -bed;
    if (depth < 14.) {
      float k = smoothstep(14., 0., depth);
      vec3 shallow = vec3(.12, .55, .52) * (uSunCol * .55 + mix(uHor, uZen, .5) * .5);
      col = mix(col, mix(shallow, col, (.02 + .98 * pow(1. - max(dot(n, -rd), 0.), 5.))), k * .85);
      float surf = smoothstep(1.6, .2, depth) * (.5 + .5 * sin(depth * 6. - uTime * 2.2 + noise(p.xz * .1) * 6.));
      col = mix(col, uSunCol * .75 + mix(uHor, uZen, .5) * .5, sat(surf * .8 * (.5 + noise(p.xz * .4))));
    }
    col = mix(col, uSunCol * .6 + mix(uHor, uZen, .5) * .6, shipFoam(0, p, uP.x) * .8);
    col = mix(col, fogColor(rd), 1. - exp(-tw * uFog));
    tsc = tw;
  } else {
    col = skyFull(ro, rd, 7);
  }
  col = smoke(col, ro, rd, tsc);
  vec2 uv = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  col = birds(col, uv, 6., vec3(.04, .05, .06), .3);
  fragColor = vec4(col, min(gDepth, 6e4));
}`;

/** The first colony at dusk: a square stockade with its gate, the church, storehouse and houses under thatch inside,
 * smoke from the chimneys, colonists at the fire; the flag hauled up; the ship at anchor in the bay; then the stars. */
export const COLONY = HEAD + SKY + SEA + SHIP + `
// uP: y flag height 0..1, z night 0..1, w fire
const vec3 FIRE = vec3(4., .6, 5.);
// the stockade's corners: front (towards the camera, with the gate) at x = 10, back at x = -18
const vec2 V0 = vec2(10., 14.), V1 = vec2(-18., 14.), V2 = vec2(-18., -14.), V3 = vec2(10., -14.);
float groundH(vec2 p){
  float r = length(p);
  // inside the clearing the ground is all but flat: the cheap part alone
  float flat_ = (noise(p * .3) - .5) * .2;
  if (r < 26.) return flat_;
  float h = (fbm(p * .022, 4) - .5) * 5.;
  if (r < 40.) h = mix(h, flat_, smoothstep(40., 26., r));
  // a bay opens to the west
  h -= smoothstep(-40., -140., p.x) * smoothstep(80., 30., abs(p.y) - max(-p.x - 40., 0.) * .55) * 16.;
  return h;
}
/** A palisade post: a trunk with a sharpened top. */
float post(vec3 q, float H){ float rr = .27 * sat((H - q.y) / .7); return max(length(q.xz) - rr, max(-q.y - 1., q.y - H)) * .8; }
/** The palisade along one wall from a to b, a gap for the gate where asked. */
float wallD(vec3 p, vec2 a, vec2 b, bool gate){
  vec2 d = b - a; float L = length(d); d /= L;
  float s = dot(p.xz - a, d), n = floor(L / .56);
  // far from the wall: the distance to its line (a little less, to be safe) is a bound the march can trust
  vec2 cq = p.xz - a - d * clamp(s, 0., L);
  if (length(cq) > 1.) return length(cq) - .5;
  float i0 = floor(s / .56 + .5), r = 1e3;
  for (int j = -1; j <= 1; j++) {
    float i = clamp(i0 + float(j), 0., n);
    vec2 c = a + d * i * .56;
    if (gate && abs(c.y) < 2.3) continue;
    r = min(r, post(vec3(p.x - c.x, p.y, p.z - c.y), 4.3 + hash12(vec2(i, a.x)) * .7));
  }
  return r;
}
vec3 gLq = vec3(0.);
/** A log house at c turned by a, half sizes hs (length, wall height, width), its thatched gable roof rising rh; the church has its turret. */
vec2 houseD(vec3 p, vec2 c, float a, vec3 hs, float rh, bool church){
  vec2 d2 = p.xz - c; float cs = cos(a), sn = sin(a);
  vec3 q = vec3(cs * d2.x + sn * d2.y, p.y, -sn * d2.x + cs * d2.y);
  if (length(q.xz) > hs.x + hs.z + 3. || q.y > 2. * hs.y + rh + 3.) return vec2(max(length(q.xz) - hs.x - hs.z - 2., q.y - 2. * hs.y - rh - 2.5), 0.);
  // round logs, one on another, their ends crossing past the corners in alternate rows (saddle-notched)
  float lf = fract(q.y / .36) * 2. - 1.;
  float logs = .085 * (1. - sqrt(max(1. - lf * lf, 0.)));
  float wall = sdBox(q - vec3(0., hs.y, 0.), hs) + logs;
  vec3 cq = vec3(abs(q.x) - hs.x, q.y - hs.y, abs(q.z) - hs.z);
  bool alongX = mod(floor(q.y / .36), 2.) > .5;
  float ends = sdBox(cq - (alongX ? vec3(.17, 0., 0.) : vec3(0., 0., .17)), alongX ? vec3(.24, hs.y, .16) : vec3(.16, hs.y, .24)) + logs;
  wall = min(wall, ends * .9);
  vec3 rq = q - vec3(0., 2. * hs.y, 0.);
  float k = rh / (hs.z + .7), nk = inversesqrt(1. + k * k);
  // thatch laid in courses, each one's lower edge standing out over the next
  float course = fract(abs(rq.z) / .5);
  float surf = (rq.y - (rh - abs(rq.z) * k)) * nk - .09 * course * step(.3, abs(rq.z));
  // the gable ends, logs up to the roof
  float gable = max(surf, max(-rq.y, abs(rq.x) - hs.x)) + logs;
  float roof = max(max(surf, -surf - .35), max(abs(rq.x) - hs.x - .55, -rq.y - .5)) * .85;
  vec2 r = vec2(min(wall, gable), 3.);
  if (roof < r.x) r = vec2(roof, 10.);
  float ch = sdBox(q - vec3(hs.x - .7, 2. * hs.y + rh * .8, 0.), vec3(.45, rh * .55 + .6, .45));
  if (ch < r.x) r = vec2(ch, 7.);
  if (church) {
    // the church: its bell turret and the cross
    vec3 t = q - vec3(-hs.x + 1., 2. * hs.y + rh, 0.);
    float tur = max(sdBox(t - vec3(0., 1., 0.), vec3(.8, 1.2, .8)), -sdBox(t - vec3(0., 1.3, 0.), vec3(.9, .55, .45)));
    tur = min(tur, max(sdBox(t - vec3(0., 1.3, 0.), vec3(.9, .55, .45)), -sdBox(t - vec3(0., 1.3, 0.), vec3(1., .5, .35))) );
    float cap = max(abs(t.x) * .8 + abs(t.z) * .8 + (t.y - 2.2) * .6 - .7, -(t.y - 2.2));
    float cross_ = min(sdBox(t - vec3(0., 3.5, 0.), vec3(.07, .6, .07)), sdBox(t - vec3(0., 3.7, 0.), vec3(.07, .07, .35)));
    if (min(tur, cap) < r.x) r = vec2(min(tur, cap), 3.);
    if (cross_ < r.x) r = vec2(cross_, 5.);
  }
  if (r.x < .5) gLq = q;
  return r;
}
/** A colonist in coat and hat; arms raises the hands (hauling on a rope). */
float personD(vec3 p, vec3 c, float arms, float turn){
  vec3 q = p - c; float cs = cos(turn), sn = sin(turn); q.xz = mat2(cs, -sn, sn, cs) * q.xz;
  if (length(q - vec3(0., 1., 0.)) > 1.5) return length(q - vec3(0., 1., 0.)) - 1.2;
  float d = sdCapT(q, vec3(0., .78, 0.), vec3(0., 1.42, 0.), .26, .17);
  d = min(d, length(q - vec3(0., 1.66, 0.)) - .12);
  d = min(d, sdCylY(q - vec3(0., 1.76, 0.), .21, .012));
  d = min(d, sdCylY(q - vec3(0., 1.86, 0.), .11, .09));
  d = min(d, sdCap(q, vec3(.09, .05, 0.), vec3(.07, .8, 0.), .07));
  d = min(d, sdCap(q, vec3(-.09, .05, 0.), vec3(-.07, .8, 0.), .07));
  d = min(d, sdCap(q, vec3(0., 1.38, .2), vec3(.12, mix(.95, 2.05, arms), .26), .055));
  d = min(d, sdCap(q, vec3(0., 1.38, -.2), vec3(.12, mix(.95, 1.85, arms), -.22), .055));
  return d;
}
vec2 gFlagUvC = vec2(0.);
vec2 colonyMap(vec3 p){
  float g0 = groundH(p.xz);
  vec2 r = vec2((p.y - g0) * .7, 1.);
  // nothing of the fort stands above the flag: up there only the ground and its distance matter
  if (p.y > 16.) return opU(r, vec2(p.y - 15.8, 0.));
  if (length(p.xz) < 34. && p.y < 22.) {
    if (p.y < 6.) {
      float w = min(min(wallD(p, V0, V1, false), wallD(p, V1, V2, false)), min(wallD(p, V2, V3, false), wallD(p, V3, V0, true)));
      r = opU(r, vec2(w, 2.));
    } else r = opU(r, vec2(p.y - 5.4, 0.));
    // the gate's posts and lintel
    r = opU(r, vec2(min(min(sdBox(p - vec3(10., 2.8, 2.5), vec3(.35, 2.8, .35)), sdBox(p - vec3(10., 2.8, -2.5), vec3(.35, 2.8, .35))), sdBox(p - vec3(10., 5.4, 0.), vec3(.3, .3, 2.9))), 2.));
    // the buildings
    r = opU(r, houseD(p, vec2(-7., 0.), 0., vec3(4.6, 2.6, 2.7), 3.2, true));
    r = opU(r, houseD(p, vec2(1., -8.5), .52, vec3(3.6, 2.2, 2.3), 2.6, false));
    r = opU(r, houseD(p, vec2(1.5, 8.5), -.52, vec3(2.8, 1.9, 2.1), 2.4, false));
    r = opU(r, houseD(p, vec2(-11., 7.5), -1.05, vec3(2.5, 1.9, 2.), 2.3, false));
    r = opU(r, houseD(p, vec2(-11., -7.5), 1.05, vec3(2.5, 1.9, 2.), 2.3, false));
    // the flagpole on the square and the flag, hauled up
    r = opU(r, vec2(sdCylY(p - vec3(5., 7.5, 0.), .14, 7.5), 5.));
    vec2 uv; float yf = mix(2.4, 14.2, uP.y);
    vec3 fp = p - vec3(5., yf, -.1);
    float f = flagD(vec3(-fp.z, fp.y, fp.x), 3.6, 2.3, .0, 5., uv);
    if (f < r.x) { r = vec2(f, 6.); gFlagUvC = uv; }
    // the halyard down to the colonist who hauls it
    r = opU(r, vec2(sdCap(p, vec3(5.05, 14.8, .15), vec3(5.35, 1.9, .55), .025), 5.));
    if (p.y > 3.) { r = opU(r, vec2(p.y - 2.5, 0.)); return r; }
    float haul = .5 + .5 * sin(uTime * 3.2) * step(uP.y, .99);
    float ppl = personD(p, vec3(5.7, 0., .9), haul, 2.2);
    ppl = min(ppl, personD(p, vec3(2.8, 0., 4.4), .0, -.4));
    ppl = min(ppl, personD(p, vec3(5.3, 0., 6.3), .0, 3.6));
    ppl = min(ppl, personD(p, vec3(7.8, 0., -3.4), .0, 1.8));
    r = opU(r, vec2(ppl, 11.));
    // the fire's ring of stones; barrels and crates
    vec3 fq = p - FIRE; fq.y += .55;
    r = opU(r, vec2(length(vec2(length(fq.xz) - .9, fq.y)) - .22, 7.));
    r = opU(r, vec2(sdCylY(p - vec3(7.5, .5, -6.), .45, .6) - .03, 8.));
    r = opU(r, vec2(sdCylY(p - vec3(8.1, .5, -7.), .45, .6) - .03, 8.));
    r = opU(r, vec2(sdBox(p - vec3(6.8, .4, -7.4), vec3(.45, .45, .45)) - .02, 8.));
  }
  // stumps where the trees for the palisade were felled
  float rr = length(p.xz);
  if (rr > 24. && rr < 62. && p.y < g0 + 1. && p.x < 20.) {
    vec2 cell = floor(p.xz / 5.), c = (cell + .5 + (hash22(cell) - .5) * .6) * 5.;
    if (hash12(cell + 9.) > .72 && length(c) > 25.) {
      vec3 q = vec3(p.x - c.x, p.y - g0, p.z - c.y);
      r = opU(r, vec2(sdCylY(q - vec3(0., .15, 0.), .22 + .1 * hash12(cell), .35) - .03, 9.));
    }
  }
  return r;
}
float colonyMarch(vec3 ro, vec3 rd, float tmax){
  float t = .5;
  for (int i = 0; i < 170; i++) {
    vec3 p = ro + rd * t; vec2 hm = colonyMap(p); float h = hm.x;
    // material 0 is only a bound (nothing is there yet): march on, never stop on it
    if (abs(h) < .002 * t && hm.y > .5) return t;
    t += max(h, .002 * t);
    if (t > tmax) break;
  }
  return -1.;
}
vec3 colonyNormal(vec3 p, float t){ vec2 e = vec2(1., -1.) * (.003 * t + .004);
  return normalize(e.xyy * colonyMap(p + e.xyy).x + e.yyx * colonyMap(p + e.yyx).x + e.yxy * colonyMap(p + e.yxy).x + e.xxx * colonyMap(p + e.xxx).x); }
float colonyShadow(vec3 p, vec3 l, float tmax){ float r = 1., t = .15; for (int i = 0; i < 13; i++) { float h = colonyMap(p + l * t).x; r = min(r, 10. * h / t); t += clamp(h, .12, 2.5); if (r < .02 || t > tmax) break; } return sat(r); }
vec3 fireLight(float flick){ return vec3(1., .5, .18) * (14. + 4. * flick) * uP.w; }
vec3 colonyShade(vec3 p, vec3 rd, float t){
  vec2 h = colonyMap(p);
  vec3 lq = gLq; vec2 fuv = gFlagUvC;
  vec3 n = colonyNormal(p, t);
  float m = h.y;
  vec3 alb; vec3 glow = vec3(0.);
  float flick = noise(vec2(uTime * 9., 1.)) * 2. - 1.;
  if (m < 1.5) {
    float r = length(p.xz);
    // grass in tussocks and patches, with dry stalks catching the low light
    float gn = noise(p.xz * .5), gf = noise(p.xz * 3.1), gs = noise(p.xz * vec2(14., 3.));
    vec3 grass = mix(vec3(.1, .15, .045), vec3(.22, .23, .09), gn) * (.75 + .35 * gf) + vec3(.16, .12, .05) * smoothstep(.62, .9, gs) * .6;
    vec3 dirt = vec3(.22, .16, .1) * (.8 + .4 * noise(p.xz * 2.));
    float inside = step(p.x, 10.) * step(-18., p.x) * step(abs(p.z), 14.);
    alb = mix(grass, dirt, max(inside, smoothstep(30., 20., r) * .5));
    if (p.y < -1.) alb = mix(vec3(.5, .44, .3), alb, smoothstep(-3., -1., p.y));
  } else if (m < 2.5) alb = vec3(.3, .2, .12) * (.75 + .5 * noise(vec2((p.x + p.z) * 9., p.y * 3.)));
  else if (m < 3.5) {
    alb = vec3(.3, .2, .12) * (.7 + .5 * noise(vec2((lq.x + lq.z) * 2., lq.y * 10.)));
    // windows and a door, lit within as the dusk deepens
    if (abs(n.y) < .3) {
      vec2 wq = vec2(abs(lq.x) > abs(lq.z) ? lq.z : lq.x, lq.y);
      float wx = abs(fract(wq.x / 2.6) - .5) * 2.6;
      if (wx < .38 && abs(wq.y - 1.6) < .4 && lq.y < 3.4) glow = vec3(1., .55, .2) * (2.2 + .4 * flick) * (.25 + uP.z);
    }
  }
  else if (m < 5.5) alb = vec3(.35, .26, .16);
  else if (m < 6.5) { vec2 e = (fuv - .5) * vec2(1.2, 1.25) + .5; float a = e.x > 0. && e.x < 1. && e.y > 0. && e.y < 1. ? texture(uEmblem, vec2(e.x, 1. - e.y)).a : 0.; alb = mix(uFlag * .6, vec3(.85, .82, .75), a); }
  // fieldstone laid in rough courses with pale mortar, sooted dark towards the chimney's mouth
  else if (m < 7.5) {
    vec2 sq = vec2((p.x + p.z) * 2.6 + floor(p.y * 3.4) * .5, p.y * 3.4), si = floor(sq), sf = fract(sq);
    float mortar = smoothstep(.0, .08, min(min(sf.x, 1. - sf.x) * .8, min(sf.y, 1. - sf.y)));
    alb = mix(vec3(.36, .33, .28), vec3(.24, .2, .17) * (.65 + .6 * hash12(si)) * (.8 + .3 * noise(p.xz * 9. + p.y * 7.)), mortar);
    alb *= mix(1., .35, smoothstep(.35, 1., (p.y - 4.) / 6.) * step(1.2, p.y));
  }
  else if (m < 8.5) alb = vec3(.32, .2, .1);
  else if (m < 9.5) alb = p.y - groundH(p.xz) > .45 ? vec3(.26, .2, .14) : vec3(.14, .1, .07);
  else if (m < 10.5) {
    // straw in bundles down the slope, each course shadowed under the one above
    float cs = fract(abs(lq.z) / .5);
    alb = vec3(.42, .33, .17) * (.6 + .55 * noise(vec2(lq.x * 9., (lq.y + abs(lq.z)) * 1.2))) * (.6 + .4 * smoothstep(.0, .35, cs)) * (.85 + .3 * noise(vec2(lq.x * 40., abs(lq.z) * 3.)));
  }
  else alb = vec3(.07, .06, .05);
  vec3 fl = FIRE + vec3(0., .8, 0.) - p;
  float fd = length(fl); vec3 fdir = fl / fd;
  float sh = t < 110. && dot(n, uSun) > 0. ? colonyShadow(p + n * .05, uSun, 45.) : 1.;
  // where walls meet the ground, roofs meet walls and posts stand close, the sky's light is shut out
  float ao = t < 120. ? .35 + .65 * sat((colonyMap(p + n * .3).x + colonyMap(p + n * .8).x * .5) / .7) : 1.;
  vec3 c = alb * (uSunCol * max(dot(n, uSun), 0.) * sh + mix(uHor, uZen, .6) * (.35 + .35 * n.y) * ao);
  // as night falls, a cool moonlight from high in the east keeps the shapes readable
  c += alb * vec3(.08, .1, .15) * uP.z * uP.z * (.45 + .55 * max(dot(n, normalize(vec3(.4, .8, .45))), 0.)) * ao;
  float fsh = fd < 15. && dot(n, fdir) > 0. ? colonyShadow(p + n * .05, fdir, fd - .8) : 1.;
  c += alb * fireLight(flick) * max(dot(n, fdir), 0.) / (1. + fd * fd) * fsh;
  // the flag glows when the sun is behind it; the thatch catches a rim of sunset
  if (m > 5.5 && m < 6.5) c += alb * uSunCol * pow(max(dot(rd, uSun), 0.), 3.) * .4 * (1. - uP.z * .85);
  if (m > 9.5 && m < 10.5) c += uSunCol * .06 * pow(1. - max(dot(n, -rd), 0.), 3.) * alb;
  return c + glow;
}
/** Smoke from the chimneys, leaning with the wind. */
vec3 chimneys(vec3 col, vec3 ro, vec3 rd, float tscene){
  for (int i = 0; i < 4; i++) {
    vec3 s = i == 0 ? vec3(-3.4, 8.3, 0.) : i == 1 ? vec3(3.4, 6.6, -6.7) : i == 2 ? vec3(3.4, 6.1, 7.2) : vec3(-12.1, 5.9, 9.6);
    for (int j = 0; j < 6; j++) {
      float hgt = float(j) * 2.6 + .8;
      vec3 c = s + vec3(hgt * hgt * .05 + hgt * .3, hgt, hgt * .15);
      float tt = dot(c - ro, rd);
      if (tt < 0. || tt > tscene) continue;
      vec3 q = ro + rd * tt;
      float r = .5 + hgt * .14, d = length(q - c) / r;
      float dens = exp(-d * d * 2.) * smoothstep(.25, .8, noise3(q * .7 + vec3(0., -uTime * 1.2, 0.))) * (1. - float(j) / 6.);
      col = mix(col, mix(uHor, uZen, .5) * .9, dens * .22);
    }
  }
  return col;
}
float tone2(float c){ return hash12(vec2(c, 5.7)); }
/** The forest round the clearing: rows of firs, each a jagged spire, nearer rows darker, farther ones in haze. */
vec3 treeLine(vec3 ro, vec3 rd, vec3 col, float tmax){
  for (int k = 0; k < 3; k++) {
    float R = 75. + float(k) * 45.;
    float b = dot(ro.xz, rd.xz), a = dot(rd.xz, rd.xz), c = dot(ro.xz, ro.xz) - R * R;
    float disc = b * b - a * c; if (disc < 0.) continue;
    float t = (-b + sqrt(disc)) / a;
    if (t > tmax || t < 0.) continue;
    vec3 p = ro + rd * t;
    float g = groundH(p.xz);
    if (g < .5) continue;
    float an = atan(p.z, p.x) * R, y = p.y - g;
    bool inside = false; float tier = 0., edge = 0., side = 0., tone = 0.;
    for (int j = 0; j < 3; j++) {
      float w = 5.5 + float(j) * 1.9, sh = float(j) * 2.3 + float(k) * 3.1;
      float cell = floor((an + sh) / w), f = fract((an + sh) / w);
      float th = 9. + pow(hash12(vec2(cell, float(k * 3 + j))), 1.5) * 16. + noise(vec2(an * .015, float(k))) * 7.;
      float cx = (hash12(vec2(cell, 7.)) - .5) * .3;
      float sx = f - .5 - cx, dx = abs(sx) * w, yr = y / th, tf = fract(y / (1.6 + th * .06));
      // a fir: narrowing upwards, its branches in tiers, their tips ragged
      // each bough droops to a ragged tip: the outline is cut by small notches between the branch ends
      float hw = (1. - yr) * w * (.46 + .12 * tone2(cell)) * (.72 + .28 * (1. - tf)) * (.85 + .3 * noise(vec2(y * 2.3, cell * 7.)));
      hw *= 1. - .16 * smoothstep(.3, 1., noise(vec2(y * 6.5 + cell * 3.1, sign(sx) * 5.))) - .08 * fract(y * 2.7 + cell * .37);
      if (!inside && yr < 1. && dx < hw + .15 * step(y, 2.)) { inside = true; tier = tf; edge = dx / max(hw, .01); side = sign(sx); tone = hash12(vec2(cell, 3.3)); }
    }
    if (inside) {
      // each tier lighter along its upper boughs and shadowed under them; the side towards the low sun catches its light
      // needles in clumps, the trunk showing dark low in the middle
      float clump = .65 + .7 * noise(vec2(an * 1.9, y * 2.6)) * noise(vec2(an * 4.3 + 9., y * 5.1));
      vec3 tc = vec3(.012, .02, .014) * (.55 + .9 * tier) * (.8 + .4 * tone) * clump * mix(.6, 1., smoothstep(.0, .35, edge)) + uHor * .015 * float(k);
      vec2 sd = normalize(uSun.xz + 1e-4), tg = normalize(vec2(-p.z, p.x));
      float lit = sat(side * dot(tg, sd) * -1.) * smoothstep(.55, 1., edge);
      tc += uSunCol * .012 * lit * (1. - float(k) * .3) * max(uSun.y + .05, 0.) * 8.;
      tc += vec3(.022, .028, .04) * uP.z * uP.z * (.4 + .6 * tier) * .3;
      return mix(tc, fogColor(rd), (1. - exp(-t * uFog * 2.2)) * (.35 + .25 * float(k)));
    }
  }
  return col;
}
vec3 stars(vec3 rd){
  vec3 q = rd * 300.; vec3 i = floor(q);
  float h = hash13(i);
  float s = step(.9965, h) * smoothstep(.5, .0, length(fract(q) - .5)) * (.5 + 2. * hash13(i + 3.));
  return vec3(.8, .85, 1.) * s * smoothstep(.02, .3, rd.y) * uP.z * (.7 + .3 * sin(uTime * 3. + h * 50.));
}
void main(){
  vec3 ro = uCamPos, rd = rayDir(); float px = 1.4 * uFov / uRes.y;
  float tc = colonyMarch(ro, rd, 400.);
  int which; vec3 lp;
  float ts = shipsHit(ro, rd, 900., 100, px, which, lp);
  float tw = seaMarch(ro + vec3(0., 3.2, 0.), rd, 2500., 8);
  vec3 col;
  float best = 1e5;
  if (tc > 0.) best = tc;
  if (ts > 0. && ts < best) best = ts;
  if (tw > 0. && tw < best) best = tw;
  if (best == tc && tc > 0.) {
    gDepth = tc; col = colonyShade(ro + rd * tc, rd, tc);
    col = mix(col, fogColor(rd), 1. - exp(-tc * uFog));
  } else if (best == ts && ts > 0.) {
    gDepth = which == 0 ? -ts : ts; col = shipColor(which, lp, rd, true);
    col = mix(col, fogColor(rd), 1. - exp(-ts * uFog));
  } else if (tw > 0. && best == tw) {
    vec3 p = ro + vec3(0., 3.2, 0.) + rd * tw; gDepth = tw;
    vec3 n = seaNormal(p.xz, max(.02, tw * .0012), 24);
    n = normalize(mix(n, vec3(0., 1., 0.), smoothstep(200., 1500., tw) * .6));
    vec3 nr = normalize(mix(seaNormal(p.xz, max(.12, tw * .004), 9), n, .25));
    vec3 r = reflect(rd, nr); r.y = abs(r.y);
    vec3 env = skyFull(p, r, 4) + stars(r) * .5;
    int w2; vec3 lp2;
    float tr = shipsHit(p - vec3(0., 3.2, 0.) + n * .2, r, 400., 50, px * 3., w2, lp2);
    if (tr > 0.) env = shipColor(w2, lp2, r, true);
    col = seaShade(p, n, rd, tw, env, .05);
    col = mix(col, fogColor(rd), 1. - exp(-tw * uFog));
  } else {
    col = skyFull(ro, rd, 7) + stars(rd);
  }
  // the forest stands behind the colony, in front of the sea and the sky
  if (!(tc > 0. && best == tc) && rd.y > -.05) col = treeLine(ro, rd, col, best);
  // the fire: its flames and the sparks going up
  vec3 fc = FIRE + vec3(0., .2, 0.);
  float tf = dot(fc - ro, rd);
  if (tf > 0. && tf < best + 1.) {
    vec3 q3 = ro + rd * tf - fc;
    vec2 q = vec2(dot(q3, uCam[0]), dot(q3, uCam[1]));
    float flick = noise(vec2(uTime * 6., 3.));
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      float ox = (fi - 1.5) * .22 + sin(uTime * (5. + fi) + fi * 2.) * .08;
      float y = (q.y + .1) / (1.5 + .5 * flick + .3 * sin(uTime * 7. + fi * 3.));
      float w = (.32 - abs(fi - 1.5) * .06) * pow(1. - sat(y), .8) * sat(y * 5. + .4);
      float n = noise(vec2(q.x * 4. + fi * 5., q.y * 3. - uTime * 7.));
      float dd = abs(q.x - ox - sin(y * 5. - uTime * 6. + fi) * .06 * y) / max(w, .001) - (n - .5) * .7;
      float e = sat(1. - dd) * step(0., y) * sat(1. - y);
      col += mix(vec3(1., .28, .04), vec3(1., .85, .5), sat(1. - y * 1.6) * sat(1. - dd)) * e * 6. * uP.w;
    }
    col += vec3(1., .45, .15) * exp(-length(q) * 1.6) * .35 * uP.w;
    for (int i = 0; i < 18; i++) {
      float fi = float(i), a = fract(uTime * (.25 + hash12(vec2(fi, 2.)) * .25) + hash12(vec2(fi, 5.)));
      vec3 sp = vec3((hash12(vec2(fi, 1.)) - .5) * 1.5 + sin(a * 6. + fi) * .6, a * 9., (hash12(vec2(fi, 3.)) - .5) * 1.5);
      float d = length(cross(rd, fc + sp - ro));
      col += vec3(1., .6, .2) * smoothstep(.05, 0., d) * (1. - a) * 3. * uP.w;
    }
  }
  col = chimneys(col, ro, rd, best);
  // fireflies over the grass as night falls
  vec2 uv = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  for (int i = 0; i < 24; i++) {
    float fi = float(i);
    vec2 c = vec2(hash12(vec2(fi, 11.)) * 2. - 1., -.45 + hash12(vec2(fi, 12.)) * .35) + vec2(sin(uTime * .5 + fi), cos(uTime * .7 + fi * 1.3)) * .03;
    float b = max(0., sin(uTime * 2. + fi * 4.)) * uP.z;
    col += vec3(.9, 1., .5) * smoothstep(.004, 0., length(uv - c)) * b * 2.5 + vec3(.6, .8, .3) * exp(-length(uv - c) * 160.) * b * .3;
  }
  fragColor = vec4(col, min(gDepth, 6e4));
}`;

/** A desk at night: a sheet of paper (uTex) on dark wood, lit by one flame; optionally a candle, an inkwell, and the sheet still rolled. */
export const DESK = (candle: boolean) => HEAD + `
uniform vec4 uRect;   // the sheet: x0, z0, x1, z1
uniform vec3 uLamp;   // the light
uniform vec4 uDesk;   // x light power, y focus distance, z aperture, w how far the sheet is unrolled (1 flat)
uniform vec4 uMote[26]; // the dust in the light, worked out each frame: x, y on the screen, its radius, its brightness
const vec3 LAMP_C = vec3(1., .58, .26);
const vec3 CANDLE = vec3(-.38, 0., -.01), INK = vec3(.36, 0., -.2);
float objD(vec3 p, out float m){
  m = 0.; float d = 1e3;
  ${candle ? `
  vec3 q = p - CANDLE;
  float dish = sdCylY(q - vec3(0., .006, 0.), .075, .006) - .003; if (dish < d) { d = dish; m = 1.; }
  float ring = length(vec2(length(q.xz) - .075, q.y - .012)) - .006; if (ring < d) { d = ring; m = 1.; }
  float body = sdCylY(q - vec3(0., .1, 0.), .024, .088) - .002; if (body < d) { d = body; m = 2.; }
  float drip = length(q - vec3(.02, .17, .012)) - .008; if (drip < d) { d = drip; m = 2.; }
  float wick = sdCap(q, vec3(0., .19, 0.), vec3(.002, .2, 0.), .0015); if (wick < d) { d = wick; m = 3.; }
  ` : ''}
  vec3 r = p - INK;
  float jar = sdCylY(r - vec3(0., .028, 0.), .042, .028) - .006; if (jar < d) { d = jar; m = 4.; }
  float neck = sdCylY(r - vec3(0., .062, 0.), .018, .01) - .003; if (neck < d) { d = neck; m = 4.; }
  float pen = sdCap(p, INK + vec3(.0, .06, .0), INK + vec3(.09, .24, .1), .003); if (pen < d) { d = pen; m = 3.; }
  return d;
}
/** Whether a ray (unit d) passes near the candle or the inkwell at all: most do not, and need not march. */
bool nearObj(vec3 o, vec3 d, float tmax){
  vec3 oc = INK + vec3(.04, .12, .05) - o;
  if (length(oc - d * clamp(dot(oc, d), 0., tmax)) < .19) return true;
  ${candle ? `oc = CANDLE + vec3(0., .1, 0.) - o; if (length(oc - d * clamp(dot(oc, d), 0., tmax)) < .13) return true;` : ''}
  return false;
}
float objMarch(vec3 ro, vec3 rd, float tmax){
  if (!nearObj(ro, rd, tmax)) return -1.;
  float t = 0.; float m;
  for (int i = 0; i < 90; i++) { float h = objD(ro + rd * t, m); if (h < .0004) return t; t += h; if (t > tmax) break; }
  return -1.;
}
vec3 objNormal(vec3 p){ vec2 e = vec2(.0005, 0.); float m; return normalize(vec3(objD(p + e.xyy, m) - objD(p - e.xyy, m), objD(p + e.yxy, m) - objD(p - e.yxy, m), objD(p + e.yyx, m) - objD(p - e.yyx, m))); }
float objShadow(vec3 p, vec3 l, float tmax){ if (!nearObj(p, l, tmax)) return 1.; float r = 1., t = .002, m; for (int i = 0; i < 40; i++) { float h = objD(p + l * t, m); r = min(r, 5. * h / t); t += clamp(h, .002, .03); if (r < .01 || t > tmax) break; } return sat(r); }
float flick(){ return uDesk.x * (1. + .08 * sin(uTime * 13.) + .06 * sin(uTime * 29. + 1.) + .1 * (noise(vec2(uTime * 7., 0.)) - .5)); }
vec3 lit(vec3 p, vec3 n, vec3 alb, vec3 rd, float spec, float rough){
  vec3 l = uLamp - p; float d2 = dot(l, l), d = sqrt(d2); l /= d;
  float sh = .25 + .75 * objShadow(p + n * .001, l, d - .02);
  float dif = max(dot(n, l), 0.);
  // the flame, and a faint cool moonlight from a window to the right, so that the far side of the desk still reads
  vec3 c = alb * (LAMP_C * flick() * dif * sh / (1. + d2 * 18.) + vec3(.012, .01, .012) + vec3(.03, .04, .06) * max(dot(n, vec3(.6, .72, .35)), 0.));
  float sp = pow(max(dot(reflect(rd, n), l), 0.), rough);
  c += LAMP_C * flick() * sp * spec * sh / (1. + d2 * 18.);
  return c;
}
vec3 wood(vec2 p, float blur){
  float w = p.y + fbm(p * vec2(1.2, 5.), 5) * .07;
  float g = sin(w * 210. + fbm(p * vec2(3., 30.), 4) * 4.) * .5 + .5;
  float board = smoothstep(.0, .004 + blur * .02, abs(fract(p.y / .19) - .5) * .19 - .0015);
  vec3 c = mix(vec3(.12, .055, .025), vec3(.25, .13, .06), mix(g, .5, sat(blur * 4.)) * (.6 + .4 * noise(p * vec2(4., 40.))));
  return c * (.25 + .75 * board);
}
void main(){
  vec3 ro = uCamPos, rd = rayDir();
  float tPlane = rd.y < 0. ? -ro.y / rd.y : 1e3;
  // the sheet still wound into a roll
  float tRoll = -1.; vec3 rollN = vec3(0.);
  float zr = mix(uRect.y, uRect.w, uDesk.w), rr = .022 * (1. - uDesk.w) + .004;
  if (uDesk.w < .999) {
    vec2 oc = vec2(ro.y - rr, ro.z - zr), d = rd.yz;
    float a = dot(d, d), b = 2. * dot(oc, d), c = dot(oc, oc) - rr * rr, disc = b * b - 4. * a * c;
    if (disc > 0.) { float t = (-b - sqrt(disc)) / (2. * a); vec3 p = ro + rd * t; if (t > 0. && p.x > uRect.x - .01 && p.x < uRect.z + .01) { tRoll = t; rollN = vec3(0., p.y - rr, p.z - zr) / rr; } }
  }
  float to = objMarch(ro, rd, min(tPlane, tRoll > 0. ? tRoll : 1e3) + .01);
  vec3 col;
  float focus = uDesk.y, ap = uDesk.z;
  if (to > 0. && (tRoll < 0. || to < tRoll)) {
    vec3 p = ro + rd * to, n = objNormal(p); float m; objD(p, m); gDepth = to;
    if (m < 1.5) col = lit(p, n, vec3(.55, .38, .16), rd, 1.2, 60.);
    // the wax glows with the light it carries down from the flame, most near the top
    else if (m < 2.5) { col = lit(p, n, vec3(.85, .8, .68), rd, .2, 20.); col += vec3(1., .6, .28) * flick() * (.05 + .45 * pow(sat((p.y - .02) / .17), 3.)); }
    else if (m < 3.5) col = lit(p, n, vec3(.05, .04, .03), rd, .3, 30.);
    else { col = lit(p, n, vec3(.02, .025, .03), rd, 2., 120.); col += vec3(.02, .03, .03) * pow(1. - max(dot(n, -rd), 0.), 3.); }
  } else if (tRoll > 0.) {
    vec3 p = ro + rd * tRoll; gDepth = tRoll;
    vec3 alb = vec3(.78, .64, .4) * (.85 + .15 * noise(p.xz * 300.));
    col = lit(p, rollN, alb, rd, .05, 10.);
  } else if (tPlane < 1e3) {
    vec3 p = ro + rd * tPlane; gDepth = tPlane;
    float blur = abs(tPlane - focus) * ap;
    vec2 uv = vec2((p.x - uRect.x) / (uRect.z - uRect.x), 1. - (p.z - uRect.y) / (uRect.w - uRect.y));
    // out of focus, a little softer: a bias on the level the GPU picks itself, so the sheet seen at a slant stays sharp along it
    float lod = log2(1. + blur * uRes.y * 1.4);
    vec4 tex = texture(uTex, clamp(uv, 0., 1.), lod);
    // where the sheet is seen closer than its own resolution, its ink lines would go soft: sharpen them in the texture's own
    // pixels (an unsharp mask), most where it is most enlarged and in focus
    vec2 tsz = vec2(textureSize(uTex, 0)), tx = 1. / tsz;
    float mag = 1. / max(length(fwidth(uv * tsz)), 1e-3);
    float k = sat((mag - .7) * 1.2) * sat(1. - blur * uRes.y * .25) * 1.4;
    if (k > 0.) {
      vec4 nb = (texture(uTex, uv + vec2(tx.x, 0.), lod) + texture(uTex, uv - vec2(tx.x, 0.), lod) + texture(uTex, uv + vec2(0., tx.y), lod) + texture(uTex, uv - vec2(0., tx.y), lod)) * .25;
      tex.rgb = clamp(tex.rgb + (tex.rgb - nb.rgb) * k, 0., 1.);
    }
    tex *= step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
    // the paper's grain, felt in the light
    float bump = fbm(p.xz * vec2(380., 300.), 3) * .0012 + fbm(p.xz * 18., 2) * .003;
    float bx = fbm((p.xz + vec2(.001, 0.)) * vec2(380., 300.), 3) * .0012 + fbm((p.xz + vec2(.001, 0.)) * 18., 2) * .003;
    float bz = fbm((p.xz + vec2(0., .001)) * vec2(380., 300.), 3) * .0012 + fbm((p.xz + vec2(0., .001)) * 18., 2) * .003;
    vec3 pn = normalize(vec3(bump - bx, .001, bump - bz));
    vec3 wd = wood(p.xz, blur);
    // the sheet's shadow on the wood
    vec2 lo = normalize(p.xz - uLamp.xz) * .006;
    vec2 su = vec2((p.x - lo.x - uRect.x) / (uRect.z - uRect.x), 1. - (p.z - lo.y - uRect.y) / (uRect.w - uRect.y));
    float shadowA = (su.x > 0. && su.x < 1. && su.y > 0. && su.y < 1.) ? textureLod(uTex, su, lod + 3.).a : 0.;
    wd *= 1. - shadowA * .6;
    vec3 wc = lit(p, vec3(0., 1., 0.), wd, rd, .35 * (1. - sat(blur * 3.)), 70.);
    vec3 pc = lit(p + vec3(0., .0005, 0.), pn, tex.rgb * tex.rgb, rd, .04, 8.);
    // light through the paper's edges
    pc += tex.rgb * tex.rgb * LAMP_C * .02 * flick();
    col = mix(wc, pc, tex.a);
  } else col = vec3(0.);
  ${candle ? `
  // the flame, upright in its own glow
  vec3 fc = CANDLE + vec3(0., .215, 0.);
  float tf = dot(fc - ro, rd);
  if (tf > 0.) {
    vec3 q = ro + rd * tf - fc;
    float x = dot(q, uCam[0]), y = dot(q, uCam[1]);
    float sw = sin(uTime * 3.1) * .002 + sin(uTime * 7.3) * .001;
    x -= sw * (y + .012) / .03;
    float h = .028 * (1. + .06 * sin(uTime * 15.)), yy = (y + .008) / h;
    float w = .0065 * sqrt(max(0., 1. - yy)) * sat(yy * 3. + .6) * (1. + .3 * (1. - yy));
    float d = abs(x) / max(w, 1e-4);
    float e = sat(1. - d) * step(-.3, yy) * step(yy, 1.);
    vec3 fcol = mix(vec3(1., .45, .1), vec3(1., .92, .7), sat(1. - d * 1.3) * sat(1. - yy * .7));
    fcol = mix(vec3(.2, .35, 1.) * .6, fcol, smoothstep(-.1, .25, yy));
    col += fcol * e * 40. * flick();
    col += LAMP_C * exp(-length(vec2(x, y - .006)) * 120.) * 1.2 * flick();
  }` : ''}
  // dust in the light, out of focus
  vec2 uv = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  float fl = flick();
  for (int i = 0; i < 26; i++) {
    vec4 m = uMote[i];
    if (m.w > 0.) col += LAMP_C * smoothstep(m.z, m.z * .75, length(uv - m.xy)) * m.w * fl;
  }
  fragColor = vec4(col, min(gDepth, 6e4));
}`;
