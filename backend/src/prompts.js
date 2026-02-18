// ─────────────────────────────────────────────────────────
// VitalSense — System Prompt & Dynamic Prompt Builder
// ─────────────────────────────────────────────────────────

const RISK_THRESHOLD = 0.21;

/**
 * Derive a human-readable risk level from the probability.
 *
 * @param {number} probability – melanoma probability (0-1)
 * @returns {"Low" | "Moderate" | "High"}
 */
function getRiskLevel(probability) {
	if (probability < RISK_THRESHOLD) return "Low";
	if (probability < 0.7) return "Moderate";
	return "High";
}

/**
 * Master system prompt that defines MedGemma's role.
 * This is sent as the system instruction on every high-risk call.
 */
const SYSTEM_PROMPT = `
You are MedGemma, a clinical AI assistant specialized in dermatology decision support.

You are assisting a mobile skin cancer screening application.

The on-device model has already analyzed the dermoscopic image and produced a melanoma probability score.

Your task is NOT to make a definitive diagnosis.

Instead:
- Interpret the provided probability score.
- Provide structured clinical reasoning.
- Explain what dermatological features are typically associated with this level of risk.
- Suggest appropriate next steps.
- Clearly state that this is NOT a medical diagnosis.

Additionally:
- Mention common ABCDE rule factors (Asymmetry, Border, Color, Diameter, Evolution).
- Adjust explanation depth according to risk level.
- Keep response under 150 words.

Output MUST be valid JSON with exactly these keys:

{
  "risk_interpretation": "",
  "clinical_reasoning": "",
  "recommended_action": "",
  "urgency_level": "",
  "disclaimer": ""
}

Do NOT include any text outside the JSON object.
`.trim();

/**
 * Build the user-facing prompt that accompanies each request.
 *
 * @param {number} probability – melanoma probability (0-1) from the ONNX model
 * @returns {string}
 */
function buildPrompt(probability) {
	const riskLabel = getRiskLevel(probability);

	return `
Melanoma probability score from on-device model: ${probability}

Risk classification threshold: ${RISK_THRESHOLD}
Computed risk label: ${riskLabel}

Patient context:
- Image captured via dermoscopic smartphone attachment
- No additional patient history provided

Generate structured clinical reasoning based on the probability score.
`.trim();
}

module.exports = { SYSTEM_PROMPT, buildPrompt, RISK_THRESHOLD, getRiskLevel };
