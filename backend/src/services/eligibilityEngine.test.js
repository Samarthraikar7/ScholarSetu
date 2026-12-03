import { describe, expect, it } from '@jest/globals';
import { evaluate } from './eligibilityEngine.js';

const now = new Date('2026-12-03T08:00:00.000Z');

const completeProfile = {
  state: 'Karnataka',
  category: 'OBC',
  annualFamilyIncome: 250000,
  educationLevel: 'Undergraduate',
  course: 'Engineering',
  yearOfStudy: 2,
  age: 20,
  gender: 'female',
  disabilityStatus: true,
  collegeType: 'Government',
};

const fullyRestrictedScholarship = {
  states: ['Karnataka'],
  eligibility: {
    allowedStates: ['Karnataka'],
    allowedCategories: ['OBC', 'SC'],
    minIncome: 100000,
    maxIncome: 250000,
    educationLevels: ['Undergraduate'],
    allowedCourses: ['Engineering'],
    minYear: 1,
    maxYear: 4,
    minAge: 18,
    maxAge: 25,
    allowedGenders: ['female'],
    requiresDisability: true,
    collegeTypes: ['Government'],
  },
  lastDate: '2026-12-10',
  deadlineVerified: true,
};

describe('eligibility engine', () => {
  it('passes only when every defined mandatory rule matches', () => {
    const result = evaluate(completeProfile, fullyRestrictedScholarship, now);

    expect(result.status).toBe('ELIGIBLE');
    expect(result.checks).toHaveLength(10);
    expect(result.checks.every((check) => check.passed === true)).toBe(true);
    expect(result.deadlineStatus.status).toBe('closing soon');
  });

  it('fails when any mandatory rule fails, even when other rules pass', () => {
    const result = evaluate(
      { ...completeProfile, annualFamilyIncome: 250001 },
      fullyRestrictedScholarship,
      now,
    );

    expect(result.status).toBe('NOT_ELIGIBLE');
    expect(result.checks.find((check) => check.rule === 'annualFamilyIncome')).toMatchObject({
      passed: false,
      status: 'failed',
      reason: expect.stringContaining('exceeds the limit'),
    });
  });

  it('reports missing values and returns partial information rather than assuming', () => {
    const profile = { ...completeProfile };
    delete profile.state;
    delete profile.age;
    const result = evaluate(profile, fullyRestrictedScholarship, now);

    expect(result.status).toBe('PARTIAL_INFO');
    expect(result.checks.filter((check) => check.status === 'missing').map((check) => check.rule))
      .toEqual(expect.arrayContaining(['state', 'age']));
    expect(result.checks.find((check) => check.rule === 'state').reason)
      .toMatch(/provide your state/i);
  });

  it('keeps the result partial when some checks fail but required data is still missing', () => {
    const profile = { ...completeProfile, annualFamilyIncome: 300000 };
    delete profile.state;
    const result = evaluate(profile, fullyRestrictedScholarship, now);

    expect(result.status).toBe('PARTIAL_INFO');
    expect(result.checks.find((check) => check.rule === 'annualFamilyIncome').status).toBe('failed');
    expect(result.checks.find((check) => check.rule === 'state').status).toBe('missing');
  });

  it('treats income and range boundaries as inclusive', () => {
    const result = evaluate(
      { ...completeProfile, annualFamilyIncome: 100000, age: 18, yearOfStudy: 1 },
      fullyRestrictedScholarship,
      now,
    );

    expect(result.status).toBe('ELIGIBLE');
    expect(result.checks.filter((check) => check.rule === 'annualFamilyIncome'
      || check.rule === 'age' || check.rule === 'yearOfStudy')
      .every((check) => check.passed)).toBe(true);
  });

  it.each([
    ['income maximum', { annualFamilyIncome: 250000 }],
    ['age maximum', { age: 25 }],
    ['year of study maximum', { yearOfStudy: 4 }],
  ])('accepts the inclusive %s boundary', (_label, profileChanges) => {
    const result = evaluate(
      { ...completeProfile, ...profileChanges },
      fullyRestrictedScholarship,
      now,
    );

    expect(result.status).toBe('ELIGIBLE');
  });

  it('does not require data for fields with no restrictions', () => {
    const result = evaluate({}, { eligibility: {} }, now);

    expect(result.status).toBe('ELIGIBLE');
    expect(result.checks).toEqual([]);
    expect(result.deadlineStatus).toMatchObject({ status: 'not announced', verified: false });
  });

  it('keeps state and category matching case-insensitive', () => {
    const result = evaluate(
      { ...completeProfile, state: 'karnataka', category: 'obc' },
      fullyRestrictedScholarship,
      now,
    );

    expect(result.status).toBe('ELIGIBLE');
  });

  it.each([
    ['open', '2026-12-11'],
    ['closing soon', '2026-12-10'],
    ['closed', '2026-12-02'],
  ])('calculates the %s deadline status', (expected, lastDate) => {
    const result = evaluate(
      completeProfile,
      { lastDate, deadlineVerified: true },
      now,
    );

    expect(result.deadlineStatus.status).toBe(expected);
    expect(result.deadlineStatus.verified).toBe(true);
  });

  it('clearly marks an unverified deadline', () => {
    const result = evaluate(
      completeProfile,
      { lastDate: '2026-12-20', deadlineVerified: false },
      now,
    );

    expect(result.deadlineStatus.status).toBe('open');
    expect(result.deadlineStatus.message).toMatch(/unverified/i);
  });
});
