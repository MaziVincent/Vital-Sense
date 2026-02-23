const express = require("express");
const Dermatologist = require("../models/Dermatologist");
const { requireAuth } = require("../middleware/auth");
const { logger } = require("../logger");

const TAG = "Dermatologists";

const router = express.Router();

// All routes here require auth
router.use(requireAuth);

/* ─────────── GET /api/dermatologists/profile ─────────── */
router.get("/profile", (req, res) => {
	res.json({ dermatologist: req.dermatologist.toJSON() });
});

/* ─────────── PUT /api/dermatologists/profile ─────────── */
router.put("/profile", async (req, res) => {
	try {
		const allowed = ["name", "phone", "specialization"];
		const updates = {};
		for (const key of allowed) {
			if (req.body[key] !== undefined) updates[key] = req.body[key];
		}

		const dermatologist = await Dermatologist.findByIdAndUpdate(
			req.dermatologist._id,
			updates,
			{ new: true, runValidators: true },
		);

		logger.info(TAG, `Profile updated: ${dermatologist.email}`);
		res.json({ dermatologist: dermatologist.toJSON() });
	} catch (err) {
		logger.error(TAG, "Update profile error: " + err.message);
		res.status(500).json({ error: "Failed to update profile" });
	}
});

/* ─────────── PUT /api/dermatologists/change-password ─────────── */
router.put("/change-password", async (req, res) => {
	try {
		const { current_password, new_password } = req.body;

		if (!current_password || !new_password) {
			return res
				.status(400)
				.json({ error: "current_password and new_password are required" });
		}

		if (new_password.length < 8) {
			return res
				.status(400)
				.json({ error: "New password must be at least 8 characters" });
		}

		const dermatologist = await Dermatologist.findById(req.dermatologist._id);
		const valid = await dermatologist.comparePassword(current_password);
		if (!valid) {
			return res.status(401).json({ error: "Current password is incorrect" });
		}

		dermatologist.password_hash = new_password; // pre-save hook hashes
		await dermatologist.save();

		logger.info(TAG, `Password changed: ${dermatologist.email}`);
		res.json({ message: "Password changed successfully" });
	} catch (err) {
		logger.error(TAG, "Change password error: " + err.message);
		res.status(500).json({ error: "Failed to change password" });
	}
});

module.exports = router;
