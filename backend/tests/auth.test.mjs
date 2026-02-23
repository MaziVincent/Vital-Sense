import { describe, it, expect } from "vitest";
import { createRequire } from "module";
const require = createRequire(import.meta.url);

describe("Auth middleware", () => {
	it("should fail with hardcoded secrets in production", () => {
		const origEnv = process.env.NODE_ENV;
		const origSecret = process.env.JWT_SECRET;
		const origRefresh = process.env.JWT_REFRESH_SECRET;

		try {
			process.env.NODE_ENV = "production";
			delete process.env.JWT_SECRET;
			delete process.env.JWT_REFRESH_SECRET;

			// Clear module cache to re-evaluate
			delete require.cache[require.resolve("../src/middleware/auth")];
			const { generateAccessToken } = require("../src/middleware/auth");

			// The guard fires when generating a token (secret function is called lazily)
			const mockUser = { _id: "test123", email: "test@test.com" };
			expect(() => generateAccessToken(mockUser)).toThrow(
				"JWT_SECRET must be set",
			);
		} finally {
			process.env.NODE_ENV = origEnv;
			if (origSecret) process.env.JWT_SECRET = origSecret;
			else delete process.env.JWT_SECRET;
			if (origRefresh) process.env.JWT_REFRESH_SECRET = origRefresh;
			else delete process.env.JWT_REFRESH_SECRET;
			delete require.cache[require.resolve("../src/middleware/auth")];
		}
	});

	it("should generate valid tokens in dev mode", () => {
		process.env.NODE_ENV = "test";
		process.env.JWT_SECRET = "test-secret-12345678901234567890";
		process.env.JWT_REFRESH_SECRET = "test-refresh-12345678901234567890";

		delete require.cache[require.resolve("../src/middleware/auth")];
		const {
			generateAccessToken,
			generateRefreshToken,
			verifyAccessToken,
			verifyRefreshToken,
		} = require("../src/middleware/auth");

		const mockUser = {
			_id: "507f1f77bcf86cd799439011",
			email: "test@test.com",
		};

		const access = generateAccessToken(mockUser);
		expect(typeof access).toBe("string");

		const decoded = verifyAccessToken(access);
		expect(decoded.id).toBe(mockUser._id);
		expect(decoded.email).toBe(mockUser.email);

		const refresh = generateRefreshToken(mockUser);
		expect(typeof refresh).toBe("string");

		const refreshDecoded = verifyRefreshToken(refresh);
		expect(refreshDecoded.id).toBe(mockUser._id);
		expect(refreshDecoded.type).toBe("refresh");
	});
});
