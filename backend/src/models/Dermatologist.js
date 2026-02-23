const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const dermatologistSchema = new mongoose.Schema(
	{
		name: {
			type: String,
			required: [true, "Name is required"],
			trim: true,
			maxlength: 120,
		},
		email: {
			type: String,
			required: [true, "Email is required"],
			unique: true,
			lowercase: true,
			trim: true,
			match: [/^\S+@\S+\.\S+$/, "Invalid email format"],
		},
		password_hash: {
			type: String,
			required: true,
		},
		license_number: {
			type: String,
			required: [true, "License number is required"],
			unique: true,
			trim: true,
		},
		specialization: {
			type: String,
			default: "Dermatology",
			trim: true,
		},
		phone: {
			type: String,
			trim: true,
		},
		is_active: {
			type: Boolean,
			default: true,
		},

		// ── Email verification ──
		email_verified: {
			type: Boolean,
			default: false,
		},
		email_verification_token: String,
		email_verification_expires: Date,

		// ── Account lockout ──
		failed_login_attempts: {
			type: Number,
			default: 0,
		},
		locked_until: Date,

		// ── Refresh tokens (hashed) ──
		refresh_tokens: [
			{
				token_hash: String, // SHA-256 hash of the token
				expires_at: Date,
				created_at: { type: Date, default: Date.now },
			},
		],

		password_reset_token: String,
		password_reset_expires: Date,
	},
	{
		timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
		toJSON: {
			transform(doc, ret) {
				delete ret.password_hash;
				delete ret.refresh_tokens;
				delete ret.password_reset_token;
				delete ret.password_reset_expires;
				delete ret.email_verification_token;
				delete ret.email_verification_expires;
				delete ret.failed_login_attempts;
				delete ret.locked_until;
				delete ret.__v;
				ret.id = ret._id;
				delete ret._id;
				return ret;
			},
		},
	},
);

/* ── Index (unique: true on schema already creates indexes) ── */
// dermatologistSchema.index({ email: 1 }); — already indexed via unique: true
// dermatologistSchema.index({ license_number: 1 }); — already indexed via unique: true

/* ── Instance helpers ── */

dermatologistSchema.methods.comparePassword = async function (plain) {
	return bcrypt.compare(plain, this.password_hash);
};

/**
 * Hash a refresh token for secure storage.
 */
dermatologistSchema.statics.hashToken = function (token) {
	return crypto.createHash("sha256").update(token).digest("hex");
};

/**
 * Check if account is currently locked.
 */
dermatologistSchema.methods.isLocked = function () {
	return this.locked_until && this.locked_until > new Date();
};

/**
 * Increment failed login attempts — lock after 5 attempts for 15 min.
 */
dermatologistSchema.methods.recordFailedLogin = async function () {
	const MAX_ATTEMPTS = 5;
	const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes

	this.failed_login_attempts += 1;
	if (this.failed_login_attempts >= MAX_ATTEMPTS) {
		this.locked_until = new Date(Date.now() + LOCK_DURATION_MS);
	}
	await this.save();
};

/**
 * Reset failed login counters on successful login.
 */
dermatologistSchema.methods.resetFailedLogins = async function () {
	if (this.failed_login_attempts > 0 || this.locked_until) {
		this.failed_login_attempts = 0;
		this.locked_until = undefined;
		await this.save();
	}
};

/**
 * Store a hashed refresh token.
 */
dermatologistSchema.methods.addRefreshToken = function (rawToken) {
	const hash = crypto.createHash("sha256").update(rawToken).digest("hex");
	// Clean expired tokens
	this.refresh_tokens = this.refresh_tokens.filter(
		(rt) => rt.expires_at > new Date(),
	);
	this.refresh_tokens.push({
		token_hash: hash,
		expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
	});
};

/**
 * Find a stored refresh token by matching its hash.
 */
dermatologistSchema.methods.findRefreshToken = function (rawToken) {
	const hash = crypto.createHash("sha256").update(rawToken).digest("hex");
	return this.refresh_tokens.find((rt) => rt.token_hash === hash);
};

/**
 * Remove a stored refresh token by matching its hash.
 */
dermatologistSchema.methods.removeRefreshToken = function (rawToken) {
	const hash = crypto.createHash("sha256").update(rawToken).digest("hex");
	this.refresh_tokens = this.refresh_tokens.filter(
		(rt) => rt.token_hash !== hash && rt.expires_at > new Date(),
	);
};

/* ── Pre-save: hash password when setting a plaintext value ── */
dermatologistSchema.pre("save", async function (next) {
	// Only hash if password_hash was modified AND looks unhashed (< 60 chars)
	if (this.isModified("password_hash") && this.password_hash.length < 60) {
		this.password_hash = await bcrypt.hash(this.password_hash, 12);
	}
	next();
});

/* ── Statics ── */

dermatologistSchema.statics.findByEmail = function (email) {
	return this.findOne({ email: email.toLowerCase() });
};

const Dermatologist = mongoose.model("Dermatologist", dermatologistSchema);

module.exports = Dermatologist;
