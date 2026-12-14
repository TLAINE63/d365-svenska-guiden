import { z } from 'zod';
export const wrappedContactSchema = z.object({ company_name: z.string().trim().min(1, 'Ange företagsnamn.').max(160), contact_name: z.string().trim().max(120), email: z.union([z.literal(''), z.string().trim().email('Ange en giltig e-postadress.').max(255)]), phone: z.string().trim().max(40).optional(), audience: z.enum(['partner','isv','microsoft','csp','other']) }).refine(v => Boolean(v.contact_name || v.email), 'Ange kontaktperson eller e-post.');
/** A register contact is a report recipient only when it has an e-mail address; people without one are kept to be completed later. */
export const registerRecipients = <T extends { email: string | null }>(contacts: T[]) => contacts.filter((c): c is T & { email: string } => Boolean(c.email));
/** Most mail services stop a message with more recipients than this. */
export const DRAFT_MAX_RECIPIENTS = 500;
export type RecipientGroup = 'premium' | 'basic' | 'isv' | 'other';
export const RECIPIENT_GROUPS: { id: RecipientGroup; label: string }[] = [
  { id: 'premium', label: 'Premiumpartners' }, { id: 'basic', label: 'Grundprofilpartners' }, { id: 'isv', label: 'ISV:er' }, { id: 'other', label: 'Övriga' },
];
/** Group of a report recipient: the linked partner's publication level decides, never the contact's own wording; unpublished or unlinked contacts are "other". */
export function recipientGroup(r: { partner_slug?: string | null; vendor_slug?: string | null; audience?: string | null }, levels: Record<string, string>): RecipientGroup {
  const level = r.partner_slug ? levels[r.partner_slug] : undefined;
  if (level === 'premium' || level === 'basic') return level;
  if (r.vendor_slug || r.audience === 'isv') return 'isv';
  return 'other';
}
/** `attachment` adds a file to the draft, such as the full report next to the short mail version. */
export function emailDraft(html: string, subject: string, emails: string[], external: boolean, attachment?: { filename: string; content: string }) {
  const clean = z.array(z.string().email()).min(1).max(DRAFT_MAX_RECIPIENTS, `Högst ${DRAFT_MAX_RECIPIENTS} mottagare per mejlunderlag. Dela upp utskicket med filtret.`).parse(emails);
  const b64 = (value: string) => {
    const bytes = new TextEncoder().encode(value);
    return btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''));
  };
  const body = b64(html).match(/.{1,76}/g)?.join('\r\n') || '';
  if (attachment) {
    const boundary = `d365-${Date.now().toString(36)}`;
    const file = b64(attachment.content).match(/.{1,76}/g)?.join('\r\n') || '';
    return [`X-Unsent: 1`,`${external ? 'Bcc' : 'To'}: ${clean.join(', ')}`,`Subject: =?UTF-8?B?${b64(subject)}?=`,`MIME-Version: 1.0`,`Content-Type: multipart/mixed; boundary="${boundary}"`,'',`--${boundary}`,`Content-Type: text/html; charset=UTF-8`,`Content-Transfer-Encoding: base64`,'',body,`--${boundary}`,`Content-Type: text/html; charset=UTF-8; name="${attachment.filename}"`,`Content-Disposition: attachment; filename="${attachment.filename}"`,`Content-Transfer-Encoding: base64`,'',file,`--${boundary}--`,''].join('\r\n');
  }
  return [`X-Unsent: 1`,`${external ? 'Bcc' : 'To'}: ${clean.join(', ')}`,`Subject: =?UTF-8?B?${b64(subject)}?=`,`MIME-Version: 1.0`,`Content-Type: text/html; charset=UTF-8`,`Content-Transfer-Encoding: base64`,'',body,''].join('\r\n');
}
export function downloadReport(content: string, filename: string, type: string) {
  const url=URL.createObjectURL(new Blob([content],{type}));
  const a=document.createElement('a');a.href=url;a.download=filename;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
