const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { v4: uuidv4 } = require("uuid");
const Analysis = require("../models/Analysis");
const Patient = require("../models/Patient");
const { requireAuth, optionalAuth } = require("../middleware/auth");
const { RISK_THRESHOLD, getRiskLevel } = require("../prompts");
const { buildLowRiskResponse } = require("../responses");
const { callMedGemma } = require("../medgemma");
const { logger } = require("../logger");

const router = express.Router();

/* ── Multer image upload config ── */
const uploadsDir = path.join(__dirname, "../../uploads");
if (!fs.existsSync(uploadsDir)) {
	fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
	destination: (_req, _file, cb) => cb(null, uploadsDir),
	filename: (_req, file, cb) => {
		const ext = path.extname(file.originalname) || ".jpg";
		cb(null, `${uuidv4()}${ext}`);
	},
});

const upload = multer({
	storage,
	limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
	fileFilter: (_req, file, cb) => {
		const allowed = /jpeg|jpg|png|webp/;
		const ok =
			allowed.test(path.extname(file.originalname).toLowerCase()) &&
			allowed.test(file.mimetype.split("/")[1]);
		cb(
			ok ? null : new Error("Only JPEG, PNG, and WebP images are allowed"),
			ok,
		);
	},
});

/* ──────────────────────────────────────────────────────────
 * POST /api/analyses
 * Run AI analysis and persist to DB.
 * Body (JSON): { patient_id, probability, image_base64?, source?, body_location?, lesion_description? }
 * OR multipart: same fields + image file
 * ────────────────────────────────────────────────────────── */
router.post("/", requireAuth, upload.single("image"), async (req, res) => {
	const startTime = Date.now();

	try {
		const {
			patient_id,
			probability,
			image_base64,
			source = "api",
			body_location,
			lesion_description,
		} = req.body;

		// Validate patient
		if (!patient_id) {
			return res.status(400).json({ error: "patient_id is required" });
		}

		const patient = await Patient.findOne({
			_id: patient_id,
			dermatologist: req.dermatologist._id,
		});
		if (!patient) {
			return res.status(404).json({ error: "Patient not found" });
		}

		// Validate probability
		if (probability === undefined || probability === null) {
			return res.status(400).json({ error: "probability is required" });
		}
		const prob = parseFloat(probability);
		if (isNaN(prob) || prob < 0 || prob > 1) {
			return res
				.status(400)
				.json({ error: "probability must be a number between 0 and 1" });
		}

		// Determine image data
		let imgBase64 = image_base64;
		let imagePath = null;

		if (req.file) {
			imagePath = req.file.filename;
			// Also read file for MedGemma if no base64 provided
			if (!imgBase64) {
				imgBase64 = fs.readFileSync(req.file.path, { encoding: "base64" });
			}
		}

		// ── Hybrid routing ──
		const riskLevel = getRiskLevel(prob);
		let medgemmaAnalysis;

		if (prob < RISK_THRESHOLD) {
			logger.info("Analysis", `Low risk (${prob}) → local response`);
			medgemmaAnalysis = buildLowRiskResponse(prob);
		} else {
			logger.info("Analysis", `Elevated risk (${prob}) → MedGemma`);
			medgemmaAnalysis = await callMedGemma(prob, imgBase64);
		}

		// Persist
		const analysis = await Analysis.create({
			patient: patient._id,
			dermatologist: req.dermatologist._id,
			probability: prob,
			risk_level: riskLevel,
			medgemma_analysis: medgemmaAnalysis,
			image_path: imagePath,
			image_base64: imgBase64 ? imgBase64.substring(0, 100) + "..." : undefined, // store truncated ref only
			source,
			body_location,
			lesion_description,
		});

		const elapsed = Date.now() - startTime;
		logger.info("Analysis", `Created ${analysis._id} in ${elapsed}ms`);

		res.status(201).json({
			analysis: analysis.toJSON(),
		});
	} catch (err) {
		const elapsed = Date.now() - startTime;
		logger.error("Analysis", `Failed after ${elapsed}ms: ${err.message}`);
		res.status(500).json({ error: "Analysis failed", message: err.message });
	}
});

/* ──────────────────────────────────────────────────────────
 * POST /api/analyses/quick
 * Legacy / mobile endpoint — no patient required, no DB save.
 * Body: { probability, image_base64? }
 * ────────────────────────────────────────────────────────── */
router.post("/quick", optionalAuth, async (req, res) => {
	const startTime = Date.now();

	try {
		const { probability, image_base64 } = req.body;

		if (probability === undefined || probability === null) {
			return res.status(400).json({ error: "probability is required" });
		}

		const prob = parseFloat(probability);
		if (isNaN(prob) || prob < 0 || prob > 1) {
			return res
				.status(400)
				.json({ error: "probability must be between 0 and 1" });
		}

		const riskLevel = getRiskLevel(prob);
		let medgemmaAnalysis;

		if (prob < RISK_THRESHOLD) {
			medgemmaAnalysis = buildLowRiskResponse(prob);
		} else {
			medgemmaAnalysis = await callMedGemma(prob, image_base64);
		}

		const elapsed = Date.now() - startTime;
		logger.info("QuickAnalysis", `Done in ${elapsed}ms`);

		res.json({
			probability: prob,
			risk_level: riskLevel,
			medgemma_analysis: medgemmaAnalysis,
		});
	} catch (err) {
		logger.error("QuickAnalysis", err.message);
		res.status(500).json({ error: "Analysis failed", message: err.message });
	}
});

/* ──────────────────────────────────────────────────────────
 * GET /api/analyses
 * List analyses for current dermatologist with filters.
 * Query: ?patient_id=&status=&risk_level=&page=&limit=
 * ────────────────────────────────────────────────────────── */
router.get("/", requireAuth, async (req, res) => {
	try {
		const { patient_id, status, risk_level } = req.query;
		const query = { dermatologist: req.dermatologist._id };

		if (patient_id) query.patient = patient_id;
		if (status) query.status = status;
		if (risk_level) query.risk_level = risk_level;

		// Validate & clamp pagination
		let page = parseInt(req.query.page, 10);
		let limit = parseInt(req.query.limit, 10);
		if (isNaN(page) || page < 1) page = 1;
		if (isNaN(limit) || limit < 1) limit = 20;
		if (limit > 100) limit = 100;

		const skip = (page - 1) * limit;

		const [analyses, total] = await Promise.all([
			Analysis.find(query)
				.populate("patient", "first_name last_name")
				.sort({ created_at: -1 })
				.skip(skip)
				.limit(limit),
			Analysis.countDocuments(query),
		]);

		res.json({
			analyses,
			pagination: {
				page,
				limit,
				total,
				pages: Math.ceil(total / limit),
			},
		});
	} catch (err) {
		logger.error("ListAnalyses", err.message);
		res.status(500).json({ error: "Failed to fetch analyses" });
	}
});

/* ──────────────────────────────────────────────────────────
 * GET /api/analyses/stats
 * Dashboard stats for current dermatologist.
 * ────────────────────────────────────────────────────────── */
router.get("/stats", requireAuth, async (req, res) => {
	try {
		const derm = req.dermatologist._id;

		const [total, pending, byRisk, recentHigh, patientCount] =
			await Promise.all([
				Analysis.countDocuments({ dermatologist: derm }),
				Analysis.countDocuments({
					dermatologist: derm,
					status: "pending_review",
				}),
				Analysis.aggregate([
					{ $match: { dermatologist: derm } },
					{ $group: { _id: "$risk_level", count: { $sum: 1 } } },
				]),
				Analysis.find({ dermatologist: derm, risk_level: "High" })
					.populate("patient", "first_name last_name")
					.sort({ created_at: -1 })
					.limit(5),
				Patient.countDocuments({ dermatologist: derm, is_active: true }),
			]);

		const risk_breakdown = { Low: 0, Moderate: 0, High: 0 };
		byRisk.forEach((r) => {
			risk_breakdown[r._id] = r.count;
		});

		res.json({
			total_analyses: total,
			pending_review: pending,
			total_patients: patientCount,
			risk_breakdown,
			recent_high_risk: recentHigh,
		});
	} catch (err) {
		logger.error("AnalysisStats", err.message);
		res.status(500).json({ error: "Failed to fetch stats" });
	}
});

/* ──────────────────────────────────────────────────────────
 * GET /api/analyses/:id
 * ────────────────────────────────────────────────────────── */
router.get("/:id", requireAuth, async (req, res) => {
	try {
		const analysis = await Analysis.findOne({
			_id: req.params.id,
			dermatologist: req.dermatologist._id,
		}).populate("patient", "first_name last_name date_of_birth gender");

		if (!analysis) {
			return res.status(404).json({ error: "Analysis not found" });
		}

		res.json({ analysis });
	} catch (err) {
		logger.error("GetAnalysis", err.message);
		res.status(500).json({ error: "Failed to fetch analysis" });
	}
});

/* ──────────────────────────────────────────────────────────
 * PUT /api/analyses/:id/review
 * Dermatologist reviews an analysis.
 * Body: { status?, review_notes? }
 * ────────────────────────────────────────────────────────── */
router.put("/:id/review", requireAuth, async (req, res) => {
	try {
		const { status, review_notes } = req.body;

		const updates = {};
		if (status) {
			const validStatuses = [
				"pending_review",
				"reviewed",
				"flagged",
				"archived",
			];
			if (!validStatuses.includes(status)) {
				return res
					.status(400)
					.json({
						error: `status must be one of: ${validStatuses.join(", ")}`,
					});
			}
			updates.status = status;
		}
		if (review_notes !== undefined) updates.review_notes = review_notes;
		updates.reviewed_at = new Date();

		const analysis = await Analysis.findOneAndUpdate(
			{ _id: req.params.id, dermatologist: req.dermatologist._id },
			updates,
			{ new: true },
		).populate("patient", "first_name last_name");

		if (!analysis) {
			return res.status(404).json({ error: "Analysis not found" });
		}

		logger.info("ReviewAnalysis", `${analysis._id} → ${analysis.status}`);
		res.json({ analysis });
	} catch (err) {
		logger.error("ReviewAnalysis", err.message);
		res.status(500).json({ error: "Failed to update analysis" });
	}
});

/* ──────────────────────────────────────────────────────────
 * GET /api/analyses/:id/image
 * Serve the stored image file.
 * ────────────────────────────────────────────────────────── */
router.get("/:id/image", requireAuth, async (req, res) => {
	try {
		const analysis = await Analysis.findOne({
			_id: req.params.id,
			dermatologist: req.dermatologist._id,
		});

		if (!analysis || !analysis.image_path) {
			return res.status(404).json({ error: "Image not found" });
		}

		const imgPath = path.join(uploadsDir, analysis.image_path);
		if (!fs.existsSync(imgPath)) {
			return res.status(404).json({ error: "Image file missing from disk" });
		}

		res.sendFile(imgPath);
	} catch (err) {
		logger.error("GetImage", err.message);
		res.status(500).json({ error: "Failed to fetch image" });
	}
});

// Import Patient model at top (already imported)
const PatientModel = Patient; // alias for stats aggregation

module.exports = router;
