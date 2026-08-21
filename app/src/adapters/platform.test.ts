import { describe, expect, it } from "vitest";
import { isMac } from "./platform";

describe("isMac", () => {
  it("detects macOS platform strings", () => {
    expect(isMac("MacIntel", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)")).toBe(true);
    expect(isMac("MacARM", "Mozilla/5.0")).toBe(true);
  });

  it("rejects Windows and Linux", () => {
    expect(isMac("Win32", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe(false);
    expect(isMac("Linux x86_64", "Mozilla/5.0 (X11; Linux x86_64)")).toBe(false);
  });
});
