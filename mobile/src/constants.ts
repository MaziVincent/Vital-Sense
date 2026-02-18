// ─────────────────────────────────────────────────────────
// VitalSense Mobile — App-Wide Constants & Types
// ─────────────────────────────────────────────────────────

/** Melanoma risk threshold matching the backend. */
export const RISK_THRESHOLD = 0.21;

/** ONNX model input dimensions (CHW). */
export const MODEL_INPUT_CHANNELS = 3;
export const MODEL_INPUT_HEIGHT = 224;
export const MODEL_INPUT_WIDTH = 224;

/** ImageNet normalisation values used during training. */
export const IMAGENET_MEAN = [0.485, 0.456, 0.406];
export const IMAGENET_STD = [0.229, 0.224, 0.225];

/**
 * Backend base URL.
 * In Expo, __DEV__ is true during development.
 * On a physical phone, use your machine's LAN IP instead of localhost.
 */
export const API_BASE_URL = __DEV__
	? "http://192.168.1.100:3000" // ← update to your LAN IP
	: "https://your-production-url.com";

/** ONNX model filename bundled in app assets. */
export const MODEL_FILENAME = "skin_cancer_model.onnx";

/** Risk level labels. */
export type RiskLevel = "Low" | "Moderate" | "High";

export function getRiskLevel(probability: number): RiskLevel {
	if (probability < RISK_THRESHOLD) return "Low";
	if (probability < 0.7) return "Moderate";
	return "High";
}

/** Clinical analysis JSON shape returned by backend / local. */
export interface ClinicalAnalysis {
	risk_interpretation: string;
	clinical_reasoning: string;
	recommended_action: string;
	urgency_level: string;
	disclaimer: string;
}

/** Full analysis result. */
export interface AnalysisResult {
	probability: number;
	riskLevel: RiskLevel;
	source: "local" | "medgemma";
	analysis: ClinicalAnalysis;
}
