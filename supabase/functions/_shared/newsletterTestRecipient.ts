/** Exact extra addresses do not grant access to their entire domain. */
export function isAllowedNewsletterTestRecipient(email: string, ownerEmail: string, isSubscriber: boolean): boolean {
  const normalized = email.trim().toLowerCase();
  const domain = normalized.split("@")[1];
  return isSubscriber || normalized === "thomas.laine@cloudahead.se" ||
    Boolean(domain && [ownerEmail.toLowerCase().split("@")[1], "d365.se"].includes(domain));
}