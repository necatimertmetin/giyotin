import { describe, expect, it } from 'vitest';
import { stockEdgeMarginsOf } from '../src/engine/types';
import { input, piece, solve, stock } from './helpers';

describe('Landscape edge margins', () => {
  const edgeMargins = { top: 0, right: 0, bottom: 15, left: 0 };
  const settings = { edgeMargin: 0, edgeMargins };

  it('keeps landscape and square stock margins unchanged', () => {
    expect(stockEdgeMarginsOf(settings, { width: 1000, height: 700 })).toEqual(edgeMargins);
    expect(stockEdgeMarginsOf(settings, { width: 700, height: 700 })).toEqual(edgeMargins);
  });

  it('maps all four edges on portrait stock', () => {
    expect(stockEdgeMarginsOf({ edgeMargin: 0, edgeMargins: { top: 1, right: 2, bottom: 3, left: 4 } },
      { width: 700, height: 1000 })).toEqual({ top: 2, right: 3, bottom: 4, left: 1 });
  });

  it('reserves the long edge in actual optimization in both orientations', () => {
    for (const [w, h] of [[100, 70], [70, 100]] as const) {
      const portrait = h > w;
      const job = input([piece('a', portrait ? 55 : 100, portrait ? 100 : 55, 1, { allowRotation: false })],
        [stock('s', w, h, 1)], { edgeMargins });
      const plan = solve(job).plans[0]!;
      expect(plan.fulfilled).toBe(true);
      expect(plan.sheets[0]!.usable).toEqual({ x: 0, y: 0, w: portrait ? 55 : 100, h: portrait ? 100 : 55 });
    }
  });
});
