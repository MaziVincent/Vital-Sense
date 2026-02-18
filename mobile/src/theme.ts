// ─────────────────────────────────────────────────────────
// VitalSense Mobile — Theme & Design Tokens
// ─────────────────────────────────────────────────────────
// Clean medical-grade white/blue theme.

export const Colors = {
	// Primary palette
	primary: "#1A73E8",
	primaryDark: "#1557B0",
	primaryLight: "#E8F0FE",

	// Backgrounds
	background: "#F8FAFE",
	surface: "#FFFFFF",

	// Text
	textPrimary: "#1A1C1E",
	textSecondary: "#5F6368",
	textOnPrimary: "#FFFFFF",
	textDisabled: "#9AA0A6",

	// Risk-level badges
	riskLow: "#34A853",
	riskLowBg: "#E6F4EA",
	riskModerate: "#F9AB00",
	riskModerateBg: "#FEF7E0",
	riskHigh: "#EA4335",
	riskHighBg: "#FCE8E6",

	// Semantic
	border: "#DADCE0",
	overlay: "rgba(0,0,0,0.45)",

	// Status
	error: "#D93025",
	success: "#34A853",
	warning: "#F9AB00",
};

export const Spacing = {
	xs: 4,
	sm: 8,
	md: 16,
	lg: 24,
	xl: 32,
	xxl: 48,
};

export const FontSize = {
	caption: 12,
	body: 14,
	bodyLarge: 16,
	subtitle: 18,
	title: 22,
	headline: 28,
	display: 36,
};

export const BorderRadius = {
	sm: 8,
	md: 12,
	lg: 16,
	xl: 24,
	full: 9999,
};

export const Shadow = {
	card: {
		shadowColor: "rgba(0,0,0,0.08)",
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 1,
		shadowRadius: 8,
		elevation: 3,
	},
};
