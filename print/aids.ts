/**
 * The player aid: an agent-sized card (59 × 92 mm), two-sided, one per player. Front: the round and every action, moving and combat among them.
 * Back: terrain and the score.
 * Every number comes from the rules' settings, so the aid follows any change to them.
 */
import { act } from "../packages/data/src/cardtext.ts";
import { CARD, STOCK } from "./cards.ts";
import type { Component } from "./layout.ts";
import { icons, L, type Lang, name, R, S } from "./model.ts";

const ic = (k: string) => `<svg class="ic"><use href="#i-${k}"/></svg>`;
const row = (title: string, text: string) => `<div class="act"><b>${title}</b> ${icons(text)}</div>`;
const head = (t: string) => `<h3><span>${t}</span></h3>`;

export function aids(l: Lang): Component {
  const sc = S.score;
  // the die faces that hit, as a range: "5–6"
  const f = S.combat.successFaces,
    hits = f.length > 1 ? `${f[0]}–${f[f.length - 1]}` : `${f[0]}`;
  const front = `<div class="aid" style="--deck:#1d3a57"><div class="field"></div><div class="sheet">
${head(L(l, "A round", "Тур"))}
<ol class="round">
<li><b>${L(l, "Draw", "Добор")}</b> ${icons(L(l, `to ${S.hand.size} cards`, `до ${S.hand.size} карт`))}</li>
<li><b>${L(l, "Actions", "Действия")}</b> ${icons(L(l, "in turn, one agent, one action, until all pass", "по очереди: агент — действие, до общего паса"))}</li>
<li><b>${L(l, "Event", "Событие")}</b> ${icons(L(l, "the first player reads it", "читает первый игрок"))}</li>
<li><b>${L(l, "Tax", "Налог")}</b> ${icons(L(l, `the round in 🟡: pay +${S.tax.payBells} 🔔, or refuse +${S.tax.refuseRef} 🟥`, `🟡 по номеру тура: оплата +${S.tax.payBells} 🔔, отказ +${S.tax.refuseRef} 🟥`))}</li>
<li><b>${L(l, "End", "Конец")}</b> ${icons(L(l, `the war begins if anyone has ${S.war.bells} 🔔, or after round ${S.rounds.max}`, `война, если у кого-то ${S.war.bells} 🔔, или после тура ${S.rounds.max}`))}</li>
</ol>
${head(L(l, "Actions", "Действия"))}
<div class="acts">
${row(act("move", l), L(l, `${S.move.points} 💨 for ship and pawn; a cell costs its terrain's 💨, diagonals too`, `${S.move.points} 💨 на корабль и пешку; клетка стоит 💨 своей местности, по диагонали тоже`))}
<div class="part">
${row(act("explore", l), L(l, `${S.move.explore} 💨 of the move: turn up a tile the token touches`, `${S.move.explore} 💨 движения: фрагмент у жетона`))}
<div class="act note">${icons(L(l, `One token a cell; your pawn may ride your ship. The hold has ${S.hold.size} spaces: a resource, the pawn, a damage each`, `Один жетон на клетке, но пешка может быть на своём корабле. Трюм: ${S.hold.size} места (ресурс, пешка, повреждение)`))}</div>
</div>
${row(act("found", l), L(l, `${S.colony.foundCost.value} 🐟, the first free; up to ${S.colony.max}`, `${S.colony.foundCost.value} 🐟, первая бесплатно; до ${S.colony.max}`))}
${row(act("produce", l), L(l, "a cell by your colony, or a building by education", "клетка у колонии или постройка по образованию"))}
${row(act("build", l), L(l, `pay its 🪵; up to ${S.buildings.max}`, `заплатить 🪵; до ${S.buildings.max}`))}
${row(act("supply", l), L(l, "1 🐟: draw 1 card", "1 🐟: взять 1 карту"))}
${row(act("retrain", l), L(l, "in a school or university", "в школе или университете"))}
${row(act("trade", l), L(l, "sell from the hold · in Europe", "продать из трюма · в Европе"))}
${row(act("hire", l), L(l, `up to ${S.hire.max} from the pier · in Europe`, `до ${S.hire.max} с причала · в Европе`))}
${row(act("propaganda", l), L(l, `up to ${S.propaganda.maxFathers} Fathers for 🔔`, `до ${S.propaganda.maxFathers} отцов за 🔔`))}
${row(act("repair", l), L(l, "−1 damage · in Europe", "−1 повреждение · в Европе"))}
${row(act("recruit", l), L(l, "✝ ≥ the round: look at as many agents", "✝ ≥ номера тура: смотреть столько агентов"))}
${row(act("attack", l), L(l, `an agent with 🗡 · a neighbouring cell. Strength: 1 a card + 🗡, the defender adds the terrain; a 🎲 for each point more, ${hits} is 1 damage; a win +${S.combat.victoryBells} 🔔`, `агент с 🗡 · соседняя клетка. Сила: 1 за карту + 🗡, защитнику и местность; 🎲 за каждое очко разницы, ${hits} — 1 урон; победа +${S.combat.victoryBells} 🔔`))}
${row(act("settlement", l), L(l, `gift (to 0: alliance), preach, alliance (hostility ≤ ${S.natives.allianceMax})`, `дар (до 0: союз), проповедь, союз при 💢 ≤ ${S.natives.allianceMax}`))}
</div></div></div>`;
  const terrain = Object.values(R.terrain)
    .map(
      t =>
        `<tr><td>${ic(t.id)}${name(t, l)}</td><td>${t.yields.map(ic).join("")}</td><td>${t.defence ? `+${t.defence}` : ""}</td><td>${t.move === "all" ? L(l, "all", "все") : t.move}</td></tr>`
    )
    .join("");
  const back = `<div class="aid" style="--deck:#7c2419"><div class="field"></div><div class="sheet">
${head(L(l, "Terrain", "Местность"))}
<table class="ters">
<tr><th></th><th>${L(l, "Produces", "Даёт")}</th><th>${L(l, "Defence", "Защита")}</th><th>${icons("💨")}</th></tr>
${terrain}
</table>
${head(L(l, "Score", "Очки"))}
<table class="score">
<tr><td>${L(l, "Each colony a patriot holds", "Колония патриота")}</td><td>${sc.patriotColony}${ic("vp")}</td></tr>
<tr><td>${L(l, "Each colony the loyalist holds", "Колония лоялиста")}</td><td>${sc.loyalistColony}${ic("vp")}</td></tr>
<tr><td>${icons(L(l, `Every ${sc.bellsPerPoint} 🔔 (not the loyalist)`, `Каждые ${sc.bellsPerPoint} 🔔 (не лоялисту)`))}</td><td>1${ic("vp")}</td></tr>
<tr><td>${L(l, `Every ${sc.agentsPerPoint} agents`, `Каждые ${sc.agentsPerPoint} агентов`)}</td><td>1${ic("vp")}</td></tr>
<tr><td>${icons(L(l, `Every ${sc.goldPerPoint} 🟡`, `Каждые ${sc.goldPerPoint} 🟡`))}</td><td>1${ic("vp")}</td></tr>
<tr><td>${icons(L(l, `Every ${sc.crossesPerPoint} ✝`, `Каждые ${sc.crossesPerPoint} ✝`))}</td><td>1${ic("vp")}</td></tr>
<tr><td>${L(l, "Each building", "Постройка")}</td><td>${sc.building}${ic("vp")}</td></tr>
<tr><td>${L(l, "Each Founding Father", "Отец-основатель")}</td><td>${sc.father}${ic("vp")}</td></tr>
</table>
<p class="small">${icons(L(l, "No colony after the war: 0. Ties: more gold, then more agents.", "Без колонии после войны — 0. Ничья: 🟡, затем агенты."))}</p>
</div></div>`;
  return {
    id: "15-player-aids",
    title: { en: "Player aids", ru: "Памятки игрока" },
    ...CARD,
    stock: STOCK,
    pieces: [{ id: "aid", copies: S.players.max, front, back }]
  };
}
