# pages
- Partnerprogram: three agreements (Premium, Affärsförmedling, ISV) and a five-item nav, so the page stays scannable.
- AI-search info box (AI_SEARCH_BOX in premiumValueStory.ts, rendered after the six Premium reasons) only explains how AI services use sources; never claim Premium affects AI answers, ordering or matching.
- Affärsförmedling has its own focused page at /partnerprogram/affarsformedling/ (Affarsformedling.tsx) that renders the shared FindersFeeSection, so steps, prices and terms never drift from Partnerprogram; add copy there only for the hero, fit list and FAQ.
- AdminStadier is one view used at /admin/stadier/ and as the admin-only Redaktion tab (embedded, editor token passed in); manage-page-stages stays admin-only, so stage rules have one editor and no editor-role access.
