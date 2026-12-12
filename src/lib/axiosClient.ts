import axios, {
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';
import { clearAuthStorage } from '@/lib/auth-utils';

interface TokenResponse {
  auth_token: string;
  refreshToken: string;
}

type RefreshCallback = (newAccessToken: string) => void;

export class AxiosInterceptor {
  private readonly axiosInstance: AxiosInstance;
  private isRefreshing: boolean;
  private refreshSubscribers: RefreshCallback[];
  private locale: string;

  constructor(locale: string, instanceConfig: AxiosRequestConfig = {}) {
    this.isRefreshing = false;
    this.refreshSubscribers = [];
    this.locale = locale;

    this.axiosInstance = axios.create({
      ...instanceConfig,
    });

    // Request interceptor
    this.axiosInstance.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        const url = config.url ?? '';
        const isPublicEndpoint =
          url.includes('accounts/login') ||
          url.includes('/register') ||
          url.includes('confirm-email') ||
          url.includes('reset-password');

        const accessToken = this.getAccessToken();
        if (accessToken && !isPublicEndpoint) {
          config.headers.Authorization = `Bearer ${accessToken}`;
        }
        if (this.locale) {
          config.headers['Accept-Language'] = this.locale;
        }
        return config;
      },
      (error) => Promise.reject(error),
    );

    // Response interceptor
    this.axiosInstance.interceptors.response.use(
      (response: AxiosResponse) => response,
      async (error) => {
        const originalRequest = error.config;
        const status = error.response?.status;

        // 401 — session is definitively invalid, redirect to login immediately.
        // Return a never-resolving promise so component catch blocks never fire
        // and no error toast/log appears during the navigation.
        // Exception: login endpoint 401 means wrong credentials — let it propagate.
        if (status === 401) {
          const url = originalRequest?.url ?? '';
          const isPublicEndpoint =
            url.includes('accounts/login') ||
            url.includes('/register') ||
            url.includes('confirm-email') ||
            url.includes('reset-password');
          if (!isPublicEndpoint) {
            this.clearAuthAndRedirect();
            return new Promise(() => {});
          }
          return Promise.reject(error);
        }

        // 422 with invalid_auth_token — attempt token refresh (legacy backend behaviour)
        if (
          error.response &&
          status === 422 &&
          error.response.data.message === 'invalid_auth_token' &&
          !originalRequest._retry
        ) {
          if (!this.isRefreshing) {
            this.isRefreshing = true;
            originalRequest._retry = true;

            try {
              const newTokens = await this.refreshTokens();
              this.setAccessToken(newTokens.auth_token);

              this.refreshSubscribers.forEach((callback) => callback(newTokens.auth_token));
              this.refreshSubscribers = [];

              originalRequest.headers.Authorization = `Bearer ${newTokens.auth_token}`;
              return this.axiosInstance(originalRequest);
            } catch {
              this.refreshSubscribers = [];
              this.clearAuthAndRedirect();
              return new Promise(() => {});
            } finally {
              this.isRefreshing = false;
            }
          }

          return new Promise((resolve, reject) => {
            this.refreshSubscribers.push((newAccessToken: string) => {
              originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
              originalRequest._retry = true;
              resolve(this.axiosInstance(originalRequest));
            });
            // Propagate refresh failure to queued requests
            void (async () => {
              try {
                await this.waitForRefresh();
              } catch (err) {
                reject(err);
              }
            })();
          });
        }

        return Promise.reject(error);
      },
    );

    // Bind shortcut methods
    this.get = this.axiosInstance.get.bind(this.axiosInstance);
    this.post = this.axiosInstance.post.bind(this.axiosInstance);
    this.put = this.axiosInstance.put.bind(this.axiosInstance);
    this.patch = this.axiosInstance.patch.bind(this.axiosInstance);
    this.delete = this.axiosInstance.delete.bind(this.axiosInstance);
  }

  private clearAuthAndRedirect(): void {
    clearAuthStorage();
    if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
      window.location.href = '/login';
    }
  }

  private waitForRefresh(): Promise<void> {
    return new Promise((resolve) => {
      const check = () => {
        if (!this.isRefreshing) resolve();
        else setTimeout(check, 50);
      };
      check();
    });
  }

  updateLocale(locale: string): void {
    this.locale = locale;
  }

  getAccessToken(): string | null {
    if (typeof window === 'undefined') {
      return null;
    }
    return localStorage.getItem('accessToken');
  }

  setAccessToken(token: string): void {
    if (typeof window === 'undefined') {
      return;
    }
    localStorage.setItem('accessToken', token);
  }

  getRefreshToken(): string | null {
    if (typeof window === 'undefined') {
      return null;
    }
    return localStorage.getItem('refreshToken');
  }

  setRefreshToken(token: string): void {
    if (typeof window === 'undefined') {
      return;
    }
    localStorage.setItem('refreshToken', token);
  }

  async refreshTokens(): Promise<TokenResponse> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    const response = await axios.get<TokenResponse>('/accounts/refresh-token', {
      baseURL: process.env['NEXT_PUBLIC_API_URL'] + '/api/v1',
      headers: {
        Authorization: refreshToken,
      },
    });

    return response.data;
  }

  // Axios shortcut methods, type-aware
  get: AxiosInstance['get'];
  post: AxiosInstance['post'];
  put: AxiosInstance['put'];
  patch: AxiosInstance['patch'];
  delete: AxiosInstance['delete'];
}

// Use internal Docker URL for server-side, public URL for client-side
const apiUrl = process.env['API_URL_INTERNAL'] || process.env['NEXT_PUBLIC_API_URL'] || '';

// Singleton per locale — prevents token refresh race conditions across concurrent requests
const clientCache = new Map<string, AxiosInterceptor>();

export function getClient(locale: string): AxiosInterceptor {
  if (!clientCache.has(locale)) {
    clientCache.set(
      locale,
      new AxiosInterceptor(locale, {
        baseURL: `${apiUrl}/api/v1`,
      }),
    );
  }
  return clientCache.get(locale)!;
}
