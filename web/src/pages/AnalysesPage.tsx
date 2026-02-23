import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { analysisService } from "../services/analysisService";
import {
	RiskBadge,
	StatusBadge,
	formatDateTime,
	patientName,
} from "../components/Shared";
import type { Analysis, AnalysisStatus, RiskLevel, Pagination } from "../types";

export default function AnalysesPage() {
	const [analyses, setAnalyses] = useState<Analysis[]>([]);
	const [pagination, setPagination] = useState<Pagination | null>(null);
	const [loading, setLoading] = useState(true);
	const navigate = useNavigate();
	const [searchParams, setSearchParams] = useSearchParams();

	const statusFilter = (searchParams.get("status") as AnalysisStatus) || "";
	const riskFilter = (searchParams.get("risk_level") as RiskLevel) || "";

	const fetchAnalyses = async (page = 1) => {
		setLoading(true);
		try {
			const data = await analysisService.list({
				status: statusFilter || undefined,
				risk_level: riskFilter || undefined,
				page,
			});
			setAnalyses(data.analyses);
			setPagination(data.pagination);
		} catch (err) {
			console.error(err);
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		fetchAnalyses(1);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [statusFilter, riskFilter]);

	const setFilter = (key: string, value: string) => {
		const params = new URLSearchParams(searchParams);
		if (value) params.set(key, value);
		else params.delete(key);
		setSearchParams(params);
	};

	return (
		<>
			<div className="page-header">
				<h2>Analyses</h2>
				<button
					className="btn btn-primary"
					onClick={() => navigate("/analyses/new")}
					aria-label="Create new analysis">
					+ New Analysis
				</button>
			</div>

			{/* ── Filters ── */}
			<div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
				<select
					className="form-input"
					style={{ width: 180 }}
					value={statusFilter}
					onChange={(e) => setFilter("status", e.target.value)}>
					<option value="">All Statuses</option>
					<option value="pending_review">Pending Review</option>
					<option value="reviewed">Reviewed</option>
					<option value="flagged">Flagged</option>
					<option value="archived">Archived</option>
				</select>

				<select
					className="form-input"
					style={{ width: 160 }}
					value={riskFilter}
					onChange={(e) => setFilter("risk_level", e.target.value)}>
					<option value="">All Risk Levels</option>
					<option value="Low">Low</option>
					<option value="Moderate">Moderate</option>
					<option value="High">High</option>
				</select>
			</div>

			{/* ── Table ── */}
			<div className="card">
				{loading ? (
					<div className="loading">Loading analyses…</div>
				) : analyses.length === 0 ? (
					<div className="empty-state">
						<p>No analyses match the current filters</p>
					</div>
				) : (
					<>
						<div className="table-wrapper">
							<table>
								<thead>
									<tr>
										<th>Patient</th>
										<th>Probability</th>
										<th>Risk</th>
										<th>Status</th>
										<th>Source</th>
										<th>Date</th>
									</tr>
								</thead>
								<tbody>
									{analyses.map((a) => (
										<tr
											key={a.id}
											onClick={() => navigate(`/analyses/${a.id}`)}>
											<td style={{ fontWeight: 500 }}>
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
											<td>{a.source}</td>
											<td>{formatDateTime(a.created_at)}</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>

						{pagination && pagination.pages > 1 && (
							<div
								style={{
									display: "flex",
									justifyContent: "center",
									gap: 8,
									marginTop: 16,
								}}>
								{Array.from({ length: pagination.pages }, (_, i) => (
									<button
										key={i}
										className={`btn btn-sm ${pagination.page === i + 1 ? "btn-primary" : "btn-outline"}`}
										onClick={() => fetchAnalyses(i + 1)}>
										{i + 1}
									</button>
								))}
							</div>
						)}
					</>
				)}
			</div>
		</>
	);
}
