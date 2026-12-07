/**
 * The cards. Three sizes: 59 × 92 mm (euro poker, nine to an A4 sheet) for agents, war cards, events, ruins, wrecks, tribes and the
 * King's tactics; 44 × 68 mm (euro mini) for the Founding Fathers; 36 × 30 mm tiles for the buildings (six fill a colony board).
 * One layout for all: the picture fills the card; the name on a tab over a cream panel that holds the effect and is only as tall as
 * its text; under it the badges (the badge theme places them): what the card needs or where it belongs (education, terrain, its
 * deck), and its price or, for a nation's agent, the nation's emblem. Only the agents with a price go to the pier deck.
 */
import type { GameDef } from "../packages/data/src/index.ts";
import type { Component, Piece } from "./layout.ts";
import { warLine } from "../packages/data/src/cardtext.ts";
import { type Art, art, cap, CT, esc, icons, img, L, type Lang, name, R, region, S, T, type Body, type Option } from "./model.ts";

export const CARD = { w: 59, h: 92, radius: 3 };
export const MINI = { w: 44, h: 68, radius: 2.5 };
export const BUILDING = { w: 36, h: 30, radius: 1.5 };
export const STOCK = {
  en: "250–300 gsm matt card, or 160 gsm paper in sleeves with an old card behind",
  ru: "Матовый картон 250–300 г/м² или бумага 160 г/м² в протекторах с подложкой из старой карты"
};
export const COLOR = {
  agent: "#174a47",
  native: "#7a3b1f",
  war: "#7c2419",
  building: "#5b3a1e",
  improvement: "#3f2a16",
  event: "#24305a",
  ruin: "#6a4a2a",
  wreck: "#1c4a68",
  tribe: "#8a4b22",
  tactic: "#6b1a22"
};
/** The Founding Fathers are one deck in one colour: their category has no rule, so it is not printed. */
const FATHER = "#383b42"; // a dark slate grey: no nation has it
const EDU = ["eduNone", "eduBasic", "eduHigher"];
const ic = (k: string) => `<svg class="ic"><use href="#i-${k}"/></svg>`;
/** Top left: what the card needs or where it belongs. */
const need = (icon: string) => `<div class="medal tl ol"><div class="ol">${ic(icon)}</div></div>`;
/** Top right: what it costs. */
const price = (n: number, icon: string) => `<div class="medal tr price ol${icon === "gold" ? " coin" : ""}"><div class="ol"><b>${n}</b>${ic(icon)}</div></div>`;
/** In the price's place on a nation's agent: the nation's emblem, white. No price, so it never goes to the pier deck. */
const emblem = (nation: string) => `<div class="medal tr em"><img src="${encodeURI(`file://${art.emblem(nation)}`)}" alt=""></div>`;
/** The common card: the picture, the badges, and at the foot the name on a tab over a panel as tall as its text.
 * `full`: a picture drawn for the whole card (portraits), shown behind the panel too; otherwise the picture ends just under the panel's top. */
function card(o: { deck: string; pic: string; title: string; text: string; tl?: string; mid?: string; tr?: string; cls?: string; full?: boolean }) {
  const kind = (o.cls ?? "").split(" ")[0];
  return `<div class="card ${o.cls ?? ""}" data-kind="${kind}" style="--deck:${o.deck}"><div class="field"></div><div class="window${o.full ? " full" : ""}">${o.pic}</div><div class="panel"><div class="tab" data-fitw><span>${esc(o.title)}</span></div><div class="text" data-fit><div class="fit">${o.text}</div></div></div>${o.tl || o.mid || o.tr ? `<div class="badges">${o.tl ?? ""}${o.mid ?? ""}${o.tr ?? ""}</div>` : ""}</div>`;
}
/** Events, ruins, wrecks, tactics: the same card, the story read from the panel's top. No badges: the back tells the deck. */
/** An effect line ("action: effect"), its icons drawn. */
const eff = (html: string) => `<p class="eff">${icons(html)}</p>`;
const story = (o: { deck: string; pic: string; title: string; text: string }) => card({ ...o, cls: "story" });
/** Card text: escaped, with the rules' own <i> and <b> kept, and the emoji drawn as icons. */
const tx = (s: string) => icons(esc(s).replace(/&lt;(\/?)(i|b)&gt;/g, "<$1$2>"));
const p = (cls: string, html: string) => (html ? `<p class="${cls}">${tx(html)}</p>` : "");
/** How a card's text is drawn: its words, and an icon by name. The rulebook draws the same layout with its own icons. */
export interface Ink {
  tx: (s: string) => string;
  ic: (k: string) => string;
}
const INK: Ink = { tx, ic };
/** The story under a ruin or wreck: each roll it names ("1–2:") on the same die badge as the rolls above it, kept on one line with its outcome. */
const rollTale = (s: string, k: Ink) => (s ? `<p class="tale">${k.tx(s).replace(/(^|\s)(\d(?:–\d)?):\s(.*?)(?=\s\d(?:–\d)?:|$)/g, `$1<span class="nw"><i class="roll">${k.ic("die")}$2</i> $3</span>`)}</p>` : "");
/** A ruin's or wreck's story split by roll: the words before the first roll, each roll's own ("1–2" → "the mine was worked out"). */
function tales(s: string) {
  const parts = s.split(/(?:^|\s)(\d(?:–\d)?):\s/);
  const byRoll = new Map<string, string>();
  for (let i = 1; i < parts.length; i += 2) byRoll.set(parts[i]!, parts[i + 1]!.trim().replace(/\.$/, ""));
  return { lead: parts[0]!.trim(), byRoll };
}
/** A ruin or wreck: each roll says what happened, then its effect; the words before the rolls lead them; a card of one outcome is
 * drawn as one option, its story before its effect. A story that fits none of these stays at the foot. */
export function poiBody(b: Body, story: string, k: Ink = INK) {
  const { lead, byRoll } = tales(story);
  const rolled = b.options.find(o => o.rolls.length);
  let left = story;
  if (rolled && byRoll.size) {
    rolled.says = byRoll;
    if (lead) rolled.lead = lead;
    left = "";
  }
  if (!b.options.length && b.steps.length) {
    b.options.push({ title: "", text: b.steps.join(" ").replace(/\.$/, ""), rolls: [], lead: left || undefined });
    b.steps = [];
    left = "";
  }
  return `${body(b, undefined, k)}${rollTale(left, k)}`;
}
/** What a roll's story says, before its effect. */
const said = (o: Option, roll: string, k: Ink) => {
  const t = o.says?.get(roll.replace("-", "–"));
  return t ? `<em class="say">${k.tx(cap(t))}${/[!?]$/.test(t) ? "" : ":"}</em> ` : "";
};
/** An event: its story leads the effect it tells of, the last line before the natives stir. */
export function eventBody(b: Body, story: string, k: Ink = INK) {
  let at = b.steps.length - 1;
  while (at > 0 && /:\s*🛖\s*\d+\.?$/.test(b.steps[at]!)) at--;
  return story && at >= 0 ? body(b, [at, story], k) : `${body(b, undefined, k)}${story ? `<p class="tale">${k.tx(story)}</p>` : ""}`;
}
const body = (b: Body, lead: [number, string] | undefined, { tx, ic }: Ink) =>
  `${b.steps.length ? `<div class="steps">${b.steps.map((s, i) => `<p>${lead?.[0] === i ? `<em class="say">${tx(lead[1])}</em> ` : ""}${tx(s)}</p>`).join("")}</div>` : ""}${
    b.options.length
      ? `<div class="opts">${b.options
          .map(
            o =>
              `<div class="opt">${o.title ? `<b>${tx(cap(o.title))}</b>` : ""}${o.cost ? ` <span class="cost">(${tx(o.cost)})</span>` : ""}${o.lead && !o.rolls.length ? `<em class="say">${tx(o.lead)}</em> ` : ""}${o.text ? `${o.title ? ": " : ""}${tx(o.text)}` : ""}${o.lead && o.rolls.length ? `<em class="lead">${tx(o.lead)}</em>` : ""}${
                o.rolls.length
                  ? `<span class="rolls">${o.rolls
                      .map(r => {
                        const m = /^(\d+(?:[–-]\d+)?)\s*:?\s*(.*)$/.exec(r);
                        return m ? `<span><i>${ic("die")}${m[1]!.replace("-", "–")}</i><span>${said(o, m[1]!, { tx, ic })}${tx(m[2]!)}</span></span>` : `<span><i>${ic("die")}</i><span>${tx((r))}</span></span>`;
                      })
                      .join("")}</span>`
                  : ""
              }</div>`
          )
          .join("")}</div>`
      : ""
  }`;

/* ---- backs ---- */
const GAME = { en: "Colonization<small>The New World</small>", ru: "Колонизация<small>Новый Свет</small>" };
/** A compass drawn in fine lines behind the backs' disc: rings, 32 rays, a star of eight points. */
const COMPASS = (() => {
  const r = 100,
    f = (v: number) => +v.toFixed(2),
    rays = Array.from({ length: 32 }, (_, i) => {
      const a = (i / 32) * Math.PI * 2,
        r0 = i % 4 ? 62 : 30;
      return `M${f(Math.sin(a) * r0)} ${f(-Math.cos(a) * r0)}L${f(Math.sin(a) * r)} ${f(-Math.cos(a) * r)}`;
    }).join(""),
    star = Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2,
        len = i % 2 ? 34 : i % 4 ? 60 : 88;
      return `${i ? "L" : "M"}${f(Math.sin(a) * len)} ${f(-Math.cos(a) * len)}L${f(Math.sin(a + Math.PI / 16) * 18)} ${f(-Math.cos(a + Math.PI / 16) * 18)}`;
    }).join("") + "Z";
  return `<svg class="lines" viewBox="-100 -100 200 200" style="width:56mm;height:56mm"><g fill="none" stroke="#f8f2e4" stroke-opacity=".3" stroke-width=".7"><circle r="99"/><circle r="94"/><circle r="62" stroke-dasharray="2 2"/>${`<path d="${rays}"/>`}</g><path d="${star}" fill="#f8f2e4" fill-opacity=".14" stroke="#f8f2e4" stroke-opacity=".45" stroke-width=".7" stroke-linejoin="round"/></svg>`;
})();
/** A back: the deck's colour with the compass, the game's name and the deck's sign; or, given one, the deck's own picture. */
function back(o: { deck: string; title: string; l: Lang; icon: string; cls?: string; pic?: Art }) {
  const face = o.pic ? `<div class="pic">${img(o.pic)}</div><div class="keyline"></div>` : `<div class="keyline"></div>${COMPASS}<div class="title">${GAME[o.l]}</div><div class="disc">${ic(o.icon)}</div>`;
  return `<div class="card back ${o.cls ?? ""}" data-kind="back" style="--deck:${o.deck}"><div class="field"></div>${face}<div class="tab" data-fitw><span>${esc(o.title)}</span></div></div>`;
}

/* ---- agents ---- */
/** An agent's 🗡️ in the final war, as the engine counts it (warStrength): its best combat bonus, by land or by sea, leaving out
 * bonuses that hold only against natives or on one terrain (those stay in the effect text). */
const warPower = (a: GameDef["agents"][string]) => {
  const by = { infantry: 0, ship: 0 };
  for (const m of a.mods) if (m.mod === "combat" && m.vs !== "native" && !m.terrain) by[m.token] += m.add;
  return Math.max(by.infantry, by.ship);
};
/** War power on one terrain, where a bonus holds only there (the Highlander in the mountains): the war is fought at the colony's cell. */
const terrainPower = (a: GameDef["agents"][string]) => {
  const base = warPower(a), by = new Map<string, number>();
  for (const m of a.mods) if (m.mod === "combat" && m.terrain && m.vs !== "native") by.set(m.terrain, (by.get(m.terrain) ?? base) + m.add);
  return [...by].map(([terrain, n]) => ({ terrain, n }));
};
/** In the middle of the foot: one sword for each point of power in the final war, then "/" and the power on a terrain where it differs
 * (🗡 / 🗡🗡🗡 ⛰); a bonus per card (the Captain) prints 🗡 × 🂠. */
const swords = (n: number, perCard = false, terrain: { terrain: string; n: number }[] = []) =>
  perCard
    ? `<div class="swords">${ic("power")}<span class="x">×</span>${ic("card")}</div>`
    : n || terrain.length
      ? `<div class="swords">${ic("power").repeat(n)}${terrain.map(t => `<span class="x">/</span>${ic("power").repeat(t.n)}${ic(t.terrain)}`).join("")}</div>`
      : "";
const perCard = (a: GameDef["agents"][string]) => a.mods.some(m => m.mod === "combat" && m.perCard);
const agentFront = (a: GameDef["agents"][string], l: Lang) => {
  const nation = a.nation ? R.nations[a.nation]! : null,
    deck = nation ? nation.color : a.kind === "native" ? COLOR.native : COLOR.agent;
  const text = CT.agent(a, l).map(eff).join("");
  const tr = nation ? emblem(nation.id) : a.price != null ? price(a.price, "gold") : "";
  return card({ deck, pic: img(art.agent(a.id)), title: name(a, l), text, tl: need(EDU[a.edu]!), mid: swords(warPower(a), perCard(a), terrainPower(a)), tr, cls: "agent", full: true });
};
const agentBack = (l: Lang) => back({ deck: COLOR.agent, title: L(l, "Agents", "Агенты"), l, icon: "pawn", pic: art.back("agent") });

/** War cards (DD-123): Braves, Militia, Mercenaries, with the agents' back. No price badge, so they stay out of the pier deck; the
 * effect line gives their strength and what taking one costs ("War: 1 🗡 for 5 🟡"; the militia's 🃏 is the agent swapped for it). */
function warCards(l: Lang): Piece[] {
  const w = S.war;
  const list = [
    { id: "brave", n: L(l, "Brave", "Воин"), power: w.allyCubes, copies: S.natives.maxSettlements, cost: [], deck: COLOR.native },
    { id: "militia", n: L(l, "Militia", "Ополчение"), power: 1, copies: w.militiaCards, cost: [[1, "bells"], [1, "cards"]], deck: "#2b4a6b" },
    { id: "mercenary", n: L(l, "Mercenary", "Наёмник"), power: 1, copies: w.mercenaryCards, cost: [[w.mercenaryGold, "gold"]], deck: COLOR.war }
  ] as const;
  return list.map(c => ({
    id: `war-${c.id}`,
    copies: c.copies,
    front: card({
      deck: c.deck,
      pic: img(art.war(c.id)),
      full: true,
      title: c.n,
      mid: swords(c.power),
      text: eff(warLine(c.power, c.cost, l)),
      cls: "agent"
    }),
    back: agentBack(l)
  }));
}

export function agents(l: Lang): Component {
  const all = Object.values(R.agents).sort((a, b) => ["common", "nation", "native"].indexOf(a.kind) - ["common", "nation", "native"].indexOf(b.kind) || (a.price ?? 0) - (b.price ?? 0));
  return {
    id: "07-agents",
    title: { en: "Agents", ru: "Агенты" },
    ...CARD,
    stock: STOCK,
    pieces: [...all.map(a => ({ id: `agent-${a.id}`, copies: a.copies, front: agentFront(a, l), back: agentBack(l) })), ...warCards(l)]
  };
}

/* ---- buildings: 36 × 30 mm tiles, face up in the piles of the Europe board and the six places of a colony board; no back ---- */
export function buildings(l: Lang): Component {
  const list = Object.values(R.buildings).sort((a, b) => Number(a.improvement) - Number(b.improvement) || a.timber - b.timber);
  const front = (b: GameDef["buildings"][string]) => {
    // an improvement names the building it needs, in the foot between its education and its price
    const req = b.requires ? `<div class="req">${esc(name(R.buildings[b.requires]!, l))}</div>` : "";
    return card({
      deck: b.improvement ? COLOR.improvement : COLOR.building,
      pic: img(art.building(b.id)),
      full: true,
      title: name(b, l),
      tl: b.work ? need(EDU[b.edu]!) : "",
      tr: price(b.timber, "timber"),
      mid: req,
      text: CT.building(b, l)
        .map(t => `<p class="line" data-fitw><span>${icons(t)}</span></p>`)
        .join(""),
      cls: `building tile${b.improvement ? " improvement" : ""}`
    });
  };
  return {
    id: "08-buildings",
    title: { en: "Buildings", ru: "Постройки" },
    ...BUILDING,
    stock: { en: "300 gsm matt card, or paper glued on card", ru: "Матовый картон 300 г/м² или бумага, наклеенная на картон" },
    pieces: list.map(b => ({ id: `building-${b.id}`, copies: b.copies, front: front(b) }))
  };
}

/* ---- Founding Fathers: euro mini, laid face up under the colony board ---- */
export function fathers(l: Lang): Component {
  const list = Object.values(R.fathers).sort((a, b) => a.bells - b.bells || name(a, l).localeCompare(name(b, l), l));
  const front = (f: GameDef["fathers"][string]) => {
    return card({
      deck: FATHER,
      pic: img(art.father(f.id)),
      title: name(f, l),
      tr: price(f.bells, "bells"),
      text: `${p("flav", T.flavor("father", f, l))}${p("eff", T.father(f, l))}`,
      cls: "father mini"
    });
  };
  return {
    id: "09-founding-fathers",
    title: { en: "Founding Fathers", ru: "Отцы-основатели" },
    ...MINI,
    stock: STOCK,
    pieces: list.map(f => ({ id: `father-${f.id}`, front: front(f), back: back({ deck: FATHER, title: L(l, "Founding Fathers", "Отцы-основатели"), l, icon: "fathers", pic: art.back("father"), cls: "mini" }) }))
  };
}

/* ---- events, ruins, wrecks ---- */
export function events(l: Lang): Component {
  return {
    id: "10-events",
    title: { en: "Events", ru: "События" },
    ...CARD,
    stock: STOCK,
    pieces: Object.values(R.events).map(e => ({
      id: `event-${e.id}`,
      front: story({ deck: COLOR.event, pic: img(art.scene("event", e.id)), title: name(e, l), text: `${p("flav", T.flavor("event", e, l))}${eventBody(T.event(e, l), T.story("event", e, l))}` }),
      back: back({ deck: COLOR.event, title: L(l, "Events", "События"), l, icon: "almanac", pic: art.back("event") })
    }))
  };
}
export function pois(kind: "ruin" | "wreck", l: Lang): Component {
  const set = kind === "ruin" ? R.ruins : R.wrecks;
  return {
    id: kind === "ruin" ? "11-ruins" : "12-wrecks",
    title: kind === "ruin" ? { en: "Ruins", ru: "Руины" } : { en: "Wrecks", ru: "Кораблекрушения" },
    ...CARD,
    stock: STOCK,
    pieces: Object.values(set).map(c => ({
      id: `${kind}-${c.id}`,
      front: story({ deck: COLOR[kind], pic: img(art.scene(kind, c.id)), title: name(c, l), text: `${p("flav", T.flavor(kind, c, l))}${poiBody(T.poi(kind, c, l), T.story(kind, c, l))}` }),
      back: back({ deck: COLOR[kind], title: kind === "ruin" ? L(l, "Ruins", "Руины") : L(l, "Wrecks", "Кораблекрушения"), l, icon: kind, pic: art.back(kind) })
    }))
  };
}

/* ---- tribes: the starting values only (population, hostility, loot); the game tracks them with cubes on the map ---- */
export function tribes(l: Lang): Component {
  const front = (t: GameDef["tribes"][string]) => {
    const loot = t.loot as { gold?: number; res?: string; amount?: number };
    const stat = (n: number, icon: string) => `<span class="stat"><b>${n}</b>${ic(icon)}</span>`;
    // first, this tribe's own village at its starting size, drawn as on its sites on the map tiles, so the card is easy to find
    const village = `<span class="stat village"><svg viewBox="0 0 64 64" data-centre data-art="ART.village('${t.id}', ${t.population})"></svg></span>`;
    return card({
      deck: COLOR.tribe,
      pic: img(art.tribe(t.id)),
      full: true,
      title: name(t, l),
      text: `<p class="kicker">${esc(region(t.id, l))}</p><div class="stats">${village}${stat(t.population, "population")}${stat(t.hostility, "hostility")}${loot.gold ? stat(loot.gold, "gold") : stat(loot.amount!, loot.res!)}</div>`,
      cls: "tribe"
    });
  };
  return {
    id: "13-tribes",
    title: { en: "Tribes", ru: "Племена" },
    ...CARD,
    stock: STOCK,
    pieces: Object.values(R.tribes).map(t => ({
      id: `tribe-${t.id}`,
      copies: t.copies,
      front: front(t),
      back: back({ deck: COLOR.tribe, title: L(l, "Tribes", "Племена"), l, icon: "natives", pic: art.back("tribe") })
    }))
  };
}

/* ---- the King's tactics ---- */
export function tactics(l: Lang): Component {
  return {
    id: "14-king-tactics",
    title: { en: "King's tactics", ru: "Тактика короля" },
    ...CARD,
    stock: STOCK,
    pieces: Object.values(R.tactics).map(t => ({
      id: `tactic-${t.id}`,
      front: story({ deck: COLOR.tactic, pic: img(art.tactic(t.id)), title: name(t, l), text: p(T.tactic(t, l).length < 70 ? "big" : "talent", T.tactic(t, l)) }),
      back: back({ deck: COLOR.tactic, title: L(l, "King’s tactics", "Тактики Короля"), l, icon: "king", pic: art.back("tactic") })
    }))
  };
}
