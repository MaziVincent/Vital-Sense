import api from "./api";
import type { Patient, Pagination } from "../types";

export const patientService = {
	async list(params?: {
		search?: string;
		page?: number;
		limit?: number;
	}): Promise<{ patients: Patient[]; pagination: Pagination }> {
		const res = await api.get("/api/patients", { params });
		return res.data;
	},

	async get(id: string): Promise<{
		patient: Patient;
		analysis_count: number;
		latest_analysis: import("../types").Analysis | null;
	}> {
		const res = await api.get(`/api/patients/${id}`);
		return res.data;
	},

	async create(data: {
		first_name: string;
		last_name: string;
		date_of_birth?: string;
		gender?: string;
		phone?: string;
		email?: string;
		medical_notes?: string;
	}): Promise<{ patient: Patient }> {
		const res = await api.post("/api/patients", data);
		return res.data;
	},

	async update(
		id: string,
		data: Partial<{
			first_name: string;
			last_name: string;
			date_of_birth: string;
			gender: string;
			phone: string;
			email: string;
			medical_notes: string;
		}>,
	): Promise<{ patient: Patient }> {
		const res = await api.put(`/api/patients/${id}`, data);
		return res.data;
	},

	async remove(id: string): Promise<void> {
		await api.delete(`/api/patients/${id}`);
	},
};
