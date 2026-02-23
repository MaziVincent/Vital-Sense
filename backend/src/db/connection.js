const mongoose = require("mongoose");
const { logger } = require("../logger");

const TAG = "MongoDB";

async function connectDB() {
	const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/vitalsense";

	try {
		await mongoose.connect(uri);
		logger.info(
			TAG,
			`Connected → ${mongoose.connection.host}/${mongoose.connection.name}`,
		);
	} catch (err) {
		logger.error(TAG, "Connection failed: " + err.message);
		process.exit(1);
	}

	mongoose.connection.on("error", (err) => {
		logger.error(TAG, "Runtime error: " + err.message);
	});

	mongoose.connection.on("disconnected", () => {
		logger.warn(TAG, "Disconnected");
	});
}

module.exports = connectDB;
