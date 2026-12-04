import { beforeEach, describe, expect, it } from "vitest";
import { getActiveStaffToken } from "../staffSession";

const now = 1_800_000_000_000;
const token = (exp: number) => `header.${btoa(JSON.stringify({ exp }))}.signature`;

describe("staff statistics request guard", () => {
  beforeEach(() => sessionStorage.clear());
  it("does not send an expired admin session", () => {
    sessionStorage.setItem("admin_token", token(now / 1000 - 1));
    expect(getActiveStaffToken(sessionStorage, now)).toBeNull();
    expect(sessionStorage.getItem("admin_token")).toBeNull();
  });
  it("uses the active editor session instead of an expired admin session", () => {
    sessionStorage.setItem("admin_token", token(now / 1000 - 1));
    const active = token(now / 1000 + 60);
    sessionStorage.setItem("editor_token", active);
    expect(getActiveStaffToken(sessionStorage, now)).toBe(active);
  });
  it("honours the stored session expiry even when the JWT has time left", () => {
    sessionStorage.setItem("admin_token", token(now / 1000 + 60));
    sessionStorage.setItem("admin_token_expiry", String(now));
    expect(getActiveStaffToken(sessionStorage, now)).toBeNull();
  });
  it("rejects malformed tokens and unavailable storage", () => {
    sessionStorage.setItem("admin_token", "invalid");
    expect(getActiveStaffToken(sessionStorage, now)).toBeNull();
    expect(getActiveStaffToken({ getItem() { throw new Error("blocked"); }, removeItem() {} }, now)).toBeNull();
  });
});