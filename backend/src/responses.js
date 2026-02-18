// ─────────────────────────────────────────────────────────
// VitalSense — Low-Risk Static Response Builder
// ─────────────────────────────────────────────────────────
// No cloud call needed for low-risk cases → cost-efficient.

/**
 * Return a deterministic structured response for low-risk scores.
 *
 * @param {number} probability – melanoma probability (0-1)
 * @returns {object}
 */
function buildLowRiskResponse(probability) {
  return {
    risk_interpretation:
      "Low probability of melanoma-like features detected. " +
      `Model confidence: ${(probability * 100).toFixed(1)}%.`,

    clinical_reasoning:
      "At this probability level, the lesion is unlikely to exhibit classic " +
      "warning signs such as asymmetry, irregular borders, color variegation, " +
      "or rapid evolution. However, routine self-monitoring using the ABCDE " +
      "rule (Asymmetry, Border, Color, Diameter, Evolution) is always advised.",

    recommended_action:
      "Continue periodic self-examination. " +
      "Photograph the lesion monthly to track any changes in size, shape, or color. " +
      "Schedule a routine dermatology check-up if changes are observed.",

    urgency_level: "Low",

    disclaimer:
      "This tool is intended for screening assistance only and does not " +
      "provide a medical diagnosis. Consult a healthcare professional for " +
      "any concerns.",
  };
}

module.exports = { buildLowRiskResponse };
