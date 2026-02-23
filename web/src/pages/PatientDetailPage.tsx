import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { patientService } from "../services/patientService";
import { analysisService } from "../services/analysisService";
import {
	RiskBadge,
	StatusBadge,
	formatDate,
	formatDateTime,
} from "../components/Shared";
import type { Patient, Analysis, Pagination } from "../types";

export default function PatientDetailPage() {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();

	const [patient, setPatient] = useState<Patient | null>(null);
	const [analysisCount, setAnalysisCount] = useState(0);
	const [analyses, setAnalyses] = useState<Analysis[]>([]);
	const [pagination, setPagination] = useState<Pagination | null>(null);
	const [loading, setLoading] = useState(true);
	const [editing, setEditing] = useState(false);

	useEffect(() => {
		if (!id) return;
		Promise.all([
			patientService.get(id),
			analysisService.list({ patient_id: id }),
		])
			.then(([patientData, analysesData]) => {
				setPatient(patientData.patient);
				setAnalysisCount(patientData.analysis_count);
				setAnalyses(analysesData.analyses);
				setPagination(analysesData.pagination);
			})
			.catch(console.error)
			.finally(() => setLoading(false));
	}, [id]);

	const loadMore = async (page: number) => {
		if (!id) return;
		const data = await analysisService.list({ patient_id: id, page });
		setAnalyses(data.analyses);
		setPagination(data.pagination);
	};

	if (loading) return <div className="loading">Loading patient…</div>;
	if (!patient) return <div className="error-msg">Patient not found</div>;

	return (
		<>
			<div className="page-header">
				<div>
					<button
						className="btn btn-outline btn-sm"
						onClick={() => navigate("/patients")}
						style={{ marginBottom: 8 }}>
						← Back to Patients
					</button>
					<h2>
						{patient.first_name} {patient.last_name}
					</h2>
				</div>
				<div style={{ display: "flex", gap: 8 }}>
					<button className="btn btn-outline" onClick={() => setEditing(true)}>
						Edit
					</button>
				</div>
			</div>

			{/* ── Patient info ── */}
			<div className="card" style={{ marginBottom: 24 }}>
				<div className="detail-grid">
					<div className="detail-item">
						<label>Email</label>
						<p>{patient.email || "—"}</p>
					</div>
					<div className="detail-item">
						<label>Phone</label>
						<p>{patient.phone || "—"}</p>
					</div>
					<div className="detail-item">
						<label>Date of Birth</label>
						<p>
							{patient.date_of_birth ? formatDate(patient.date_of_birth) : "—"}
						</p>
					</div>
					<div className="detail-item">
						<label>Gender</label>
						<p>{patient.gender || "—"}</p>
					</div>
					<div className="detail-item">
						<label>Total Analyses</label>
						<p>{analysisCount}</p>
					</div>
					<div className="detail-item">
						<label>Registered</label>
						<p>{formatDate(patient.created_at)}</p>
					</div>
				</div>
				{patient.medical_notes && (
					<div style={{ marginTop: 12 }}>
						<label
							style={{
								fontSize: "0.75rem",
								textTransform: "uppercase",
								color: "var(--text-muted)",
								fontWeight: 600,
							}}>
							Medical Notes
						</label>
						<p style={{ marginTop: 4, whiteSpace: "pre-wrap" }}>
							{patient.medical_notes}
						</p>
					</div>
				)}
			</div>

			{/* ── Analyses ── */}
			<div className="card">
				<div className="card-header">
					<h3>Analyses ({analysisCount})</h3>
				</div>

				{analyses.length === 0 ? (
					<div className="empty-state">
						<p>No analyses yet</p>
					</div>
				) : (
					<>
						<div className="table-wrapper">
							<table>
								<thead>
									<tr>
										<th>Date</th>
										<th>Probability</th>
										<th>Risk</th>
										<th>Status</th>
										<th>Source</th>
										<th>Location</th>
									</tr>
								</thead>
								<tbody>
									{analyses.map((a) => (
										<tr
											key={a.id}
											onClick={() => navigate(`/analyses/${a.id}`)}>
											<td>{formatDateTime(a.created_at)}</td>
											<td>{(a.probability * 100).toFixed(1)}%</td>
											<td>
												<RiskBadge level={a.risk_level} />
											</td>
											<td>
												<StatusBadge status={a.status} />
											</td>
											<td>{a.source}</td>
											<td>{a.body_location || "—"}</td>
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
										onClick={() => loadMore(i + 1)}>
										{i + 1}
									</button>
								))}
							</div>
						)}
					</>
				)}
			</div>

			{/* ── Edit Modal ── */}
			{editing && (
				<EditPatientModal
					patient={patient}
					onClose={() => setEditing(false)}
					onSaved={(updated) => {
						setPatient(updated);
						setEditing(false);
					}}
				/>
			)}
		</>
	);
}

/* ── Edit Modal ── */

function EditPatientModal({
	patient: p,
	onClose,
	onSaved,
}: {
	patient: Patient;
	onClose: () => void;
	onSaved: (p: Patient) => void;
}) {
	const [form, setForm] = useState({
		first_name: p.first_name,
		last_name: p.last_name,
		email: p.email || "",
		phone: p.phone || "",
		date_of_birth: p.date_of_birth ? p.date_of_birth.split("T")[0] : "",
		gender: p.gender || "",
		medical_notes: p.medical_notes || "",
	});
	const [error, setError] = useState("");
	const [saving, setSaving] = useState(false);

	const update = (key: string, value: string) =>
		setForm((f) => ({ ...f, [key]: value }));

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setSaving(true);
		setError("");
		try {
			const { patient } = await patientService.update(p.id, form);
			onSaved(patient);
		} catch (err: unknown) {
			setError(
				(err as { response?: { data?: { error?: string } } }).response?.data
					?.error || "Update failed",
			);
		} finally {
			setSaving(false);
		}
	};

	return (
		<div className="modal-overlay" onClick={onClose}>
			<div className="modal" onClick={(e) => e.stopPropagation()}>
				<h3>Edit Patient</h3>
				{error && <div className="error-msg">{error}</div>}
				<form onSubmit={handleSubmit}>
					<div className="form-row">
						<div className="form-group">
							<label>First Name</label>
							<input
								className="form-input"
								value={form.first_name}
								onChange={(e) => update("first_name", e.target.value)}
								required
							/>
						</div>
						<div className="form-group">
							<label>Last Name</label>
							<input
								className="form-input"
								value={form.last_name}
								onChange={(e) => update("last_name", e.target.value)}
								required
							/>
						</div>
					</div>
					<div className="form-row">
						<div className="form-group">
							<label>Email</label>
							<input
								type="email"
								className="form-input"
								value={form.email}
								onChange={(e) => update("email", e.target.value)}
							/>
						</div>
						<div className="form-group">
							<label>Phone</label>
							<input
								className="form-input"
								value={form.phone}
								onChange={(e) => update("phone", e.target.value)}
							/>
						</div>
					</div>
					<div className="form-row">
						<div className="form-group">
							<label>Date of Birth</label>
							<input
								type="date"
								className="form-input"
								value={form.date_of_birth}
								onChange={(e) => update("date_of_birth", e.target.value)}
							/>
						</div>
						<div className="form-group">
							<label>Gender</label>
							<select
								className="form-input"
								value={form.gender}
								onChange={(e) => update("gender", e.target.value)}>
								<option value="">Select…</option>
								<option value="male">Male</option>
								<option value="female">Female</option>
								<option value="other">Other</option>
								<option value="prefer_not_to_say">Prefer not to say</option>
							</select>
						</div>
					</div>
					<div className="form-group">
						<label>Medical Notes</label>
						<textarea
							className="form-input"
							value={form.medical_notes}
							onChange={(e) => update("medical_notes", e.target.value)}
						/>
					</div>
					<div className="modal-actions">
						<button type="button" className="btn btn-outline" onClick={onClose}>
							Cancel
						</button>
						<button type="submit" className="btn btn-primary" disabled={saving}>
							{saving ? "Saving…" : "Save Changes"}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
}
