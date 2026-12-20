import { describe, expect, it } from 'vitest';
import { EXAM_COPY } from '@/app/i18n/exams';
import { FOUNDATIONS_TASKS } from '@/app/data/exams/fondations';
import { progressFeedback, resumeRecap } from '@/app/data/exams/progressFeedback';

const order = FOUNDATIONS_TASKS.map((t) => t.id);
const fr = EXAM_COPY.fr.progress;
const texts = (before: string[], after: string[]) => progressFeedback(order, before, after, fr).map((l) => l.text);

describe('encouragements de l’épreuve', () => {
  it('annonce une tâche remplie avec son numéro et ce qui reste', () => {
    const [line] = texts([], ['brouillon']);
    expect(line).toMatch(/^✓ Tâche 3 remplie \(1\/7\)\. .+$/);
  });

  it('ne dit rien quand rien ne change', () => {
    expect(texts(['livraison'], ['livraison'])).toEqual([]);
  });

  it('compte sur le résultat quand une commande défait une tâche et en remplit une autre', () => {
    const lines = texts(['livraison', 'cache'], ['livraison', 'brouillon']);
    expect(lines).toContain(fr.undone(4));
    expect(lines.find((l) => l.startsWith('✓'))).toMatch(/\(2\/7\)/);
  });

  it('signale une tâche défaite', () => {
    expect(texts(['livraison', 'consignes'], ['livraison'])).toEqual([fr.undone(2)]);
  });

  it('félicite à mi-parcours une seule fois', () => {
    const three = order.slice(0, 3);
    const four = order.slice(0, 4);
    expect(texts(three, four)).toContain(fr.halfway);
    expect(texts(four, order.slice(0, 5))).not.toContain(fr.halfway);
  });

  it('à la fin, invite à rendre la copie au lieu de compter', () => {
    const lines = texts(order.slice(0, 6), order);
    expect(lines).toEqual([fr.allDone(7)]);
  });

  it('varie les encouragements', () => {
    const cheers = new Set(order.slice(0, 6).map((_id, i) => texts(order.slice(0, i), order.slice(0, i + 1))[0]?.split('. ')[1]));
    expect(cheers.size).toBeGreaterThan(3);
  });

  it('au retour, récapitule où on en est et les numéros des tâches restantes', () => {
    expect(resumeRecap(order, ['livraison', 'brouillon'], fr)).toBe(
      'Où tu en es : 2/7. Il te reste les tâches 2, 4, 5, 6 et 7, dans l’ordre que tu veux.',
    );
    expect(resumeRecap(order, order.filter((id) => id !== 'cache'), fr)).toBe(
      'Où tu en es : 6/7. Il te reste la tâche 4, dans l’ordre que tu veux.',
    );
    expect(resumeRecap(order, order, fr)).toBe(fr.allDone(7));
  });

  it('a les mêmes clés en anglais, sans français', () => {
    const en = EXAM_COPY.en.progress;
    expect(Object.keys(en).sort()).toEqual(Object.keys(fr).sort());
    expect(en.cheers).toHaveLength(fr.cheers.length);
    for (const text of [...en.cheers, en.halfway, en.allDone(7), en.undone(2), en.taskDone(3, 4, 7, 'x'), en.recap(2, 7, [1, 3]), en.recap(6, 7, [4]), en.label(2, 7)]) {
      expect(text, text).not.toMatch(/\b(le|la|les|tu|tâche|reste|remplie)\b/i);
    }
  });
});
