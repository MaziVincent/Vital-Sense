import api from "./api";
import type {
	Analysis,
	AnalysisStatus,
	DashboardStats,
	Pagination,
	RiskLevel,
} from "../types";

export const analysisService = {
	async create(data: {
		patient_id: string;
		probability: number;
		image_base64?: string;
		source?: string;
		body_location?: string;
		lesion_description?: string;
	}): Promise<{ analysis: Analysis }> {
		const res = await api.post("/api/analyses", data);
		return res.data;
	},

	async list(params?: {
		patient_id?: string;
		status?: AnalysisStatus;
		risk_level?: RiskLevel;
		page?: number;
		limit?: number;
	}): Promise<{ analyses: Analysis[]; pagination: Pagination }> {
		const res = await api.get("/api/analyses", { params });
		return res.data;
	},

	async get(id: string): Promise<{ analysis: Analysis }> {
		const res = await api.get(`/api/analyses/${id}`);
		return res.data;
	},

	async review(
		id: string,
		data: { status?: AnalysisStatus; review_notes?: string },
	): Promise<{ analysis: Analysis }> {
		const res = await api.put(`/api/analyses/${id}/review`, data);
		return res.data;
	},

	async stats(): Promise<DashboardStats> {
		const res = await api.get("/api/analyses/stats");
		return res.data;
	},

	imageUrl(id: string): string {
		const base = import.meta.env.VITE_API_URL || "";
		return `${base}/api/analyses/${id}/image`;
	},
};
