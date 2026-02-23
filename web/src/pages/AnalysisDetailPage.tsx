import { useEffect, useState, type FormEvent } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { analysisService } from "../services/analysisService";
import {
	RiskBadge,
	StatusBadge,
	ProbabilityBar,
	formatDateTime,
	patientName,
} from "../components/Shared";
import type { Analysis, AnalysisStatus } from "../types";

export default function AnalysisDetailPage() {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const [analysis, setAnalysis] = useState<Analysis | null>(null);
	const [loading, setLoading] = useState(true);
	const [reviewOpen, setReviewOpen] = useState(false);

	useEffect(() => {
		if (!id) return;
		analysisService
			.get(id)
			.then((data) => setAnalysis(data.analysis))
			.catch(console.error)
			.finally(() => setLoading(false));
	}, [id]);

	if (loading) return <div className="loading">Loading analysis…</div>;
	if (!analysis) return <div className="error-msg">Analysis not found</div>;

	const ma = analysis.medgemma_analysis;
	const patLabel =
		typeof analysis.patient === "object"
			? patientName(analysis.patient)
			: "Unknown patient";

	return (
		<>
			<div className="page-header">
				<div>
					<button
						className="btn btn-outline btn-sm"
						onClick={() => navigate(-1)}
						style={{ marginBottom: 8 }}>
						← Back
					</button>
					<h2>Analysis Detail</h2>
				</div>
				<div style={{ display: "flex", gap: 8 }}>
					<button
						className="btn btn-primary"
						onClick={() => setReviewOpen(true)}>
						Review / Update Status
					</button>
				</div>
			</div>

			{/* ── Overview card ── */}
			<div
				style={{
					display: "grid",
					gridTemplateColumns: "2fr 1fr",
					gap: 16,
					marginBottom: 24,
				}}>
				<div className="card">
					<div className="card-header">
						<h3>Overview</h3>
						<StatusBadge status={analysis.status} />
					</div>
					<div className="detail-grid">
						<div className="detail-item">
							<label>Patient</label>
							<p
								style={{ cursor: "pointer", color: "var(--primary)" }}
								onClick={() => {
									if (typeof analysis.patient === "object") {
										navigate(
											`/patients/${(analysis.patient as { _id: string })._id}`,
										);
									}
								}}>
								{patLabel}
							</p>
						</div>
						<div className="detail-item">
							<label>Date</label>
							<p>{formatDateTime(analysis.created_at)}</p>
						</div>
						<div className="detail-item">
							<label>Source</label>
							<p>{analysis.source}</p>
						</div>
						<div className="detail-item">
							<label>Body Location</label>
							<p>{analysis.body_location || "—"}</p>
						</div>
					</div>

					{analysis.lesion_description && (
						<div style={{ marginTop: 12 }}>
							<label
								style={{
									fontSize: "0.75rem",
									textTransform: "uppercase",
									color: "var(--text-muted)",
									fontWeight: 600,
								}}>
								Lesion Description
							</label>
							<p style={{ marginTop: 4 }}>{analysis.lesion_description}</p>
						</div>
					)}
				</div>

				<div
					className="card"
					style={{
						display: "flex",
						flexDirection: "column",
						alignItems: "center",
						justifyContent: "center",
					}}>
					<div style={{ fontSize: "2.5rem", fontWeight: 700 }}>
						{(analysis.probability * 100).toFixed(1)}%
					</div>
					<div style={{ marginTop: 4, marginBottom: 12 }}>
						<RiskBadge level={analysis.risk_level} />
					</div>
					<div style={{ width: "80%" }}>
						<ProbabilityBar value={analysis.probability} />
					</div>
				</div>
			</div>

			{/* ── MedGemma Analysis ── */}
			<div className="card" style={{ marginBottom: 24 }}>
				<div className="card-header">
					<h3>MedGemma AI Analysis</h3>
					{ma.urgency_level && (
						<span
							className={`risk-badge ${
								ma.urgency_level.toLowerCase().includes("high") ||
								ma.urgency_level.toLowerCase().includes("urgent")
									? "high"
									: ma.urgency_level.toLowerCase().includes("moderate")
										? "moderate"
										: "low"
							}`}>
							{ma.urgency_level}
						</span>
					)}
				</div>

				<div style={{ display: "grid", gap: 20 }}>
					<div>
						<label
							style={{
								fontSize: "0.8rem",
								fontWeight: 600,
								color: "var(--text-muted)",
								textTransform: "uppercase",
							}}>
							Risk Interpretation
						</label>
						<p style={{ marginTop: 4 }}>{ma.risk_interpretation}</p>
					</div>
					<div>
						<label
							style={{
								fontSize: "0.8rem",
								fontWeight: 600,
								color: "var(--text-muted)",
								textTransform: "uppercase",
							}}>
							Clinical Reasoning
						</label>
						<p style={{ marginTop: 4 }}>{ma.clinical_reasoning}</p>
					</div>
					<div>
						<label
							style={{
								fontSize: "0.8rem",
								fontWeight: 600,
								color: "var(--text-muted)",
								textTransform: "uppercase",
							}}>
							Recommended Action
						</label>
						<p style={{ marginTop: 4 }}>{ma.recommended_action}</p>
					</div>
					{ma.disclaimer && (
						<div
							style={{
								padding: "10px 14px",
								background: "#fffbeb",
								borderRadius: "var(--radius)",
								fontSize: "0.85rem",
								color: "#92400e",
							}}>
							⚠️ {ma.disclaimer}
						</div>
					)}
				</div>
			</div>

			{/* ── Review Notes ── */}
			{analysis.review_notes && (
				<div className="card" style={{ marginBottom: 24 }}>
					<div className="card-header">
						<h3>Review Notes</h3>
						{analysis.reviewed_at && (
							<span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
								Reviewed: {formatDateTime(analysis.reviewed_at)}
							</span>
						)}
					</div>
					<p style={{ whiteSpace: "pre-wrap" }}>{analysis.review_notes}</p>
				</div>
			)}

			{/* ── Review Modal ── */}
			{reviewOpen && (
				<ReviewModal
					analysis={analysis}
					onClose={() => setReviewOpen(false)}
					onSaved={(updated) => {
						setAnalysis(updated);
						setReviewOpen(false);
					}}
				/>
			)}
		</>
	);
}

/* ── Review Modal ── */

function ReviewModal({
	analysis,
	onClose,
	onSaved,
}: {
	analysis: Analysis;
	onClose: () => void;
	onSaved: (a: Analysis) => void;
}) {
	const [status, setStatus] = useState<AnalysisStatus>(analysis.status);
	const [notes, setNotes] = useState(analysis.review_notes || "");
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");

	const handleSubmit = async (e: FormEvent) => {
		e.preventDefault();
		setSaving(true);
		setError("");
		try {
			const { analysis: updated } = await analysisService.review(analysis.id, {
				status,
				review_notes: notes,
			});
			onSaved(updated);
		} catch (err: unknown) {
			setError(
				(err as { response?: { data?: { error?: string } } }).response?.data
					?.error || "Review failed",
			);
		} finally {
			setSaving(false);
		}
	};

	return (
		<div className="modal-overlay" onClick={onClose}>
			<div className="modal" onClick={(e) => e.stopPropagation()}>
				<h3>Review Analysis</h3>
				{error && <div className="error-msg">{error}</div>}

				<form onSubmit={handleSubmit}>
					<div className="form-group">
						<label>Status</label>
						<select
							className="form-input"
							value={status}
							onChange={(e) => setStatus(e.target.value as AnalysisStatus)}>
							<option value="pending_review">Pending Review</option>
							<option value="reviewed">Reviewed</option>
							<option value="flagged">Flagged</option>
							<option value="archived">Archived</option>
						</select>
					</div>

					<div className="form-group">
						<label>Review Notes</label>
						<textarea
							className="form-input"
							rows={5}
							value={notes}
							onChange={(e) => setNotes(e.target.value)}
							placeholder="Add your clinical observations…"
						/>
					</div>

					<div className="modal-actions">
						<button type="button" className="btn btn-outline" onClick={onClose}>
							Cancel
						</button>
						<button type="submit" className="btn btn-primary" disabled={saving}>
							{saving ? "Saving…" : "Save Review"}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
}
