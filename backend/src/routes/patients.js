const express = require("express");
const Patient = require("../models/Patient");
const Analysis = require("../models/Analysis");
const { requireAuth } = require("../middleware/auth");
const { logger } = require("../logger");

const TAG = "Patients";

const router = express.Router();

// All patient routes require auth
router.use(requireAuth);

/**
 * Escape special regex characters to prevent ReDoS / injection.
 */
function escapeRegex(str) {
	return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Validate and clamp pagination params.
 */
function parsePagination(query) {
	let page = parseInt(query.page, 10);
	let limit = parseInt(query.limit, 10);
	if (isNaN(page) || page < 1) page = 1;
	if (isNaN(limit) || limit < 1) limit = 20;
	if (limit > 100) limit = 100;
	return { page, limit };
}

/* ─────────── GET /api/patients ─────────── */
router.get("/", async (req, res) => {
	try {
		const { search } = req.query;
		const { page, limit } = parsePagination(req.query);
		const query = { dermatologist: req.dermatologist._id, is_active: true };

		if (search) {
			const escaped = escapeRegex(search);
			query.$or = [
				{ first_name: { $regex: escaped, $options: "i" } },
				{ last_name: { $regex: escaped, $options: "i" } },
				{ email: { $regex: escaped, $options: "i" } },
			];
		}

		const skip = (page - 1) * limit;
		const [patients, total] = await Promise.all([
			Patient.find(query).sort({ created_at: -1 }).skip(skip).limit(limit),
			Patient.countDocuments(query),
		]);

		res.json({
			patients,
			pagination: {
				page,
				limit,
				total,
				pages: Math.ceil(total / limit),
			},
		});
	} catch (err) {
		logger.error(TAG, "List error: " + err.message);
		res.status(500).json({ error: "Failed to fetch patients" });
	}
});

/* ─────────── POST /api/patients ─────────── */
router.post("/", async (req, res) => {
	try {
		const {
			first_name,
			last_name,
			date_of_birth,
			gender,
			phone,
			email,
			medical_notes,
		} = req.body;

		if (!first_name || !last_name) {
			return res
				.status(400)
				.json({ error: "first_name and last_name are required" });
		}

		const patient = await Patient.create({
			dermatologist: req.dermatologist._id,
			first_name,
			last_name,
			date_of_birth,
			gender,
			phone,
			email,
			medical_notes,
		});

		logger.info(TAG, `Created ${patient._id} by ${req.dermatologist.email}`);
		res.status(201).json({ patient });
	} catch (err) {
		logger.error(TAG, "Create error: " + err.message);
		res.status(500).json({ error: "Failed to create patient" });
	}
});

/* ─────────── GET /api/patients/:id ─────────── */
router.get("/:id", async (req, res) => {
	try {
		const patient = await Patient.findOne({
			_id: req.params.id,
			dermatologist: req.dermatologist._id,
		});

		if (!patient) {
			return res.status(404).json({ error: "Patient not found" });
		}

		// Also get analysis count & latest analysis
		const [analysis_count, latest_analysis] = await Promise.all([
			Analysis.countDocuments({ patient: patient._id }),
			Analysis.findOne({ patient: patient._id }).sort({ created_at: -1 }),
		]);

		res.json({
			patient,
			analysis_count,
			latest_analysis,
		});
	} catch (err) {
		logger.error(TAG, "Get error: " + err.message);
		res.status(500).json({ error: "Failed to fetch patient" });
	}
});

/* ─────────── PUT /api/patients/:id ─────────── */
router.put("/:id", async (req, res) => {
	try {
		const allowed = [
			"first_name",
			"last_name",
			"date_of_birth",
			"gender",
			"phone",
			"email",
			"medical_notes",
		];
		const updates = {};
		for (const key of allowed) {
			if (req.body[key] !== undefined) updates[key] = req.body[key];
		}

		const patient = await Patient.findOneAndUpdate(
			{ _id: req.params.id, dermatologist: req.dermatologist._id },
			updates,
			{ new: true, runValidators: true },
		);

		if (!patient) {
			return res.status(404).json({ error: "Patient not found" });
		}

		logger.info(TAG, `Updated ${patient._id}`);
		res.json({ patient });
	} catch (err) {
		logger.error(TAG, "Update error: " + err.message);
		res.status(500).json({ error: "Failed to update patient" });
	}
});

/* ─────────── DELETE /api/patients/:id (soft delete) ─────────── */
router.delete("/:id", async (req, res) => {
	try {
		const patient = await Patient.findOneAndUpdate(
			{ _id: req.params.id, dermatologist: req.dermatologist._id },
			{ is_active: false },
			{ new: true },
		);

		if (!patient) {
			return res.status(404).json({ error: "Patient not found" });
		}

		logger.info(TAG, `Soft-deleted ${patient._id}`);
		res.json({ message: "Patient archived", patient });
	} catch (err) {
		logger.error(TAG, "Delete error: " + err.message);
		res.status(500).json({ error: "Failed to delete patient" });
	}
});

module.exports = router;
