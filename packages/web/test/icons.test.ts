import { describe, expect, it } from 'vitest';
import { glue, ICONS } from '../src/icons.ts';
import { LOCALES } from '../src/i18n.ts';
import { SHAPES } from '../src/shapes.ts';

describe('icons', () => {
  it('every icon has its drawing, tooltip and description, and every drawing is an icon', () => {
    const icons = Object.values(ICONS);
    expect(icons.filter((x) => !SHAPES[x.shape] || !LOCALES.en[x.tooltip] || !LOCALES.en[x.description])).toEqual([]);
    expect(Object.keys(SHAPES).filter((k) => !icons.some((x) => x.shape === k))).toEqual([]);
  });
  it('keeps a number, its icon and the comma after them on one line', () => {
    const gold = '<svg class="ic ic-gold"><title>gold</title></svg>';
    expect(glue(`pay 3 ${gold}, or`)).toBe(`pay <span class="nw">3 ${gold},</span> or`);
    expect(glue(`a ${gold} b`)).toBe(`a ${gold} b`);
  });
});
