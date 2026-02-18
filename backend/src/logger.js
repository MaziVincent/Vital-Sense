// ─────────────────────────────────────────────────────────
// VitalSense — Structured Logger
// ─────────────────────────────────────────────────────────
// Timestamped, level-tagged logging for request tracing
// and debugging.
// ─────────────────────────────────────────────────────────

const LOG_LEVEL = (process.env.LOG_LEVEL || "info").toLowerCase();

const LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };
const threshold = LEVELS[LOG_LEVEL] ?? LEVELS.info;

function ts() {
	return new Date().toISOString();
}

function fmt(level, tag, message, data) {
	const base = `[${ts()}] [${level.toUpperCase()}] [${tag}] ${message}`;
	if (data !== undefined) {
		const serialized =
			typeof data === "object" ? JSON.stringify(data) : String(data);
		return `${base} — ${serialized}`;
	}
	return base;
}

const logger = {
	debug(tag, message, data) {
		if (threshold <= LEVELS.debug)
			console.debug(fmt("debug", tag, message, data));
	},
	info(tag, message, data) {
		if (threshold <= LEVELS.info) console.log(fmt("info", tag, message, data));
	},
	warn(tag, message, data) {
		if (threshold <= LEVELS.warn) console.warn(fmt("warn", tag, message, data));
	},
	error(tag, message, data) {
		if (threshold <= LEVELS.error)
			console.error(fmt("error", tag, message, data));
	},
};

module.exports = { logger };
