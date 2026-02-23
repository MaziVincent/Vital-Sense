/**
 * Test helper — sets up environment for backend integration tests.
 * Uses a separate test DB. Each test file gets a fresh connection.
 */
const mongoose = require("mongoose");

// Set test env vars before requiring any app code
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-jwt-secret-32chars-minimum!!";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-32chars-min!!";
process.env.MONGODB_URI =
	process.env.MONGODB_URI || "mongodb://localhost:27017/vitalsense_test";

async function connectTestDB() {
	if (mongoose.connection.readyState === 0) {
		await mongoose.connect(process.env.MONGODB_URI);
	}
}

async function clearTestDB() {
	const collections = mongoose.connection.collections;
	for (const key of Object.keys(collections)) {
		await collections[key].deleteMany({});
	}
}

async function disconnectTestDB() {
	await mongoose.disconnect();
}

module.exports = { connectTestDB, clearTestDB, disconnectTestDB };
