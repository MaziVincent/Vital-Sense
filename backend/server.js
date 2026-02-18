// ─────────────────────────────────────────────────────────
// VitalSense — Express Server
// ─────────────────────────────────────────────────────────
// Hybrid ONNX + MedGemma pipeline:
//
//   Mobile App
//       ↓
//   Node Backend  ← this file
//       ↓
//   POST /analyze  { probability, image_base64 }
//       ↓
//   probability < 0.21 → static low-risk response
//   probability ≥ 0.21 → call MedGemma for reasoning
//       ↓
//   Return structured JSON
// ─────────────────────────────────────────────────────────

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { RISK_THRESHOLD, getRiskLevel } = require("./src/prompts");
const { buildLowRiskResponse } = require("./src/responses");
const { callMedGemma } = require("./src/medgemma");
const { logger } = require("./src/logger");

const TAG = "Server";

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ────────────────────────────────────────────
app.use(cors());

// Accept up to 10 MB payloads (base64 images can be large)
app.use(express.json({ limit: "10mb" }));

// Request logger
app.use((req, _res, next) => {
	logger.info(TAG, `${req.method} ${req.path}`);
	next();
});

// ── Health check ─────────────────────────────────────────
app.get("/health", (_req, res) => {
	res.json({ status: "ok", service: "vital-sense-backend" });
});

// ── Main analysis endpoint ───────────────────────────────
// POST /analyze
// Body: { "probability": 0.82, "image_base64": "..." }
app.post("/analyze", async (req, res) => {
	const startTime = Date.now();

	try {
		const { probability, image_base64 } = req.body;

		// ── Input validation ──────────────────────────────────
		if (probability === undefined || probability === null) {
			logger.warn(TAG, "Missing probability in request body");
			return res.status(400).json({
				error: "Missing required field: probability",
				expected: '{ "probability": 0.82, "image_base64": "..." }',
			});
		}

		const prob = parseFloat(probability);

		if (isNaN(prob) || prob < 0 || prob > 1) {
			logger.warn(TAG, `Invalid probability value: ${probability}`);
			return res.status(400).json({
				error: "probability must be a number between 0 and 1",
			});
		}

		if (image_base64 !== undefined && typeof image_base64 !== "string") {
			logger.warn(TAG, "image_base64 is not a string");
			return res.status(400).json({
				error: "image_base64 must be a base64-encoded string",
			});
		}

		// ── Hybrid routing logic ──────────────────────────────
		const riskLevel = getRiskLevel(prob);
		let medgemmaAnalysis;

		if (prob < RISK_THRESHOLD) {
			// Low risk → deterministic local response (no cloud cost)
			logger.info(TAG, `Low risk (${prob}) — returning local response`);
			medgemmaAnalysis = buildLowRiskResponse(prob);
		} else {
			// Elevated / high risk → call MedGemma for reasoning
			logger.info(TAG, `Elevated risk (${prob}) — calling MedGemma`);
			medgemmaAnalysis = await callMedGemma(prob, image_base64);
		}

		const elapsed = Date.now() - startTime;
		logger.info(TAG, `Analysis complete in ${elapsed}ms`);

		return res.json({
			probability: prob,
			risk_level: riskLevel,
			medgemma_analysis: medgemmaAnalysis,
		});
	} catch (err) {
		const elapsed = Date.now() - startTime;
		logger.error(TAG, `Analysis failed after ${elapsed}ms`, err.message);

		return res.status(500).json({
			error: "Analysis failed",
			message: err.message,
		});
	}
});

// ── Start server ─────────────────────────────────────────
app.listen(PORT, () => {
	logger.info(TAG, `VitalSense backend running on http://localhost:${PORT}`);
	logger.info(TAG, `Risk threshold: ${RISK_THRESHOLD}`);
	logger.info(
		TAG,
		`POST /analyze  { "probability": 0.82, "image_base64": "..." }`,
	);
});
