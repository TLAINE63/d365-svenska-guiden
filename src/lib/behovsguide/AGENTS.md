# behovsguide

- Behovsguiden 2.3 (/kom-igang/, pages/Behovsguide.tsx) is screen-based: options in config.ts, screen order, pruning and the recommendation in engine.ts (pure, tested with the instruction's personas), so UI holds no rules and at most six screens precede the first result.
- Rule thresholds, band lists and the configurable texts live in rules.ts as defaults; the admin copy is site_settings key behovsguide_rules (public read for that key only, written by manage-page-stages save-guide-rules) and parseGuideRules replaces any invalid value with its default, so a bad setting can never stop the guide.
- Stated answers (stated_) and derived results (engine_) are recorded as two tool-context entries (behovsguide-svar, behovsguide) and stored with result emails and partner requests in tool_context; observed behaviour is never mixed in, and no answer goes into an address.
- The guide fills Min plan through fillPlanFromGuide without the plan_saved signal, and prefills only unambiguous values (prefill.ts, partnerRequestUrl), so a completed guide never inflates signals and nothing is guessed.
- Strength is shown in words only (Stark, Preliminär, Osäker), never a percentage; level 1 alone is at most Preliminär.
- The result address is pushed once at the first result; the deepening updates the same view without a new address, and useToolResultSignal keeps the session guard against false signals.
