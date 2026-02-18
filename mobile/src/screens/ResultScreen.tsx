// ─────────────────────────────────────────────────────────
// VitalSense Mobile — ResultScreen (Expo)
// ─────────────────────────────────────────────────────────
// Displays structured clinical analysis:
//   • Captured image thumbnail
//   • Probability gauge + risk badge
//   • Clinical reasoning cards
//   • Disclaimer banner
//   • "Consult Dermatologist" button (high risk)
// ─────────────────────────────────────────────────────────

import React, { useMemo } from "react";
import {
	Image,
	Linking,
	ScrollView,
	StyleSheet,
	Text,
	TouchableOpacity,
	View,
} from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/types";
import type { RiskLevel } from "../constants";
import { Colors, Spacing, FontSize, BorderRadius, Shadow } from "../theme";

type Props = NativeStackScreenProps<RootStackParamList, "Result">;

const RISK_COLORS: Record<RiskLevel, { fg: string; bg: string }> = {
	Low: { fg: Colors.riskLow, bg: Colors.riskLowBg },
	Moderate: { fg: Colors.riskModerate, bg: Colors.riskModerateBg },
	High: { fg: Colors.riskHigh, bg: Colors.riskHighBg },
};

export default function ResultScreen({ route, navigation }: Props) {
	const { result, imageUri } = route.params;
	const { probability, riskLevel, source, analysis } = result;

	const pct = useMemo(
		() => `${(probability * 100).toFixed(1)}%`,
		[probability],
	);
	const rc = RISK_COLORS[riskLevel];
	const isHigh = riskLevel === "High";

	const handleConsult = () => {
		Linking.openURL("tel:911").catch(() => {});
	};

	return (
		<ScrollView
			style={styles.scroll}
			contentContainerStyle={styles.content}
			showsVerticalScrollIndicator={false}>
			{/* Header */}
			<Text style={styles.title}>Analysis Results</Text>
			<Text style={styles.sourceTag}>
				Source: {source === "medgemma" ? "MedGemma AI" : "On-Device"}
			</Text>

			{/* Image preview */}
			{imageUri ? (
				<View style={[styles.card, Shadow.card]}>
					<Image
						source={{ uri: imageUri }}
						style={styles.preview}
						resizeMode="cover"
					/>
				</View>
			) : null}

			{/* Probability gauge */}
			<View style={[styles.card, Shadow.card, styles.gaugeCard]}>
				<Text style={styles.gaugeLabel}>Melanoma Probability</Text>
				<Text style={[styles.gaugeValue, { color: rc.fg }]}>{pct}</Text>

				<View style={styles.track}>
					<View
						style={[
							styles.fill,
							{
								width: `${Math.min(probability * 100, 100)}%`,
								backgroundColor: rc.fg,
							},
						]}
					/>
				</View>

				<View style={[styles.badge, { backgroundColor: rc.bg }]}>
					<Text style={[styles.badgeText, { color: rc.fg }]}>
						{riskLevel} Risk
					</Text>
				</View>
			</View>

			{/* Reasoning cards */}
			<Card
				icon="🔍"
				title="Risk Interpretation"
				body={analysis.risk_interpretation}
			/>
			<Card
				icon="🧬"
				title="Clinical Reasoning"
				body={analysis.clinical_reasoning}
			/>
			<Card
				icon="📋"
				title="Recommended Action"
				body={analysis.recommended_action}
				highlight={isHigh}
			/>

			{/* Urgency banner */}
			{analysis.urgency_level ? (
				<View
					style={[
						styles.urgency,
						{ backgroundColor: rc.bg, borderLeftColor: rc.fg },
					]}>
					<Text style={[styles.urgencyText, { color: rc.fg }]}>
						Urgency: {analysis.urgency_level}
					</Text>
				</View>
			) : null}

			{/* Disclaimer */}
			<View style={styles.disclaimer}>
				<Text style={styles.disclaimerIcon}>⚠️</Text>
				<Text style={styles.disclaimerText}>
					{analysis.disclaimer ||
						"This tool is intended for screening assistance only and does not provide a medical diagnosis."}
				</Text>
			</View>

			{/* Actions */}
			<View style={styles.actions}>
				{isHigh && (
					<TouchableOpacity
						style={styles.consultBtn}
						onPress={handleConsult}
						activeOpacity={0.8}>
						<Text style={styles.consultBtnText}>📞 Consult Dermatologist</Text>
					</TouchableOpacity>
				)}

				<TouchableOpacity
					style={styles.scanBtn}
					onPress={() => navigation.goBack()}
					activeOpacity={0.8}>
					<Text style={styles.scanBtnText}>Scan Another Lesion</Text>
				</TouchableOpacity>
			</View>

			<View style={{ height: Spacing.xxl }} />
		</ScrollView>
	);
}

// ── Reasoning Card ───────────────────────────────────────

function Card({
	icon,
	title,
	body,
	highlight,
}: {
	icon: string;
	title: string;
	body: string;
	highlight?: boolean;
}) {
	if (!body) return null;
	return (
		<View style={[styles.card, Shadow.card, highlight && styles.cardHL]}>
			<View style={styles.cardHeader}>
				<Text style={styles.cardIcon}>{icon}</Text>
				<Text style={styles.cardTitle}>{title}</Text>
			</View>
			<Text style={styles.cardBody}>{body}</Text>
		</View>
	);
}

// ── Styles ───────────────────────────────────────────────

const styles = StyleSheet.create({
	scroll: { flex: 1, backgroundColor: Colors.background },
	content: { padding: Spacing.lg, paddingTop: Spacing.xl },

	title: {
		fontSize: FontSize.headline,
		fontWeight: "700",
		color: Colors.textPrimary,
		marginBottom: Spacing.xs,
	},
	sourceTag: {
		fontSize: FontSize.caption,
		color: Colors.textSecondary,
		marginBottom: Spacing.lg,
	},

	preview: {
		width: "100%",
		height: 200,
		borderRadius: BorderRadius.md,
	},

	card: {
		backgroundColor: Colors.surface,
		borderRadius: BorderRadius.md,
		padding: Spacing.md,
		marginBottom: Spacing.md,
	},
	cardHL: { borderLeftWidth: 4, borderLeftColor: Colors.riskHigh },
	cardHeader: {
		flexDirection: "row",
		alignItems: "center",
		marginBottom: Spacing.sm,
	},
	cardIcon: { fontSize: 18, marginRight: Spacing.sm },
	cardTitle: {
		fontSize: FontSize.subtitle,
		fontWeight: "600",
		color: Colors.textPrimary,
	},
	cardBody: {
		fontSize: FontSize.body,
		color: Colors.textSecondary,
		lineHeight: 22,
	},

	gaugeCard: { alignItems: "center", paddingVertical: Spacing.lg },
	gaugeLabel: {
		fontSize: FontSize.body,
		color: Colors.textSecondary,
		marginBottom: Spacing.xs,
	},
	gaugeValue: {
		fontSize: FontSize.display,
		fontWeight: "800",
		marginBottom: Spacing.md,
	},
	track: {
		width: "100%",
		height: 8,
		backgroundColor: Colors.border,
		borderRadius: 4,
		overflow: "hidden",
		marginBottom: Spacing.md,
	},
	fill: { height: "100%", borderRadius: 4 },
	badge: {
		paddingVertical: Spacing.xs,
		paddingHorizontal: Spacing.md,
		borderRadius: BorderRadius.full,
	},
	badgeText: { fontSize: FontSize.body, fontWeight: "700" },

	urgency: {
		borderLeftWidth: 4,
		borderRadius: BorderRadius.sm,
		padding: Spacing.md,
		marginBottom: Spacing.md,
	},
	urgencyText: { fontSize: FontSize.bodyLarge, fontWeight: "600" },

	disclaimer: {
		flexDirection: "row",
		backgroundColor: "#FFF8E1",
		borderRadius: BorderRadius.sm,
		padding: Spacing.md,
		marginBottom: Spacing.lg,
		alignItems: "flex-start",
	},
	disclaimerIcon: { fontSize: 18, marginRight: Spacing.sm, marginTop: 1 },
	disclaimerText: {
		flex: 1,
		fontSize: FontSize.caption,
		color: "#5D4037",
		lineHeight: 18,
	},

	actions: { gap: Spacing.sm },
	consultBtn: {
		backgroundColor: Colors.riskHigh,
		paddingVertical: Spacing.md,
		borderRadius: BorderRadius.md,
		alignItems: "center",
	},
	consultBtnText: {
		color: Colors.textOnPrimary,
		fontSize: FontSize.bodyLarge,
		fontWeight: "700",
	},
	scanBtn: {
		backgroundColor: Colors.primary,
		paddingVertical: Spacing.md,
		borderRadius: BorderRadius.md,
		alignItems: "center",
	},
	scanBtnText: {
		color: Colors.textOnPrimary,
		fontSize: FontSize.bodyLarge,
		fontWeight: "600",
	},
});
