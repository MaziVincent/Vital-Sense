import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { patientService } from "../services/patientService";
import { formatDate } from "../components/Shared";
import type { Patient, Pagination } from "../types";

export default function PatientsPage() {
	const [patients, setPatients] = useState<Patient[]>([]);
	const [pagination, setPagination] = useState<Pagination | null>(null);
	const [search, setSearch] = useState("");
	const [loading, setLoading] = useState(true);
	const [showForm, setShowForm] = useState(false);
	const navigate = useNavigate();

	const fetchPatients = async (page = 1) => {
		setLoading(true);
		try {
			const data = await patientService.list({
				search: search || undefined,
				page,
			});
			setPatients(data.patients);
			setPagination(data.pagination);
		} catch (err) {
			console.error(err);
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		fetchPatients();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const handleSearch = (e: FormEvent) => {
		e.preventDefault();
		fetchPatients(1);
	};

	return (
		<>
			<div className="page-header">
				<h2>Patients</h2>
				<button className="btn btn-primary" onClick={() => setShowForm(true)}>
					+ New Patient
				</button>
			</div>

			{/* ── Search bar ── */}
			<form
				onSubmit={handleSearch}
				style={{ display: "flex", gap: 8, marginBottom: 16 }}>
				<input
					className="form-input"
					style={{ maxWidth: 320 }}
					placeholder="Search by name or email…"
					value={search}
					onChange={(e) => setSearch(e.target.value)}
				/>
				<button type="submit" className="btn btn-outline">
					Search
				</button>
			</form>

			{/* ── Patient table ── */}
			<div className="card">
				{loading ? (
					<div className="loading">Loading patients…</div>
				) : patients.length === 0 ? (
					<div className="empty-state">
						<p>No patients found</p>
						<button
							className="btn btn-primary"
							onClick={() => setShowForm(true)}>
							Add Your First Patient
						</button>
					</div>
				) : (
					<>
						<div className="table-wrapper">
							<table>
								<thead>
									<tr>
										<th>Name</th>
										<th>Email</th>
										<th>Phone</th>
										<th>DOB</th>
										<th>Created</th>
									</tr>
								</thead>
								<tbody>
									{patients.map((p) => (
										<tr
											key={p.id}
											onClick={() => navigate(`/patients/${p.id}`)}>
											<td style={{ fontWeight: 500 }}>
												{p.first_name} {p.last_name}
											</td>
											<td>{p.email || "—"}</td>
											<td>{p.phone || "—"}</td>
											<td>
												{p.date_of_birth ? formatDate(p.date_of_birth) : "—"}
											</td>
											<td>{formatDate(p.created_at)}</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>

						{/* Pagination */}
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
										onClick={() => fetchPatients(i + 1)}>
										{i + 1}
									</button>
								))}
							</div>
						)}
					</>
				)}
			</div>

			{/* ── New Patient Modal ── */}
			{showForm && (
				<PatientFormModal
					onClose={() => setShowForm(false)}
					onCreated={() => {
						setShowForm(false);
						fetchPatients(1);
					}}
				/>
			)}
		</>
	);
}

/* ── Patient Form Modal ── */

function PatientFormModal({
	onClose,
	onCreated,
}: {
	onClose: () => void;
	onCreated: () => void;
}) {
	const [form, setForm] = useState({
		first_name: "",
		last_name: "",
		email: "",
		phone: "",
		date_of_birth: "",
		gender: "",
		medical_notes: "",
	});
	const [error, setError] = useState("");
	const [saving, setSaving] = useState(false);

	const update = (key: string, value: string) =>
		setForm((f) => ({ ...f, [key]: value }));

	const handleSubmit = async (e: FormEvent) => {
		e.preventDefault();
		setError("");
		setSaving(true);

		try {
			await patientService.create({
				...form,
				date_of_birth: form.date_of_birth || undefined,
				gender: form.gender || undefined,
			});
			onCreated();
		} catch (err: unknown) {
			const msg =
				(err as { response?: { data?: { error?: string } } }).response?.data
					?.error || "Failed to create patient";
			setError(msg);
		} finally {
			setSaving(false);
		}
	};

	return (
		<div className="modal-overlay" onClick={onClose}>
			<div className="modal" onClick={(e) => e.stopPropagation()}>
				<h3>New Patient</h3>
				{error && <div className="error-msg">{error}</div>}

				<form onSubmit={handleSubmit}>
					<div className="form-row">
						<div className="form-group">
							<label>First Name *</label>
							<input
								className="form-input"
								value={form.first_name}
								onChange={(e) => update("first_name", e.target.value)}
								required
							/>
						</div>
						<div className="form-group">
							<label>Last Name *</label>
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
							{saving ? "Creating…" : "Create Patient"}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
}
