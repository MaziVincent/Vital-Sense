const mongoose = require("mongoose");

const patientSchema = new mongoose.Schema(
	{
		dermatologist: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Dermatologist",
			required: true,
			index: true,
		},
		first_name: {
			type: String,
			required: [true, "First name is required"],
			trim: true,
			maxlength: 60,
		},
		last_name: {
			type: String,
			required: [true, "Last name is required"],
			trim: true,
			maxlength: 60,
		},
		date_of_birth: {
			type: Date,
		},
		gender: {
			type: String,
			enum: ["male", "female", "other", "prefer_not_to_say"],
		},
		phone: {
			type: String,
			trim: true,
		},
		email: {
			type: String,
			lowercase: true,
			trim: true,
		},
		medical_notes: {
			type: String,
			default: "",
			maxlength: 5000,
		},
		is_active: {
			type: Boolean,
			default: true,
		},
	},
	{
		timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
		toJSON: {
			virtuals: true,
			transform(doc, ret) {
				ret.id = ret._id;
				delete ret._id;
				delete ret.__v;
				return ret;
			},
		},
	},
);

/* ── Full-text search on names ── */
patientSchema.index({ first_name: "text", last_name: "text" });
patientSchema.index({ dermatologist: 1, created_at: -1 });

/* ── Virtual: full name ──*/
patientSchema.virtual("full_name").get(function () {
	return `${this.first_name} ${this.last_name}`;
});

const Patient = mongoose.model("Patient", patientSchema);

module.exports = Patient;
