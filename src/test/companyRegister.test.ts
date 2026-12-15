import { describe, expect, it } from 'vitest';
import { canReceiveIsvNewsletter, companyRoles, listChange, matchesRole, matchesSalesStatus, reportState, subscriptionState, uniqueEmails } from '@/lib/companyRegister';

describe('huvudregistret', () => {
  it('låter ISV-prospekt få ISV-brevet utan en publik katalogpost', () => {
    expect(canReceiveIsvNewsletter({ is_isv: true, vendor_slug: null })).toBe(true);
    expect(canReceiveIsvNewsletter({ vendor_slug: '4ps', is_isv: false })).toBe(true);
    expect(canReceiveIsvNewsletter({ is_partner: true, is_isv: false })).toBe(false);
    expect(canReceiveIsvNewsletter({})).toBe(false);
    expect(canReceiveIsvNewsletter(null)).toBe(false);
  });
  it('låter ett företag vara både Solution Partner och ISV', () => {
    expect(companyRoles({ partner_slug: 'a', vendor_slug: 'b' })).toEqual({ partner: true, isv: true });
    expect(companyRoles({ is_partner: true })).toEqual({ partner: true, isv: false });
    expect(matchesRole({ partner_slug: 'a', vendor_slug: 'b' }, 'partner')).toBe(true);
    expect(matchesRole({ partner_slug: 'a', vendor_slug: 'b' }, 'isv')).toBe(true);
    expect(matchesRole({}, 'other')).toBe(true);
    expect(matchesRole({ is_isv: true }, 'other')).toBe(false);
  });
  it('filtrerar säljstatus på den roll som är vald', () => {
    const c = { partner_slug: 'a', vendor_slug: 'b', partner_sales_status: 'kund', isv_sales_status: 'dialog' };
    expect(matchesSalesStatus(c, 'kund', 'partner')).toBe(true);
    expect(matchesSalesStatus(c, 'kund', 'isv')).toBe(false);
    expect(matchesSalesStatus(c, 'dialog', 'all')).toBe(true);
    expect(matchesSalesStatus(c, 'offert', 'all')).toBe(false);
  });
  it('släpper aldrig förbi ett eget nej eller en spärrad adress', () => {
    expect(subscriptionState({ status: 'avregistrerad' }, false)).toBe('sparrad');
    expect(subscriptionState({ status: 'aktiv', contact_optout: true }, false)).toBe('sparrad');
    expect(subscriptionState({ status: 'aktiv' }, true)).toBe('sparrad');
    expect(reportState([{ is_active: true }], true)).toBe('sparrad');
    expect(listChange('sparrad', true)).toBe('blocked');
  });
  it('skiljer redaktionens paus från att saknas på listan', () => {
    expect(subscriptionState(null, false)).toBe('saknas');
    expect(subscriptionState({ status: 'vantar' }, false)).toBe('pausad');
    expect(subscriptionState({ status: 'aktiv' }, false)).toBe('aktiv');
    expect(listChange('saknas', true)).toBe('add');
    expect(listChange('pausad', true)).toBe('activate');
    expect(listChange('aktiv', false)).toBe('pause');
    expect(listChange('saknas', false)).toBe('none');
    expect(listChange('sparrad', false)).toBe('none');
  });
  it('ger varje e-postadress en gång', () => {
    expect(uniqueEmails([{ email: 'A@x.se' }, { email: 'a@x.se ' }, { email: null }, { email: 'b@x.se' }])).toEqual(['a@x.se', 'b@x.se']);
  });
});
