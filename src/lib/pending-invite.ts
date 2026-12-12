// Remembers a trainer's invite code (#356) while the user logs in, so they
// come back to the invite page afterwards. Per-tab and best-effort only.

const KEY = 'pendingInviteCode';

export function savePendingInvite(code: string) {
  try {
    sessionStorage.setItem(KEY, code);
  } catch {
    // storage unavailable (private mode etc.): the user can reopen the link
  }
}

/** Returns the saved code once and forgets it. */
export function takePendingInvite(): string | null {
  try {
    const code = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return code;
  } catch {
    return null;
  }
}
