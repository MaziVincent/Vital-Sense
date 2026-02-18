// ─────────────────────────────────────────────────────────
// VitalSense Mobile — CameraScreen (Expo)
// ─────────────────────────────────────────────────────────
// Full-screen camera with dermoscopic lens guide, capture
// button, model status, and loading overlay.
// ─────────────────────────────────────────────────────────

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
	ActivityIndicator,
	Alert,
	StyleSheet,
	Text,
	TouchableOpacity,
	View,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation/types";
import {
	loadModel,
	runInference,
	isModelLoaded,
} from "../services/InferenceService";
import { analyzeResult } from "../services/ApiService";
import { Colors, Spacing, FontSize, BorderRadius } from "../theme";

type Props = NativeStackScreenProps<RootStackParamList, "Camera">;

export default function CameraScreen({ navigation }: Props) {
	const cameraRef = useRef<CameraView>(null);
	const [permission, requestPermission] = useCameraPermissions();
	const [modelReady, setModelReady] = useState(isModelLoaded());
	const [isLoading, setIsLoading] = useState(false);
	const [loadingMsg, setLoadingMsg] = useState("");

	// ── Load ONNX model on mount ────────────────────────────
	useEffect(() => {
		(async () => {
			if (!isModelLoaded()) {
				try {
					setIsLoading(true);
					setLoadingMsg("Loading AI model…");
					await loadModel();
					setModelReady(true);
				} catch (err: any) {
					Alert.alert("Model Error", err.message);
				} finally {
					setIsLoading(false);
					setLoadingMsg("");
				}
			}
		})();
	}, []);

	// ── Capture & Analyse ───────────────────────────────────
	const handleCapture = useCallback(async () => {
		if (!cameraRef.current || !modelReady) return;

		try {
			setIsLoading(true);

			// 1. Capture photo
			setLoadingMsg("Capturing image…");
			const photo = await cameraRef.current.takePictureAsync({
				quality: 0.9,
				base64: false,
			});

			if (!photo) {
				throw new Error("Failed to capture photo");
			}

			const imageUri = photo.uri;

			// 2. Run ONNX inference
			setLoadingMsg("Analysing lesion…");
			const probability = await runInference(imageUri);

			// 3. Get clinical reasoning
			setLoadingMsg("Generating clinical reasoning…");
			const result = await analyzeResult(probability, imageUri);

			// 4. Navigate to results
			navigation.navigate("Result", { result, imageUri });
		} catch (err: any) {
			console.error("[CameraScreen]", err);
			Alert.alert(
				"Analysis Failed",
				err.message || "An unexpected error occurred.",
			);
		} finally {
			setIsLoading(false);
			setLoadingMsg("");
		}
	}, [modelReady, navigation]);

	// ── Permission not yet determined ───────────────────────
	if (!permission) {
		return <View style={styles.centered} />;
	}

	// ── Permission denied ──────────────────────────────────
	if (!permission.granted) {
		return (
			<View style={styles.centered}>
				<Text style={styles.permTitle}>Camera Access Required</Text>
				<Text style={styles.permBody}>
					VitalSense needs camera access to capture dermoscopic images for
					analysis.
				</Text>
				<TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
					<Text style={styles.permBtnText}>Grant Permission</Text>
				</TouchableOpacity>
			</View>
		);
	}

	// ── Main camera view ───────────────────────────────────
	return (
		<View style={styles.container}>
			<CameraView
				ref={cameraRef}
				style={StyleSheet.absoluteFill}
				facing="back"
			/>

			{/* Circular lens guide */}
			<View style={styles.guideWrap}>
				<View style={styles.lensGuide} />
				<Text style={styles.guideText}>
					Position the lesion within the circle
				</Text>
			</View>

			{/* Bottom controls */}
			<View style={styles.bottomBar}>
				{/* Status dot */}
				<View style={styles.statusRow}>
					<View
						style={[
							styles.statusDot,
							{ backgroundColor: modelReady ? Colors.success : Colors.warning },
						]}
					/>
					<Text style={styles.statusText}>
						{modelReady ? "AI model ready" : "Loading model…"}
					</Text>
				</View>

				{/* Capture button */}
				<TouchableOpacity
					style={[
						styles.captureBtn,
						(!modelReady || isLoading) && styles.captureBtnDisabled,
					]}
					onPress={handleCapture}
					disabled={!modelReady || isLoading}
					activeOpacity={0.7}>
					<View style={styles.captureBtnInner} />
				</TouchableOpacity>

				<Text style={styles.hint}>
					Attach dermoscopic lens for best results
				</Text>
			</View>

			{/* Loading overlay */}
			{isLoading && (
				<View style={styles.overlay}>
					<View style={styles.loadingCard}>
						<ActivityIndicator size="large" color={Colors.primary} />
						<Text style={styles.loadingText}>{loadingMsg}</Text>
					</View>
				</View>
			)}
		</View>
	);
}

// ── Styles ───────────────────────────────────────────────

const GUIDE = 260;

const styles = StyleSheet.create({
	container: { flex: 1, backgroundColor: "#000" },

	centered: {
		flex: 1,
		backgroundColor: Colors.background,
		justifyContent: "center",
		alignItems: "center",
		padding: Spacing.xl,
	},
	permTitle: {
		fontSize: FontSize.title,
		fontWeight: "700",
		color: Colors.textPrimary,
		marginBottom: Spacing.sm,
		textAlign: "center",
	},
	permBody: {
		fontSize: FontSize.bodyLarge,
		color: Colors.textSecondary,
		textAlign: "center",
		lineHeight: 24,
		marginBottom: Spacing.lg,
	},
	permBtn: {
		backgroundColor: Colors.primary,
		paddingVertical: Spacing.md,
		paddingHorizontal: Spacing.xl,
		borderRadius: BorderRadius.md,
	},
	permBtnText: {
		color: Colors.textOnPrimary,
		fontSize: FontSize.bodyLarge,
		fontWeight: "600",
	},

	guideWrap: {
		...StyleSheet.absoluteFillObject,
		justifyContent: "center",
		alignItems: "center",
	},
	lensGuide: {
		width: GUIDE,
		height: GUIDE,
		borderRadius: GUIDE / 2,
		borderWidth: 2,
		borderColor: "rgba(255,255,255,0.6)",
		borderStyle: "dashed",
	},
	guideText: {
		color: "rgba(255,255,255,0.8)",
		fontSize: FontSize.body,
		marginTop: Spacing.md,
	},

	bottomBar: {
		position: "absolute",
		bottom: 0,
		left: 0,
		right: 0,
		alignItems: "center",
		paddingBottom: Spacing.xxl,
		paddingTop: Spacing.lg,
		backgroundColor: "rgba(0,0,0,0.35)",
	},
	statusRow: {
		flexDirection: "row",
		alignItems: "center",
		marginBottom: Spacing.md,
	},
	statusDot: {
		width: 8,
		height: 8,
		borderRadius: 4,
		marginRight: Spacing.xs,
	},
	statusText: {
		color: "rgba(255,255,255,0.9)",
		fontSize: FontSize.caption,
	},
	captureBtn: {
		width: 74,
		height: 74,
		borderRadius: 37,
		borderWidth: 4,
		borderColor: "#fff",
		justifyContent: "center",
		alignItems: "center",
		marginBottom: Spacing.sm,
	},
	captureBtnInner: {
		width: 60,
		height: 60,
		borderRadius: 30,
		backgroundColor: "#fff",
	},
	captureBtnDisabled: { opacity: 0.4 },
	hint: {
		color: "rgba(255,255,255,0.6)",
		fontSize: FontSize.caption,
	},

	overlay: {
		...StyleSheet.absoluteFillObject,
		backgroundColor: Colors.overlay,
		justifyContent: "center",
		alignItems: "center",
	},
	loadingCard: {
		backgroundColor: Colors.surface,
		borderRadius: BorderRadius.lg,
		padding: Spacing.xl,
		alignItems: "center",
		width: 220,
	},
	loadingText: {
		marginTop: Spacing.md,
		fontSize: FontSize.bodyLarge,
		color: Colors.textPrimary,
		textAlign: "center",
	},
});
