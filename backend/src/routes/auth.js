const express = require("express");
const crypto = require("crypto");
const Dermatologist = require("../models/Dermatologist");
const {
	generateAccessToken,
	generateRefreshToken,
	verifyRefreshToken,
	requireAuth,
} = require("../middleware/auth");
const { logger } = require("../logger");

const TAG = "Auth";

const router = express.Router();

/* ── Cookie config for refresh token ── */
const REFRESH_COOKIE = "vs_refresh_token";
const REFRESH_COOKIE_OPTIONS = {
	httpOnly: true,
	secure: process.env.NODE_ENV === "production",
	sameSite: "strict",
	path: "/api/auth",
	maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

/* ─────────── POST /api/auth/register ─────────── */
router.post("/register", async (req, res) => {
	try {
		const { name, email, password, license_number, specialization, phone } =
			req.body;

		if (!name || !email || !password || !license_number) {
			return res.status(400).json({
				error: "name, email, password, and license_number are required",
			});
		}

		if (password.length < 8) {
			return res
				.status(400)
				.json({ error: "Password must be at least 8 characters" });
		}

		const exists = await Dermatologist.findByEmail(email);
		if (exists) {
			return res.status(409).json({ error: "Email already registered" });
		}

		// Generate email verification token
		const verificationToken = crypto.randomBytes(32).toString("hex");

		const dermatologist = await Dermatologist.create({
			name,
			email,
			password_hash: password, // pre-save hook will bcrypt
			license_number,
			specialization: specialization || "Dermatology",
			phone,
			email_verified: false,
			email_verification_token: crypto
				.createHash("sha256")
				.update(verificationToken)
				.digest("hex"),
			email_verification_expires: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h
		});

		const access_token = generateAccessToken(dermatologist);
		const refresh_token = generateRefreshToken(dermatologist);

		// Store hashed refresh token
		dermatologist.addRefreshToken(refresh_token);
		await dermatologist.save();

		logger.info(TAG, `Registered dermatologist: ${email}`);

		// Set refresh token as httpOnly cookie
		res.cookie(REFRESH_COOKIE, refresh_token, REFRESH_COOKIE_OPTIONS);

		res.status(201).json({
			access_token,
			refresh_token, // also in body for mobile clients
			dermatologist: dermatologist.toJSON(),
			// In production, send verification email instead
			...(process.env.NODE_ENV !== "production" && {
				email_verification_token: verificationToken,
			}),
		});
	} catch (err) {
		if (err.code === 11000) {
			return res
				.status(409)
				.json({ error: "Duplicate key – email or license already exists" });
		}
		logger.error(TAG, "Register error: " + err.message);
		res.status(500).json({ error: "Registration failed" });
	}
});

/* ─────────── POST /api/auth/verify-email ─────────── */
router.post("/verify-email", async (req, res) => {
	try {
		const { token } = req.body;
		if (!token) return res.status(400).json({ error: "token is required" });

		const hashed = crypto.createHash("sha256").update(token).digest("hex");

		const dermatologist = await Dermatologist.findOne({
			email_verification_token: hashed,
			email_verification_expires: { $gt: new Date() },
		});

		if (!dermatologist) {
			return res
				.status(400)
				.json({ error: "Invalid or expired verification token" });
		}

		dermatologist.email_verified = true;
		dermatologist.email_verification_token = undefined;
		dermatologist.email_verification_expires = undefined;
		await dermatologist.save();

		logger.info(TAG, `Email verified: ${dermatologist.email}`);
		res.json({ message: "Email verified successfully" });
	} catch (err) {
		logger.error(TAG, "Verify email error: " + err.message);
		res.status(500).json({ error: "Verification failed" });
	}
});

/* ─────────── POST /api/auth/login ─────────── */
router.post("/login", async (req, res) => {
	try {
		const { email, password } = req.body;

		if (!email || !password) {
			return res.status(400).json({ error: "email and password are required" });
		}

		const dermatologist = await Dermatologist.findByEmail(email);
		if (!dermatologist || !dermatologist.is_active) {
			return res.status(401).json({ error: "Invalid credentials" });
		}

		// Check account lockout
		if (dermatologist.isLocked()) {
			const minutes = Math.ceil(
				(dermatologist.locked_until - Date.now()) / 60000,
			);
			logger.warn(TAG, `Login blocked — account locked: ${email}`);
			return res.status(423).json({
				error: `Account locked due to too many failed attempts. Try again in ${minutes} minute(s).`,
			});
		}

		const valid = await dermatologist.comparePassword(password);
		if (!valid) {
			await dermatologist.recordFailedLogin();
			return res.status(401).json({ error: "Invalid credentials" });
		}

		// Reset failed attempts on success
		await dermatologist.resetFailedLogins();

		const access_token = generateAccessToken(dermatologist);
		const refresh_token = generateRefreshToken(dermatologist);

		// Store hashed refresh token
		dermatologist.addRefreshToken(refresh_token);
		await dermatologist.save();

		logger.info(TAG, `Login: ${email}`);

		res.cookie(REFRESH_COOKIE, refresh_token, REFRESH_COOKIE_OPTIONS);

		res.json({
			access_token,
			refresh_token, // also in body for mobile clients
			dermatologist: dermatologist.toJSON(),
		});
	} catch (err) {
		logger.error(TAG, "Login error: " + err.message);
		res.status(500).json({ error: "Login failed" });
	}
});

/* ─────────── POST /api/auth/refresh ─────────── */
router.post("/refresh", async (req, res) => {
	try {
		// Accept refresh token from cookie or body
		const refresh_token =
			req.cookies?.[REFRESH_COOKIE] || req.body.refresh_token;
		if (!refresh_token) {
			return res.status(400).json({ error: "refresh_token is required" });
		}

		const decoded = verifyRefreshToken(refresh_token);
		const dermatologist = await Dermatologist.findById(decoded.id);
		if (!dermatologist || !dermatologist.is_active) {
			return res.status(401).json({ error: "Invalid refresh token" });
		}

		// Check hashed token exists
		const stored = dermatologist.findRefreshToken(refresh_token);
		if (!stored) {
			// Token reuse detection: if the JWT is valid but the hash isn't stored,
			// it may have been stolen. Invalidate ALL sessions for safety.
			logger.warn(
				TAG,
				`Refresh token reuse detected for user ${dermatologist.email} — revoking all sessions`,
			);
			dermatologist.refresh_tokens = [];
			await dermatologist.save();
			return res
				.status(401)
				.json({
					error:
						"Refresh token revoked — possible token reuse detected. All sessions invalidated.",
				});
		}

		// Rotate: remove old, issue new
		dermatologist.removeRefreshToken(refresh_token);

		const new_access = generateAccessToken(dermatologist);
		const new_refresh = generateRefreshToken(dermatologist);

		dermatologist.addRefreshToken(new_refresh);
		await dermatologist.save();

		res.cookie(REFRESH_COOKIE, new_refresh, REFRESH_COOKIE_OPTIONS);

		res.json({ access_token: new_access, refresh_token: new_refresh });
	} catch (err) {
		logger.warn(TAG, "Refresh token error: " + err.message);
		res.status(401).json({ error: "Invalid or expired refresh token" });
	}
});

/* ─────────── POST /api/auth/logout ─────────── */
router.post("/logout", requireAuth, async (req, res) => {
	try {
		const refresh_token =
			req.cookies?.[REFRESH_COOKIE] || req.body.refresh_token;
		const dermatologist = await Dermatologist.findById(req.dermatologist._id);

		if (refresh_token) {
			dermatologist.removeRefreshToken(refresh_token);
		} else {
			// Logout from all sessions
			dermatologist.refresh_tokens = [];
		}
		await dermatologist.save();

		// Clear the cookie
		res.clearCookie(REFRESH_COOKIE, { path: "/api/auth" });

		res.json({ message: "Logged out" });
	} catch (err) {
		logger.error(TAG, "Logout error: " + err.message);
		res.status(500).json({ error: "Logout failed" });
	}
});

/* ─────────── POST /api/auth/forgot-password ─────────── */
router.post("/forgot-password", async (req, res) => {
	try {
		const { email } = req.body;
		if (!email) return res.status(400).json({ error: "email is required" });

		const dermatologist = await Dermatologist.findByEmail(email);
		if (!dermatologist) {
			// Don't reveal whether user exists
			return res.json({
				message: "If that email exists, a reset link has been sent",
			});
		}

		const token = crypto.randomBytes(32).toString("hex");
		dermatologist.password_reset_token = crypto
			.createHash("sha256")
			.update(token)
			.digest("hex");
		dermatologist.password_reset_expires = new Date(
			Date.now() + 60 * 60 * 1000,
		); // 1 hour
		await dermatologist.save();

		logger.info(TAG, `Password reset token generated for: ${email}`);

		// In production, send via email — NEVER expose token in response
		const response = {
			message: "If that email exists, a reset link has been sent",
		};
		if (process.env.NODE_ENV !== "production") {
			response.reset_token = token; // DEV ONLY
		}

		res.json(response);
	} catch (err) {
		logger.error(TAG, "Forgot password error: " + err.message);
		res.status(500).json({ error: "Request failed" });
	}
});

/* ─────────── POST /api/auth/reset-password ─────────── */
router.post("/reset-password", async (req, res) => {
	try {
		const { token, new_password } = req.body;
		if (!token || !new_password) {
			return res
				.status(400)
				.json({ error: "token and new_password are required" });
		}

		if (new_password.length < 8) {
			return res
				.status(400)
				.json({ error: "Password must be at least 8 characters" });
		}

		const hashed = crypto.createHash("sha256").update(token).digest("hex");

		const dermatologist = await Dermatologist.findOne({
			password_reset_token: hashed,
			password_reset_expires: { $gt: new Date() },
		});

		if (!dermatologist) {
			return res.status(400).json({ error: "Invalid or expired reset token" });
		}

		dermatologist.password_hash = new_password; // pre-save will hash
		dermatologist.password_reset_token = undefined;
		dermatologist.password_reset_expires = undefined;
		dermatologist.refresh_tokens = []; // invalidate all sessions
		dermatologist.failed_login_attempts = 0;
		dermatologist.locked_until = undefined;
		await dermatologist.save();

		// Clear cookie
		res.clearCookie(REFRESH_COOKIE, { path: "/api/auth" });

		logger.info(TAG, `Password reset for: ${dermatologist.email}`);

		res.json({ message: "Password reset successful. Please log in." });
	} catch (err) {
		logger.error(TAG, "Reset password error: " + err.message);
		res.status(500).json({ error: "Reset failed" });
	}
});

/* ─────────── GET /api/auth/me ─────────── */
router.get("/me", requireAuth, (req, res) => {
	res.json({ dermatologist: req.dermatologist.toJSON() });
});

module.exports = router;
