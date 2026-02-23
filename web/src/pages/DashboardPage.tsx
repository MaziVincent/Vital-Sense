import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { analysisService } from "../services/analysisService";
import {
	RiskBadge,
	StatusBadge,
	formatDateTime,
	patientName,
} from "../components/Shared";
import type { DashboardStats } from "../types";

export default function DashboardPage() {
	const [stats, setStats] = useState<DashboardStats | null>(null);
	const [loading, setLoading] = useState(true);
	const navigate = useNavigate();

	useEffect(() => {
		analysisService
			.stats()
			.then(setStats)
			.catch(console.error)
			.finally(() => setLoading(false));
	}, []);

	if (loading) return <div className="loading">Loading dashboard…</div>;
	if (!stats) return <div className="error-msg">Failed to load dashboard</div>;

	return (
		<>
			<div className="page-header">
				<h2>Dashboard</h2>
			</div>

			{/* ── Stats ── */}
			<div className="stats-grid">
				<div className="stat-card">
					<div className="stat-value">{stats.total_patients}</div>
					<div className="stat-label">Total Patients</div>
				</div>
				<div className="stat-card">
					<div className="stat-value">{stats.total_analyses}</div>
					<div className="stat-label">Total Analyses</div>
				</div>
				<div className="stat-card">
					<div className="stat-value" style={{ color: "var(--primary)" }}>
						{stats.pending_review}
					</div>
					<div className="stat-label">Pending Review</div>
				</div>
				<div className="stat-card">
					<div className="stat-value" style={{ color: "var(--danger)" }}>
						{stats.risk_breakdown.High}
					</div>
					<div className="stat-label">High Risk</div>
				</div>
			</div>

			{/* ── Risk breakdown ── */}
			<div
				style={{
					display: "grid",
					gridTemplateColumns: "1fr 1fr",
					gap: 16,
					marginBottom: 24,
				}}>
				<div className="card">
					<div className="card-header">
						<h3>Risk Breakdown</h3>
					</div>
					<div style={{ display: "flex", gap: 24 }}>
						{(["Low", "Moderate", "High"] as const).map((level) => (
							<div key={level} style={{ flex: 1, textAlign: "center" }}>
								<div style={{ fontSize: "1.8rem", fontWeight: 700 }}>
									{stats.risk_breakdown[level]}
								</div>
								<RiskBadge level={level} />
							</div>
						))}
					</div>
				</div>

				<div className="card">
					<div className="card-header">
						<h3>Quick Actions</h3>
					</div>
					<div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
						<button
							className="btn btn-primary"
							onClick={() => navigate("/patients")}>
							👥 View Patients
						</button>
						<button
							className="btn btn-outline"
							onClick={() => navigate("/analyses?status=pending_review")}>
							🔬 Review Pending Analyses
						</button>
					</div>
				</div>
			</div>

			{/* ── Recent high risk ── */}
			<div className="card">
				<div className="card-header">
					<h3>Recent High-Risk Analyses</h3>
				</div>
				{stats.recent_high_risk.length === 0 ? (
					<div className="empty-state">
						<p>No high-risk analyses found</p>
					</div>
				) : (
					<div className="table-wrapper">
						<table>
							<thead>
								<tr>
									<th>Patient</th>
									<th>Probability</th>
									<th>Risk</th>
									<th>Status</th>
									<th>Date</th>
								</tr>
							</thead>
							<tbody>
								{stats.recent_high_risk.map((a) => (
									<tr key={a.id} onClick={() => navigate(`/analyses/${a.id}`)}>
										<td>
											{typeof a.patient === "object"
												? patientName(a.patient)
												: "—"}
										</td>
										<td>{(a.probability * 100).toFixed(1)}%</td>
										<td>
											<RiskBadge level={a.risk_level} />
										</td>
										<td>
											<StatusBadge status={a.status} />
										</td>
										<td>{formatDateTime(a.created_at)}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</div>
		</>
	);
}
