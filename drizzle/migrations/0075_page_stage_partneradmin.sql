ALTER TABLE public.page_stage_rules DROP CONSTRAINT page_stage_rules_stage_check;
ALTER TABLE public.page_stage_rules ADD CONSTRAINT page_stage_rules_stage_check CHECK (stage = ANY (ARRAY['1','2','3','4','5','6','7','efter','partner','partneradmin','neutral']));
ALTER TABLE public.page_stage_rule_drafts DROP CONSTRAINT page_stage_rules_stage_check;
ALTER TABLE public.page_stage_rule_drafts ADD CONSTRAINT page_stage_rules_stage_check CHECK (stage = ANY (ARRAY['1','2','3','4','5','6','7','efter','partner','partneradmin','neutral']));