import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DATE_INPUT_ERROR, Input } from "@/components/ui/input";

function ControlledDate({ initialValue, onValue }: { initialValue: string; onValue: (value: string) => void }) {
  const [value, setValue] = useState(initialValue);
  return (
    <Input
      type="date"
      aria-label="Datum"
      value={value}
      onChange={(event) => {
        onValue(event.target.value);
        setValue(event.target.value);
      }}
    />
  );
}

/** Simulerar att text ersätter markeringen och lämnar markören direkt efter den nya texten. */
function typeText(input: HTMLInputElement, text: string) {
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? start;
  const raw = `${input.value.slice(0, start)}${text}${input.value.slice(end)}`;
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  setValue?.call(input, raw);
  input.setSelectionRange(start + text.length, start + text.length);
  fireEvent.change(input);
}

describe("redigering av datumfält", () => {
  it("sätter in bindestreck utan att flytta markören när ett nytt datum skrivs", () => {
    const onValue = vi.fn();
    render(<ControlledDate initialValue="" onValue={onValue} />);
    const input = screen.getByLabelText("Datum") as HTMLInputElement;
    input.focus();
    input.setSelectionRange(0, 0);

    for (const digit of "20261222") typeText(input, digit);

    expect(input).toHaveValue("2026-12-22");
    expect(onValue).toHaveBeenCalledTimes(1);
    expect(onValue).toHaveBeenLastCalledWith("2026-12-22");
  });

  it("byter markerad månad utan att blanda om siffrorna", () => {
    const onValue = vi.fn();
    render(<ControlledDate initialValue="2026-12-21" onValue={onValue} />);
    const input = screen.getByLabelText("Datum") as HTMLInputElement;
    input.focus();
    input.setSelectionRange(5, 7);

    typeText(input, "11");

    expect(input).toHaveValue("2026-11-21");
    expect(onValue).toHaveBeenCalledTimes(1);
    expect(onValue).toHaveBeenLastCalledWith("2026-11-21");
  });

  it("behåller ett halvredigerat år med synligt fel och blockerar formulärsändning", () => {
    const onValue = vi.fn();
    render(<ControlledDate initialValue="2026-12-21" onValue={onValue} />);
    const input = screen.getByLabelText("Datum") as HTMLInputElement;
    input.focus();
    input.setSelectionRange(3, 4);

    typeText(input, "");
    fireEvent.blur(input);

    expect(input).toHaveValue("202-12-21");
    expect(onValue).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(DATE_INPUT_ERROR);
    expect(input.validationMessage).toBe(DATE_INPUT_ERROR);
    expect(input.checkValidity()).toBe(false);

    input.focus();
    input.setSelectionRange(0, 3);
    typeText(input, "2027");
    expect(input).toHaveValue("2027-12-21");
    expect(input.checkValidity()).toBe(true);
    expect(onValue).toHaveBeenLastCalledWith("2027-12-21");
  });

  it("sparar inte ett ogiltigt utkast i fält som uppdaterar när fokus lämnas", () => {
    const onBlur = vi.fn();
    render(<Input type="date" aria-label="Mötestid" defaultValue="2026-12-21" onBlur={onBlur} />);
    const input = screen.getByLabelText("Mötestid") as HTMLInputElement;
    input.focus();
    input.setSelectionRange(3, 4);

    typeText(input, "");
    fireEvent.blur(input);
    expect(onBlur).not.toHaveBeenCalled();

    input.focus();
    input.setSelectionRange(0, 3);
    typeText(input, "2027");
    fireEvent.blur(input);
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(onBlur.mock.calls[0][0].target.value).toBe("2027-12-21");
  });
});
