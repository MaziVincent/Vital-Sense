import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		globals: true,
		environment: "node",
		testTimeout: 15000,
		hookTimeout: 15000,
		// Allow CJS test files to use globals (describe, it, expect) without importing
		include: ["tests/**/*.test.{js,mjs}"],
	},
});
