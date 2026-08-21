// Read-only access to the Claude OAuth token. macOS: Keychain first (where
// Claude Code stores it), then `~/.claude/.credentials.json`. Windows/Linux:
// the file only. This module NEVER writes: refreshing the token (the only path
// that could disturb a live `claude` session) lives in `refresh.ts`.

import { readCredStore } from "./cred-store";
import { type Credentials, parseCredentials } from "./credentials-parse";

export type { Credentials } from "./credentials-parse";
export { parseCredentials } from "./credentials-parse";

export const readCredentials = async (): Promise<Credentials | null> => {
  const store = await readCredStore();
  return store ? parseCredentials(store.secret) : null;
};
