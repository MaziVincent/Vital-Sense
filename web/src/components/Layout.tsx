import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Layout() {
	const { user, logout } = useAuth();
	const navigate = useNavigate();

	const handleLogout = async () => {
		await logout();
		navigate("/login");
	};

	return (
		<div className="app-layout">
			<aside className="sidebar" role="navigation" aria-label="Main navigation">
				<div className="sidebar-brand">
					<h1>VitalSense</h1>
					<p>Dermatology Dashboard</p>
				</div>

				<nav className="sidebar-nav" aria-label="Primary">
					<NavLink
						to="/"
						end
						className={({ isActive }) =>
							`sidebar-link ${isActive ? "active" : ""}`
						}>
						<span aria-hidden="true">📊</span> Dashboard
					</NavLink>
					<NavLink
						to="/patients"
						className={({ isActive }) =>
							`sidebar-link ${isActive ? "active" : ""}`
						}>
						<span aria-hidden="true">👥</span> Patients
					</NavLink>
					<NavLink
						to="/analyses"
						className={({ isActive }) =>
							`sidebar-link ${isActive ? "active" : ""}`
						}>
						<span aria-hidden="true">🔬</span> Analyses
					</NavLink>
				</nav>

				<div className="sidebar-footer">
					<div style={{ marginBottom: 8 }}>
						<strong>{user?.name}</strong>
						<br />
						<span style={{ fontSize: "0.75rem" }}>{user?.email}</span>
					</div>
					<button
						className="btn btn-outline btn-sm"
						onClick={handleLogout}
						style={{ width: "100%" }}
						aria-label="Sign out of your account">
						Sign Out
					</button>
				</div>
			</aside>

			<main
				id="main-content"
				className="main-content"
				role="main"
				tabIndex={-1}>
				<Outlet />
			</main>
		</div>
	);
}
