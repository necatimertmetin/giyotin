import { describe, expect, it } from 'vitest';
import { canonicalMaterialKey, materialKeyOf, materialLabelOf } from '../src/shared/api';

const paper = (name: string, gsm: number | null = null) => ({ name, gsm, color: null, finish: null });

describe('material identity independent of sheet format', () => {
  it('groups format-only stock names', () => {
    expect(materialKeyOf(paper('41x57'))).toBe(materialKeyOf(paper('45x64')));
    expect(materialKeyOf(paper('50 × 70 cm'))).toBe(materialKeyOf(paper('41x57')));
    expect(materialLabelOf(paper('41x57'))).toBe('Belirtilmemiş kağıt');
  });
  it('preserves real material names and properties', () => {
    expect(materialKeyOf(paper('Kuşe'))).not.toBe(materialKeyOf(paper('Bristol')));
    expect(materialKeyOf(paper('41x57', 135))).not.toBe(materialKeyOf(paper('50x70', 350)));
  });
  it('normalizes existing format-only keys without rewriting historical records', () => {
    expect(canonicalMaterialKey('41x57|350||')).toBe(materialKeyOf(paper('50x70', 350)));
    expect(canonicalMaterialKey('kuşe|350||')).toBe('kuşe|350||');
  });
});
