import { AxiosError } from 'axios';

/**
 * Backend Error Response structure
 * Based on your backend's standardized error format
 */
interface BackendErrorResponse {
  error?: {
    code?: string;
    type?: string;
    message?: string;
    request_id?: string;
    fields?: Record<string, string>;
  };
  // Flat RFC 7807 / Problem Details format
  title?: string;
  code?: string;
  detail?: string;
  fields?: Record<string, string>;
  request_id?: string;
  // Legacy format support
  message?: string;
}

/**
 * Extract a user-friendly error message from an API error
 * Best Practices:
 * - Display error.message directly (it's translated and user-friendly)
 * - Use error.code for conditional logic
 * - Log error.request_id for support tickets
 * - Handle field-level errors from error.fields
 *
 * @param error - The error object from axios or other sources
 * @param fallbackMessage - Default message if no specific error is found
 * @returns A user-friendly error message
 */
export function getErrorMessage(
  error: unknown,
  fallbackMessage: string = 'An unexpected error occurred',
): string {
  // Handle Axios errors
  if (error && typeof error === 'object' && 'response' in error) {
    const axiosError = error as AxiosError<BackendErrorResponse>;

    // Check for response data
    if (axiosError.response?.data) {
      const data = axiosError.response.data;

      // Primary: Check for standardized error format
      if (data.error?.message) {
        // Log request_id for debugging in development only
        if (data.error.request_id && process.env.NODE_ENV === 'development') {
          console.info(`[Request ID: ${data.error.request_id}] ${data.error.message}`);
        }
        return data.error.message;
      }

      // Handle field-level validation errors
      if (data.error?.fields && typeof data.error.fields === 'object') {
        const fieldErrors = Object.entries(data.error.fields)
          .map(([field, message]) => `${field}: ${message}`)
          .join(', ');
        if (fieldErrors) {
          return fieldErrors;
        }
      }

      // Flat RFC 7807 / Problem Details format.
      // `detail` is the human-readable, localized explanation; the machine code lives
      // in `code`. A few endpoints misuse `detail` to carry a bare machine code
      // (e.g. "url_platform_mismatch"). Detect that shape — a value equal to `code`,
      // or a lone snake_case/lowercase identifier — and fall back to the generic
      // `title` for it instead of surfacing a raw code to the user.
      if (data.detail) {
        const looksLikeCode =
          data.detail === data.code || /^[a-z0-9]+(?:_[a-z0-9]+)*$/.test(data.detail);
        if (!looksLikeCode) return data.detail;
      }
      if (data.title) {
        return data.title;
      }

      // Legacy format support
      if (data.message) return data.message;
      if (data.detail) return data.detail;
    }

    // Handle specific error types for redirect logic
    if (axiosError.response?.status === 401) {
      // UNAUTHORIZED - frontend should redirect to login
      return 'Session expired. Please log in again.';
    }

    // Network error
    if ('message' in axiosError && axiosError.message === 'Network Error') {
      return 'Network error. Please check your internet connection.';
    }

    // Request timeout
    if ('code' in axiosError && axiosError.code === 'ECONNABORTED') {
      return 'Request timeout. Please try again.';
    }

    // Fallback to axios message
    if ('message' in axiosError && axiosError.message) {
      return axiosError.message;
    }
  }

  // Handle standard Error objects
  if (error instanceof Error) {
    return error.message || fallbackMessage;
  }

  // Handle string errors
  if (typeof error === 'string') {
    return error;
  }

  return fallbackMessage;
}

/**
 * Get the error code from the backend error response
 * Useful for conditional logic (e.g., handling specific error types)
 */
export function getErrorCode(error: unknown): string | null {
  if (error && typeof error === 'object' && 'response' in error) {
    const axiosError = error as AxiosError<BackendErrorResponse>;
    return axiosError.response?.data?.error?.code || null;
  }
  return null;
}

/**
 * Get the request ID from the backend error response
 * Useful for support tickets and debugging
 */
export function getRequestId(error: unknown): string | null {
  if (error && typeof error === 'object' && 'response' in error) {
    const axiosError = error as AxiosError<BackendErrorResponse>;
    return axiosError.response?.data?.error?.request_id || null;
  }
  return null;
}

/**
 * Check if the error is an UNAUTHORIZED error (should redirect to login)
 */
export function isUnauthorizedError(error: unknown): boolean {
  if (error && typeof error === 'object' && 'response' in error) {
    const axiosError = error as AxiosError<BackendErrorResponse>;
    return (
      axiosError.response?.status === 401 ||
      axiosError.response?.data?.error?.type === 'UNAUTHORIZED'
    );
  }
  return false;
}

/**
 * Get field-level validation errors
 * Returns a map of field names to error messages
 */
export function getFieldErrors(error: unknown): Record<string, string> | null {
  if (error && typeof error === 'object' && 'response' in error) {
    const axiosError = error as AxiosError<BackendErrorResponse>;
    return axiosError.response?.data?.error?.fields || null;
  }
  return null;
}

/**
 * Get the `fields` extension of a flat RFC 7807 error, e.g. `{ field: "phone", max: 20 }`
 * for a single invalid field or `{ bio: "bio_required", tags: "tags_required" }` when
 * several requirements are missing.
 */
export function getErrorFields(error: unknown): Record<string, unknown> | null {
  if (error && typeof error === 'object' && 'response' in error) {
    const axiosError = error as AxiosError<{ fields?: Record<string, unknown> }>;
    return axiosError.response?.data?.fields ?? null;
  }
  return null;
}

/**
 * Get the detail code from a flat RFC 7807 error response (e.g., "url_platform_mismatch")
 */
export function getErrorDetail(error: unknown): string | null {
  if (error && typeof error === 'object' && 'response' in error) {
    const axiosError = error as AxiosError<BackendErrorResponse>;
    return axiosError.response?.data?.detail || null;
  }
  return null;
}

/**
 * Get a toast-friendly error message (shorter version)
 */
export function getToastErrorMessage(error: unknown): string {
  const message = getErrorMessage(error);
  // Truncate very long messages for toasts
  if (message.length > 150) {
    return message.substring(0, 147) + '...';
  }
  return message;
}
