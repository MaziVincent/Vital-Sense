// ─────────────────────────────────────────────────────────
// VitalSense Mobile — Navigation Types
// ─────────────────────────────────────────────────────────

import type { AnalysisResult } from "../constants";

export type RootStackParamList = {
	Camera: undefined;
	Result: {
		result: AnalysisResult;
		imageUri: string;
	};
};
