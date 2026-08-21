// One Claude Code credential store per platform. macOS: Keychain first, then
// the plaintext file. Windows/Linux: the file only — never spawn `security`.
// Refresh writes back to whichever store we read, so a parallel `claude`
// session stays on the rotated token.

import { readTextFile, writeTextFile } from "@tauri-apps/plugin-fs";
import { readKeychainItem, writeKeychainItem } from "./keychain";
import { claudePath } from "./paths";
import { isMac } from "./platform";

export type CredStore =
  | { kind: "keychain"; account: string; secret: string }
  | { kind: "file"; secret: string };

const fromFile = async (): Promise<CredStore | null> => {
  const secret = await readTextFile(await claudePath(".credentials.json"));
  return secret.trim() ? { kind: "file", secret } : null;
};

export const readCredStore = async (): Promise<CredStore | null> => {
  if (isMac()) {
    try {
      const item = await readKeychainItem();
      if (item) return { kind: "keychain", account: item.account, secret: item.secret };
    } catch {
      // Keychain locked/denied/absent: fall through to the file.
    }
  }
  try {
    return await fromFile();
  } catch {
    return null;
  }
};

export const writeCredStore = async (store: CredStore, secret: string): Promise<boolean> => {
  if (store.kind === "keychain") return writeKeychainItem(store.account, secret);
  try {
    await writeTextFile(await claudePath(".credentials.json"), secret);
    return true;
  } catch {
    return false;
  }
};
