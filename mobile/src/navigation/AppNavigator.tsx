// ─────────────────────────────────────────────────────────
// VitalSense Mobile — App Navigator (Expo)
// ─────────────────────────────────────────────────────────

import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import CameraScreen from "../screens/CameraScreen";
import ResultScreen from "../screens/ResultScreen";
import type { RootStackParamList } from "./types";
import { Colors, FontSize } from "../theme";

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
	return (
		<Stack.Navigator
			initialRouteName="Camera"
			screenOptions={{
				headerStyle: { backgroundColor: Colors.surface },
				headerTintColor: Colors.primary,
				headerTitleStyle: { fontWeight: "600", fontSize: FontSize.subtitle },
				headerShadowVisible: false,
			}}>
			<Stack.Screen
				name="Camera"
				component={CameraScreen}
				options={{ headerShown: false }}
			/>
			<Stack.Screen
				name="Result"
				component={ResultScreen}
				options={{ title: "Results", headerBackTitle: "Back" }}
			/>
		</Stack.Navigator>
	);
}
