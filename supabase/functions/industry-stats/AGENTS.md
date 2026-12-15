# Industry statistics
- `groups.ts` owns exact source-industry mapping; unmatched and missing labels remain visible and never inherit a sector from visited pages.
- The service-only SQL aggregate counts distinct organizations with public d365.se paths, never organizations seen only on businesscentral.se or previews; the endpoint verifies current admin/editor membership before reading.
- First/latest observation months are not visit counts or page dates: the source is an organization snapshot. Sector-content traffic uses the shared exact article destination registry and is separate, includes internal visitors and excludes known bots; never join anonymous identities to companies.
- Returned pages count distinct companies per normalized path, not pageviews. Keep raw URLs, query parameters, identifiers and company names off this endpoint.
