import api, { setTokens, clearTokens } from "./api";
import type { AuthTokens, Dermatologist } from "../types";

export const authService = {
	async register(data: {
		name: string;
		email: string;
		password: string;
		license_number: string;
		specialization?: string;
		phone?: string;
	}): Promise<AuthTokens> {
		const res = await api.post<AuthTokens>("/api/auth/register", data);
		setTokens(res.data.access_token, res.data.refresh_token);
		return res.data;
	},

	async login(email: string, password: string): Promise<AuthTokens> {
		const res = await api.post<AuthTokens>("/api/auth/login", {
			email,
			password,
		});
		setTokens(res.data.access_token, res.data.refresh_token);
		return res.data;
	},

	async logout(refreshToken?: string): Promise<void> {
		try {
			await api.post("/api/auth/logout", { refresh_token: refreshToken });
		} catch {
			// logout even if API fails
		}
		clearTokens();
	},

	async me(): Promise<Dermatologist> {
		const res = await api.get<{ dermatologist: Dermatologist }>("/api/auth/me");
		return res.data.dermatologist;
	},

	async forgotPassword(
		email: string,
	): Promise<{ message: string; reset_token?: string }> {
		const res = await api.post("/api/auth/forgot-password", { email });
		return res.data;
	},

	async resetPassword(
		token: string,
		new_password: string,
	): Promise<{ message: string }> {
		const res = await api.post("/api/auth/reset-password", {
			token,
			new_password,
		});
		return res.data;
	},
};
