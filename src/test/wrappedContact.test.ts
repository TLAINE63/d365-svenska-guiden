import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { saveWrappedContact } from '../../supabase/functions/manage-partner-reports/wrappedContact';
const invoke = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke: (...args: unknown[]) => invoke(...args) } } }));
import RedaktionWrappedReports from '../components/RedaktionWrappedReports';
import RedaktionRegister from '../components/RedaktionRegister';

const input = { company_name: ' Alfa AB ', contact_name: 'Anna', email: 'anna@alfa.se', phone: '070123', audience: 'isv' };
const alfa = { id: 'c1', name: 'Alfa AB', partner_slug: 'alfa', vendor_slug: 'alfa-isv' };
function database(companies = [alfa], contacts: any[] = []) {
  const tables: Record<string, any[]> = { register_companies: [...companies], wrapped_report_contacts: [...contacts], partners: [], isv_vendors: [] };
  const writes: any[] = [];
  const db = { from(table: string) {
    let operation = 'read', fields: any, equal: [string, unknown] | undefined, range: [number, number] | undefined;
    const result = () => {
      let rows = tables[table].filter(row => !equal || row[equal[0]] === equal[1]);
      if (operation === 'insert') { rows = [{ id: `new-${table}`, partner_slug: null, vendor_slug: null, ...fields }]; tables[table].push(...rows); }
      if (operation === 'update') rows.forEach(row => Object.assign(row, fields));
      if (operation !== 'read') writes.push({ table, operation, fields });
      if (range) rows = rows.slice(range[0], range[1] + 1);
      return { data: rows, error: null };
    };
    const q: any = {
      select: () => q, order: () => q, eq: (key: string, value: unknown) => { equal = [key, value]; return q; },
      range: (start: number, end: number) => { range = [start, end]; return q; },
      insert: (value: any) => { operation = 'insert'; fields = value; return q; },
      update: (value: any) => { operation = 'update'; fields = value; return q; },
      single: async () => { const r = result(); return { ...r, data: r.data[0] }; },
      then: (resolve: any) => Promise.resolve(result()).then(resolve),
    };
    return q;
  } };
  return { db, tables, writes };
}

describe('Wrapped contacts in the master register', () => {
  it('shows a contact added through the Wrapped form in Huvudregistrets contact view', async () => {
    const { db, tables, writes } = database();
    invoke.mockImplementation(async (endpoint, { body }) => {
      if (endpoint === 'manage-partner-reports' && body.action === 'wrapped_contact_save') return { data: await saveWrappedContact(db, body), error: null };
      if (endpoint === 'manage-partner-reports' && body.action === 'wrapped_context') return { data: { vendors: [], partners: [], recipients: [], external: tables.wrapped_report_contacts }, error: null };
      if (endpoint === 'manage-register' && body.action === 'list') return { data: {
        companies: tables.register_companies,
        contacts: tables.wrapped_report_contacts.map(c => ({ ...c, lists: { partner_newsletter: 'saknas', isv_newsletter: 'saknas', monthly_report: 'saknas' } })),
      }, error: null };
      throw new Error('Unexpected request');
    });
    const wrapped = render(createElement(RedaktionWrappedReports, { token: 'test' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Lägg till kontakt' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Företag', { exact: true }), { target: { value: 'Alfa AB' } });
    fireEvent.change(within(dialog).getByLabelText('Kontaktperson', { exact: true }), { target: { value: 'Anna' } });
    fireEvent.change(within(dialog).getByLabelText('E-post', { exact: true }), { target: { value: 'anna@alfa.se' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Spara kontakt' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    wrapped.unmount();
    render(createElement(MemoryRouter, { initialEntries: ['/?register-vy=kontakter'] }, createElement(QueryClientProvider, {
      client: new QueryClient({ defaultOptions: { queries: { retry: false } } }),
    }, createElement(RedaktionRegister, { token: 'test', onSessionExpired: () => {} }))));
    const row = await screen.findByTestId('register-contact');
    expect(within(row).getByText('Anna', { exact: true })).toBeVisible();
    expect(within(row).getByText('anna@alfa.se', { exact: true })).toBeVisible();
    expect(within(row).getByText('Alfa AB', { exact: true })).toBeVisible();
    expect(writes.map(w => w.table)).toEqual(['wrapped_report_contacts']);
  });
  it('links a new contact to an existing company and copies both catalog links', async () => {
    const { db, tables, writes } = database();
    await saveWrappedContact(db, { ...input, company_name: ' alfa ab ' });
    expect(tables.wrapped_report_contacts[0]).toMatchObject({ company_id: 'c1', company_name: 'Alfa AB', partner_slug: 'alfa', vendor_slug: 'alfa-isv', phone: '070123' });
    expect(writes.map(w => w.table)).toEqual(['wrapped_report_contacts']);
  });
  it('uses the current catalog name shown in Huvudregistret after a partner rename', async () => {
    const { db, tables, writes } = database();
    tables.partners.push({ slug: 'alfa', name: 'New Alfa AB' });
    tables.isv_vendors.push({ slug: 'alfa-isv', name: 'Vendor name' });
    await saveWrappedContact(db, { ...input, company_name: 'New Alfa AB' });
    expect(tables.wrapped_report_contacts[0]).toMatchObject({ company_id: 'c1', company_name: 'New Alfa AB', vendor_slug: 'alfa-isv' });
    expect(writes.map(w => w.table)).toEqual(['wrapped_report_contacts']);
  });
  it('uses the current vendor name and still recognizes the stored register name', async () => {
    const { db, tables } = database();
    tables.isv_vendors.push({ slug: 'alfa-isv', name: 'New vendor' });
    await saveWrappedContact(db, input);
    expect(tables.wrapped_report_contacts[0]).toMatchObject({ company_id: 'c1', company_name: 'New vendor' });
  });
  it('creates a register-only ISV company for a new company name', async () => {
    const { db, tables, writes } = database([]);
    await saveWrappedContact(db, { ...input, company_name: 'New AB', email: null });
    expect(tables.register_companies[0]).toMatchObject({ name: 'New AB', is_isv: true, is_partner: false, vendor_slug: null });
    expect(tables.wrapped_report_contacts[0]).toMatchObject({ company_id: tables.register_companies[0].id, email: null });
    expect(writes.map(w => w.table)).toEqual(['register_companies', 'wrapped_report_contacts']);
  });
  it('keeps an existing company link and unrelated contact fields on edits', async () => {
    const { db, tables } = database([alfa, { ...alfa, id: 'c2' }], [{ id: 'k1', company_id: 'c1', company_name: 'Alfa AB', title: 'VD', note: 'Keep' }]);
    await saveWrappedContact(db, input, 'k1');
    expect(tables.wrapped_report_contacts[0]).toMatchObject({ company_id: 'c1', title: 'VD', note: 'Keep' });
  });
  it('rejects ambiguous names without writing or guessing', async () => {
    const { db, writes } = database([alfa, { ...alfa, id: 'c2' }]);
    await expect(saveWrappedContact(db, input)).rejects.toThrow('Flera företag');
    expect(writes).toEqual([]);
  });
  it('moves the contact when its company name changes', async () => {
    const beta = { id: 'c2', name: 'Beta', partner_slug: null, vendor_slug: 'beta' };
    const { db, tables } = database([alfa, beta], [{ id: 'k1', company_id: 'c1', company_name: 'Alfa AB' }]);
    await saveWrappedContact(db, { ...input, company_name: 'Beta' }, 'k1');
    expect(tables.wrapped_report_contacts[0]).toMatchObject({ company_id: 'c2', partner_slug: null, vendor_slug: 'beta' });
  });
});