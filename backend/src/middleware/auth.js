const jwt = require("jsonwebtoken");
const Dermatologist = require("../models/Dermatologist");
const { logger } = require("../logger");

/* ── Production guard: never use fallback secrets in production ── */
function getJwtSecret() {
	const secret = process.env.JWT_SECRET;
	if (!secret || secret === "change-me-to-a-random-secret") {
		if (process.env.NODE_ENV === "production") {
			throw new Error(
				"FATAL: JWT_SECRET must be set to a strong random value in production",
			);
		}
		return "dev-jwt-secret-change-me";
	}
	return secret;
}

function getJwtRefreshSecret() {
	const secret = process.env.JWT_REFRESH_SECRET;
	if (!secret || secret === "change-me-to-another-random-secret") {
		if (process.env.NODE_ENV === "production") {
			throw new Error(
				"FATAL: JWT_REFRESH_SECRET must be set to a strong random value in production",
			);
		}
		return "dev-refresh-secret-change-me";
	}
	return secret;
}

const JWT_SECRET = getJwtSecret;
const JWT_REFRESH_SECRET = getJwtRefreshSecret;
const JWT_EXPIRES_IN = () => process.env.JWT_EXPIRES_IN || "15m";
const JWT_REFRESH_EXPIRES_IN = () => process.env.JWT_REFRESH_EXPIRES_IN || "7d";

/* ─────────────── Token helpers ─────────────── */

function generateAccessToken(dermatologist) {
	return jwt.sign(
		{ id: dermatologist._id || dermatologist.id, email: dermatologist.email },
		JWT_SECRET(),
		{ expiresIn: JWT_EXPIRES_IN() },
	);
}

function generateRefreshToken(dermatologist) {
	return jwt.sign(
		{ id: dermatologist._id || dermatologist.id, type: "refresh" },
		JWT_REFRESH_SECRET(),
		{ expiresIn: JWT_REFRESH_EXPIRES_IN() },
	);
}

function verifyAccessToken(token) {
	return jwt.verify(token, JWT_SECRET());
}

function verifyRefreshToken(token) {
	return jwt.verify(token, JWT_REFRESH_SECRET());
}

/* ─────────────── Express middleware ─────────────── */

/**
 * Protect routes — expects `Authorization: Bearer <token>`
 * Attaches `req.dermatologist` (full Mongoose doc).
 */
async function requireAuth(req, res, next) {
	try {
		const header = req.headers.authorization;
		if (!header || !header.startsWith("Bearer ")) {
			return res.status(401).json({ error: "Authentication required" });
		}

		const token = header.split(" ")[1];
		const decoded = verifyAccessToken(token);

		const dermatologist = await Dermatologist.findById(decoded.id).select(
			"-refresh_tokens",
		);
		if (!dermatologist || !dermatologist.is_active) {
			return res
				.status(401)
				.json({ error: "Account not found or deactivated" });
		}

		req.dermatologist = dermatologist;
		next();
	} catch (err) {
		if (err.name === "TokenExpiredError") {
			return res
				.status(401)
				.json({ error: "Token expired", code: "TOKEN_EXPIRED" });
		}
		logger.warn("Auth", "Middleware rejection: " + err.message);
		return res.status(401).json({ error: "Invalid token" });
	}
}

/**
 * Optional auth — if token present, attach user; otherwise continue.
 */
async function optionalAuth(req, res, next) {
	try {
		const header = req.headers.authorization;
		if (header && header.startsWith("Bearer ")) {
			const token = header.split(" ")[1];
			const decoded = verifyAccessToken(token);
			req.dermatologist = await Dermatologist.findById(decoded.id).select(
				"-refresh_tokens",
			);
		}
	} catch {
		// silently continue without auth
	}
	next();
}

module.exports = {
	generateAccessToken,
	generateRefreshToken,
	verifyAccessToken,
	verifyRefreshToken,
	requireAuth,
	optionalAuth,
	JWT_SECRET,
	JWT_REFRESH_SECRET,
};
