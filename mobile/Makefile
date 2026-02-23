# Commands for VitalSense React Native + Expo project

# ============================================================================
# CONFIGURATION
# ============================================================================

LOCAL_IP := $(shell ipconfig getifaddr en0 2>/dev/null || hostname -I 2>/dev/null | awk '{print $$1}')

# ============================================================================
# PHONY TARGETS
# ============================================================================

.PHONY: help install prebuild prebuild-clean \
	ios android device-ios device-android \
	start tunnel \
	xcode pods-reset clean ip

# ============================================================================
# HELP
# ============================================================================

.DEFAULT_GOAL := help

help:
	@echo "VitalSense Mobile Makefile"
	@echo ""
	@echo "Setup:"
	@echo "  make install         - Install npm dependencies"
	@echo "  make prebuild        - Generate native ios/ and android/ directories"
	@echo "  make prebuild-clean  - Clean and regenerate native directories"
	@echo ""
	@echo "Run on Physical Device:"
	@echo "  make device-ios      - Build and run on connected iOS device"
	@echo "  make device-android  - Build and run on connected Android device"
	@echo ""
	@echo "Run on Simulator:"
	@echo "  make ios             - Build and run on iOS Simulator"
	@echo "  make android         - Build and run on Android Emulator"
	@echo ""
	@echo "Dev Server:"
	@echo "  make start           - Start Metro bundler"
	@echo "  make tunnel          - Start Metro with tunnel (device can't find local server)"
	@echo ""
	@echo "Utilities:"
	@echo "  make xcode           - Open iOS workspace in Xcode"
	@echo "  make pods-reset      - Clean and reinstall iOS pods"
	@echo "  make clean           - Remove native directories and caches"
	@echo "  make ip              - Print your local IP (for backend config)"

# ============================================================================
# SETUP
# ============================================================================

install:
	@echo "Installing dependencies..."
	npm install
	@echo "Done."

prebuild:
	@echo "Generating native projects..."
	npx expo prebuild
	@echo "Done. Run 'make device-ios' or 'make device-android' to build."

prebuild-clean:
	@echo "Cleaning and regenerating native projects..."
	npx expo prebuild --clean
	@echo "Done."

# ============================================================================
# RUN ON PHYSICAL DEVICE
# ============================================================================

device-ios:
	@echo "Building for iOS device..."
	npx expo run:ios --device

device-android:
	@echo "Building for Android device..."
	npx expo run:android --device

# ============================================================================
# RUN ON SIMULATOR / EMULATOR
# ============================================================================

ios:
	@echo "Building for iOS Simulator..."
	npx expo run:ios

android:
	@echo "Building for Android Emulator..."
	npx expo run:android

# ============================================================================
# DEV SERVER
# ============================================================================

start:
	npx expo start

tunnel:
	npx expo start --tunnel

# ============================================================================
# UTILITIES
# ============================================================================

xcode:
	open ios/VitalSense.xcworkspace

pods-reset:
	@echo "Cleaning iOS pods..."
	cd ios && rm -rf Pods Podfile.lock && pod install
	@echo "Pods reinstalled."

clean:
	@echo "Removing native directories and caches..."
	rm -rf ios android node_modules/.cache
	@echo "Clean. Run 'make prebuild' to regenerate."

ip:
	@echo "Your local IP: $(LOCAL_IP)"
	@echo "Set this in src/services/ApiService.ts as API_BASE_URL"
