import { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { analysisService } from "../services/analysisService";
import { patientService } from "../services/patientService";
import type { Patient } from "../types";

export default function NewAnalysisPage() {
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const preselectedPatient = searchParams.get("patient_id") || "";

	const [patients, setPatients] = useState<Patient[]>([]);
	const [patientId, setPatientId] = useState(preselectedPatient);
	const [probability, setProbability] = useState("");
	const [bodyLocation, setBodyLocation] = useState("");
	const [lesionDescription, setLesionDescription] = useState("");
	const [imageFile, setImageFile] = useState<File | null>(null);
	const [imagePreview, setImagePreview] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");

	useEffect(() => {
		patientService
			.list({ limit: 100 })
			.then((res) => setPatients(res.patients));
	}, []);

	const handleImageChange = useCallback(
		(e: React.ChangeEvent<HTMLInputElement>) => {
			const file = e.target.files?.[0];
			if (!file) return;
			setImageFile(file);
			const reader = new FileReader();
			reader.onload = () => setImagePreview(reader.result as string);
			reader.readAsDataURL(file);
		},
		[],
	);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError("");

		if (!patientId) {
			setError("Please select a patient");
			return;
		}

		const prob = parseFloat(probability);
		if (isNaN(prob) || prob < 0 || prob > 1) {
			setError("Probability must be a number between 0 and 1");
			return;
		}

		setLoading(true);
		try {
			let image_base64: string | undefined;
			if (imageFile) {
				image_base64 = await fileToBase64(imageFile);
			}

			const { analysis } = await analysisService.create({
				patient_id: patientId,
				probability: prob,
				image_base64,
				source: "web",
				body_location: bodyLocation || undefined,
				lesion_description: lesionDescription || undefined,
			});

			navigate(`/analyses/${analysis.id}`);
		} catch (err: unknown) {
			const msg = err instanceof Error ? err.message : "Analysis failed";
			setError(msg);
		} finally {
			setLoading(false);
		}
	};

	return (
		<div>
			<div className="page-header">
				<h2>New Analysis</h2>
			</div>

			<div className="card" style={{ maxWidth: 640 }}>
				<form onSubmit={handleSubmit} aria-label="New analysis form">
					{error && (
						<div className="error-msg" role="alert">
							{error}
						</div>
					)}

					<div className="form-group">
						<label htmlFor="patient-select">Patient *</label>
						<select
							id="patient-select"
							className="form-input"
							value={patientId}
							onChange={(e) => setPatientId(e.target.value)}
							required>
							<option value="">Select a patient…</option>
							{patients.map((p) => (
								<option key={p.id} value={p.id}>
									{p.first_name} {p.last_name}
								</option>
							))}
						</select>
					</div>

					<div className="form-row">
						<div className="form-group">
							<label htmlFor="probability-input">Probability (0–1) *</label>
							<input
								id="probability-input"
								type="number"
								className="form-input"
								value={probability}
								onChange={(e) => setProbability(e.target.value)}
								min="0"
								max="1"
								step="0.01"
								placeholder="e.g. 0.72"
								required
							/>
						</div>
						<div className="form-group">
							<label htmlFor="body-location-input">Body Location</label>
							<input
								id="body-location-input"
								type="text"
								className="form-input"
								value={bodyLocation}
								onChange={(e) => setBodyLocation(e.target.value)}
								placeholder="e.g. Left forearm"
							/>
						</div>
					</div>

					<div className="form-group">
						<label htmlFor="lesion-description-input">Lesion Description</label>
						<textarea
							id="lesion-description-input"
							className="form-input"
							value={lesionDescription}
							onChange={(e) => setLesionDescription(e.target.value)}
							placeholder="Describe the lesion (size, color, borders, etc.)"
						/>
					</div>

					<div className="form-group">
						<label htmlFor="image-upload">Lesion Image</label>
						<input
							id="image-upload"
							type="file"
							accept="image/jpeg,image/png,image/webp"
							onChange={handleImageChange}
							className="form-input"
							aria-describedby="image-help"
						/>
						<small id="image-help" style={{ color: "var(--text-muted)" }}>
							JPEG, PNG, or WebP. Max 10 MB.
						</small>
						{imagePreview && (
							<img
								src={imagePreview}
								alt="Lesion preview"
								style={{
									marginTop: 12,
									maxWidth: 240,
									borderRadius: "var(--radius)",
									border: "1px solid var(--border)",
								}}
							/>
						)}
					</div>

					<div className="modal-actions">
						<button
							type="button"
							className="btn btn-outline"
							onClick={() => navigate(-1)}
							disabled={loading}>
							Cancel
						</button>
						<button
							type="submit"
							className="btn btn-primary"
							disabled={loading}>
							{loading ? "Analyzing…" : "Run Analysis"}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
}

function fileToBase64(file: File): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => {
			const result = reader.result as string;
			// Strip the data:image/...;base64, prefix
			const base64 = result.split(",")[1];
			resolve(base64);
		};
		reader.onerror = reject;
		reader.readAsDataURL(file);
	});
}
