const AUTH_STORAGE_KEYS = [
  'accessToken',
  'refreshToken',
  'accountType',
  'user_id',
  'first_name',
  'last_name',
  'sex',
  'date_of_birth',
] as const;

export function clearAuthStorage(): void {
  if (typeof window === 'undefined') return;
  AUTH_STORAGE_KEYS.forEach((k) => localStorage.removeItem(k));
}
