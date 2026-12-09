# manage-partner-reports
- Wrapped themes live only in wrappedThemes.ts (import-free, shared by the email and the editor picker) and change colours, heading and greeting, never figures, so a new theme is one row.
- ISV Wrapped (kind `isv`) reads only visitor_analytics and the published isv_solutions through addonSummary/vendorPath in wrappedModel.ts; a chosen vendor adds figures for its own pages only, and like ecosystem reports it leaves the app as a mail draft, never an app send, so other vendors' figures and cold sends stay out.
