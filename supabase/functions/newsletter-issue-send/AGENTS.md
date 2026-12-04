# Partner issue delivery

- Group recipients only by explicit partner_slug through _shared/partnerNewsletterGroups; unlinked recipients stay separate, so companies never share To addresses or private partner content.
- Claim newsletter_partner_deliveries once per company/issue before mailing and retain individual newsletter_deliveries rows with the same provider message id, so stepwise sends cannot resend the company or fabricate personal delivery.
- Recheck active status, contact opt-out and partner membership immediately before mailing, so stale selections cannot override preferences.
- Group mail uses the token-free unsubscribe page; it sends a personal link only to the requesting subscription address, so a shared message never exposes colleagues' unsubscribe tokens.