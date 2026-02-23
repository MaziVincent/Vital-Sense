import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { createRequire } from "module";
const require = createRequire(import.meta.url);

// Set env before requiring app modules
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-jwt-secret-32chars-minimum!!";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-32chars-min!!";

const { connectTestDB, clearTestDB, disconnectTestDB } = require("./setup");
const Dermatologist = require("../src/models/Dermatologist");

describe("Dermatologist Model", () => {
	beforeAll(async () => {
		await connectTestDB();
	});

	afterAll(async () => {
		await clearTestDB();
		await disconnectTestDB();
	});

	beforeEach(async () => {
		await clearTestDB();
	});

	it("should hash password on save", async () => {
		const doc = await Dermatologist.create({
			name: "Test Doc",
			email: "test@test.com",
			password_hash: "password123",
			license_number: "LIC001",
		});

		expect(doc.password_hash).not.toBe("password123");
		expect(doc.password_hash.length).toBeGreaterThan(50);
	});

	it("should compare passwords correctly", async () => {
		const doc = await Dermatologist.create({
			name: "Test Doc",
			email: "test@test.com",
			password_hash: "password123",
			license_number: "LIC001",
		});

		expect(await doc.comparePassword("password123")).toBe(true);
		expect(await doc.comparePassword("wrongpassword")).toBe(false);
	});

	it("should strip sensitive fields in toJSON", async () => {
		const doc = await Dermatologist.create({
			name: "Test Doc",
			email: "test@test.com",
			password_hash: "password123",
			license_number: "LIC001",
		});

		const json = doc.toJSON();
		expect(json.password_hash).toBeUndefined();
		expect(json.refresh_tokens).toBeUndefined();
		expect(json.id).toBeDefined();
		expect(json._id).toBeUndefined();
	});

	it("should hash refresh tokens when adding", async () => {
		const doc = await Dermatologist.create({
			name: "Test Doc",
			email: "test@test.com",
			password_hash: "password123",
			license_number: "LIC001",
		});

		doc.addRefreshToken("raw-token-value-123");
		await doc.save();

		expect(doc.refresh_tokens).toHaveLength(1);
		expect(doc.refresh_tokens[0].token_hash).not.toBe("raw-token-value-123");
		expect(doc.refresh_tokens[0].token_hash).toHaveLength(64); // SHA-256 hex
	});

	it("should find refresh token by raw value", async () => {
		const doc = await Dermatologist.create({
			name: "Test Doc",
			email: "test@test.com",
			password_hash: "password123",
			license_number: "LIC001",
		});

		doc.addRefreshToken("findme-token-123");
		await doc.save();

		expect(doc.findRefreshToken("findme-token-123")).toBeDefined();
		expect(doc.findRefreshToken("wrong-token")).toBeUndefined();
	});

	it("should track account lockout", async () => {
		const doc = await Dermatologist.create({
			name: "Test Doc",
			email: "test@test.com",
			password_hash: "password123",
			license_number: "LIC001",
		});

		expect(doc.isLocked()).toBe(false);

		for (let i = 0; i < 5; i++) {
			await doc.recordFailedLogin();
		}

		const fresh = await Dermatologist.findById(doc._id);
		expect(fresh.failed_login_attempts).toBe(5);
		expect(fresh.isLocked()).toBe(true);
	});

	it("should reset failed logins", async () => {
		const doc = await Dermatologist.create({
			name: "Test Doc",
			email: "test@test.com",
			password_hash: "password123",
			license_number: "LIC001",
		});

		doc.failed_login_attempts = 3;
		await doc.save();

		await doc.resetFailedLogins();
		expect(doc.failed_login_attempts).toBe(0);
		expect(doc.locked_until).toBeUndefined();
	});

	it("should reject duplicate emails", async () => {
		await Dermatologist.create({
			name: "Test Doc 1",
			email: "dupe@test.com",
			password_hash: "password123",
			license_number: "LIC001",
		});

		await expect(
			Dermatologist.create({
				name: "Test Doc 2",
				email: "dupe@test.com",
				password_hash: "password456",
				license_number: "LIC002",
			}),
		).rejects.toThrow();
	});
});
