import { describe, it, expect } from "vitest";
import { createRequire } from "module";
const require = createRequire(import.meta.url);

const { RISK_THRESHOLD, getRiskLevel } = require("../src/prompts");
const { buildLowRiskResponse } = require("../src/responses");

describe("Risk classification", () => {
	it("should export RISK_THRESHOLD", () => {
		expect(typeof RISK_THRESHOLD).toBe("number");
		expect(RISK_THRESHOLD).toBeGreaterThan(0);
		expect(RISK_THRESHOLD).toBeLessThan(1);
	});

	it("should classify Low risk correctly", () => {
		expect(getRiskLevel(0.1)).toBe("Low");
		expect(getRiskLevel(0.0)).toBe("Low");
		expect(getRiskLevel(RISK_THRESHOLD - 0.01)).toBe("Low");
	});

	it("should classify Moderate risk correctly", () => {
		expect(getRiskLevel(0.5)).toBe("Moderate");
	});

	it("should classify High risk correctly", () => {
		expect(getRiskLevel(0.8)).toBe("High");
		expect(getRiskLevel(1.0)).toBe("High");
	});

	it("buildLowRiskResponse should return expected shape", () => {
		const resp = buildLowRiskResponse(0.1);
		expect(resp).toBeDefined();
		expect(typeof resp).toBe("object");
		expect(resp.risk_interpretation).toBeDefined();
		expect(resp.recommended_action).toBeDefined();
		expect(resp.disclaimer).toBeDefined();
	});
});
