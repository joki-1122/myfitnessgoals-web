export type AccountType = 'trainer' | 'athlete';

export function getAccountType(): AccountType {
  if (typeof window === 'undefined') return 'trainer';
  const stored = localStorage.getItem('accountType');
  return stored === 'athlete' || stored === 'client' ? 'athlete' : 'trainer';
}

export function isTrainer(): boolean {
  return getAccountType() === 'trainer';
}

export function isAthlete(): boolean {
  return getAccountType() === 'athlete';
}

const TRAINER_ONLY_PATTERNS = ['/trainer', '/affiliate', '/billing'];
const ATHLETE_ONLY_PATTERNS = ['/client'];
const SHARED_ROUTES = ['/trainers'];

export function isTrainerOnlyRoute(pathname: string): boolean {
  if (SHARED_ROUTES.some((route) => pathname.startsWith(route))) return false;
  return TRAINER_ONLY_PATTERNS.some((pattern) => pathname.startsWith(pattern));
}

export function isAthleteOnlyRoute(pathname: string): boolean {
  if (SHARED_ROUTES.some((route) => pathname.startsWith(route))) return false;
  return ATHLETE_ONLY_PATTERNS.some((pattern) => pathname.startsWith(pattern));
}

export function getHomeRoute(accountType: AccountType): string {
  return accountType === 'athlete' ? '/client/home' : '/home';
}
