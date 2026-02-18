// ─────────────────────────────────────────────────────────
// Metro config — bundle .onnx files as assets
// ─────────────────────────────────────────────────────────

const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Add .onnx to the list of asset extensions so Metro
// bundles the model file into the app binary.
config.resolver.assetExts.push("onnx");

module.exports = config;
