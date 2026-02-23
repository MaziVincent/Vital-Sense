// ─────────────────────────────────────────────────────────
// VitalSense — Express Server  v2.1
// ─────────────────────────────────────────────────────────
// Full-stack medical screening backend:
//   • JWT auth (access + refresh via httpOnly cookies)
//   • Patient & analysis CRUD with audit logging
//   • Hybrid ONNX + MedGemma AI pipeline
//   • Dermatologist dashboard stats
//   • Production-grade security (helmet, CORS whitelist,
//     rate limiting, mongo-sanitize, hpp)
// ─────────────────────────────────────────────────────────

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const mongoSanitize = require("express-mongo-sanitize");
const hpp = require("hpp");
const cookieParser = require("cookie-parser");
const path = require("path");
const mongoose = require("mongoose");
const connectDB = require("./src/db/connection");
const { logger } = require("./src/logger");
const { requireAuth } = require("./src/middleware/auth");
const { auditLog } = require("./src/middleware/audit");

// Route modules
const authRoutes = require("./src/routes/auth");
const patientRoutes = require("./src/routes/patients");
const analysisRoutes = require("./src/routes/analyses");
const dermatologistRoutes = require("./src/routes/dermatologists");

// Legacy helpers (kept for backward-compat /analyze endpoint)
const { RISK_THRESHOLD, getRiskLevel } = require("./src/prompts");
const { buildLowRiskResponse } = require("./src/responses");
const { callMedGemma } = require("./src/medgemma");

const TAG = "Server";

const app = express();
const PORT = process.env.PORT || 3000;

// ── Security Middleware ──────────────────────────────────
app.use(helmet());

// CORS — whitelist origins from env, fallback to localhost in dev
const ALLOWED_ORIGINS = process.env.CORS_ORIGINS
	? process.env.CORS_ORIGINS.split(",").map((s) => s.trim())
	: ["http://localhost:5173", "http://localhost:3000"];

app.use(
	cors({
		origin(origin, cb) {
			// Allow requests with no origin (mobile apps, curl, server-to-server)
			if (!origin || ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
			cb(new Error("CORS: origin not allowed"));
		},
		credentials: true,
	}),
);

// Parse cookies (needed for httpOnly refresh token)
app.use(cookieParser());

// Body parsing — up to 10 MB payloads (base64 images)
app.use(express.json({ limit: "10mb" }));

// Prevent NoSQL injection via query/body operators
app.use(mongoSanitize());

// Prevent HTTP parameter pollution
app.use(hpp());

// ── Rate Limiting ────────────────────────────────────────
const globalLimiter = rateLimit({
	windowMs: 15 * 60 * 1000, // 15 minutes
	max: 300,
	standardHeaders: true,
	legacyHeaders: false,
	message: { error: "Too many requests, please try again later" },
});
app.use(globalLimiter);

const authLimiter = rateLimit({
	windowMs: 15 * 60 * 1000,
	max: 20,
	standardHeaders: true,
	legacyHeaders: false,
	message: { error: "Too many auth attempts, please try again later" },
});

// ── Request logger with duration tracking ────────────────
app.use((req, res, next) => {
	const start = Date.now();
	res.on("finish", () => {
		const duration = Date.now() - start;
		logger.info(
			TAG,
			`${req.method} ${req.path} ${res.statusCode} ${duration}ms`,
		);
	});
	next();
});

// ── Audit logging middleware for data-access routes ──────
app.use("/api/patients", auditLog);
app.use("/api/analyses", auditLog);
app.use("/api/dermatologists", auditLog);

// ── Serve uploaded images — auth-protected ───────────────
app.use(
	"/uploads",
	requireAuth,
	express.static(path.join(__dirname, "uploads")),
);

// ── Health check (deep — includes DB probe) ──────────────
app.get("/health", async (_req, res) => {
	const dbState = mongoose.connection.readyState; // 0=disconnected,1=connected,2=connecting,3=disconnecting
	const dbOk = dbState === 1;
	const status = dbOk ? "ok" : "degraded";
	res.status(dbOk ? 200 : 503).json({
		status,
		service: "vital-sense-backend",
		version: "2.1.0",
		database: dbOk ? "connected" : "unavailable",
		uptime: process.uptime(),
	});
});

// ── API Routes ───────────────────────────────────────────
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/analyses", analysisRoutes);
app.use("/api/dermatologists", dermatologistRoutes);

// ── Legacy /analyze endpoint (backward compat for mobile) ─
app.post("/analyze", async (req, res) => {
	const startTime = Date.now();

	try {
		const { probability, image_base64 } = req.body;

		if (probability === undefined || probability === null) {
			return res.status(400).json({
				error: "Missing required field: probability",
				expected: '{ "probability": 0.82, "image_base64": "..." }',
			});
		}

		const prob = parseFloat(probability);
		if (isNaN(prob) || prob < 0 || prob > 1) {
			return res.status(400).json({
				error: "probability must be a number between 0 and 1",
			});
		}

		const riskLevel = getRiskLevel(prob);
		let medgemmaAnalysis;

		if (prob < RISK_THRESHOLD) {
			medgemmaAnalysis = buildLowRiskResponse(prob);
		} else {
			medgemmaAnalysis = await callMedGemma(prob, image_base64);
		}

		const elapsed = Date.now() - startTime;
		logger.info(TAG, `Legacy /analyze done in ${elapsed}ms`);

		return res.json({
			probability: prob,
			risk_level: riskLevel,
			medgemma_analysis: medgemmaAnalysis,
		});
	} catch (err) {
		logger.error(TAG, `Legacy /analyze failed: ${err.message}`);
		return res
			.status(500)
			.json({ error: "Analysis failed", message: err.message });
	}
});

// ── 404 catch-all ────────────────────────────────────────
app.use((_req, res) => {
	res.status(404).json({ error: "Not found" });
});

// ── Global error handler ─────────────────────────────────
app.use((err, _req, res, _next) => {
	logger.error(TAG, `Unhandled error: ${err.message}`, { stack: err.stack });
	res.status(500).json({ error: "Internal server error" });
});

// ── Uncaught exception / rejection handlers ──────────────
process.on("uncaughtException", (err) => {
	logger.error(TAG, `UNCAUGHT EXCEPTION: ${err.message}`, { stack: err.stack });
	process.exit(1);
});

process.on("unhandledRejection", (reason) => {
	logger.error(TAG, `UNHANDLED REJECTION: ${reason}`, { reason });
	process.exit(1);
});

// ── Graceful shutdown ────────────────────────────────────
let server;

function gracefulShutdown(signal) {
	logger.info(TAG, `${signal} received — shutting down gracefully…`);
	if (server) {
		server.close(async () => {
			logger.info(TAG, "HTTP server closed");
			try {
				await mongoose.disconnect();
				logger.info(TAG, "MongoDB disconnected");
			} catch (err) {
				logger.error(TAG, `MongoDB disconnect error: ${err.message}`);
			}
			process.exit(0);
		});
		// Force shutdown after 10s
		setTimeout(() => {
			logger.error(TAG, "Forced shutdown after timeout");
			process.exit(1);
		}, 10_000);
	} else {
		process.exit(0);
	}
}

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

// ── Start server ─────────────────────────────────────────
async function start() {
	await connectDB();

	server = app.listen(PORT, () => {
		logger.info(TAG, `VitalSense v2.1 running on http://localhost:${PORT}`);
		logger.info(TAG, `Risk threshold: ${RISK_THRESHOLD}`);
		logger.info(
			TAG,
			"API routes mounted: /api/auth, /api/patients, /api/analyses, /api/dermatologists",
		);
		logger.info(TAG, "Legacy endpoint: POST /analyze (backward compat)");
	});
}

start().catch((err) => {
	logger.error(TAG, "Startup failed:", err.message);
	process.exit(1);
});
