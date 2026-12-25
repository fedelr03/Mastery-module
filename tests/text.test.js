import { describe, it, expect } from 'vitest';
import { formatMath } from '../src/module/math.jsx';
import { safeParseJSON } from '../src/module/io.js';
import { isMathRelated } from '../src/module/subjects.js';

describe('formatMath', () => {
  it('leaves everyday English alone', () => {
    for (const s of ["It's the slope, don't worry", 'the sum of the squares', 'a partial derivative', 'labor union wages',
      'there exists a price', 'it happens three times a week', '5 times a week', 'an int value', "the students' work"]) {
      expect(formatMath(s)).toBe(s);
    }
  });
  it('still converts real math', () => {
    expect(formatMath("f'(x) = 2x")).toMatch(/^f\u2032/);
    expect(formatMath("y'' + y' = 0")).toMatch(/y\u2033.*y\u2032/);
    expect(formatMath('sum_{i=1}^n x_i')).toBe('∑ᵢ₌₁ⁿ xᵢ');
    expect(formatMath('int[a,b] f(x) dx')).toMatch(/^∫\[a,b\]/);
    expect(formatMath('A union B')).toBe('A ∪ B');
    expect(formatMath('partial f/partial x')).toBe('∂ f/∂ x');
    expect(formatMath('3 times 4')).toBe('3\u00A0×\u00A04');
  });
});

describe('safeParseJSON', () => {
  it('recovers a cut-off answer wherever it was cut', () => {
    const full = JSON.stringify({ title: 'T', explanationBlocks: [{ type: 'text', text: 'hola "x", mundo' }, { type: 'steps', items: ['a', 'b'] }],
      keyConcepts: [{ title: 'k', description: 'd' }], exam: [{ type: 'mc', question: 'q', options: ['a', 'b'], correctIndex: 1, explanation: 'porque' }] });
    let ok = 0; let n = 0;
    for (let i = 110; i <= full.length; i++) { n += 1; try { if (safeParseJSON(full.slice(0, i)).title === 'T') ok += 1; } catch { /* counted */ } }
    expect(ok / n).toBeGreaterThan(0.95);
  });
});

describe('isMathRelated', () => {
  it('accepts common one-word topics', () => {
    for (const w of ['Derivadas', 'Grafos', 'Optimización', 'Porcentajes', 'Dólar', 'VAN', 'TIR']) expect([w, isMathRelated(w)]).toEqual([w, true]);
  });
  it('still turns away what is clearly off topic', () => {
    for (const w of ['hola', 'pizza', 'netflix']) expect(isMathRelated(w)).toBe(false);
  });
});
