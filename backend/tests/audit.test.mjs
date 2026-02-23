import { describe, it, expect } from "vitest";
import { createRequire } from "module";
const require = createRequire(import.meta.url);

const { auditLog } = require("../src/middleware/audit");

describe("Audit middleware", () => {
	it("should export auditLog function", () => {
		expect(typeof auditLog).toBe("function");
	});

	it("should call next() immediately", () => {
		const req = {
			method: "GET",
			originalUrl: "/api/patients",
			ip: "127.0.0.1",
			get: () => "test-agent",
			dermatologist: { _id: "123", email: "test@test.com" },
		};

		const res = {
			statusCode: 200,
			on: () => {},
		};

		let called = false;
		const next = () => {
			called = true;
		};

		auditLog(req, res, next);
		expect(called).toBe(true);
	});
});
