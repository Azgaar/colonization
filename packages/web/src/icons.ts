/* Every icon of the game, in one place: the interface, the map, the almanac and the rulebook all draw from here.
 * An icon has an id (what it means), the drawing it shows (a key of SHAPES, shapes.ts; icons may share one), a word for its tooltip and a line about it (locale keys),
 * and the emoji that stand for it in rule and card texts. */
import { SHAPES } from './shapes.ts';
import { t } from './i18n.ts';

export type Icon = { shape: string; tooltip: string; description: string; emoji?: string[] };
export const ICONS: Record<string, Icon> = {
  // Resources
  food: { shape: 'food', tooltip: 'icon.food', description: 'icon.food.about', emoji: ['🐟', '🟦'] },
  timber: { shape: 'timber', tooltip: 'icon.timber', description: 'icon.timber.about', emoji: ['🪵', '🟫'] },
  crops: { shape: 'crops', tooltip: 'icon.crops', description: 'icon.crops.about', emoji: ['🌿', '🟩'] },
  goods: { shape: 'goods', tooltip: 'icon.goods', description: 'icon.goods.about', emoji: ['📦', '🟧'] },
  silver: { shape: 'silver', tooltip: 'icon.silver', description: 'icon.silver.about', emoji: ['🪙', '⬜'] },
  anyResource: { shape: 'anyResource', tooltip: 'icon.anyResource', description: 'icon.anyResource.about' },
  // Money and score
  gold: { shape: 'gold', tooltip: 'icon.gold', description: 'icon.gold.about', emoji: ['🟡'] },
  bells: { shape: 'bells', tooltip: 'icon.bells', description: 'icon.bells.about', emoji: ['🔔'] },
  crosses: { shape: 'crosses', tooltip: 'icon.crosses', description: 'icon.crosses.about', emoji: ['✝'] },
  vp: { shape: 'vp', tooltip: 'icon.vp', description: 'icon.vp.about', emoji: ['🏅'] },
  winner: { shape: 'winner', tooltip: 'icon.winner', description: 'icon.winner.about' },
  // Pieces, people and war
  ship: { shape: 'ship', tooltip: 'icon.ship', description: 'icon.ship.about', emoji: ['⛵'] },
  pawn: { shape: 'pawn', tooltip: 'icon.pawn', description: 'icon.pawn.about', emoji: ['♟'] },
  card: { shape: 'card', tooltip: 'icon.card', description: 'icon.card.about' },
  cards: { shape: 'cards', tooltip: 'icon.cards', description: 'icon.cards.about' },
  population: { shape: 'population', tooltip: 'icon.population', description: 'icon.population.about', emoji: ['👥'] },
  power: { shape: 'power', tooltip: 'icon.power', description: 'icon.power.about', emoji: ['🗡'] },
  king: { shape: 'king', tooltip: 'icon.king', description: 'icon.king.about' },
  redcoat: { shape: 'redcoat', tooltip: 'icon.redcoat', description: 'icon.redcoat.about', emoji: ['🟥'] },
  hostility: { shape: 'hostility', tooltip: 'icon.hostility', description: 'icon.hostility.about', emoji: ['💢'] },
  fathers: { shape: 'fathers', tooltip: 'icon.fathers', description: 'icon.fathers.about' },
  // Places and moving
  colony: { shape: 'colony', tooltip: 'icon.colony', description: 'icon.colony.about' },
  building: { shape: 'building', tooltip: 'icon.building', description: 'icon.building.about' },
  natives: { shape: 'natives', tooltip: 'icon.natives', description: 'icon.natives.about', emoji: ['🛖'] },
  alliances: { shape: 'natives', tooltip: 'icon.alliances', description: 'icon.alliances.about' },
  ruin: { shape: 'ruin', tooltip: 'icon.ruin', description: 'icon.ruin.about' },
  wreck: { shape: 'wreck', tooltip: 'icon.wreck', description: 'icon.wreck.about' },
  explore: { shape: 'explore', tooltip: 'icon.explore', description: 'icon.explore.about' },
  move: { shape: 'move', tooltip: 'icon.move', description: 'icon.move.about', emoji: ['💨'] },
  // Terrain
  forest: { shape: 'forest', tooltip: 'icon.forest', description: 'icon.forest.about' },
  ocean: { shape: 'ocean', tooltip: 'icon.ocean', description: 'icon.ocean.about' },
  grassland: { shape: 'grassland', tooltip: 'icon.grassland', description: 'icon.grassland.about' },
  desert: { shape: 'desert', tooltip: 'icon.desert', description: 'icon.desert.about' },
  tundra: { shape: 'tundra', tooltip: 'icon.tundra', description: 'icon.tundra.about' },
  mountains: { shape: 'mountains', tooltip: 'icon.mountains', description: 'icon.mountains.about' },
  // Education of agents
  eduNone: { shape: 'eduNone', tooltip: 'icon.eduNone', description: 'icon.eduNone.about', emoji: ['👒'] },
  eduBasic: { shape: 'eduBasic', tooltip: 'icon.eduBasic', description: 'icon.eduBasic.about', emoji: ['📖'] },
  eduHigher: { shape: 'eduHigher', tooltip: 'icon.eduHigher', description: 'icon.eduHigher.about', emoji: ['🎓'] },
  // Rule texts
  die: { shape: 'die', tooltip: 'icon.die', description: 'icon.die.about', emoji: ['🎲'] },
  danger: { shape: 'danger', tooltip: 'icon.danger', description: 'icon.danger.about', emoji: ['💀'] },
  marker: { shape: 'marker', tooltip: 'icon.marker', description: 'icon.marker.about', emoji: ['⬛'] },
  repair: { shape: 'repair', tooltip: 'icon.repair', description: 'icon.repair.about', emoji: ['🛠'] },
  // The interface's controls
  undo: { shape: 'undo', tooltip: 'icon.undo', description: 'icon.undo.about' },
  advice: { shape: 'advice', tooltip: 'icon.advice', description: 'icon.advice.about' },
  play: { shape: 'play', tooltip: 'icon.play', description: 'icon.play.about' },
  pause: { shape: 'pause', tooltip: 'icon.pause', description: 'icon.pause.about' },
  skip: { shape: 'skip', tooltip: 'icon.skip', description: 'icon.skip.about' },
  almanac: { shape: 'almanac', tooltip: 'icon.almanac', description: 'icon.almanac.about' },
  options: { shape: 'options', tooltip: 'icon.options', description: 'icon.options.about' },
  earlier: { shape: 'earlier', tooltip: 'icon.earlier', description: 'icon.earlier.about' },
  later: { shape: 'later', tooltip: 'icon.later', description: 'icon.later.about' },
  up: { shape: 'up', tooltip: 'icon.up', description: 'icon.up.about' },
  down: { shape: 'down', tooltip: 'icon.down', description: 'icon.down.about' },
};

/** The drawing of icon `id` (a 24 × 24 shape), or nothing for an id that is not an icon. */
export const shape = (id: string) => SHAPES[ICONS[id]?.shape ?? ''] ?? '';

/** Every emoji that stands for an icon, to its id. Each is taken with or without its variation selector (✝ and ✝️ are one sign). */
export const EMOJI = new Map(Object.entries(ICONS).flatMap(([id, x]) => (x.emoji ?? []).flatMap((e): [string, string][] => [[e, id], [`${e}️`, id]])));
const EMOJI_RE = new RegExp([...EMOJI.keys()].sort((a, b) => b.length - a.length).join('|'), 'gu');
/** The emoji of `s` drawn as icons: `draw` gets each one's icon id. */
export const iconize = (s: string, draw: (id: string) => string) => s.replace(EMOJI_RE, (e) => draw(EMOJI.get(e)!));

/** An icon says what it stands for: a tooltip on hover, and `icon:timber` to screen readers (its label) and to anything reading the page as text (an unseen line of text inside). An id that is not an icon goes by itself. */
export const icon = (id: string, size = 18) => glyph(ICONS[id] ? t(ICONS[id].tooltip) : id, shape(id), size, ` ic-${id}`);
const glyph = (name: string, drawing: string, size: number, cls: string) => {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), said = esc(t('a11y.icon', { name }));
  return `<svg class="ic${cls}" viewBox="0 0 24 24" width="${size}" height="${size}" role="img" aria-label="${said}"><title>${esc(name)}</title><text style="font-size:0">${said}</text>${drawing}</svg>`;
};
/** A number, the icon after it and the punctuation after that: a line may break between a number and its icon, and before a comma after an icon (an icon is an atomic inline). */
const GLUED = /(?:[+−-]?\d+(?:[–-]\d+)?\s?)?<svg class="ic[ "][^>]*>[\s\S]*?<\/svg>[,.;:!?)]*/g;
/** Keeps each "2 [gold]," of some HTML on one line. */
export const glue = (html: string) => html.replace(GLUED, (m) => (m.startsWith('<svg') && m.endsWith('</svg>') ? m : `<span class="nw">${m}</span>`));
/** An icon on a control that is named already (a button with its own words or label): drawn only, hidden from screen readers, no tooltip. */
export const mark = (id: string, size: number) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${shape(id)}</svg>`;
/** An icon as a CSS image, `url(…)`, in `color`. */
export const iconUrl = (id: string, color: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" color="${color}">${shape(id)}</svg>`)}")`;
export const eduIcon = (e: number) => icon(['eduNone', 'eduBasic', 'eduHigher'][e]!, 16);
