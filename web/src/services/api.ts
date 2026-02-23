import axios, { type InternalAxiosRequestConfig } from "axios";

const API_BASE = import.meta.env.VITE_API_URL || "";

const api = axios.create({
	baseURL: API_BASE,
	headers: { "Content-Type": "application/json" },
	withCredentials: true, // send httpOnly cookies with every request
});

/* ── Token management ── */
// Access token stays in memory/localStorage (short-lived, OK for XSS tradeoff).
// Refresh token is in an httpOnly cookie set by the server — never stored in JS.

const TOKEN_KEY = "vs_access_token";

export function getAccessToken(): string | null {
	return localStorage.getItem(TOKEN_KEY);
}

export function setAccessToken(token: string): void {
	localStorage.setItem(TOKEN_KEY, token);
}

export function clearTokens(): void {
	localStorage.removeItem(TOKEN_KEY);
}

// Kept for backward compat — mobile clients may still pass refresh in body
export function setTokens(access: string, _refresh?: string): void {
	setAccessToken(access);
}

export function getRefreshToken(): string | null {
	return null; // refresh token is in httpOnly cookie now
}

/* ── Request interceptor: attach Authorization header ── */
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
	const token = getAccessToken();
	if (token && config.headers) {
		config.headers.Authorization = `Bearer ${token}`;
	}
	return config;
});

/* ── Response interceptor: auto-refresh on 401 ── */
let refreshPromise: Promise<string> | null = null;

api.interceptors.response.use(
	(res) => res,
	async (error) => {
		const original = error.config;

		if (
			error.response?.status === 401 &&
			error.response?.data?.code === "TOKEN_EXPIRED" &&
			!original._retry
		) {
			original._retry = true;

			if (!refreshPromise) {
				refreshPromise = (async () => {
					// Refresh token is sent automatically via httpOnly cookie (withCredentials: true)
					const { data } = await axios.post(
						`${API_BASE || window.location.origin}/api/auth/refresh`,
						{},
						{ withCredentials: true },
					);

					setAccessToken(data.access_token);
					return data.access_token;
				})().finally(() => {
					refreshPromise = null;
				});
			}

			try {
				const newToken = await refreshPromise;
				original.headers.Authorization = `Bearer ${newToken}`;
				return api(original);
			} catch {
				clearTokens();
				window.location.href = "/login";
				return Promise.reject(error);
			}
		}

		return Promise.reject(error);
	},
);

export default api;
