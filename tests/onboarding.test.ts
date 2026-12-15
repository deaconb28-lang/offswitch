import { trialTimeline, yearlySaving, type Product } from '../src/domain/entitlement';
import { buildRoutine, canContinue, INITIAL_DRAFT, nextStep, prevStep, STEPS, yearlyHoursBack } from '../src/domain/onboarding';

describe('onboarding', () => {
  it('walks every step in order', () => {
    let s: (typeof STEPS)[number] | null = 'welcome';
    const seen = [];
    while (s) {
      seen.push(s);
      s = nextStep(s);
    }
    expect(seen).toEqual([...STEPS]);
    expect(seen).toContain('insight');
    expect(prevStep('welcome')).toBeNull();
  });

  it('requires answers before continuing', () => {
    expect(canContinue('goals', INITIAL_DRAFT)).toBe(false);
    expect(canContinue('goals', { ...INITIAL_DRAFT, goals: ['wakeRested'] })).toBe(true);
    expect(canContinue('scroll', INITIAL_DRAFT)).toBe(false);
    expect(canContinue('nights', { ...INITIAL_DRAFT, nights: [] })).toBe(false);
    expect(canContinue('wake', { ...INITIAL_DRAFT, wake: INITIAL_DRAFT.bedtime + 10 })).toBe(false);
  });

  it('personalizes the routine from answers', () => {
    const r = buildRoutine({ ...INITIAL_DRAFT, scroll: 'over60', goals: ['calmerEvenings'] });
    expect(r.windDownMinutes).toBe(45);
    expect(r.reminderMinutes).toBe(45);
    expect(r.sessionId).toBe('body-scan');
    expect(buildRoutine({ ...INITIAL_DRAFT, scroll: 'under15', goals: ['sleepSooner'] }).sessionId).toBe('slow-exhale');
  });

  it('projects hours back only from a reported habit', () => {
    expect(yearlyHoursBack(INITIAL_DRAFT)).toBeNull();
    expect(yearlyHoursBack({ ...INITIAL_DRAFT, scroll: '30to60' })).toBe(273);
  });
});

describe('trialTimeline', () => {
  const product: Product = {
    id: 'y',
    title: 'Yearly',
    displayPrice: '$39.99',
    price: 39.99,
    period: 'year',
    monthlyEquivalent: '$3.33',
    trialDays: 7,
    eligibleForTrial: true,
  };
  it('describes the real trial and charge', () => {
    const steps = trialTimeline(product, new Date('2026-12-12T09:00:00'));
    expect(steps?.map((s) => s.title)).toEqual(['Today', 'Day 5', 'Day 7']);
    expect(steps?.[2].detail).toContain('$39.99');
  });
  it('computes a real yearly saving only when cheaper', () => {
    const monthly = { ...product, id: 'm', period: 'month' as const, price: 6.99, displayPrice: '$6.99' };
    expect(yearlySaving([product, monthly])).toBe(52);
    expect(yearlySaving([{ ...product, price: 99 }, monthly])).toBeNull();
  });
  it('is absent when not eligible', () => {
    expect(trialTimeline({ ...product, eligibleForTrial: false }, new Date())).toBeNull();
  });
});
