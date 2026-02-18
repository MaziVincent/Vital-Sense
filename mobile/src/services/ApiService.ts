// ─────────────────────────────────────────────────────────
// VitalSense Mobile — Backend API Service (Expo)
// ─────────────────────────────────────────────────────────
// Communicates with the Node.js backend for clinical
// reasoning when the probability exceeds the risk threshold.
//
// Low-risk  → instant local response (no network)
// High-risk → POST /analyze → MedGemma reasoning
// ─────────────────────────────────────────────────────────

import { File } from "expo-file-system";
import {
	API_BASE_URL,
	RISK_THRESHOLD,
	getRiskLevel,
	type AnalysisResult,
	type ClinicalAnalysis,
} from "../constants";

// ── Low-risk deterministic response ──────────────────────

function buildLocalLowRiskResponse(probability: number): AnalysisResult {
	const analysis: ClinicalAnalysis = {
		risk_interpretation:
			`Low probability of melanoma-like features detected. ` +
			`Model confidence: ${(probability * 100).toFixed(1)}%.`,
		clinical_reasoning:
			"At this probability level, the lesion is unlikely to exhibit " +
			"classic warning signs such as asymmetry, irregular borders, color " +
			"variegation, or rapid evolution. Routine self-monitoring using the " +
			"ABCDE rule (Asymmetry, Border, Color, Diameter, Evolution) is advised.",
		recommended_action:
			"Continue periodic self-examination. Photograph the lesion monthly " +
			"to track changes. Schedule a routine dermatology check-up if changes " +
			"are observed.",
		urgency_level: "Low",
		disclaimer:
			"This tool is intended for screening assistance only and does not " +
			"provide a medical diagnosis. Consult a healthcare professional for " +
			"any concerns.",
	};

	return {
		probability,
		riskLevel: "Low",
		source: "local",
		analysis,
	};
}

// ── Backend call for elevated risk ───────────────────────

async function callBackend(
	probability: number,
	imageBase64?: string,
): Promise<AnalysisResult> {
	const url = `${API_BASE_URL}/analyze`;

	const body: Record<string, unknown> = { probability };
	if (imageBase64) {
		body.image_base64 = imageBase64;
	}

	const response = await fetch(url, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});

	if (!response.ok) {
		const errText = await response.text();
		throw new Error(`Backend error (${response.status}): ${errText}`);
	}

	const data = await response.json();

	return {
		probability: data.probability,
		riskLevel: getRiskLevel(data.probability),
		source: "medgemma",
		analysis: data.medgemma_analysis,
	};
}

// ── Public API ───────────────────────────────────────────

/**
 * Analyse the ONNX probability.
 * Optionally pass the captured image URI to forward it to
 * the backend as base64 for MedGemma multimodal analysis.
 */
export async function analyzeResult(
	probability: number,
	imageUri?: string,
): Promise<AnalysisResult> {
	if (probability < RISK_THRESHOLD) {
		console.log("[ApiService] Low risk → local response");
		return buildLocalLowRiskResponse(probability);
	}

	console.log("[ApiService] Elevated risk → calling backend…");

	// Read image as base64 if available
	let imageBase64: string | undefined;
	if (imageUri) {
		try {
			const file = new File(imageUri);
			imageBase64 = await file.base64();
		} catch {
			console.warn("[ApiService] Could not read image as base64");
		}
	}

	return callBackend(probability, imageBase64);
}

/** Quick health check against the backend. */
export async function healthCheck(): Promise<boolean> {
	try {
		const res = await fetch(`${API_BASE_URL}/health`);
		const data = await res.json();
		return data.status === "ok";
	} catch {
		return false;
	}
}
