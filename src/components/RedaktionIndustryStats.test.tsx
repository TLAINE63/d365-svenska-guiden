import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import RedaktionIndustryStats from './RedaktionIndustryStats';
const invoke = vi.hoisted(() => vi.fn());
vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke } } }));
vi.mock('@/data/industryImages', () => ({ INDUSTRY_IMAGES: {} }));
describe('industry statistics view', () => {
  it('opens a sector directly from its card and filters monthly observations by year', async () => {
    invoke.mockResolvedValue({ data: { companies: 4, excluded_companies: 1, synced_at: '2026-12-08', first_seen: '2025-01-01', groups: [{ slug: 'life-science-medtech', companies: 4, content_views: 10, content_visitors: 5, sizes: [{ label: '1-10 employees', companies: 4 }], source_labels: [], pages: [{ path: '/businesscentral', companies: 2 }], page_count: 1, months: [{ month: '2025-01', first_seen: 3, last_seen: 0, content_views: 3, content_visitors: 2 }, { month: '2026-12', first_seen: 1, last_seen: 4, content_views: 7, content_visitors: 3 }] }] }, error: null });
    render(<MemoryRouter><QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><RedaktionIndustryStats token="test-session" onSessionExpired={vi.fn()} /></QueryClientProvider></MemoryRouter>);
    fireEvent.click(await screen.findByRole('button', { name: 'Visa statistik för Life Science / Medtech' }));
    expect(await screen.findByRole('heading', { name: 'Företagsstorlek' })).toBeInTheDocument();
    const table = screen.getByRole('table', { name: 'Företagsobservationer och separat trafik på branschinnehåll per månad' });
    expect(within(table).getAllByRole('row')).toHaveLength(3);
    fireEvent.change(screen.getByLabelText('År i månadsstatistiken'), { target: { value: '2026' } });
    expect(within(table).getAllByRole('row')).toHaveLength(2);
    expect(screen.getByRole('link', { name: '/businesscentral' })).toHaveAttribute('href', '/businesscentral');
    fireEvent.click(screen.getByRole('button', { name: 'Alla branscher' }));
    expect(screen.getAllByRole('button', { name: /^Visa statistik för/ })).toHaveLength(21);
  });
});
