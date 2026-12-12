import { toast } from 'sonner';

export function handleError(e: unknown, t?: (key: string) => string) {
  console.error('An error occurred:', e);

  const message =
    e && typeof e === 'object' && 'message' in e && typeof e.message === 'string'
      ? e.message
      : t?.('An unexpected error occurred') || 'An unexpected error occurred';

  toast(t?.('Error') || 'Error', {
    description: message,
  });
}
