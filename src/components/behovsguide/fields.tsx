import { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { nowrapBrand } from "@/lib/nowrapBrand";
import { toggle, type Opt } from "@/lib/behovsguide/config";

const box = (selected: boolean) =>
  `w-full text-left rounded-xl border px-4 py-3 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${selected ? "border-primary bg-primary/5" : "border-border bg-card hover:border-primary/50"}`;

function Mark({ selected, round }: { selected: boolean; round: boolean }) {
  return (
    <span aria-hidden className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border ${round ? "rounded-full" : "rounded"} ${selected ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40"}`}>
      {selected && <Check className="h-3.5 w-3.5" />}
    </span>
  );
}

interface ChoiceProps { id: string; label: string; hint?: string; options: Opt[]; value: string[]; multi?: boolean; onChange: (v: string[]) => void }

/** Enkelval eller flerval i klickbara rutor. Högst sju alternativ syns, övriga ligger under "Fler alternativ". */
export function Choice({ id, label, hint, options, value, multi = false, onChange }: ChoiceProps) {
  const extra = options.filter((o) => o.more);
  const [open, setOpen] = useState(() => extra.some((o) => value.includes(o.id)));
  const exclusive = options.filter((o) => o.exclusive);
  const shown = options.filter((o) => !o.exclusive && (!o.more || open));
  const item = (o: Opt) => {
    const selected = value.includes(o.id);
    return (
      <button key={o.id} type="button" role={multi ? "checkbox" : "radio"} aria-checked={selected} className={box(selected)}
        onClick={() => onChange(multi ? toggle(value, o, options) : [o.id])}>
        <span className="flex items-start gap-3"><Mark selected={selected} round={!multi} /><span className="font-medium text-foreground">{nowrapBrand(o.label)}</span></span>
      </button>
    );
  };
  const groups = [...new Set(shown.map((o) => o.group ?? ""))];
  return (
    <fieldset className="mt-6 first:mt-0">
      <legend id={`${id}-l`} className="text-lg font-semibold text-foreground">{nowrapBrand(label)}</legend>
      <p className="mt-0.5 text-xs text-muted-foreground">{hint ?? (multi ? "Välj ett eller flera alternativ" : "Välj ett alternativ")}</p>
      <div role={multi ? "group" : "radiogroup"} aria-labelledby={`${id}-l`} className="mt-3">
        {groups.map((g) => (
          <div key={g || "alla"} className={g ? "mt-4 first:mt-0" : ""}>
            {g && <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{g}</p>}
            <div className="grid gap-2.5 sm:grid-cols-2">{shown.filter((o) => (o.group ?? "") === g).map(item)}</div>
          </div>
        ))}
        {extra.length > 0 && !open && (
          <button type="button" onClick={() => setOpen(true)} className="mt-3 text-sm font-medium text-primary underline underline-offset-4">Fler alternativ</button>
        )}
        {exclusive.length > 0 && <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">{exclusive.map(item)}</div>}
      </div>
    </fieldset>
  );
}

/** Var ett förifyllt värde kommer ifrån: besökarens egen tidigare uppgift, eller ett obekräftat förslag från sidan besökaren kom från. */
/** Med onConfirm ställs uppgiften som en fråga som besökaren bekräftar eller ändrar. */
export interface KnownNote { lead: string; text: string; onConfirm?: () => void }
interface SelectProps { id: string; label: string; options: Opt[]; value?: string; onChange: (v: string) => void; search?: boolean; known?: boolean; onEditKnown?: () => void; knownNote?: KnownNote; suggestion?: { value: string; lead: string; text: string; onConfirm: () => void; onDismiss: () => void } }

/** Rullgardin, med sökfält för långa listor. Ett svar som redan finns visas som "Vi har redan: ... Ändra". */
export function SelectField({ id, label, options, value, onChange, search = false, known = false, onEditKnown, knownNote, suggestion }: SelectProps) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.id === value);
  // Ett förslag är inget svar: det visas bara tills besökaren bekräftar eller väljer något annat.
  const suggested = !value && suggestion ? options.find((o) => o.id === suggestion.value) : undefined;
  if (suggested && suggestion) {
    return (
      <div data-suggested-field={id} className="rounded-xl border border-border bg-muted/50 px-4 py-3">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {suggestion.lead}: <span className="font-medium text-foreground">{nowrapBrand(suggested.label)}</span>. {suggestion.text}
        </p>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <button type="button" onClick={suggestion.onConfirm} className="font-medium text-primary underline underline-offset-4" aria-label={`Bekräfta ${label.toLowerCase()} ${suggested.label}`}>Bekräfta</button>
          <button type="button" onClick={suggestion.onDismiss} className="font-medium text-primary underline underline-offset-4" aria-label={`Ändra ${label.toLowerCase()}`}>Ändra</button>
        </p>
      </div>
    );
  }
  if (known && current && knownNote?.onConfirm) {
    return (
      <div data-saved-field={id} className="rounded-xl border border-border bg-muted/50 px-4 py-3">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{knownNote.lead}</p>
        <p className="mt-1 text-sm font-medium text-foreground">{nowrapBrand(current.label)}</p>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <button type="button" onClick={knownNote.onConfirm} className="font-medium text-primary underline underline-offset-4" aria-label={`Bekräfta ${label.toLowerCase()} ${current.label}`}>Bekräfta</button>
          <button type="button" onClick={onEditKnown} className="font-medium text-primary underline underline-offset-4" aria-label={`Ändra ${label.toLowerCase()}`}>Ändra</button>
        </p>
      </div>
    );
  }
  if (known && current) {
    return (
      <div className="rounded-xl border border-border bg-muted/50 px-4 py-3">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {knownNote ? `${knownNote.lead}: ` : "Vi har redan: "}<span className="font-medium text-foreground">{nowrapBrand(current.label)}</span>.{" "}{knownNote?.text ? `${knownNote.text} ` : ""}
          <button type="button" onClick={onEditKnown} className="font-medium text-primary underline underline-offset-4" aria-label={`Ändra ${label.toLowerCase()}`}>Ändra</button>
        </p>
      </div>
    );
  }
  const cls = "flex h-11 w-full items-center justify-between rounded-md border border-input bg-background px-3 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-foreground">{label}</label>
      {search ? (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button id={id} type="button" role="combobox" aria-expanded={open} className={cls}>
              <span className={current ? "text-foreground" : "text-muted-foreground"}>{current?.label ?? "Välj"}</span>
              <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" aria-hidden />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
            <Command>
              <CommandInput placeholder="Sök" />
              <CommandList>
                <CommandEmpty>Inget alternativ matchar.</CommandEmpty>
                <CommandGroup>
                  {options.map((o) => (
                    <CommandItem key={o.id} value={o.label} onSelect={() => { onChange(o.id); setOpen(false); }}>
                      <Check className={`mr-2 h-4 w-4 ${o.id === value ? "opacity-100" : "opacity-0"}`} aria-hidden />{o.label}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      ) : (
        <select id={id} className={cls} value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
          <option value="" disabled>Välj</option>
          {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
      )}
    </div>
  );
}
