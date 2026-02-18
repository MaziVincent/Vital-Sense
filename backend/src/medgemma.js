// ─────────────────────────────────────────────────────────
// VitalSense — MedGemma Cloud Integration
// ─────────────────────────────────────────────────────────
// Calls MedGemma (via Google Generative AI) for high-risk
// probability scores and returns structured JSON reasoning.
//
// Features:
//   • Lazy model init (server starts even without API key)
//   • Configurable request timeout (MEDGEMMA_TIMEOUT_MS)
//   • Structured logging via logger module
//   • Graceful fallback when MedGemma returns non-JSON
// ─────────────────────────────────────────────────────────

const { GoogleGenerativeAI } = require("@google/generative-ai");
const { SYSTEM_PROMPT, buildPrompt } = require("./prompts");
const { logger } = require("./logger");

const TAG = "MedGemma";

/** Default timeout for MedGemma API calls (ms). */
const DEFAULT_TIMEOUT_MS = 30_000;

let _model = null;

/**
 * Lazily initialise the Generative AI client so the server
 * can start even if the key isn't set yet (useful in tests).
 */
function getModel() {
	if (_model) return _model;

	const apiKey = process.env.GEMINI_API_KEY;
	if (!apiKey) {
		throw new Error("GEMINI_API_KEY is not set. Add it to your .env file.");
	}

	const genAI = new GoogleGenerativeAI(apiKey);

	// Use the MedGemma model — defaults to medgemma-multimodal,
	// but can be overridden via env var for testing.
	const modelName = process.env.MEDGEMMA_MODEL || "medgemma-multimodal";

	_model = genAI.getGenerativeModel({
		model: modelName,
		systemInstruction: SYSTEM_PROMPT,
		generationConfig: {
			temperature: 0.3, // deterministic clinical output
			maxOutputTokens: 512,
			responseMimeType: "application/json",
		},
	});

	logger.info(TAG, `Model initialised: ${modelName}`);
	return _model;
}

// ── Timeout helper ───────────────────────────────────────

/**
 * Race a promise against a timeout.
 *
 * @param {Promise} promise   – the work to run
 * @param {number}  ms        – max wait in milliseconds
 * @param {string}  label     – label for the timeout error
 * @returns {Promise}
 */
function withTimeout(promise, ms, label = "Operation") {
	return new Promise((resolve, reject) => {
		const timer = setTimeout(
			() => reject(new Error(`${label} timed out after ${ms}ms`)),
			ms,
		);
		promise
			.then((val) => {
				clearTimeout(timer);
				resolve(val);
			})
			.catch((err) => {
				clearTimeout(timer);
				reject(err);
			});
	});
}

// ── Core call ────────────────────────────────────────────

/**
 * Call MedGemma with the ONNX probability (and optional
 * base64 image) and return parsed JSON.
 *
 * @param {number}  probability   – melanoma probability (0-1)
 * @param {string}  [imageBase64] – optional base64-encoded image
 * @returns {Promise<object>} structured clinical reasoning
 */
async function callMedGemma(probability, imageBase64) {
	const model = getModel();
	const prompt = buildPrompt(probability);
	const timeoutMs =
		parseInt(process.env.MEDGEMMA_TIMEOUT_MS, 10) || DEFAULT_TIMEOUT_MS;

	logger.info(
		TAG,
		`Calling MedGemma — probability=${probability}, timeout=${timeoutMs}ms`,
	);

	// Build content parts — text prompt + optional image
	const parts = [{ text: prompt }];

	if (imageBase64) {
		parts.push({
			inlineData: {
				mimeType: "image/jpeg",
				data: imageBase64,
			},
		});
		logger.debug(TAG, "Image attached to request");
	}

	// Run with timeout guard
	const result = await withTimeout(
		model.generateContent({ contents: [{ role: "user", parts }] }),
		timeoutMs,
		"MedGemma API call",
	);

	const text = result.response.text();
	logger.debug(TAG, "Raw response", text);

	// ── Parse structured JSON ────────────────────────────
	try {
		const parsed = JSON.parse(text);

		// Validate expected keys are present
		const requiredKeys = [
			"risk_interpretation",
			"clinical_reasoning",
			"recommended_action",
			"urgency_level",
			"disclaimer",
		];

		for (const key of requiredKeys) {
			if (!(key in parsed)) {
				parsed[key] = "";
			}
		}

		logger.info(TAG, "Structured response parsed successfully");
		return parsed;
	} catch {
		// If MedGemma returns non-JSON (edge case), wrap it
		logger.warn(TAG, "Response was not valid JSON — wrapping raw text");
		return {
			risk_interpretation: "Unable to parse structured response.",
			clinical_reasoning: text,
			recommended_action:
				"Please consult a dermatologist for professional evaluation.",
			urgency_level: probability >= 0.7 ? "High" : "Moderate",
			disclaimer:
				"This tool is intended for screening assistance only and does not " +
				"provide a medical diagnosis.",
		};
	}
}

module.exports = { callMedGemma };
