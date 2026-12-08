/**
 * The English of the cards whose text is not printed in the rules (events, ruins, wrecks, tactics, and agents or buildings with no
 * card line yet), written from each card's effect so that no number is typed by hand. Read through cardtext.ts, the one source of
 * every card's text. Symbols are written as emoji; each page draws them as the game's icons.
 */
import type { GameDef, Mod } from './types.ts';

type Any = Record<string, any>; // the effect nodes, read loosely: every kind is handled by name below
export const RES: Record<string, string> = { food: '🟦', timber: '🟫', crops: '🟩', goods: '🟧', silver: '⬜', gold: '🟡', bells: '🔔', crosses: '✝️' };
const ICON: Record<string, string> = { food: '🐟', timber: '🪵', crops: '🌿', goods: '📦', silver: '🪙', crosses: '✝️', bells: '🔔' };
const sign = (x: number) => (x > 0 ? `+${x}` : `−${-x}`);
const list = (xs: string[], and = 'and') => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${and} ${xs.at(-1)}`);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function describe(R: GameDef) {
  const S = R.settings;
  const agent = (base: string) => (Object.values(R.agents).find((a) => a.base === base)?.en ?? base).toLowerCase();
  const building = (id: string) => (R.buildings[id]?.en ?? id).toLowerCase();
  const terrain = (id: string) => ((R.terrain as Record<string, { en: string }>)[id]?.en ?? id).toLowerCase();
  const a = (w: string) => (/^[aeiou]/i.test(w) ? `an ${w}` : `a ${w}`);

  /** What an agent is good at. */
  function talent(mods: Mod[]): string {
    const out: string[] = [];
    for (const m of mods as (Mod & Any)[]) {
      const where = m.terrain ? ` in ${terrain(m.terrain)}` : m.island ? ` on an island of ${m.island} cells or fewer` : '';
      const icons = (m.icons as string[] | undefined)?.map((i) => ICON[i] ?? i).join(' ') ?? '';
      switch (m.mod) {
        case 'onlyProduce': out.push('May only produce or supply. Still counts 1 in battle'); break;
        case 'production': out.push(`${icons ? `${icons} ${sign(m.add)}` : `Produce ${sign(m.add)}`}${where}${m.enables ? ', even where the land gives nothing' : ''}`); break;
        case 'move': out.push(`${sign(m.add)} 💨`); break;
        case 'ignoreSkull': out.push('Ignores 💀 effects'); break;
        case 'cost': out.push(m.of === 'build' ? `Buildings cost ${sign(m.add)} 🟫` : `Hiring costs ${sign(m.add)} 🟡`); break;
        case 'sellPrice': out.push(`Trade: ${sign(m.add)} 🟡 for each resource sold`); break;
        case 'smuggle': out.push(`Smuggles: sells 1 resource from the warehouse at the market price ${sign(m.add)} 🟡, off the demand track`); break;
        case 'combat': out.push(`${m.token === 'ship' ? '⛵' : '♟️'} ${sign(m.add)} 🗡️${m.perCard ? ' for each card on its side in the battle, itself included' : ''}${m.vs === 'native' ? ' against natives' : ''}${where}`); break;
        case 'bombard': out.push('Bombards'); break;
        default: out.push(String(m.mod));
      }
    }
    return out.join('. ');
  }

  /** What a building does. */
  function work(b: GameDef['buildings'][string]): string {
    const w = b.work as Any | undefined;
    if (b.storage) return `Warehouse holds ${S.warehouse.base + b.storage} resources instead of ${S.warehouse.base}`;
    if (b.defence) return `${sign(b.defence)} 🗡️ to every colony’s defence${b.id === S.raid.stoppedBy ? '; stops native raids' : b.id === S.raid.keptBy ? '; native raids take no building' : ''}`;
    if (w?.kind === 'ocean') return `Work an ocean cell: ${sign(w.add)} 🐟`;
    if (w?.kind === 'produce') return `${w.consumes ? `${w.consumes.amount} ${RES[w.consumes.res]} → ` : '→ '}${w.amount} ${ICON[w.icon] ?? RES[w.icon] ?? w.icon}`;
    if (w?.kind === 'teach') return `Retrain the agent played here, ${b.edu ? 'one with 📖 or more' : 'any agent'}, into any ${w.maxEdu === 2 ? '🎓' : '📖'} profession`;
    if (w?.kind === 'market') return 'Sell any resources from the warehouse, as much as you like, at the Europe market price: no ship needed';
    if (w?.kind === 'sell') return w.amount > 1 ? `Sell up to ${w.amount} of one resource from the warehouse at the market price` : 'Sell 1 resource from the warehouse at the market price';
    if (w?.kind === 'repair') return `Repair the ship fully while it lies next to your colony${S.damage.shipyardRepairs ? '; a damaged ship may come back to your colony instead of Europe, fully repaired' : ''}${S.damage.repairOnBuild ? '; building it repairs your ship at once' : ''}`;
    return '';
  }

  /* ---- ruins and wrecks ----
   * Said in signs where the game has them, as the printed Russian does: "to ⛵" is the ship's hold,
   * "(🗡️ agent)" what an option needs, {cards} a card, {ruin}/{wreck} a card of that deck. */
  const gains = (n: Any, k: number) => [
    ...(['gold', 'bells', 'crosses'] as const).filter((q) => n[q]).map((q) => `${sign(k * n[q])} ${RES[q]}`),
    ...Object.entries((n.wh ?? {}) as Record<string, number>).map(([q, v]) => `${sign(k * v)} ${RES[q]}`),
    ...Object.entries((n.hold ?? {}) as Record<string, number>).map(([q, v]) => `${sign(k * v)} ${RES[q]} to ⛵`),
  ].join(', ');
  function step(n: Any, deck = 'ruin'): string {
    const skull = n.skull ? ' 💀' : '';
    switch (n.n) {
      case 'gain': return gains(n, 1);
      case 'lose': return gains(n, -1);
      case 'endMove': return 'move ends';
      case 'moves': return `${sign(n.add)} 💨`;
      case 'toEurope': return `⛵ to Europe${skull}`;
      case 'damage': return `${n.amount} damage${skull}`;
      case 'hostilityNearest': return `${sign(n.add)} 💢`; // the nearest 🛖's, as the rulebook says
      case 'discardCards': return `discard ${n.amount} {cards}${skull}`;
      case 'loseTopAgent': return `remove your top {cards}${skull}`;
      case 'discardHand': return `discard your hand${skull}`;
      case 'pierLeftmost': return 'the pier’s leftmost agent to your discard';
      case 'drawPoi': return `1 more {${deck}}`;
      case 'guide': return `play 1 of the top ${n.look} {${deck}}, discard the other`;
      case 'revealAdjacent': return 'reveal every tile around';
      case 'freeBasicBuilding': return 'a free basic {building}';
      case 'toColonyWater': return '⛵ next to your {colony}';
      case 'dropHold': return 'lose the cargo';
      case 'ref': return `${sign(n.add)} 🟥`;
      case 'takeAgent': return `${n.amount === 1 ? '' : `${n.amount} `}<i>${agent(n.agent)}</i> to your discard`;
      default: return '';
    }
  }
  const steps = (l: Any[] = [], deck = 'ruin') => l.filter((n) => n.n !== 'roll' && n.n !== 'choice').map((n) => step(n, deck)).filter(Boolean).join(', ');
  /** What an option costs; `paid` says it as what happens ("−2 🔔") when the cost is all the option does. */
  function cost(c: Any = {}, needs?: string, paid = false): string {
    const out: string[] = [], m = paid ? '−' : '';
    if (c.agent) out.push(c.agent === 'scout' ? `<i>${agent('scout')}</i>` : '🗡️ agent');
    for (const q of ['gold', 'bells'] as const) if (c[q]) out.push(`${m}${c[q]} ${RES[q]}`);
    if (c.cards) out.push(`discard ${c.cards} {cards}`);
    if (c.anyFood) out.push(`${c.anyFood} 🟦 from ⛵ or the warehouse`);
    if (c.anyResource) out.push(`${c.anyResource} {anyResource}`);
    if (c.holdResource) out.push(`discard ${c.holdResource} {anyResource} from ⛵`);
    if (c.wholeHold) out.push(`all of it, ${c.wholeHold} or more`);
    if (needs === 'sea-colony') out.push('{colony} by the sea');
    return out.join('; ');
  }
  function roll(l: Any[] = [], deck = 'ruin'): string {
    const r = l.find((n) => n.n === 'roll');
    if (!r) return '';
    let from = 1;
    return `<span class="rolls">${(r.table as Any[]).map((x) => { const span = from === x.max ? `${from}` : `${from}–${x.max}`; from = x.max + 1; return `<span>🎲 ${span}: ${steps(x.do, deck) || 'nothing'}</span>`; }).join('')}</span>`;
  }
  /** A ruin or wreck: what happens at once, then each option. */
  function poi(c: { do: Any[] }, deck: 'ruin' | 'wreck' = 'ruin'): string {
    const first = steps(c.do, deck), choice = c.do.find((n) => n.n === 'choice');
    const opts = (choice?.options ?? []) as Any[];
    return `${first ? `<p>${cap(first)}.</p>` : ''}${roll(c.do, deck)}${opts.length ? `<ul class="opts">${opts.map((o) => { const s = steps(o.do, deck), r = roll(o.do, deck), only = !s && !r, k = cost(o.cost, o.needs, only); return `<li><b>${o.en}</b>${only ? `: ${k || 'nothing'}` : `${k ? ` <span class="cost">(${k})</span>` : ''}${s ? `: ${s}` : ''}${r}`}</li>`; }).join('')}</ul>` : ''}`;
  }

  /* ---- events ----
   * Signs as on the ruins: 🛖 a native settlement, 👥 its population, {colony} and {building} yours, "4+" four or more. */
  const resList = (rs: string[]) => (rs.length === Object.keys(R.resources).length ? '{anyResource}' : list(rs.map((r) => RES[r]!)));
  /** A card's name in italics, with its article: "a <i>fort</i>". */
  const ai = (w: string) => a(w).replace(/^(an?) (.*)$/, '$1 <i>$2</i>');
  function eventStep(n: Any): string | string[] {
    switch (n.n) {
      case 'gainIfStock': return `With ${RES[n.res]} in the warehouse: +${n.bells} 🔔.`;
      case 'sellOff': return [`Each player may sell ${resList(n.res)} to smugglers${n.priceAdd ? ` at price ${sign(n.priceAdd)} 🟡` : ''}; demand holds.`, n.refPerUnit ? `+${n.refPerUnit} 🟥 for each one sold.` : `+${n.refPerSeller} 🟥 for each player who sold.`];
      case 'activate': return `Natives stir: 🛖 ${n.settlement}.`;
      case 'firstMayTake': return `The first player may take ${ai(agent(n.agent))} to their discard ${n.gold ? `for ${n.gold} 🟡` : 'for free'}.`;
      case 'mostPays': return `Most ${RES[n.res]} pays ${n.goldPerUnit ? `${n.goldPerUnit} 🟡 for each ${RES[n.res]}` : `${n.gold} 🟡`}, or +${n.ref} 🟥${n.bells ? ` and +${n.bells} 🔔` : ''}.`;
      case 'refreshPier': return n.which === 'military' ? 'Replace every 🗡️ agent on the pier.' : 'Discard the pier and deal a new one.';
      case 'sellAgents': return `Each player may remove up to ${n.max} top {cards} of their deck: +${n.gold} 🟡${n.refEach ? ` and +${n.refEach} 🟥` : ''} for each.`;
      case 'gainPerBuilding': { const e = Object.entries(n.buildings as Record<string, number>), w = RES[n.what]; return n.once ? `With ${list(e.map(([x]) => ai(building(x))), 'or')}: +${e[0]![1]} ${w}.` : `Each player: ${e.map(([x, v]) => `+${v} ${w} for ${ai(building(x))}`).join(', ')}.`; }
      case 'jointCrosses': return `All secretly discard any ✝️. For every ${n.per} ✝️ together: −1 🟥 (${n.max} at most).`;
      case 'populationAll': return `Every 🛖: ${sign(n.add)} 👥.`;
      case 'payPerBuilding': return `Each player pays ${n.gold} 🟡 per {building}; +${n.ref} 🟥 for each one unpaid.`;
      case 'storm': return 'Every ⛵ outside Europe loses its cargo; an empty one takes 1 damage.';
      case 'fewestColoniesGain': return `Fewest {colony}: ${gains(n, 1)}.`;
      case 'raidAll': return `Every 🛖 with 💢 ${S.activation.raidMinHostility}+ raids the nearest {colony}.`;
      case 'ref': return n.perPlayer ? `+${n.perPlayer} 🟥 for each player.` : `+${n.add} 🟥 for every ${n.perBells} 🔔 all players hold together.`;
      case 'breakAlliances': return `Alliances with 🛖 at 💢 ${n.min}+ end.`;
      case 'nativeGifts': return `Every 🛖 with 💢 ${n.min}–${n.max} gives ${n.food} 🟦 to the player with the nearest {colony}.`;
      case 'winter': return `Each player discards ${n.food} 🟦 per {colony}; for each hungry one, removes their deck’s top {cards}.`;
      case 'refreshSalon': return 'Refresh the Founding Fathers in the salon.';
      case 'cheapBuild': return `In turn, each player may build ${list((n.options as string[]).map((x) => ai(building(x))), 'or')} for ${n.timber} 🟫.`;
      case 'witchTrial': return `Most ✝️ picks a player, who removes a 🎓 agent, or gains ${n.crosses} ✝️ without one.`;
      case 'payOrRemove': return [`Each player pays ${n.gold} 🟡 for each ${n.which === 'military' ? '🗡️ agent' : `<i>${agent(n.which)}</i>`} they own, or removes it.`, `+${n.refEach} 🟥 for each card removed.`];
      case 'sacredForest': return [`Most 🟫 (if none, most {building}) pays the natives ${n.goods} 🟧 or ${n.gold} 🟡.`, `Unpaid: 💢 of every 🛖 +${n.hostility}.`];
      case 'priceReset': return `Price of ${resList(n.res)} back to start.`;
      case 'hostilityAll': return `💢 of every 🛖 ${sign(n.add)}.`;
      case 'boycott': return [`Each player with ${RES[n.res]} pays ${n.goldPerUnit} 🟡 for each ${RES[n.res]}, or discards them all: +1 🔔 for each.`, `+${n.refPerUnit} 🟥 for each ${RES[n.res]} discarded.`];
      case 'blockade': return [`Every ⛵ outside Europe pays ${n.byRound ? '🟡 equal to the round' : `${n.gold} 🟡`}, or takes 1 damage and loses its cargo.`, `+${n.refEach} 🟥 for each damaged ⛵.`];
      default: return '';
    }
  }
  function event(e: { do: Any[] }): string {
    const prices = e.do.filter((n) => n.n === 'price');
    const all = (n: Any) => n.res.length === Object.keys(R.resources).length;
    const price = !prices.length ? '' : prices.length === 1 && all(prices[0]!) ? `All prices ${sign(prices[0]!.add)} 🟡.` : `Price of ${prices.map((n) => `${list(n.res.map((r: string) => RES[r]!))} ${sign(n.add)} 🟡`).join(', ')}.`;
    return [price, ...e.do.filter((n) => n.n !== 'price').flatMap(eventStep)].filter(Boolean).map((s) => `<span>${s}</span>`).join('');
  }

  /** A King's tactic. */
  function tactic(t: GameDef['tactics'][string]): string {
    const e = t.effect as Any;
    switch (e.t) {
      case 'perCubes': return `Attack: ${sign(e.add)} 🗡️ for every ${e.per} 🟥 at the {colony}`;
      case 'perOcean': return `Attack: ${sign(e.add)} 🗡️ for ${e.per === 1 ? 'each' : `every ${e.per}`} {ocean} around the {colony}`;
      case 'noTerrain': return 'Defence: no terrain bonus';
      case 'cubes': return `+${e.add} 🟥${e.perPlayer ? ' for each player' : ''} before they are dealt`;
      case 'successFrom': return `Success: ${e.faces.length === 1 ? 'only ' : ''}🎲 ${list(e.faces.map(String))}`;
      case 'noBuildings': return 'Defence: no <i>stockade</i> or <i>fort</i>';
      case 'militiaPerCross': return `Loyalist: ${e.value} militia for each ✝️`;
      case 'minSuccesses': return `A {colony} falls only to ${e.value}+ successes`;
      case 'none': return 'No effect';
      default: return String(e.t);
    }
  }

  return { talent, work, poi, event, tactic, steps };
}
