import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 10_000,
  withCredentials: true,
});

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };

let refreshPromise: Promise<void> | null = null;
const sessionExpiredHandlers = new Set<() => void>();

export function setSessionExpiredHandler(handler: () => void) {
  sessionExpiredHandlers.add(handler);
  return () => {
    sessionExpiredHandlers.delete(handler);
  };
}

function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = api
      .post("/api/v1/auth/refresh")
      .then(() => {})
      .catch((error) => {
        sessionExpiredHandlers.forEach((handler) => handler());
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

const AUTH_PATHS = ["/auth/login", "/auth/refresh", "/auth/logout", "/auth/activate"];

// Works for relative paths, absolute URLs, query strings, hashes and trailing
// slashes, regardless of the API version prefix.
function isAuthPath(url = "") {
  const path = url.split(/[?#]/)[0].replace(/\/+$/, "");
  return AUTH_PATHS.some((p) => path.endsWith(p));
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetryConfig | undefined;

    if (
      error.response?.status !== 401 ||
      !config ||
      config._retry ||
      isAuthPath(config.url)
    ) {
      return Promise.reject(error);
    }

    try {
      await refreshSession();
      config._retry = true;
      return api(config);
    } catch {
      return Promise.reject(error);
    }
  },
);

export default api;
