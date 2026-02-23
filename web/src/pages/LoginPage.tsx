import { useState, type FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
	const { login } = useAuth();
	const navigate = useNavigate();

	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);

	const handleSubmit = async (e: FormEvent) => {
		e.preventDefault();
		setError("");
		setLoading(true);

		try {
			await login(email, password);
			navigate("/");
		} catch (err: unknown) {
			const msg =
				(err as { response?: { data?: { error?: string } } }).response?.data
					?.error || "Login failed";
			setError(msg);
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="login-page">
			<div className="login-card">
				<h1>VitalSense</h1>
				<p>Sign in to your dermatology dashboard</p>

				{error && (
					<div className="error-msg" role="alert">
						{error}
					</div>
				)}

				<form onSubmit={handleSubmit} aria-label="Sign in form">
					<div className="form-group">
						<label htmlFor="login-email">Email</label>
						<input
							id="login-email"
							type="email"
							className="form-input"
							value={email}
							onChange={(e) => setEmail(e.target.value)}
							placeholder="you@clinic.com"
							required
							autoComplete="email"
						/>
					</div>

					<div className="form-group">
						<label htmlFor="login-password">Password</label>
						<input
							id="login-password"
							type="password"
							className="form-input"
							value={password}
							onChange={(e) => setPassword(e.target.value)}
							placeholder="••••••••"
							required
							autoComplete="current-password"
						/>
					</div>

					<button
						type="submit"
						className="btn btn-primary"
						style={{ width: "100%" }}
						disabled={loading}>
						{loading ? "Signing in…" : "Sign In"}
					</button>
				</form>

				<p style={{ marginTop: 16, textAlign: "center", fontSize: "0.85rem" }}>
					Don't have an account? <Link to="/register">Register</Link>
				</p>
			</div>
		</div>
	);
}
