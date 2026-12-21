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
const DateInput = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, value, defaultValue, onChange, onBlur, min, max, disabled, placeholder, ...props }, ref) => {
    const outer = String(value ?? defaultValue ?? "");
    const [draft, setDraft] = React.useState(outer);
    const lastValid = React.useRef(outer);
    const controlled = value !== undefined;
    const textRef = React.useRef<HTMLInputElement | null>(null);
    const pickerRef = React.useRef<HTMLInputElement | null>(null);
    const minDate = typeof min === "string" && min ? min : undefined;
    const maxDate = typeof max === "string" && max ? max : undefined;

    React.useEffect(() => {
      if (!controlled) return;
      const next = String(value ?? "");
      lastValid.current = next;
      setDraft(next);
    }, [controlled, value]);

    const setRefs = (node: HTMLInputElement | null) => {
      textRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const next = formatDateDraft(e.target.value);
      e.target.value = next;
      setDraft(next);
      if (!isAcceptedDate(next, minDate, maxDate)) return;
      lastValid.current = next;
      onChange?.(e);
    };

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      if (!isAcceptedDate(draft, minDate, maxDate)) {
        e.target.value = lastValid.current;
        setDraft(lastValid.current);
      }
      onBlur?.(e);
    };

    const handlePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
      const next = e.target.value;
      setDraft(next);
      lastValid.current = next;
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
          className={cn(INPUT_CLASS, "pr-10")}
        />
        <button
          type="button"
          onClick={openPicker}
          disabled={disabled}
          aria-label="Välj datum i kalendern"
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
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
