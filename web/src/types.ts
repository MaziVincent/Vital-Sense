/* ── VitalSense Web — Shared types ── */

export interface Dermatologist {
	id: string;
	name: string;
	email: string;
	license_number: string;
	specialization: string;
	phone?: string;
	is_active: boolean;
	created_at: string;
	updated_at: string;
}

export interface Patient {
	id: string;
	dermatologist: string;
	first_name: string;
	last_name: string;
	full_name?: string;
	date_of_birth?: string;
	gender?: "male" | "female" | "other" | "prefer_not_to_say";
	phone?: string;
	email?: string;
	medical_notes?: string;
	is_active: boolean;
	created_at: string;
	updated_at: string;
}

export interface MedGemmaAnalysis {
	risk_interpretation: string;
	clinical_reasoning: string;
	recommended_action: string;
	urgency_level: string;
	disclaimer: string;
}

export type RiskLevel = "Low" | "Moderate" | "High";
export type AnalysisStatus =
	| "pending_review"
	| "reviewed"
	| "flagged"
	| "archived";

export interface Analysis {
	id: string;
	patient: string | { _id: string; first_name: string; last_name: string };
	dermatologist: string;
	probability: number;
	risk_level: RiskLevel;
	medgemma_analysis: MedGemmaAnalysis;
	image_path?: string;
	source: "mobile" | "web" | "api";
	status: AnalysisStatus;
	review_notes: string;
	reviewed_at?: string;
	body_location?: string;
	lesion_description?: string;
	created_at: string;
	updated_at: string;
}

export interface Pagination {
	page: number;
	limit: number;
	total: number;
	pages: number;
}

export interface DashboardStats {
	total_analyses: number;
	pending_review: number;
	total_patients: number;
	risk_breakdown: { Low: number; Moderate: number; High: number };
	recent_high_risk: Analysis[];
}

export interface AuthTokens {
	access_token: string;
	refresh_token: string;
	dermatologist: Dermatologist;
}
