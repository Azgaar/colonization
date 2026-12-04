/**
 * The player aid: 98 × 140 mm (four to an A4 sheet), two-sided, one per player. Front: the round and every action. Back: moving, the war, the score.
 * Every number comes from the rules' settings, so the aid follows any change to them.
 */
import { act } from "../packages/data/src/cardtext.ts";
import type { Component } from "./layout.ts";
import { icons, L, type Lang, name, R, S } from "./model.ts";

const ic = (k: string) => `<svg class="ic"><use href="#i-${k}"/></svg>`;
const row = (icon: string, title: string, text: string) => `<div class="act">${ic(icon)}<div><b>${title}</b> ${icons(text)}</div></div>`;
const head = (t: string) => `<h3><span>${t}</span></h3>`;

export function aids(l: Lang): Component {
  const sc = S.score;
  const front = `<div class="aid" style="--deck:#1d3a57"><div class="field"></div><div class="sheet">
${head(L(l, "A round", "Тур"))}
<ol class="steps4">
<li><b>${L(l, "Draw", "Добор")}</b> ${icons(L(l, `to ${S.hand.size} cards`, `до ${S.hand.size} карт`))}</li>
<li><b>${L(l, "Actions", "Действия")}</b> ${icons(L(l, "in turn, one agent, one action, until all pass", "по очереди: агент — действие, пока все не спасуют"))}</li>
<li><b>${L(l, "Event", "Событие")}</b> ${icons(L(l, "the first player reads it", "читает первый игрок"))}</li>
<li><b>${L(l, "Tax", "Налог")}</b> ${icons(L(l, `the round in 🟡: pay +${S.tax.payBells} 🔔, or refuse +${S.tax.refuseRef} 🟥`, `🟡 по номеру тура: заплатить +${S.tax.payBells} 🔔 или отказ +${S.tax.refuseRef} 🟥`))}</li>
</ol>
${head(L(l, "Actions", "Действия"))}
<div class="acts">
${row("move", act("move", l), L(l, `${S.move.points} 💨 for ship and pawn`, `${S.move.points} 💨 на корабль и пешку`))}
${row("explore", act("explore", l), L(l, `${S.move.explore} 💨: a tile the token touches`, `${S.move.explore} 💨: фрагмент рядом с жетоном`))}
${row("colony", act("found", l), L(l, `${S.colony.foundCost.value} 🐟, the first free; up to ${S.colony.max}`, `${S.colony.foundCost.value} 🐟, первая бесплатно; до ${S.colony.max}`))}
${row("anyResource", act("produce", l), L(l, "a cell by your colony, or a building by education", "клетка у колонии или постройка по образованию"))}
${row("timber", act("build", l), L(l, `pay its 🪵; up to ${S.buildings.max}`, `заплатить 🪵; до ${S.buildings.max}`))}
${row("food", act("supply", l), L(l, "1 🐟: draw 1 card", "1 🐟: взять 1 карту"))}
${row("eduBasic", act("retrain", l), L(l, "in a school or university", "в школе или университете"))}
${row("gold", act("trade", l), L(l, "sell from the hold · in Europe", "продать из трюма · в Европе"))}
${row("pawn", act("hire", l), L(l, `up to ${S.hire.max} from the pier · in Europe`, `до ${S.hire.max} с причала · в Европе`))}
${row("fathers", act("propaganda", l), L(l, `up to ${S.propaganda.maxFathers} Fathers for 🔔`, `до ${S.propaganda.maxFathers} отцов за 🔔`))}
${row("repair", act("repair", l), L(l, "−1 damage · in Europe", "−1 повреждение · в Европе"))}
${row("crosses", act("recruit", l), L(l, "✝ ≥ the round: look at as many agents", "✝ ≥ номера тура: смотреть столько агентов"))}
${row("power", act("attack", l), L(l, "an agent with 🗡 · a neighbouring cell", "агент с 🗡 · соседняя клетка"))}
${row("natives", act("settlement", l), L(l, `gift (to 0: alliance), preach, alliance (hostility ≤ ${S.natives.allianceMax})`, `дар (до 0: союз), проповедь, союз (враждебность ≤ ${S.natives.allianceMax})`))}
</div></div></div>`;
  const terrain = Object.values(R.terrain)
    .map(t => `<div class="ter">${ic(t.id)}<span>${name(t, l)}</span><b>${t.move === "all" ? L(l, "all", "все") : t.move}</b></div>`)
    .join("");
  const back = `<div class="aid" style="--deck:#7c2419"><div class="field"></div><div class="sheet">
${head(L(l, "Moving", "Движение"))}
<div class="ters">${terrain}</div>
<p class="small">${icons(L(l, `💨 to enter a cell, diagonals too. One token a cell; your pawn may ride your ship. The hold has ${S.hold.size} spaces: a resource, the pawn, a damage each.`, `💨 за вход в клетку, по диагонали тоже. Один жетон на клетке; пешка может быть на своём корабле. В трюме ${S.hold.size} места: ресурс, пешка, повреждение — по месту.`))}</p>
${head(L(l, "The war", "Война"))}
<p class="small">${icons(L(l, `It begins after a round in which anyone has ${S.war.bells} 🔔, or after round ${S.rounds.max}. The Royal Army is every 🟥 in the barracks.`, `Начинается после тура, в котором у кого-то ${S.war.bells} 🔔, или после ${S.rounds.max}-го тура. Королевская армия — все 🟥 в казармах.`))}</p>
${head(L(l, "Score", "Очки"))}
<table class="score">
<tr><td>${L(l, "Each colony a patriot holds", "Колония патриота")}</td><td>${sc.patriotColony}</td></tr>
<tr><td>${L(l, "Each colony the loyalist holds", "Колония лоялиста")}</td><td>${sc.loyalistColony}</td></tr>
<tr><td>${icons(L(l, `Every ${sc.bellsPerPoint} 🔔 (not the loyalist)`, `Каждые ${sc.bellsPerPoint} 🔔 (не лоялисту)`))}</td><td>1</td></tr>
<tr><td>${L(l, `Every ${sc.agentsPerPoint} agents`, `Каждые ${sc.agentsPerPoint} агентов`)}</td><td>1</td></tr>
<tr><td>${icons(L(l, `Every ${sc.goldPerPoint} 🟡`, `Каждые ${sc.goldPerPoint} 🟡`))}</td><td>1</td></tr>
<tr><td>${icons(L(l, `Every ${sc.crossesPerPoint} ✝`, `Каждые ${sc.crossesPerPoint} ✝`))}</td><td>1</td></tr>
<tr><td>${L(l, "Each building", "Постройка")}</td><td>${sc.building}</td></tr>
<tr><td>${L(l, "Each Founding Father", "Отец-основатель")}</td><td>${sc.father}</td></tr>
</table>
<p class="small">${L(l, "No colony after the war: 0. Ties: more gold, then more agents.", "Без колонии после войны — 0. Ничья: больше золота, затем больше агентов.")}</p>
</div></div>`;
  return {
    id: "15-player-aids",
    title: { en: "Player aids", ru: "Памятки игрока" },
    w: 98,
    h: 140,
    radius: 3,
    stock: { en: "300 gsm card, matt, both sides", ru: "Картон 300 г/м², матовый, с двух сторон" },
    pieces: [{ id: "aid", copies: S.players.max, front, back }]
  };
}
