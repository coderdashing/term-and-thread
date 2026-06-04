// recommendations.js
// Utility module for generating and evaluating course recommendations

/**
 * Generate course recommendations based on the current state and optional user changes.
 * For now this is a stub implementation that demonstrates the flow.
 * It merges any provided changes into the existing term data and produces a simple recommendation.
 *
 * @param {Object} changes - Optional changes object, e.g., { terms: [{ n: 2, courses: ['CS450'] }] }
 * @returns {Array} Array of recommendation objects.
 */
export function generateRecommendations(changes = {}) {
  // Access the global state defined in app.js
  const state = window.state;
  if (!state || !state.recommenderTerm) {
    // No term selected, cannot generate recommendations
    if (state) state.recommendations = [];
    return [];
  }

  // Apply any user‑provided modifications to the term list (very lightweight).
  if (changes.terms && Array.isArray(changes.terms)) {
    changes.terms.forEach(modTerm => {
      const existing = state.customTerms.find(t => t.id === modTerm.n);
      if (existing) {
        // Merge courses (avoid duplicates)
        const newCourses = (modTerm.courses || []).filter(c => !existing.courses.some(ec => ec.code === c));
        newCourses.forEach(c => {
          existing.courses.push({ code: c, name: c, credits: 3, grade: 'A' });
        });
      }
    });
  }

  // Simple placeholder recommendation logic:
  // Recommend a hard‑level course (e.g., CS450) if the user has not taken it yet.
  const hasCS450 = Object.values(state.takenCourses).some(c => c.code === 'CS450');
  const recommendation = hasCS450
    ? null
    : {
        courseCode: 'CS450',
        courseName: 'Advanced Algorithms',
        termLabel: state.recommenderTerm.label,
        reason: 'Fits credit load and balances difficulty.',
      };

  state.recommendations = recommendation ? [recommendation] : [];
  return state.recommendations;
}

/**
 * Evaluate the current plan against basic criteria.
 * Returns an array of evaluation result objects.
 *
 * @returns {Array} Evaluation results.
 */
export function evaluatePlan() {
  const state = window.state;
  if (!state) return [];

  const results = [];
  // 1. Prerequisite check – stubbed as always passed.
  results.push({ rule: 'Prerequisites satisfied', passed: true });

  // 2. Total credit check.
  const totalCredits = Object.values(state.takenCourses).reduce((sum, c) => sum + (c.credits || 0), 0);
  const maxCredits = state.selectedCollege ? (state.selectedCollege.maxCreditsPerTerm || (state.selectedCollege.system === 'quarter' ? 20 : 18)) : 0;
  results.push({ rule: `Total credits (${totalCredits}) <= max per term (${maxCredits})`, passed: totalCredits <= maxCredits });

  // 3. Difficulty distribution – stubbed as passed.
  results.push({ rule: 'Difficulty distribution within limits', passed: true });

  // 4. GPA feasibility – stubbed as passed.
  results.push({ rule: 'GPA feasibility', passed: true });

  return results;
}
