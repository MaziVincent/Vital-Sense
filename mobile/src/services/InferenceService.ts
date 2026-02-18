// ─────────────────────────────────────────────────────────
// VitalSense Mobile — ONNX Inference Service (Expo)
// ─────────────────────────────────────────────────────────
// Loads the skin-cancer ONNX model on-device via
// onnxruntime-react-native and runs inference against a
// preprocessed dermoscopic image.
//
// Pipeline:
//   Capture → Resize 224×224 → RGB float32 → Normalize → ONNX → sigmoid
// ─────────────────────────────────────────────────────────

import { InferenceSession, Tensor } from "onnxruntime-react-native";
import { File, Paths } from "expo-file-system";
import * as ImageManipulator from "expo-image-manipulator";
import { Asset } from "expo-asset";
import {
	MODEL_INPUT_WIDTH,
	MODEL_INPUT_HEIGHT,
	MODEL_INPUT_CHANNELS,
	IMAGENET_MEAN,
	IMAGENET_STD,
} from "../constants";

// ── Singleton session ────────────────────────────────────
let session: InferenceSession | null = null;

/**
 * Load the ONNX model from the bundled assets.
 * Call once on app start; subsequent calls are no-ops.
 */
export async function loadModel(): Promise<void> {
	if (session) return;

	console.log("[InferenceService] Loading ONNX model…");

	// In Expo, we bundle the model via require() and
	// use expo-asset to copy it to the local filesystem.
	// The model file must be placed in ./assets/model/
	// and added to the assetBundlePatterns in app.json.
	//
	// If the asset isn't bundled yet, we fall back to
	// a document-directory path.

	let modelPath: string;

	try {
		// Try loading as a bundled asset
		const asset = Asset.fromModule(
			// eslint-disable-next-line @typescript-eslint/no-var-requires
			require("../../assets/model/skin_cancer_model.onnx"),
		);
		await asset.downloadAsync();
		modelPath = asset.localUri!;
	} catch {
		// Fallback: check documentDirectory
		const fallbackFile = new File(Paths.document, "skin_cancer_model.onnx");
		if (!fallbackFile.exists) {
			throw new Error(
				"ONNX model not found. Place skin_cancer_model.onnx in assets/model/.",
			);
		}
		modelPath = fallbackFile.uri;
	}

	console.log("[InferenceService] Model path:", modelPath);

	session = await InferenceSession.create(modelPath, {
		executionProviders: ["cpu"],
	});

	console.log("[InferenceService] Model loaded ✓");
	console.log("[InferenceService] Inputs:", session.inputNames);
	console.log("[InferenceService] Outputs:", session.outputNames);
}

// ── Image preprocessing ──────────────────────────────────

/**
 * Resize an image to 224×224 using expo-image-manipulator.
 * Returns a local file URI to the resized image.
 */
async function resizeImage(uri: string): Promise<string> {
	const result = await ImageManipulator.manipulateAsync(
		uri,
		[{ resize: { width: MODEL_INPUT_WIDTH, height: MODEL_INPUT_HEIGHT } }],
		{ format: ImageManipulator.SaveFormat.PNG },
	);
	return result.uri;
}

/**
 * Read a 224×224 image, decode its pixel data, and build a
 * CHW float32 tensor with ImageNet normalisation.
 *
 * NOTE: In a production app you'd use a native pixel-reader
 * (e.g. react-native-image-pixels or a custom native module)
 * for precise pixel decoding.  For this Expo demo we read
 * the file as base64, decode it, and extract RGBA bytes.
 */
async function imageToTensor(uri: string): Promise<Float32Array> {
	const file = new File(uri);
	const base64 = await file.base64();

	// Decode base64 to raw bytes
	const binaryString = atob(base64);
	const bytes = new Uint8Array(binaryString.length);
	for (let i = 0; i < binaryString.length; i++) {
		bytes[i] = binaryString.charCodeAt(i);
	}

	const numPixels = MODEL_INPUT_WIDTH * MODEL_INPUT_HEIGHT;
	const tensorData = new Float32Array(MODEL_INPUT_CHANNELS * numPixels);

	// Populate CHW tensor with ImageNet normalisation.
	// Assumes raw RGBA pixel data layout.
	for (let i = 0; i < numPixels; i++) {
		const offset = i * 4;
		const r = bytes[offset] / 255.0;
		const g = bytes[offset + 1] / 255.0;
		const b = bytes[offset + 2] / 255.0;

		tensorData[i] = (r - IMAGENET_MEAN[0]) / IMAGENET_STD[0];
		tensorData[numPixels + i] = (g - IMAGENET_MEAN[1]) / IMAGENET_STD[1];
		tensorData[2 * numPixels + i] = (b - IMAGENET_MEAN[2]) / IMAGENET_STD[2];
	}

	return tensorData;
}

// ── Inference ────────────────────────────────────────────

/**
 * Run the full inference pipeline on a captured image.
 *
 * @param imageUri - local file URI of the captured image
 * @returns melanoma probability (0–1) after sigmoid
 */
export async function runInference(imageUri: string): Promise<number> {
	if (!session) {
		throw new Error("Model not loaded. Call loadModel() first.");
	}

	// 1. Resize to 224×224
	console.log("[InferenceService] Resizing image…");
	const resizedUri = await resizeImage(imageUri);

	// 2. Convert to normalised float32 tensor
	console.log("[InferenceService] Building tensor…");
	const tensorData = await imageToTensor(resizedUri);

	// 3. Build ONNX input tensor — shape [1, 3, 224, 224]
	const inputTensor = new Tensor("float32", tensorData, [
		1,
		MODEL_INPUT_CHANNELS,
		MODEL_INPUT_HEIGHT,
		MODEL_INPUT_WIDTH,
	]);

	// 4. Run inference
	console.log("[InferenceService] Running inference…");
	const inputName = session.inputNames[0];
	const feeds: Record<string, Tensor> = { [inputName]: inputTensor };
	const results = await session.run(feeds);

	// 5. Extract output and apply sigmoid
	const outputName = session.outputNames[0];
	const outputData = results[outputName].data as Float32Array;
	const logit = outputData[0];
	const probability = sigmoid(logit);

	console.log(
		`[InferenceService] logit=${logit.toFixed(4)}  prob=${probability.toFixed(4)}`,
	);

	return probability;
}

// ── Helpers ──────────────────────────────────────────────

function sigmoid(x: number): number {
	return 1 / (1 + Math.exp(-x));
}

export function isModelLoaded(): boolean {
	return session !== null;
}
