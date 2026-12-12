import axios, { type InternalAxiosRequestConfig } from "axios";

const baseURL = import.meta.env.VITE_API_URL || "/api";

export const getBackendOrigin = (): string => {
  const envUrl = (import.meta.env.VITE_API_URL || "").trim();
  if (!envUrl || envUrl.startsWith("/")) return "";
  return envUrl.replace(/\/api\/?$/, "").replace(/\/$/, "");
};

export const getMediaUrl = (path?: string | null): string => {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) {
    if (
      typeof window !== "undefined" &&
      !["localhost", "127.0.0.1"].includes(window.location.hostname) &&
      path.startsWith("http://localhost:8000")
    ) {
      const rel = path.slice("http://localhost:8000".length);
      const origin = getBackendOrigin();
      return origin ? `${origin}${rel}` : rel;
    }
    return path;
  }
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const origin = getBackendOrigin();
  return origin ? `${origin}${normalized}` : normalized;
};

/** Face endpoints load TensorFlow on the server and can take 30–90s on first request. */
export const FACE_REQUEST_TIMEOUT_MS = 120_000;

const PUBLIC_ENDPOINTS = [
  "/employees/login/",
  "/employees/admin-login/",
  "/employees/register/",
  "/employees/send-otp/",
  "/employees/reset-password/",
  "/employees/send-registration-otp/",
  "/employees/verify-registration-otp/",
];

const isPublicEndpoint = (url = "") =>
  PUBLIC_ENDPOINTS.some((endpoint) => url.includes(endpoint));

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) &&
  typeof value === "object" &&
  !(value instanceof FormData) &&
  !(value instanceof URLSearchParams);

const API = axios.create({
  baseURL,
  timeout: 30_000,
  headers: baseURL.includes("ngrok")
    ? {
        "ngrok-skip-browser-warning": "true",
      }
    : undefined,
});

const isJwtExpired = (token: string): boolean => {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return false;
    const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
    if (typeof payload.exp === "number") {
      return payload.exp * 1000 <= Date.now();
    }
    return false;
  } catch {
    return true;
  }
};

API.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (isPublicEndpoint(config.url)) return config;

  const token = localStorage.getItem("token");
  if (token && token !== "authenticated" && token !== "undefined") {
    if (isJwtExpired(token)) {
      localStorage.removeItem("token");
    } else {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  const employeeId = localStorage.getItem("employee_id");
  if (!employeeId || employeeId === "undefined") return config;

  const method = (config.method || "get").toLowerCase();
  if (method === "get" || method === "delete") {
    const params = isPlainObject(config.params) ? config.params : {};
    if (!params.employee_id && !params.employeeId) {
      config.params = { ...params, employee_id: employeeId };
    }
    return config;
  }

  if (!config.data) {
    config.data = { employee_id: employeeId };
  } else if (isPlainObject(config.data)) {
    if (!config.data.employee_id && !config.data.employeeId) {
      config.data = { ...config.data, employee_id: employeeId };
    }
  }

  return config;
});

export default API;
