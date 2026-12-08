import type * as React from 'npm:react@18.3.1';
import { template as partnerOrder } from './partner-order.tsx';
import { template as isvOrderConfirmation } from './isv-order-confirmation.tsx';

export interface TemplateEntry {
  component: React.ComponentType<any>;
  subject: string | ((data: Record<string, any>) => string);
  displayName?: string;
  previewData?: Record<string, any>;
  to?: string;
}
// Business sends retain their existing attachment-capable delivery until explicitly migrated.
export const TEMPLATES: Record<string, TemplateEntry> = { 'partner-order': partnerOrder, 'isv-order-confirmation': isvOrderConfirmation };