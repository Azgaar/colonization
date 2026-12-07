/**
 * What every card says: the one source of the cards' texts for the web game, the printed components and the rulebook.
 * - Agents, war cards and buildings: lines written from their rules, "action: effect", the action named as the rulebook names it.
 *   An agent's talent comes in three lengths: short (signs only, for the web game's hand, pier and lists), the card's lines
 *   (printed cards, the Almanac and the rulebook) and in full (the card's lines with its ruling, rulebook/rulings.json).
 * - Founding Fathers, events, ruins, wrecks and tactics: the Russian printed in the rules (texts.json), the English from the game's
 *   locale (Fathers) or written from the card's effect (describe.ts).
 * - Story lines, the flavour above the effects and the story below them (what happens as they play): the Russian in the rules,
 *   the English from the locale (`flavor.<kind>.<id>`, `story.<kind>.<id>`).
 * Icons are written as {id} tokens or emoji, and <b>/<i> marks; each page draws them its own way.
 */
import printed from '../generated/texts.json' with { type: 'json' };
import { describe } from './describe.ts';
import type { GameDef } from './types.ts';

type Lang = "en" | "ru";
const L = (l: Lang, e: string, r: string) => (l === "ru" ? r : e);

/** Each action as the rulebook names it (its headings), and the other words a card's line starts with. */
export const ACTION = {
  move: ["Move", "Движение"],
  explore: ["Explore", "Исследование"],
  found: ["Found a colony", "Основание колонии"],
  produce: ["Produce", "Производство"],
  produceOnly: ["Produce and supply only", "Только производство и снабжение"],
  build: ["Build", "Строительство"],
  supply: ["Supply", "Снабжение"],
  retrain: ["Retrain", "Переобучение"],
  trade: ["Trade", "Торговля"],
  smuggle: ["Smuggling", "Контрабанда"],
  hire: ["Hire", "Наём"],
  propaganda: ["Propaganda", "Пропаганда"],
  repair: ["Repair", "Ремонт"],
  recruit: ["Recruit", "Вербовка"],
  attack: ["Attack", "Атака"],
  combat: ["Combat", "Бой"],
  settlement: ["Settlement", "Поселение"],
  war: ["War", "Война"],
  storage: ["Storage", "Хранение"],
  defence: ["Defence", "Защита"],
  damage: ["Damage", "Урон"]
} as const satisfies Record<string, readonly [string, string]>;
export const act = (k: keyof typeof ACTION, l: Lang) => ACTION[k][l === "ru" ? 1 : 0];
const line = (k: keyof typeof ACTION, l: Lang, effect = "") => `<b>${act(k, l)}${effect ? ":" : ""}</b>${effect ? ` ${effect}` : ""}`;
const signed = (v: number) => (v < 0 ? `−${-v}` : `+${v}`);

type Mod = GameDef["agents"][string]["mods"][number];
/** An agent's talent, a line for each action, written from its rules (its mods). Null when a mod has no such line yet: the card
 * then shows the rules' text. */
export function agentLines(mods: Mod[], l: Lang): string[] | null {
  const lines = new Map<keyof typeof ACTION, string[]>();
  const put = (k: keyof typeof ACTION, part?: string) => lines.set(k, [...(lines.get(k) ?? []), ...(part ? [part] : [])]);
  const TOKEN = { infantry: "pawn", ship: "ship" } as const;
  const where = (m: { vs?: "native"; terrain?: string }) => (m.vs ? `${L(l, "vs", "против")} {natives}` : `${L(l, "in", "в")} {${m.terrain}}`);
  // combat: the plain bonuses, tokens with the same bonus together ("♟ and ⛵ +3 🗡"); a bonus that needs a foe or a terrain follows its
  // token's plain bonus as the total there ("♟ +2 🗡 (+4 vs 🛖)")
  const combat = mods.filter((m): m is Extract<Mod, { mod: "combat" }> => m.mod === "combat");
  const plain = combat.filter(m => !m.vs && !m.terrain && !m.perCard);
  const byAdd = new Map<number, string[]>();
  for (const m of plain) byAdd.set(m.add, [...(byAdd.get(m.add) ?? []), `{${TOKEN[m.token]}}`]);
  const fights = [...byAdd].map(([add, toks]) => ({ add, text: `${toks.join(` ${L(l, "and", "и")} `)} ${signed(add)} {power}` }));
  for (const m of combat.filter(m => m.vs || m.terrain)) {
    const base = plain.find(p => p.token === m.token)?.add,
      f = fights.find(f => f.add === base);
    if (base != null && f) f.text += ` (${signed(base + m.add)} ${where(m)})`;
    else fights.push({ add: m.add, text: `{${TOKEN[m.token]}} ${signed(m.add)} {power} ${where(m)}` });
  }
  const per = combat.filter(m => m.perCard);
  if (per.length) fights.push({ add: per[0].add, text: `${per.map(m => `{${TOKEN[m.token]}}`).join(` ${L(l, "and", "и")} `)} ${signed(per[0].add)} {power} ${L(l, "per card in the battle", "за каждую карту в бою")}` });
  for (const m of mods) {
    switch (m.mod) {
      case "production":
        // no icons: any resource it produces
        put("produce", `${[signed(m.add), ...(m.icons?.length ? m.icons : ["anyResource"]).map(k => `{${k}}`)].join(" ")}${m.terrain ? ` ${where(m)}` : ""}`);
        break;
      case "onlyProduce":
        break; // its line goes last, after the talent
      case "move":
        put("move", `${signed(m.add)} {move}`);
        break;
      case "ignoreSkull":
        put("move", `${L(l, "ignores", "игнорирует")} {danger}`);
        break;
      case "combat":
        if (!lines.has("combat")) for (const f of fights) put("combat", f.text);
        break;
      case "bombard":
        put("combat", L(l, "bombards", "обстреливает"));
        break;
      case "cost":
        if (m.of === "preach") return null;
        // hiring: the discount counts for each agent bought
        put(m.of === "build" ? "build" : "hire", m.of === "build" ? `${signed(m.add)} {timber}` : `${signed(m.add)} {gold} ${L(l, "per", "за")} {cards}`);
        break;
      case "sellPrice":
        put("trade", `${signed(m.add)} {gold} ${L(l, "per", "за")} {anyResource}`);
        break;
      case "smuggle":
        put("smuggle", `${L(l, "sell 1", "продать 1")} {anyResource}, ${L(l, "price", "цена")} ${signed(m.add)} {gold}`);
        break;
      default:
        return null;
    }
  }
  if (mods.some(m => m.mod === "onlyProduce")) put("produceOnly");
  return [...lines].map(([k, parts]) => line(k, l, parts.join(", ")));
}

/** An agent's talent in signs, short enough for a card in the hand ("+2 🌿 in 🌲", "+2 🗡 (+4 🛖)"): the same rules as
 * agentLines, without the action's name. Null when a mod has no short form yet: the card's lines stand in. */
export function agentShort(mods: Mod[], l: Lang): string[] | null {
  const out: string[] = [];
  const only = mods.some(m => m.mod === "onlyProduce") ? ` ${L(l, "only", "только")}` : "";
  // combat first: the tokens with the same bonus together, the infantry's pawn left out; a bonus with a foe or a terrain follows
  // its token's plain bonus as the total there
  const combat = mods.filter((m): m is Extract<Mod, { mod: "combat" }> => m.mod === "combat");
  const plain = combat.filter(m => !m.vs && !m.terrain && !m.perCard);
  const byAdd = new Map<number, string[]>();
  for (const m of plain) byAdd.set(m.add, [...(byAdd.get(m.add) ?? []), m.token]);
  const fights = [...byAdd].map(([add, toks]) => ({ add, text: `${signed(add)} {power}${toks.length === 1 && toks[0] === "infantry" ? "" : ` ${toks.map(k => (k === "ship" ? "{ship}" : "{pawn}")).join(` ${L(l, "and", "и")} `)}`}` }));
  for (const m of combat.filter(m => m.vs || m.terrain)) {
    const where = m.vs ? "{natives}" : `{${m.terrain}}`,
      base = plain.find(p => p.token === m.token)?.add,
      f = fights.find(f => f.add === base);
    if (base != null && f) f.text += ` (${signed(base + m.add)} ${where})`;
    else fights.push({ add: m.add, text: `${signed(m.add)} {power} ${where}` });
  }
  const per = combat.filter(m => m.perCard);
  // a bonus per card: 🗡 × 🂠 ("2 🗡 × 🂠" when it is more than 1)
  if (per.length) fights.push({ add: per[0].add, text: `${per[0].add === 1 ? "" : `${per[0].add}\u00a0`}{power}\u00a0×\u00a0{card}` }); // one line on the card
  out.push(...fights.map(f => f.text));
  for (const m of mods) {
    switch (m.mod) {
      case "production":
        out.push(`${signed(m.add)} ${(m.icons?.length ? m.icons : ["anyResource"]).map(k => `{${k}}`).join(" ")}${m.terrain ? ` ${L(l, "in", "в")} {${m.terrain}}` : ""}${only}`);
        break;
      case "onlyProduce":
        if (!mods.some(x => x.mod === "production")) out.push(`{anyResource}${only}`);
        break;
      case "move":
        out.push(`${signed(m.add)} {move}`);
        break;
      case "ignoreSkull":
        out.push(`${L(l, "no", "без")} {danger}`);
        break;
      case "combat":
        break;
      case "bombard":
        out.push(L(l, "bombards", "обстрел"));
        break;
      case "cost":
        if (m.of === "preach") return null;
        out.push(`${signed(m.add)} {${m.of === "build" ? "timber" : "gold"}}`);
        break;
      case "sellPrice":
        out.push(`${signed(m.add)} {gold}/{anyResource}`);
        break;
      case "smuggle":
        out.push(`${L(l, "sells", "продаёт")} 1 {anyResource} ${signed(m.add)} {gold}`);
        break;
      default:
        return null;
    }
  }
  return out;
}

/** A war card's line: its strength and what taking one costs ("War: 1 🗡 for 5 🟡"; the militia's 🃏 is the agent swapped for it);
 * a bonus per card reads "War: 🗡 × 🂠". */
export const warLine = (power: number, cost: readonly (readonly [number, string])[], l: Lang, perCard = false) =>
  line("war", l, `${perCard ? "{power}\u00a0×\u00a0{card}" : `${power} {power}`}${cost.length ? ` ${L(l, "for", "за")} ${cost.map(([n, k]) => `${n} {${k}}`).join(" + ")}` : ""}`);

/** What a building does, written from its rules: a line for each clause, short enough for a 36 mm tile. */
export function buildingLines(b: GameDef["buildings"][string], S: GameDef["settings"], l: Lang): string[] {
  const w = b.work;
  if (b.storage) return [line("storage", l, `+${b.storage} {anyResource}`)];
  if (b.defence) {
    const raid = b.id === S.raid.stoppedBy ? L(l, "stops raids", "защищает от набегов") : b.id === S.raid.keptBy ? `${L(l, "raids take no", "набег не разрушает")} {building}` : "";
    return [line("defence", l, `+${b.defence} {power}`), ...(raid ? [raid] : [])];
  }
  switch (w?.kind) {
    case "ocean": // an ocean cell yields 1 🐟 (rules/terrain.json); the docks add to it. Only the ocean gives 🐟, so no 🌊.
      return [line("produce", l, `${1 + w.add} {food}`)];
    case "produce": // an arrow only where something is turned into something else
      return [line("produce", l, `${w.consumes ? `${w.consumes.amount} {${w.consumes.res}} → ` : ""}${w.amount} {${w.icon}}`)];
    case "teach":
      // A school takes any agent: "any", not 👒, which would read as "only the uneducated".
      return [line("retrain", l, `${b.edu ? "{eduBasic}" : L(l, "any", "любой")} → {${w.maxEdu === 2 ? "eduHigher" : "eduBasic"}}`)];
    case "market": // prices are Europe's unless a card says otherwise
      return [line("trade", l, `${L(l, "any", "любые")} {anyResource}`)];
    case "repair":
      return [
        line("repair", l, `{ship} ${L(l, "fully", "полностью")}`),
        ...(S.damage.shipyardRepairs ? [line("damage", l, `{ship} ${L(l, "comes back here", "возвращается сюда")}`)] : [])
      ];
    case "sell":
      return [line("trade", l, `${w.amount} {anyResource} ${L(l, "at the market price", "по цене рынка")}`)];
    default:
      return [];
  }
}

const PRINTED = printed as Record<string, string>;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
type Card = { id: string };
/** Every card's text, from the rules `R` and the English locale `en` (packages/web/locales/en.json). */
export function cardText(R: GameDef, en: Record<string, string>) {
  const D = describe(R);
  const ru = (key: string) => PRINTED[key] ?? "";
  const text = {
    /** An agent's talent: its card lines, or, for a mod with no line yet, the rules' text. */
    agent: (a: GameDef["agents"][string], l: Lang): string[] =>
      !a.mods.length
        ? [L(l, "No talent", "Без особых умений")]
        : (agentLines(a.mods, l) ?? (l === "ru" ? ru(`agent.${a.base}`) : D.talent(a.mods)).split(/\s+\/\s+/).filter(Boolean).map(cap)),
    /** An agent's talent in signs, for the web game's hand, pier and lists (none for an agent without one); the card's lines where it has no short form. */
    agentShort: (a: GameDef["agents"][string], l: Lang): string[] => (!a.mods.length ? [] : (agentShort(a.mods, l) ?? text.agent(a, l))),
    /** What a building does: its card lines, or the rules' text where it has none. */
    building: (b: GameDef["buildings"][string], l: Lang): string[] => {
      const lines = buildingLines(b, R.settings, l);
      return lines.length ? lines : [l === "ru" ? ru(`building.${b.id}`) : D.work(b)].filter(Boolean);
    },
    father: (f: Card, l: Lang) => (l === "ru" ? ru(`father.${f.id}`) : (en[`father.${f.id}`] ?? "")),
    event: (e: GameDef["events"][string], l: Lang) => (l === "ru" ? ru(`event.${e.id}`) : D.event(e as never)),
    poi: (kind: "ruin" | "wreck", c: GameDef["ruins"][string], l: Lang) => (l === "ru" ? ru(`${kind}.${c.id}`) : D.poi(c as never, kind)),
    tactic: (t: GameDef["tactics"][string], l: Lang) => (l === "ru" ? ru(`tactic.${t.id}`) : D.tactic(t)),
    /** Where a tribe lives: the Russian printed in the rules, the English from the locale (`region.<id>`). */
    region: (t: Card, l: Lang) => (l === "ru" ? ru(`region.${t.id}`) : (en[`region.${t.id}`] ?? "")),
    /** A card's story line: the Russian printed in the rules, the English from the locale (`flavor.<kind>.<id>`). */
    flavor: (kind: string, c: Card & { flavor?: string }, l: Lang) => (!c.flavor ? "" : l === "ru" ? c.flavor : (en[`flavor.${kind}.${c.id}`] ?? "")),
    /** What happens in the story as the effects play, below them: the Russian in the rules, the English from the locale (`story.<kind>.<id>`). */
    story: (kind: string, c: Card & { story?: string }, l: Lang) => (!c.story ? "" : l === "ru" ? c.story : (en[`story.${kind}.${c.id}`] ?? ""))
  };
  return text;
}
