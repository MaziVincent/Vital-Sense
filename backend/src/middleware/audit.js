const { logger } = require("../logger");

const TAG = "AuditTrail";

/**
 * Audit-logging middleware — logs every data-access request
 * with dermatologist identity, method, path, and response status.
 * For HIPAA-oriented record-keeping of who accessed what and when.
 */
function auditLog(req, res, next) {
	const start = Date.now();

	res.on("finish", () => {
		const duration = Date.now() - start;
		const userId = req.dermatologist?._id || "anonymous";
		const userEmail = req.dermatologist?.email || "anonymous";

		const entry = {
			timestamp: new Date().toISOString(),
			user_id: userId,
			user_email: userEmail,
			method: req.method,
			path: req.originalUrl,
			status: res.statusCode,
			duration_ms: duration,
			ip: req.ip || req.connection?.remoteAddress,
			user_agent: req.get("User-Agent"),
		};

		// Log at different levels based on sensitivity
		if (req.method === "GET") {
			logger.info(
				TAG,
				`ACCESS ${entry.method} ${entry.path} by ${entry.user_email}`,
				entry,
			);
		} else {
			logger.info(
				TAG,
				`MUTATION ${entry.method} ${entry.path} by ${entry.user_email} → ${entry.status}`,
				entry,
			);
		}
	});

	next();
}

module.exports = { auditLog };
