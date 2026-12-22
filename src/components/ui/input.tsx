import * as React from "react";
import { Calendar } from "lucide-react";

import { cn } from "@/lib/utils";

type InputProps = React.ComponentProps<"input">;

const INPUT_CLASS =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm";

/** Gör om inskrivna siffror till ÅÅÅÅ-MM-DD, med bindestrecken på plats. */
export function formatDateDraft(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 4) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
}

/** Sant för ett tomt fält eller ett verkligt datum i formatet ÅÅÅÅ-MM-DD inom eventuella gränser. */
export function isAcceptedDate(value: string, min?: string, max?: string): boolean {
  if (value === "") return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return false;
  if (min && value < min) return false;
  if (max && value > max) return false;
  return true;
}

/**
 * Datumfält som alltid visar ÅÅÅÅ-MM-DD, oavsett webbläsarens språk.
 * Webbläsarens eget datumfält följer datorns språk och visar till exempel 12/22/2026.
 * Värdet som lämnas vidare är detsamma som förut (ÅÅÅÅ-MM-DD eller tomt), och bara hela, giltiga datum lämnas vidare.
 */
export const DATE_INPUT_ERROR = "Fyll i ett giltigt datum som ÅÅÅÅ-MM-DD.";

const DateInput = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, value, defaultValue, onChange, onBlur, min, max, disabled, placeholder, "aria-describedby": describedBy, ...props }, ref) => {
    const outer = String(value ?? defaultValue ?? "");
    const [draft, setDraft] = React.useState(outer);
    const [showDateError, setShowDateError] = React.useState(false);
    const controlled = value !== undefined;
    const textRef = React.useRef<HTMLInputElement | null>(null);
    const pickerRef = React.useRef<HTMLInputElement | null>(null);
    const pendingCaret = React.useRef<number | null>(null);
    const errorId = `${React.useId()}-date-error`;
    const minDate = typeof min === "string" && min ? min : undefined;
    const maxDate = typeof max === "string" && max ? max : undefined;
    const draftInvalid = draft !== "" && !isAcceptedDate(draft, minDate, maxDate);

    React.useEffect(() => {
      if (!controlled) return;
      setDraft(String(value ?? ""));
      setShowDateError(false);
      pendingCaret.current = null;
      textRef.current?.setCustomValidity("");
    }, [controlled, value]);

    React.useLayoutEffect(() => {
      if (pendingCaret.current === null) return;
      textRef.current?.setSelectionRange(pendingCaret.current, pendingCaret.current);
      pendingCaret.current = null;
    }, [draft]);

    const setRefs = (node: HTMLInputElement | null) => {
      textRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    };

    const updateCustomValidity = (next: string) => {
      const invalid = next !== "" && !isAcceptedDate(next, minDate, maxDate);
      textRef.current?.setCustomValidity(invalid ? DATE_INPUT_ERROR : "");
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value;
      // Formatera bara en sifferföljd som skrivs från början. Ett redan ifyllt datum
      // får behålla sina bindestreck medan år, månad eller dag redigeras var för sig.
      const next = /^\d{5,}$/.test(raw) || /^\d{4}-\d{3}$/.test(raw) ? formatDateDraft(raw) : raw;
      if (next !== raw) pendingCaret.current = next.length;
      e.target.value = next;
      setDraft(next);
      setShowDateError(false);
      updateCustomValidity(next);
      if (!isAcceptedDate(next, minDate, maxDate)) return;
      onChange?.(e);
    };

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      updateCustomValidity(draft);
      setShowDateError(draftInvalid);
      // Vissa adminfält sparar på blur. Skicka då bara hela giltiga datum eller en medveten tömning.
      if (!draftInvalid) onBlur?.(e);
    };

    const handlePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
      const next = e.target.value;
      setDraft(next);
      setShowDateError(false);
      pendingCaret.current = null;
      updateCustomValidity(next);
      if (textRef.current) textRef.current.value = next;
      onChange?.(e);
      textRef.current?.focus();
    };

    const openPicker = () => {
      const picker = pickerRef.current;
      if (!picker) return;
      picker.value = isAcceptedDate(draft) ? draft : "";
      try { picker.showPicker(); } catch { picker.focus(); }
    };

    return (
      <div className={cn("relative w-full", className)}>
        <input
          {...props}
          ref={setRefs}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={10}
          placeholder={placeholder || "ÅÅÅÅ-MM-DD"}
          disabled={disabled}
          value={draft}
          onChange={handleChange}
          onBlur={handleBlur}
          aria-invalid={draftInvalid || undefined}
          aria-describedby={[describedBy, showDateError && draftInvalid ? errorId : undefined].filter(Boolean).join(" ") || undefined}
          className={cn(INPUT_CLASS, "pr-10")}
        />
        <button
          type="button"
          onClick={openPicker}
          disabled={disabled}
          aria-label="Välj datum i kalendern"
          className="absolute right-0 top-0 flex h-10 w-10 items-center justify-center rounded-r-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          style={{ minHeight: 0 }}
        >
          <Calendar className="h-4 w-4" aria-hidden="true" />
        </button>
        <input
          ref={pickerRef}
          type="date"
          tabIndex={-1}
          aria-hidden="true"
          min={minDate}
          max={maxDate}
          onChange={handlePicked}
          className="pointer-events-none absolute bottom-0 right-0 h-0 w-0 opacity-0"
        />
        {showDateError && draftInvalid && (
          <p id={errorId} role="alert" className="mt-1 text-sm text-destructive">
            {DATE_INPUT_ERROR}
          </p>
        )}
      </div>
    );
  },
);
DateInput.displayName = "DateInput";

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    // Datum visas alltid som ÅÅÅÅ-MM-DD på hela sajten (Thomas 2026-12-21), därför eget datumfält.
    if (type === "date") return <DateInput ref={ref} className={className} {...props} />;
    return <input type={type} className={cn(INPUT_CLASS, className)} ref={ref} {...props} />;
  },
);
Input.displayName = "Input";

export { Input };
