// Schema shared by the macOS Keychain blob and `~/.claude/.credentials.json`.
// Kept Tauri-free so the parser can be unit-tested in Node.

export interface Credentials {
  accessToken: string;
  expiresAt: number; // ms epoch; 0 when the source omits it
}

interface CredFile {
  claudeAiOauth?: { accessToken?: string; expiresAt?: number };
}

export const parseCredentials = (raw: string): Credentials | null => {
  try {
    const oauth = (JSON.parse(raw) as CredFile).claudeAiOauth;
    if (!oauth?.accessToken) return null;
    return { accessToken: oauth.accessToken, expiresAt: oauth.expiresAt ?? 0 };
  } catch {
    return null;
  }
};
