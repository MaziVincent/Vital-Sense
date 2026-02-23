/**
 * Seed script — creates a demo dermatologist and sample patients.
 * Run:  npm run seed
 */

require("dotenv").config();
const mongoose = require("mongoose");
const Dermatologist = require("../models/Dermatologist");
const Patient = require("../models/Patient");
const Analysis = require("../models/Analysis");

const MONGODB_URI =
	process.env.MONGODB_URI || "mongodb://localhost:27017/vitalsense";

async function seed() {
	await mongoose.connect(MONGODB_URI);
	console.log("Connected to MongoDB");

	// Clean existing data
	await Promise.all([
		Dermatologist.deleteMany({}),
		Patient.deleteMany({}),
		Analysis.deleteMany({}),
	]);
	console.log("Cleared existing data");

	// Create demo dermatologist
	const derm = await Dermatologist.create({
		name: "Dr. Sarah Chen",
		email: "sarah@vitalsense.dev",
		password_hash: "password123", // pre-save hook will hash this
		license_number: "DERM-2024-001",
		specialization: "Dermatology",
		phone: "+1-555-0100",
	});
	console.log(`Created dermatologist: ${derm.email} (password: password123)`);

	// Create sample patients
	const patients = await Patient.create([
		{
			dermatologist: derm._id,
			first_name: "James",
			last_name: "Wilson",
			date_of_birth: new Date("1985-03-15"),
			gender: "male",
			email: "james.wilson@example.com",
			phone: "+1-555-0101",
			medical_notes:
				"Family history of melanoma. Fair skin type (Fitzpatrick I).",
		},
		{
			dermatologist: derm._id,
			first_name: "Maria",
			last_name: "Garcia",
			date_of_birth: new Date("1992-07-22"),
			gender: "female",
			email: "maria.garcia@example.com",
			phone: "+1-555-0102",
		},
		{
			dermatologist: derm._id,
			first_name: "Robert",
			last_name: "Kim",
			date_of_birth: new Date("1976-11-08"),
			gender: "male",
			email: "robert.kim@example.com",
			medical_notes: "Previous basal cell carcinoma excision (2021).",
		},
	]);
	console.log(`Created ${patients.length} patients`);

	// Create sample analyses
	const analyses = await Analysis.create([
		{
			patient: patients[0]._id,
			dermatologist: derm._id,
			probability: 0.12,
			risk_level: "Low",
			medgemma_analysis: {
				risk_interpretation:
					"The lesion shows characteristics consistent with a benign mole.",
				clinical_reasoning:
					"Symmetric shape, uniform color, well-defined borders. No atypical features detected.",
				recommended_action:
					"Routine monitoring. Follow up at next annual skin check.",
				urgency_level: "Low",
				disclaimer:
					"This AI analysis is for clinical decision support only. It does not replace professional medical judgment.",
			},
			source: "mobile",
			status: "reviewed",
			review_notes: "Confirmed benign. Patient reassured.",
			reviewed_at: new Date(),
			body_location: "Left forearm",
		},
		{
			patient: patients[0]._id,
			dermatologist: derm._id,
			probability: 0.75,
			risk_level: "High",
			medgemma_analysis: {
				risk_interpretation:
					"This lesion shows features concerning for potential malignancy.",
				clinical_reasoning:
					"Asymmetric borders, color variegation with dark brown and black areas, diameter >6mm. ABCDE criteria suggest further evaluation.",
				recommended_action:
					"Recommend urgent dermatoscopy and possible biopsy. Refer to surgical dermatology if confirmed.",
				urgency_level: "High — Urgent",
				disclaimer:
					"This AI analysis is for clinical decision support only. It does not replace professional medical judgment.",
			},
			source: "web",
			status: "flagged",
			review_notes: "Scheduled for biopsy next week.",
			reviewed_at: new Date(),
			body_location: "Upper back",
			lesion_description: "Dark asymmetric lesion, approximately 8mm",
		},
		{
			patient: patients[1]._id,
			dermatologist: derm._id,
			probability: 0.35,
			risk_level: "Moderate",
			medgemma_analysis: {
				risk_interpretation:
					"The lesion has some atypical features that warrant monitoring.",
				clinical_reasoning:
					"Slightly irregular borders but mostly uniform color. Size within normal range.",
				recommended_action:
					"Schedule follow-up in 3 months for comparison. Document with dermatoscopy.",
				urgency_level: "Moderate",
				disclaimer:
					"This AI analysis is for clinical decision support only. It does not replace professional medical judgment.",
			},
			source: "mobile",
			status: "pending_review",
			body_location: "Right shoulder",
		},
		{
			patient: patients[2]._id,
			dermatologist: derm._id,
			probability: 0.08,
			risk_level: "Low",
			medgemma_analysis: {
				risk_interpretation:
					"This appears to be a benign seborrheic keratosis.",
				clinical_reasoning:
					"Stuck-on appearance, waxy surface, consistent with non-melanocytic benign lesion.",
				recommended_action:
					"No immediate action required. Monitor for any changes.",
				urgency_level: "Low",
				disclaimer:
					"This AI analysis is for clinical decision support only. It does not replace professional medical judgment.",
			},
			source: "api",
			status: "pending_review",
			body_location: "Chest",
		},
	]);
	console.log(`Created ${analyses.length} analyses`);

	console.log("\n✅ Seed complete!");
	console.log("   Login: sarah@vitalsense.dev / password123\n");

	await mongoose.disconnect();
}

seed().catch((err) => {
	console.error("Seed failed:", err);
	process.exit(1);
});
