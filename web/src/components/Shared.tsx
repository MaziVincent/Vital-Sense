import type { RiskLevel, AnalysisStatus } from "../types";

export function RiskBadge({ level }: { level: RiskLevel }) {
	return <span className={`risk-badge ${level.toLowerCase()}`}>{level}</span>;
}

export function StatusBadge({ status }: { status: AnalysisStatus }) {
	const labels: Record<AnalysisStatus, string> = {
		pending_review: "Pending Review",
		reviewed: "Reviewed",
		flagged: "Flagged",
		archived: "Archived",
	};
	return <span className={`status-badge ${status}`}>{labels[status]}</span>;
}

export function ProbabilityBar({ value }: { value: number }) {
	const cls = value < 0.21 ? "low" : value < 0.7 ? "moderate" : "high";
	return (
		<div className="prob-bar">
			<div
				className={`prob-bar-fill ${cls}`}
				style={{ width: `${value * 100}%` }}
			/>
		</div>
	);
}

export function formatDate(iso: string): string {
	return new Date(iso).toLocaleDateString("en-US", {
		year: "numeric",
		month: "short",
		day: "numeric",
	});
}

export function formatDateTime(iso: string): string {
	return new Date(iso).toLocaleString("en-US", {
		year: "numeric",
		month: "short",
		day: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
}

export function patientName(
	patient: { first_name: string; last_name: string } | string,
): string {
	if (typeof patient === "string") return patient;
	return `${patient.first_name} ${patient.last_name}`;
}
