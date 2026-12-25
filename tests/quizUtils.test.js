import { describe, it, expect } from 'vitest';
import { sanitizeMCQuestion, sanitizeAllMC, shuffleMC } from '../src/module/quizUtils.js';

const q = (explanation, correctIndex = 0) => ({ type: 'mc', question: '?', options: ['5', '6', '8', '11'], correctIndex, explanation });

describe('sanitizeMCQuestion', () => {
  it('leaves clean questions alone', () => {
    const out = sanitizeMCQuestion(q('p\'(1) = 8.', 2));
    expect(out.correctIndex).toBe(2);
    expect(out.explanation).toBe('p\'(1) = 8.');
  });
  it('strips the model thinking out loud', () => {
    const out = sanitizeMCQuestion(q('p\'(1) = 8. Espera, revisá: la respuesta correcta es 8.', 2));
    expect(out.explanation).not.toMatch(/espera/i);
  });
  it('fixes correctIndex when the explanation names another option', () => {
    expect(sanitizeMCQuestion(q('Es 8, que es index 2.', 0)).correctIndex).toBe(2);
  });
  it('ignores things that are not multiple choice', () => {
    const tf = { type: 'tf', statement: 'x', answer: true };
    expect(sanitizeMCQuestion(tf)).toBe(tf);
  });
  it('a percentage in the explanation does not change the right answer', () => {
    const words = { type: 'mc', question: '?', options: ['Sube', 'Baja', 'No cambia', 'Se duplica'], correctIndex: 1, explanation: 'Con un arancel del 10% la cantidad demandada baja.' };
    expect(sanitizeMCQuestion(words).correctIndex).toBe(1);
    const pct = { ...words, options: ['10%', '20%', '30%', '40%'], explanation: 'Si el precio sube 10%, la cantidad cae 20%.' };
    expect(sanitizeMCQuestion(pct).correctIndex).toBe(1);
  });
  it('a loose mention of an index or option is not a correction', () => {
    expect(sanitizeMCQuestion(q('Un índice 1 indica desigualdad total.', 2)).correctIndex).toBe(2);
    expect(sanitizeMCQuestion(q('La opción 1 confunde media con mediana.', 2)).correctIndex).toBe(2);
    expect(sanitizeMCQuestion(q('La respuesta correcta es 1.', 2)).correctIndex).toBe(2); // "11" contains it, but isn't it
  });
  it('keeps ordinary sentences with "espera" and "wait"', () => {
    for (const e of ['Es el valor promedio que se espera obtener a largo plazo.', 'Customers wait on average 5 minutes in line.', 'La espera media es 1/λ.', 'No, la varianza no cambia al sumar una constante.']) {
      expect(sanitizeMCQuestion(q(e, 2)).explanation).toBe(e);
    }
  });
  it('still removes real second thoughts', () => {
    expect(sanitizeMCQuestion(q('Da 8. Wait, let me recheck: 6+2=8.', 2)).explanation).toBe('Da 8');
    expect(sanitizeMCQuestion(q('Da 8. Hmm, no.', 2)).explanation).toBe('Da 8');
  });
  it('fixes or drops questions that could never be answered right', () => {
    const out = sanitizeAllMC({ quiz: [
      { question: 'sin type', options: ['a', 'b'], correctIndex: '1' },
      { type: 'tf', statement: 's', answer: 'false' },
      { type: 'mc', question: 'x', options: ['a', 'b'], correctIndex: 7 },
      { type: 'tf', statement: 's' }, null,
    ] });
    expect(out.quiz).toEqual([
      expect.objectContaining({ type: 'mc', correctIndex: 1 }),
      expect.objectContaining({ type: 'tf', answer: false }),
    ]);
  });
  it('shuffling keeps the right answer right', () => {
    for (let i = 0; i < 50; i++) {
      const [r] = shuffleMC({ quiz: [q('', 2)] }).quiz;
      expect(r.options[r.correctIndex]).toBe('8');
    }
  });
});
