import { describe, expect, it } from "vitest";
import { parseCredentials } from "./credentials-parse";

describe("parseCredentials", () => {
  it("reads accessToken and expiresAt from the Claude Code schema", () => {
    const raw = JSON.stringify({
      claudeAiOauth: { accessToken: "tok", expiresAt: 1_700_000_000_000 },
    });
    expect(parseCredentials(raw)).toEqual({
      accessToken: "tok",
      expiresAt: 1_700_000_000_000,
    });
  });

  it("defaults omitted expiresAt to 0", () => {
    const raw = JSON.stringify({ claudeAiOauth: { accessToken: "tok" } });
    expect(parseCredentials(raw)).toEqual({ accessToken: "tok", expiresAt: 0 });
  });

  it("returns null when accessToken is missing", () => {
    expect(parseCredentials(JSON.stringify({ claudeAiOauth: { expiresAt: 1 } }))).toBeNull();
    expect(parseCredentials(JSON.stringify({}))).toBeNull();
  });

  it("returns null on invalid JSON", () => {
    expect(parseCredentials("not-json")).toBeNull();
    expect(parseCredentials("")).toBeNull();
  });
});
