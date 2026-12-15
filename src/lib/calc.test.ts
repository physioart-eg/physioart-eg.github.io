import { describe, it, expect } from 'vitest';
import { bmi, classifyBmi, bmrMifflin, tdee, buildReport, analyzeTarget, safetyFlags, validatePersonal, healthyWeightBand, type Assessment } from './calc';
import { recommend } from './recommend';

const base = (over: Partial<Assessment> = {}): Assessment => ({
  personal: { name: 'سارة', age: 30, sex: 'female', weightKg: 80, heightCm: 165 },
  health: { pregnancyOrBreastfeeding: 'no', chronicDisease: 'no', medications: 'no', bariatricSurgery: 'no', allergiesOrIssues: 'no', eatingDisorder: 'no' },
  lifestyle: { work: 'desk', activity: 'light', sleepHours: 7, diet: 'mixed', mealsPerDay: 3, dailySteps: 'medium' },
  goal: { goals: ['lose_weight'], targetWeightKg: 68, desiredWeeks: 24, interests: [] },
  createdAt: '2026-12-15T00:00:00Z',
  ...over,
});

describe('BMI', () => {
  it('computes weight / height²', () => {
    expect(bmi(80, 165)).toBeCloseTo(29.38, 2);
    expect(bmi(70, 175)).toBeCloseTo(22.86, 2);
  });
  it('classifies WHO adult bands with correct edges', () => {
    expect(classifyBmi(18.49).key).toBe('underweight');
    expect(classifyBmi(18.5).key).toBe('normal');
    expect(classifyBmi(24.99).key).toBe('normal');
    expect(classifyBmi(25).key).toBe('overweight');
    expect(classifyBmi(30).key).toBe('obese1');
    expect(classifyBmi(35).key).toBe('obese2');
    expect(classifyBmi(40).key).toBe('obese3');
    expect(classifyBmi(55).key).toBe('obese3');
  });
  it('rejects invalid input', () => {
    expect(() => bmi(0, 160)).toThrow();
    expect(() => bmi(60, 0)).toThrow();
  });
});

describe('BMR (Mifflin-St Jeor) & TDEE', () => {
  it('female: 10w + 6.25h − 5a − 161', () => {
    expect(bmrMifflin({ age: 30, sex: 'female', weightKg: 80, heightCm: 165 })).toBeCloseTo(800 + 1031.25 - 150 - 161, 5); // 1520.25
  });
  it('male: 10w + 6.25h − 5a + 5', () => {
    expect(bmrMifflin({ age: 40, sex: 'male', weightKg: 90, heightCm: 180 })).toBeCloseTo(900 + 1125 - 200 + 5, 5); // 1830
  });
  it('applies activity factors', () => {
    expect(tdee(1500, 'sedentary')).toBeCloseTo(1800);
    expect(tdee(1500, 'light')).toBeCloseTo(2062.5);
    expect(tdee(1500, 'moderate')).toBeCloseTo(2325);
    expect(tdee(1500, 'active')).toBeCloseTo(2587.5);
    expect(tdee(1500, 'very_active')).toBeCloseTo(2850);
  });
});

describe('calorie range safety', () => {
  it('gives a 15–25% deficit range clamped to a floor', () => {
    const a = base();
    const r = buildReport(a);
    expect(r.bmr).toBe(1520);
    expect(r.tdee).toBe(2090); // 1520.25 × 1.375
    expect(r.calories).not.toBeNull();
    expect(r.calories!.min).toBeGreaterThanOrEqual(1520 - 25);
    expect(r.calories!.min).toBe(1550); // max(1520.25, 1568) → 1568 → 1550
    expect(r.calories!.max).toBe(1800); // 2090×0.85 = 1776 → 1800
  });
  it('never goes below 1200 for women', () => {
    const a = base({ personal: { name: 'x', age: 60, sex: 'female', weightKg: 52, heightCm: 150 }, lifestyle: { ...base().lifestyle, activity: 'sedentary' } });
    const r = buildReport(a);
    expect(r.calories!.min).toBeGreaterThanOrEqual(1200);
  });
  it('returns null for pregnancy, chronic disease, eating disorder, bariatric, minors, underweight', () => {
    const cases: Partial<Assessment>[] = [
      { health: { ...base().health, pregnancyOrBreastfeeding: 'yes' } },
      { health: { ...base().health, chronicDisease: 'yes' } },
      { health: { ...base().health, eatingDisorder: 'yes' } },
      { health: { ...base().health, bariatricSurgery: 'yes' } },
      { personal: { ...base().personal, age: 16 } },
      { personal: { ...base().personal, weightKg: 45 } },
    ];
    for (const c of cases) {
      const a = base(c);
      const r = buildReport(a);
      expect(r.calories).toBeNull();
      expect(r.flags.length).toBeGreaterThan(0);
    }
  });
  it('maintenance range when the goal is not weight loss', () => {
    const a = base({ goal: { goals: ['fitness'], interests: [] } });
    const r = buildReport(a);
    expect(r.calories!.min).toBeLessThan(r.tdee);
    expect(r.calories!.max).toBeGreaterThan(r.tdee);
  });
  it('flags minors as not adult BMI', () => {
    const r = buildReport(base({ personal: { ...base().personal, age: 15 } }));
    expect(r.adultBmiApplies).toBe(false);
    expect(safetyFlags(base({ personal: { ...base().personal, age: 15 } })).some((f) => f.key === 'minor')).toBe(true);
  });
});

describe('target analysis', () => {
  it('computes the difference and safe-pace weeks', () => {
    const t = analyzeTarget(base())!;
    expect(t.diff).toBe(12);
    expect(t.weeksAtSafePace).toEqual([12, 24]);
    expect(t.desiredPaceKgWeek).toBe(0.5);
    expect(t.warnings).toHaveLength(0);
  });
  it('warns when desired pace > 1 kg/week', () => {
    const t = analyzeTarget(base({ goal: { goals: ['lose_weight'], targetWeightKg: 60, desiredWeeks: 8, interests: [] } }))!;
    expect(t.desiredPaceKgWeek).toBe(2.5);
    expect(t.warnings.length).toBe(1);
  });
  it('warns when target BMI is underweight', () => {
    const t = analyzeTarget(base({ goal: { goals: ['lose_weight'], targetWeightKg: 45, interests: [] } }))!;
    expect(t.warnings.some((w) => w.includes('أقل من الطبيعي'))).toBe(true);
  });
  it('healthy band for 165 cm', () => {
    expect(healthyWeightBand(165)).toEqual([50.4, 67.8]);
  });
});

describe('validation', () => {
  it('accepts valid data and rejects bad values', () => {
    expect(validatePersonal(base().personal)).toEqual({});
    const e = validatePersonal({ name: 'a', age: 5, weightKg: 10, heightCm: 50 });
    expect(Object.keys(e).sort()).toEqual(['age', 'heightCm', 'name', 'sex', 'weightKg']);
  });
});

describe('recommendations', () => {
  it('weight loss → nutrition first, plus InBody', () => {
    const a = base();
    const recs = recommend(a, buildReport(a));
    expect(recs[0].slug).toBe('clinical-nutrition');
    expect(recs.map((r) => r.slug)).toContain('inbody');
  });
  it('interests surface meso / mounjaro with assessment required', () => {
    const a = base({ goal: { goals: ['reduce_waist'], interests: ['mesotherapy', 'mounjaro', 'local_fat'] } });
    const recs = recommend(a, buildReport(a));
    const slugs = recs.map((r) => r.slug);
    expect(slugs).toEqual(expect.arrayContaining(['mesotherapy', 'mounjaro', 'cryolipolysis']));
    expect(recs.filter((r) => ['mesotherapy', 'mounjaro'].includes(r.slug)).every((r) => r.requiresAssessment)).toBe(true);
  });
  it('fitness goal → gym', () => {
    const a = base({ goal: { goals: ['fitness'], interests: [] }, personal: { ...base().personal, weightKg: 60 } });
    expect(recommend(a, buildReport(a)).map((r) => r.slug)).toContain('gym-activity');
  });
});
