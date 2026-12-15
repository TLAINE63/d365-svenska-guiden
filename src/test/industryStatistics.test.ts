import { describe, expect, it } from 'vitest';
import { INDUSTRY_GROUPS } from '../../supabase/functions/industry-stats/groups';
import { STANDARD_INDUSTRIES } from '@/data/standardIndustries';
import { companyShare, sizeOrder } from '@/lib/industryStatistics';
describe('industry statistics rules', () => {
  it('covers exactly the public site industries', () => {
    expect(INDUSTRY_GROUPS.map(g => g.slug)).toEqual(STANDARD_INDUSTRIES.map(i => i.slug));
  });
  it('assigns source labels to one industry only', () => {
    const labels = INDUSTRY_GROUPS.flatMap(g => g.industries.map(i => i.toLowerCase().trim()));
    expect(new Set(labels).size).toBe(labels.length);
  });
  it('keeps pharmaceuticals, biotech and medtech together but healthcare separate', () => {
    expect(INDUSTRY_GROUPS.find(g => g.slug === 'life-science-medtech')?.industries).toEqual(['Medical Devices', 'Pharmaceuticals', 'Biotechnology']);
    expect(INDUSTRY_GROUPS.find(g => g.slug === 'halsa-sjukvard')?.industries).toContain('Hospital & Health Care');
    expect(INDUSTRY_GROUPS.find(g => g.slug === 'life-science-medtech')?.industries).not.toContain('Hospital & Health Care');
  });
  it('never guesses a sector for unrecognized source labels', () => {
    expect(INDUSTRY_GROUPS.some(g => g.industries.includes('Unknown sector'))).toBe(false);
  });
  it('orders company sizes from small to large', () => {
    expect(['10,001+ employees', '51-200 employees', '1-10 employees', 'Uppgift saknas'].sort((a,b) => sizeOrder(a)-sizeOrder(b))).toEqual(['1-10 employees', '51-200 employees', '10,001+ employees', 'Uppgift saknas']);
  });
  it('calculates company-size shares against the full sector total', () => {
    expect(companyShare(3, 4)).toBe(75);
    expect(companyShare(1, 4)).toBe(25);
    expect(companyShare(1, 3)).toBe(33.3);
    expect(companyShare(0, 0)).toBe(0);
  });
});
