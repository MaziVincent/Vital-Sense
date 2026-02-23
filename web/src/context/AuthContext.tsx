import {
	createContext,
	useContext,
	useState,
	useEffect,
	useCallback,
	type ReactNode,
} from "react";
import { authService } from "../services/authService";
import { getAccessToken, clearTokens } from "../services/api";
import type { Dermatologist } from "../types";

interface AuthState {
	user: Dermatologist | null;
	loading: boolean;
	login: (email: string, password: string) => Promise<void>;
	register: (data: Parameters<typeof authService.register>[0]) => Promise<void>;
	logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
	const [user, setUser] = useState<Dermatologist | null>(null);
	const [loading, setLoading] = useState(true);

	// On mount, try to fetch the current user if we have a token
	useEffect(() => {
		const token = getAccessToken();
		if (!token) {
			setLoading(false);
			return;
		}
		authService
			.me()
			.then(setUser)
			.catch(() => clearTokens())
			.finally(() => setLoading(false));
	}, []);

	const login = useCallback(async (email: string, password: string) => {
		const { dermatologist } = await authService.login(email, password);
		setUser(dermatologist);
	}, []);

	const register = useCallback(
		async (data: Parameters<typeof authService.register>[0]) => {
			const { dermatologist } = await authService.register(data);
			setUser(dermatologist);
		},
		[],
	);

	const logout = useCallback(async () => {
		await authService.logout();
		setUser(null);
	}, []);

	return (
		<AuthContext.Provider value={{ user, loading, login, register, logout }}>
			{children}
		</AuthContext.Provider>
	);
}

export function useAuth(): AuthState {
	const ctx = useContext(AuthContext);
	if (!ctx) throw new Error("useAuth must be used within AuthProvider");
	return ctx;
}
