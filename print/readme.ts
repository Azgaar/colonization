/** README.md for one language's folder: what is in the box, every file with its counts, sizes and stock, how to print, what to buy. */
import { type Component, total } from "./layout.ts";
import { L, type Lang, R, S } from "./model.ts";
import { theme } from "./theme.ts";

export function readme(all: Component[], sheets: Record<string, number>, l: Lang) {
  const rows = all.map(c => {
    const n = total(c),
      size = c.round ? `⌀ ${c.w} mm` : `${c.w} × ${c.h} mm`,
      backs = c.pieces.some(p => p.back) ? L(l, "two-sided", "двусторонние") : L(l, "one side", "односторонние");
    return `| ${c.title[l]} | \`${c.id}.pdf\` | ${n} | ${size} | ${backs} | ${sheets[c.id] ?? "—"} | ${c.stock[l]} |`;
  });
  const pop = Math.max(...Object.values(R.tribes).map(t => t.population));
  const black = S.natives.maxSettlements * pop + 10,
    red = Object.keys(R.tribes).length + S.rounds.max * (S.players.max - 1) * Math.max(...S.tax.kingPower), // enough for the strongest King
    res = S.players.max * 6;
  const pages = Object.values(sheets).reduce((a, b) => a + b, 0);
  if (l === "ru")
    return `# Колонизация: Новый Свет — файлы для печати

Собрано командой \`pnpm print\` из правил (\`rules/\`) и рисунков игры. Поменяли карту, правило или число — запустите команду снова, и все файлы обновятся.

Оформление: карты — \`${theme.cards}\`, значки — \`${theme.badges}\`, поля — \`${theme.boards}\`. Другие варианты — \`pnpm print:variants\`, выбор — в \`print/theme.json\`.

## Что внутри

Всё печатается дома на A4: ${pages} листов (с оборотами).

| Компонент | Файл | Штук | Размер | Стороны | Листов A4 | Материал |
|---|---|---|---|---|---|---|
${rows.join("\n")}

## Как печатать

- Масштаб 100 % (без «вписать в страницу»). Детали стоят вплотную, с зазором 2 мм; метки реза — по краям листа.
- Двусторонние детали: за листом лиц идёт лист оборотов, уже зеркальный. Двусторонняя печать с переворотом по длинному краю.
- Карты: 59 × 92 мм (евро-покер, протекторы 61 × 94), по 9 на листе. Отцы-основатели: 44 × 68 мм (евро-мини), по 16. Постройки: плитки 36 × 30 мм, без оборота.
- Планшет Европы — лист A4; планшеты наций — по два на листе A4. Карты лежат рядом с планшетами, у язычков на краях шириной в карту: у Европы — колода отцов-основателей и салон сверху, причал снизу, колода агентов справа, события и их сброс слева; у нации — колонии 1–3 сверху, колода слева, сброс справа, отцы-основатели снизу.
- Игровое поле — рамка вокруг фрагментов карты: кольцо Европы и открытого моря из четырёх Г-образных частей, сцепленных «ласточкиным хвостом» посередине каждой стороны. Детали из 3D-принтера одинаковые (\`pnpm print:3d:map\`, стол 180 мм), а картинки разные — по листу A4 на каждый угол, с подписью угла и стрелкой к верху поля, чтобы вода и штриховка шли непрерывно. Наклейте лист на деталь (картинка выходит за её края на 3 мм со всех сторон, и у ласточкиных хвостов тоже) и обрежьте с изнанки по краю детали.
- Фрагменты карты тоже можно наклеить на напечатанные основы (та же команда): квадраты на 0,1 мм меньше фрагмента с каждой стороны и той же толщины 2 мм, что рамка, — так все фрагменты одного размера и ложатся в рамку без зазоров и заеданий. Наклейте лицо, обрежьте с изнанки по краю основы, затем оборот (стрелка — к верху лица) и обрежьте так же.
- Каждое место на планшетах — в настоящий размер жетона постройки или кубика 10 мм. Золото, колокола и кресты — жетоны: у них место в казне планшета нации, треков нет.

## Жетоны на 3D-принтере

Вместо картонных жетонов (файлы 16–22) их можно напечатать: \`pnpm print:3d\` пишет в \`print/dist/3d/\` модели STL и 3MF по цветам, готовые столы и свою инструкцию.

## Что докупить

- Кубики ресурсов, по ~${res} каждого цвета: синие (еда), коричневые (древесина), зелёные (сырьё), оранжевые (товары), светло-серые (серебро).
- Красные кубики, ~${red}: королевская армия в казармах и враждебность племён.
- Чёрные кубики, ~${black}: население поселений, отметки руин и кораблекрушений.
- 6 обычных кубиков d6.
- Протекторы 61 × 94 мм (евро-покер) и 45 × 68 мм (евро-мини), по желанию.

## Галерея

Папка \`gallery/\`: картинка каждого компонента — все разные детали и обороты по одной, обрезанные по линии реза, со скруглёнными углами, на белом.
`;
  return `# Colonization: The New World — print files

Built by \`pnpm print\` from the rules (\`rules/\`) and the game's art. Change a card, a rule or a number, run the command again, and every file follows.

Design: cards \`${theme.cards}\`, badges \`${theme.badges}\`, boards \`${theme.boards}\`. See the other designs with \`pnpm print:variants\`; choose in \`print/theme.json\`.

## What is in the box

Everything prints at home on A4: ${pages} sheets (backs included).

| Component | File | Pieces | Size | Sides | A4 sheets | Stock |
|---|---|---|---|---|---|---|
${rows.join("\n")}

## How to print

- Print at 100 % (no "fit to page"). Pieces sit 2 mm apart; the crop marks are at the sheet's edges.
- Two-sided pieces: each sheet of fronts is followed by its backs, already mirrored. Print duplex, flipping on the long edge.
- Cards: 59 × 92 mm (euro poker, 61 × 94 sleeves), nine to a sheet. Founding Fathers: 44 × 68 mm (euro mini), sixteen. Buildings: 36 × 30 mm tiles, no back.
- The Europe board is one A4 sheet; nation boards are two to an A4 sheet. Cards lie beside the boards, at tabs on their edges as wide as the card: by the Europe board the Fathers' deck and the salon above, the pier below, the agent deck on the right, the events and their discard on the left; by a nation board colonies 1–3 above, the deck on the left, the discard on the right, the Founding Fathers below.
- The map board is a frame round the map tiles: the Europe ring and the open sea, in four L pieces that lock with a dovetail at the middle of every side. The 3D-printed pieces are alike (\`pnpm print:3d:map\`, fits a 180 mm bed); their pictures are not: one A4 sheet per corner, named on the waste with an arrow to the top of the board, so the water and the hatching run on unbroken. Glue each sheet on a piece (the picture runs 3 mm past every edge, the dovetails too) and cut it from behind along the piece's edge.
- The map tiles can go on 3D-printed carriers too (the same command): squares 0.1 mm smaller than the tile on every side and 2 mm thick like the frame, so every tile is the same size and they fill the frame without gaps or binding. Glue the front on, cut from behind along the carrier, then the back (its arrow to the front's top), and cut it the same way.
- Every place on the boards is the real size of its building tile or 10 mm cube. Gold, bells and crosses are tokens: they pile in the nation board's treasury, with no tracks.

## 3D-printed tokens

Instead of the board tokens (files 16–22) you can print them: \`pnpm print:3d\` writes STL and 3MF models by colour, ready plates and their own instructions to \`print/dist/3d/\`.

## To buy

- Resource cubes, about ${res} of each colour: blue (food), brown (timber), green (crops), orange (goods), light grey (silver).
- Red cubes, about ${red}: the Royal Army in the barracks and the tribes' hostility.
- Black cubes, about ${black}: settlement population, ruin and wreck markers.
- 6 ordinary d6 dice.
- 61 × 94 mm (euro poker) and 45 × 68 mm (euro mini) sleeves (optional).

## Gallery

\`gallery/\`: a picture of each component: every different piece and back once, cut to the trim line with rounded corners, on white.
`;
}
