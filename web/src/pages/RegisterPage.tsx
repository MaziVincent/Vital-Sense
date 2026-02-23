import { useState, type FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function RegisterPage() {
	const { register } = useAuth();
	const navigate = useNavigate();

	const [form, setForm] = useState({
		name: "",
		email: "",
		password: "",
		license_number: "",
		specialization: "Dermatology",
		phone: "",
	});
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);

	const update = (key: string, value: string) =>
		setForm((f) => ({ ...f, [key]: value }));

	const handleSubmit = async (e: FormEvent) => {
		e.preventDefault();
		setError("");
		setLoading(true);

		try {
			await register(form);
			navigate("/");
		} catch (err: unknown) {
			const msg =
				(err as { response?: { data?: { error?: string } } }).response?.data
					?.error || "Registration failed";
			setError(msg);
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="login-page">
			<div className="login-card" style={{ maxWidth: 480 }}>
				<h1>Create Account</h1>
				<p>Register as a dermatologist</p>

				{error && (
					<div className="error-msg" role="alert">
						{error}
					</div>
				)}

				<form onSubmit={handleSubmit} aria-label="Registration form">
					<div className="form-group">
						<label htmlFor="reg-name">Full Name *</label>
						<input
							id="reg-name"
							className="form-input"
							value={form.name}
							onChange={(e) => update("name", e.target.value)}
							required
							autoComplete="name"
						/>
					</div>

					<div className="form-row">
						<div className="form-group">
							<label htmlFor="reg-email">Email *</label>
							<input
								id="reg-email"
								type="email"
								className="form-input"
								value={form.email}
								onChange={(e) => update("email", e.target.value)}
								required
								autoComplete="email"
							/>
						</div>
						<div className="form-group">
							<label htmlFor="reg-password">Password *</label>
							<input
								id="reg-password"
								type="password"
								className="form-input"
								value={form.password}
								onChange={(e) => update("password", e.target.value)}
								minLength={8}
								required
								autoComplete="new-password"
							/>
						</div>
					</div>

					<div className="form-row">
						<div className="form-group">
							<label htmlFor="reg-license">License Number *</label>
							<input
								id="reg-license"
								className="form-input"
								value={form.license_number}
								onChange={(e) => update("license_number", e.target.value)}
								required
							/>
						</div>
						<div className="form-group">
							<label htmlFor="reg-spec">Specialization</label>
							<input
								id="reg-spec"
								className="form-input"
								value={form.specialization}
								onChange={(e) => update("specialization", e.target.value)}
							/>
						</div>
					</div>

					<div className="form-group">
						<label htmlFor="reg-phone">Phone</label>
						<input
							id="reg-phone"
							className="form-input"
							value={form.phone}
							onChange={(e) => update("phone", e.target.value)}
							autoComplete="tel"
						/>
					</div>

					<button
						type="submit"
						className="btn btn-primary"
						style={{ width: "100%" }}
						disabled={loading}>
						{loading ? "Creating Account…" : "Create Account"}
					</button>
				</form>

				<p style={{ marginTop: 16, textAlign: "center", fontSize: "0.85rem" }}>
					Already have an account? <Link to="/login">Sign In</Link>
				</p>
			</div>
		</div>
	);
}
