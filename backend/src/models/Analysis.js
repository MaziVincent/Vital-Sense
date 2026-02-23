const mongoose = require("mongoose");

const analysisSchema = new mongoose.Schema(
	{
		patient: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Patient",
			required: true,
			index: true,
		},
		dermatologist: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Dermatologist",
			required: true,
			index: true,
		},

		/* ── AI results ── */
		probability: {
			type: Number,
			required: true,
			min: 0,
			max: 1,
		},
		risk_level: {
			type: String,
			required: true,
			enum: ["Low", "Moderate", "High"],
		},
		medgemma_analysis: {
			risk_interpretation: String,
			clinical_reasoning: String,
			recommended_action: String,
			urgency_level: String,
			disclaimer: String,
		},

		/* ── Image ── */
		image_path: {
			type: String,
		},
		image_base64: {
			type: String,
			select: false, // excluded from queries by default (heavy)
		},

		/* ── Workflow ── */
		source: {
			type: String,
			enum: ["mobile", "web", "api"],
			default: "api",
		},
		status: {
			type: String,
			enum: ["pending_review", "reviewed", "flagged", "archived"],
			default: "pending_review",
		},

		/* ── Dermatologist review ── */
		review_notes: {
			type: String,
			default: "",
			maxlength: 5000,
		},
		reviewed_at: Date,

		/* ── Lesion metadata ── */
		body_location: {
			type: String,
			trim: true,
		},
		lesion_description: {
			type: String,
			trim: true,
		},
	},
	{
		timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
		toJSON: {
			transform(doc, ret) {
				ret.id = ret._id;
				delete ret._id;
				delete ret.__v;
				return ret;
			},
		},
	},
);

/* ── Indexes ── */
analysisSchema.index({ patient: 1, created_at: -1 });
analysisSchema.index({ dermatologist: 1, status: 1 });
analysisSchema.index({ risk_level: 1 });
analysisSchema.index({ created_at: -1 });

const Analysis = mongoose.model("Analysis", analysisSchema);

module.exports = Analysis;
