
// Global wrapper so HTML onclick="GenerateRecommendations()" works (exposed via window.* block at bottom)
function GenerateRecommendations() {
  generateRecommendations();
}
function safeGetStoredKey(key) {
  try { return localStorage.getItem(key) || ''; } catch { return ''; }
}

// ===== APP STATE =====
const state = {
  selectedCollege: null,   // college object from COLLEGES_DATA
  selectedTerm: null,      // selected term name from selected college terms
  selectedTermYear: null,  // selected term year from planner controls
  selectedTermKey: null,   // unique key for selected planner term option
  plannerStartYear: '',    // projected graduation planning start year
  plannerAnchorDate: '',   // current date anchor (YYYY-MM-DD)
  selectedMajor: null,     // major key string
  recommenderTerm: null,   // active plan-starting term object
  planStartTermKey: null,  // current-or-future term key planning starts from
  loggingTermKey: null,    // past-or-current term key selected for logging courses in Step 5
  showPastSuggestedTerms: false, // toggle to show template terms before planStart in Suggested view
  activeCustomTermId: null,// target term ID in My Plan for clicking Available Courses
  takenCourses: {},        // { code: { code, name, credits, grade, termKey, termLabel } }
  recommendations: [],
  currentReqTab: 'core',
  semView: 'suggested',    // 'suggested' | 'custom' | 'futurerecs'
  customTerms: [],         // [{ id, termKey, name, courses: [courseObj], status }]
  expandedTerms: new Set(),// term indices that are open
  roadmapMode: 'basic',    // 'basic' | 'plan' | 'termschedule' | 'fullmap'
  aiMajorCatalogs: {},     // { `${collegeId}|${majorKey}`: normalized AI major object }
  aiSuggestedPlans: {},    // { `${collegeId}|${majorKey}`: { termsTotal, terms } }
};
// Expose state on window so cross-module code (e.g. recommendations.js) can access it
window.state = state;

const termDrafts = new Map();
const PLANNER_YEAR_MIN = 2000;
const PLANNER_YEAR_MAX = 2100;

// ===== HELPERS =====
function escHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

let _lastAlertText = '';
let _lastAlertTime = 0;

function showUserAlert(message, type = 'warning', durationMs = 4500) {
  if (!message) return;
  const now = Date.now();
  if (message === _lastAlertText && now - _lastAlertTime < 1500) return;
  _lastAlertText = message;
  _lastAlertTime = now;

  let container = document.getElementById('app-alert-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'app-alert-container';
    container.className = 'app-alert-container';
    container.setAttribute('role', 'status');
    container.setAttribute('aria-live', 'polite');
    document.body.appendChild(container);
  }

  const icons = { warning: '⚠️', error: '❌', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `app-alert app-alert--${type}`;
  toast.innerHTML =
    `<span class="app-alert-icon" aria-hidden="true">${icons[type] || '⚠️'}</span>` +
    `<span class="app-alert-msg">${escHtml(message)}</span>` +
    `<button type="button" class="app-alert-close" aria-label="Dismiss alert">×</button>`;

  const dismiss = () => { if (toast.parentNode) toast.remove(); };
  toast.querySelector('.app-alert-close')?.addEventListener('click', dismiss);
  container.appendChild(toast);

  // Keep at most 3 stacked alerts visible at once
  while (container.children.length > 3) {
    container.firstElementChild?.remove();
  }

  if (durationMs > 0) {
    setTimeout(dismiss, durationMs);
  }
}

function formatDateInput(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getCollegeTerms(college) {
  if (!college) return [];
  if (Array.isArray(college.terms) && college.terms.length) return college.terms;
  return college.system === 'quarter' ? ['Fall', 'Winter', 'Spring'] : ['Spring', 'Fall'];
}

const TERM_CALENDAR_RANK = { winter: 0, spring: 1, summer: 2, fall: 3, autumn: 3 };

function isSummerTerm(termName) {
  return String(termName || '').trim().toLowerCase() === 'summer';
}

function getCalendarOrderedTerms(college) {
  const raw = getCollegeTerms(college);
  return [...raw].sort((a, b) => {
    const ra = TERM_CALENDAR_RANK[String(a).trim().toLowerCase()] ?? 99;
    const rb = TERM_CALENDAR_RANK[String(b).trim().toLowerCase()] ?? 99;
    return ra - rb;
  });
}

function parseTermKey(key) {
  if (!key || typeof key !== 'string' || !key.includes('|')) return null;
  const [yStr, idxStr] = key.split('|');
  const year = parseInt(yStr, 10);
  const termIndex = parseInt(idxStr, 10);
  if (!Number.isFinite(year) || !Number.isFinite(termIndex)) return null;
  return { year, termIndex };
}

function compareTermKeys(keyA, keyB) {
  const a = parseTermKey(keyA);
  const b = parseTermKey(keyB);
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return (a.year * 10 + a.termIndex) - (b.year * 10 + b.termIndex);
}

function getCurrentTermInfo(college, date = getPlannerAnchorDate()) {
  if (!college) return null;
  const terms = getCalendarOrderedTerms(college);
  if (!terms.length) return null;
  const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const month = d.getMonth() + 1;
  const year = d.getFullYear();

  const findTerm = (candidates) => {
    for (const c of candidates) {
      const idx = terms.findIndex(t => String(t).trim().toLowerCase() === c);
      if (idx !== -1) return idx;
    }
    return -1;
  };

  let termIndex = -1;
  if (college.system === 'quarter') {
    if (month <= 3) termIndex = findTerm(['winter', 'spring']);
    else if (month <= 6) termIndex = findTerm(['spring']);
    else if (month <= 8) termIndex = findTerm(['summer', 'fall', 'autumn']);
    else termIndex = findTerm(['fall', 'autumn']);
  } else {
    if (month <= 5) termIndex = findTerm(['spring', 'winter']);
    else if (month <= 7) termIndex = findTerm(['summer', 'fall', 'autumn']);
    else termIndex = findTerm(['fall', 'autumn']);
  }
  if (termIndex < 0) termIndex = 0;
  termIndex = Math.max(0, Math.min(termIndex, terms.length - 1));
  return {
    key: `${year}|${termIndex}`,
    year,
    term: terms[termIndex],
    termIndex,
    label: `${terms[termIndex]} ${year}`,
    isCurrent: true,
    isSummer: isSummerTerm(terms[termIndex])
  };
}

function buildTermSequence(college, startYear, endYear, { includeSummer = true } = {}) {
  if (!college) return [];
  const terms = getCalendarOrderedTerms(college);
  const current = getCurrentTermInfo(college);
  const seq = [];
  for (let year = startYear; year <= endYear; year++) {
    terms.forEach((term, termIndex) => {
      const summer = isSummerTerm(term);
      if (!includeSummer && summer) return;
      const key = `${year}|${termIndex}`;
      seq.push({
        key,
        year,
        term,
        termIndex,
        label: `${term} ${year}`,
        isCurrent: current ? key === current.key : false,
        isSummer: summer
      });
    });
  }
  return seq;
}

function getNextChronologicalTerm(college, termKey, { includeSummer = false } = {}) {
  if (!college) return null;
  const terms = getCalendarOrderedTerms(college);
  if (!terms.length) return null;
  const parsed = parseTermKey(termKey) || getCurrentTermInfo(college);
  let year = parsed.year;
  let termIndex = parsed.termIndex;
  const current = getCurrentTermInfo(college);

  for (let step = 0; step < terms.length * 4; step++) {
    termIndex++;
    if (termIndex >= terms.length) {
      termIndex = 0;
      year++;
    }
    const term = terms[termIndex];
    const summer = isSummerTerm(term);
    if (!includeSummer && summer) continue;
    const key = `${year}|${termIndex}`;
    return {
      key,
      year,
      term,
      termIndex,
      label: `${term} ${year}`,
      isCurrent: current ? key === current.key : false,
      isSummer: summer
    };
  }
  return null;
}

function getNextSummerTerm(college, termKey) {
  if (!college) return null;
  const terms = getCalendarOrderedTerms(college);
  const summerIdx = terms.findIndex(t => isSummerTerm(t));
  if (summerIdx === -1) return null;
  const parsed = parseTermKey(termKey) || getCurrentTermInfo(college);
  const year = parsed.termIndex < summerIdx ? parsed.year : parsed.year + 1;
  const term = terms[summerIdx];
  const key = `${year}|${summerIdx}`;
  const current = getCurrentTermInfo(college);
  return {
    key,
    year,
    term,
    termIndex: summerIdx,
    label: `${term} ${year}`,
    isCurrent: current ? key === current.key : false,
    isSummer: true
  };
}

function getFuturePlanningSequence(college, startTerm, numRegularTerms = 18, { includeSummer = false } = {}) {
  if (!college) return [];
  const terms = getCalendarOrderedTerms(college);
  if (!terms.length) return [];
  const current = getCurrentTermInfo(college);
  const anchor = startTerm && parseTermKey(startTerm.key)
    ? startTerm
    : (startTerm && typeof startTerm === 'string' && parseTermKey(startTerm)
      ? (() => {
          const p = parseTermKey(startTerm);
          const idx = Math.max(0, Math.min(p.termIndex, terms.length - 1));
          const t = terms[idx];
          return { key: `${p.year}|${idx}`, year: p.year, term: t, termIndex: idx, label: `${t} ${p.year}`, isCurrent: current ? `${p.year}|${idx}` === current.key : false, isSummer: isSummerTerm(t) };
        })()
      : current);
  if (!anchor) return [];

  const result = [];
  let year = anchor.year;
  let termIndex = anchor.termIndex;
  let first = true;
  while (result.length < numRegularTerms) {
    const term = terms[termIndex];
    const summer = isSummerTerm(term);
    if (first || includeSummer || !summer) {
      const key = `${year}|${termIndex}`;
      result.push({
        key,
        year,
        term,
        termIndex,
        label: `${term} ${year}`,
        isCurrent: current ? key === current.key : false,
        isSummer: summer
      });
    }
    first = false;
    termIndex++;
    if (termIndex >= terms.length) {
      termIndex = 0;
      year++;
    }
  }
  return result;
}

function getTermInfoByKey(college, key) {
  if (!college || !key) return null;
  const parsed = parseTermKey(key);
  if (!parsed) return null;
  const terms = getCalendarOrderedTerms(college);
  if (parsed.termIndex < 0 || parsed.termIndex >= terms.length) return null;
  const term = terms[parsed.termIndex];
  const current = getCurrentTermInfo(college);
  return {
    key: `${parsed.year}|${parsed.termIndex}`,
    year: parsed.year,
    term,
    termIndex: parsed.termIndex,
    label: `${term} ${parsed.year}`,
    isCurrent: current ? `${parsed.year}|${parsed.termIndex}` === current.key : false,
    isSummer: isSummerTerm(term)
  };
}

/**
 * getMajorsData() — returns the active major catalog for the current college.
 * Uses university-specific data from UNIVERSITY_MAJORS when available,
 * otherwise falls back to the generic MAJORS_DATA.
 */
function getMajorsData() {
  const colId = state.selectedCollege?.id;
  if (colId && typeof UNIVERSITY_MAJORS !== 'undefined' && UNIVERSITY_MAJORS[colId]) {
    return UNIVERSITY_MAJORS[colId];
  }
  return MAJORS_DATA;
}

function getActiveCatalogKey() {
  if (!state.selectedCollege || !state.selectedMajor) return '';
  return `${state.selectedCollege.id}|${state.selectedMajor}`;
}

function getBuiltInMajor() {
  if (!state.selectedMajor) return null;
  return getMajorsData()[state.selectedMajor] || MAJORS_DATA[state.selectedMajor] || null;
}

/**
 * getActiveMajor() — returns the active major object for the currently selected major + college.
 * Prefers an AI-fetched catalog override when present for the current (college, major) pair.
 */
function getActiveMajor() {
  if (!state.selectedMajor) return null;
  const key = getActiveCatalogKey();
  if (key && state.aiMajorCatalogs[key]) {
    return state.aiMajorCatalogs[key];
  }
  return getBuiltInMajor();
}

/**
 * getActivePlan() — returns the quarter/semester plan for the current college + major.
 * Prefers an AI-generated plan when an AI catalog override is active, then UC-specific plans,
 * then generic QUARTER_PLANS / SEMESTER_PLANS.
 */
function getActivePlan() {
  if (!state.selectedMajor || !state.selectedCollege) return null;
  const key = getActiveCatalogKey();
  if (key && state.aiSuggestedPlans[key]) {
    return state.aiSuggestedPlans[key];
  }
  const colId = state.selectedCollege.id;
  const isQ = state.selectedCollege.system === 'quarter';
  // University-specific plans (highest priority)
  if (colId === 'uc_davis' && typeof UCD_QUARTER_PLANS !== 'undefined') {
    return UCD_QUARTER_PLANS[state.selectedMajor] || null;
  }
  if (colId === 'uc_berkeley' && typeof UCB_SEMESTER_PLANS !== 'undefined') {
    return UCB_SEMESTER_PLANS[state.selectedMajor] || null;
  }
  if (colId === 'ucla' && typeof UCLA_QUARTER_PLANS !== 'undefined') {
    return UCLA_QUARTER_PLANS[state.selectedMajor] || null;
  }
  if (colId === 'ucsd' && typeof UCSD_QUARTER_PLANS !== 'undefined') {
    return UCSD_QUARTER_PLANS[state.selectedMajor] || null;
  }
  if (colId === 'uc_merced' && typeof UCM_SEMESTER_PLANS !== 'undefined') {
    return UCM_SEMESTER_PLANS[state.selectedMajor] || null;
  }
  // Generic fallback
  if (isQ) return QUARTER_PLANS[state.selectedMajor] || null;
  return SEMESTER_PLANS[state.selectedMajor] || null;
}


function getPlannerStartYear() {
  const parsed = parseInt(state.plannerStartYear, 10);
  if (Number.isFinite(parsed) && parsed >= PLANNER_YEAR_MIN && parsed <= PLANNER_YEAR_MAX) return parsed;
  const anchorDate = state.plannerAnchorDate ? new Date(state.plannerAnchorDate + 'T00:00:00') : new Date();
  return Number.isNaN(anchorDate.getTime()) ? new Date().getFullYear() : anchorDate.getFullYear();
}

function getPlannerAnchorDate() {
  if (!state.plannerAnchorDate) return new Date();
  const dt = new Date(state.plannerAnchorDate + 'T00:00:00');
  return Number.isNaN(dt.getTime()) ? new Date() : dt;
}

function getPlannerTermSequence(college) {
  if (!college) return [];
  const startYear = getPlannerStartYear();
  const currentYear = getPlannerAnchorDate().getFullYear();
  const endYear = Math.max(startYear + 4, currentYear + 4);
  return buildTermSequence(college, startYear, endYear, { includeSummer: true });
}

// ===== TERM PLANNING & LOGGING HELPERS =====
function getPlanningTermsList(college) {
  if (!college) return [];
  const current = getCurrentTermInfo(college);
  if (!current) return [];
  const seq = buildTermSequence(college, current.year, current.year + 4, { includeSummer: true });
  return seq.filter(item => compareTermKeys(item.key, current.key) >= 0);
}

function getPlanningStartTerm(college) {
  if (!college) return null;
  const current = getCurrentTermInfo(college);
  const options = getPlanningTermsList(college);
  if (state.planStartTermKey) {
    const match = options.find(item => item.key === state.planStartTermKey);
    if (match) return match;
  }
  if (current) {
    state.planStartTermKey = current.key;
    state.recommenderTerm = current;
  }
  return current;
}

function getLoggingTermsList(college) {
  if (!college) return [];
  const current = getCurrentTermInfo(college);
  if (!current) return [];
  const earliestYear = Math.min(getPlannerStartYear(), current.year - 4);
  const seq = buildTermSequence(college, earliestYear, current.year, { includeSummer: true });
  return seq.filter(item => compareTermKeys(item.key, current.key) <= 0);
}

function getConsecutiveTermsList(college) {
  return getLoggingTermsList(college);
}

function getRecommenderTermListFallback(college) {
  if (!college) return [];
  return getLoggingTermsList(college).slice(-2);
}

function getCollegeMaxCredits(college) {
  if (!college) return 18;
  if (college.maxCreditsPerTerm) return college.maxCreditsPerTerm;
  return college.system === 'quarter' ? 20 : 18;
}

function syncPlanStartSelectors() {
  const selectIds = ['term-recommender-select', 'sem-plan-start-select', 'roadmap-plan-start-select'];
  if (!state.selectedCollege) {
    selectIds.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = '<option value="">— Select a starting term —</option>';
    });
    return;
  }
  const options = getPlanningTermsList(state.selectedCollege);
  const planStart = getPlanningStartTerm(state.selectedCollege);
  const selectedKey = planStart ? planStart.key : '';

  selectIds.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.innerHTML = '';
    options.forEach(t => {
      const opt = document.createElement('option');
      opt.value = t.key;
      opt.textContent = t.label + (t.isCurrent ? ' (Current Term)' : '');
      el.appendChild(opt);
    });
    el.value = selectedKey;
  });
}

function populateLoggingTermSelect() {
  const sel = document.getElementById('taken-term-select');
  const hint = document.getElementById('taken-term-hint');
  if (!sel) return;
  if (!state.selectedCollege) {
    sel.innerHTML = '<option value="">— Current Term —</option>';
    if (hint) hint.textContent = '';
    return;
  }
  const current = getCurrentTermInfo(state.selectedCollege);
  const loggingTerms = getLoggingTermsList(state.selectedCollege);
  sel.innerHTML = '';
  loggingTerms.forEach(t => {
    const opt = document.createElement('option');
    opt.value = t.key;
    opt.textContent = t.label + (t.isCurrent ? ' (Current Term)' : '');
    sel.appendChild(opt);
  });

  const valid = loggingTerms.some(t => t.key === state.loggingTermKey);
  if (!valid && current) {
    state.loggingTermKey = current.key;
  }
  sel.value = state.loggingTermKey || (current ? current.key : '');
  if (hint && current) {
    hint.textContent = `Terms listed through your Current Term (${current.label}). Adjust Starting Year or Current Date in Step 1 to log earlier years.`;
  }
}

function setLoggingTerm(key) {
  if (!state.selectedCollege) return;
  const loggingTerms = getLoggingTermsList(state.selectedCollege);
  const found = loggingTerms.find(t => t.key === key);
  state.loggingTermKey = found ? found.key : getCurrentTermInfo(state.selectedCollege)?.key || null;
  populateLoggingTermSelect();
}

function renderTermRecommenderStep() {
  const step = document.getElementById('step-term-recommender');
  const selectEl = document.getElementById('term-recommender-select');
  if (!step || !selectEl) return;

  if (!state.selectedCollege) {
    step.classList.add('hidden');
    syncPlanStartSelectors();
    return;
  }
  step.classList.remove('hidden');
  syncPlanStartSelectors();
}

function setPlanStartTerm(key) {
  if (!state.selectedCollege) return;
  const options = getPlanningTermsList(state.selectedCollege);
  const current = getCurrentTermInfo(state.selectedCollege);
  const found = options.find(t => t.key === key) || current;
  if (!found) return;

  state.planStartTermKey = found.key;
  state.recommenderTerm = found;
  syncPlanStartSelectors();

  // Keep empty starter custom plan aligned to the newly selected plan start term
  if (state.selectedMajor && (
    state.customTerms.length === 0 ||
    (state.customTerms.length === 1 && state.customTerms[0].courses.length === 0)
  )) {
    state.customTerms = [{
      id: state.customTerms[0]?.id ?? _customTermCounter++,
      termKey: found.key,
      name: found.label,
      courses: [],
      status: found.isCurrent ? 'current' : 'planned'
    }];
    state.activeCustomTermId = state.customTerms[0].id;
  }

  if (state.selectedMajor) {
    const subtitleEl = document.getElementById('step-taken-subtitle');
    const maxCr = getCollegeMaxCredits(state.selectedCollege);
    if (subtitleEl) {
      subtitleEl.textContent = `Log completed or in-progress courses. Planning starts from ${found.label} (unit limit: ${maxCr} credits/term).`;
    }
    populateCourseSelect();
    renderSemesterPlan();
    if (state.roadmapMode === 'termschedule') renderTermScheduleRoadmap();
    else if (state.roadmapMode === 'fullmap') renderFullMap();
    else if (state.roadmapMode === 'plan') renderPlanRoadmap();
  }
}

function selectRecommenderTerm(key) {
  setPlanStartTerm(key);
}

function clearRecommenderTerm() {
  const current = state.selectedCollege ? getCurrentTermInfo(state.selectedCollege) : null;
  state.planStartTermKey = current ? current.key : null;
  state.recommenderTerm = current;
  syncPlanStartSelectors();
  if (state.selectedMajor) renderSemesterPlan();
}

function getDefaultPlannerTermKey(sequence) {
  if (!sequence.length || !state.selectedCollege) return '';
  const current = getCurrentTermInfo(state.selectedCollege);
  if (current) {
    const exact = sequence.find(item => item.key === current.key);
    if (exact) return exact.key;
    const byYear = sequence.find(item => item.year >= current.year);
    if (byYear) return byYear.key;
  }
  return sequence[0].key;
}

function renderPlannerProjection(sequence, selectedKey) {
  const projection = document.getElementById('planner-projection');
  const title = document.getElementById('planner-projection-title');
  const list = document.getElementById('planner-term-sequence');
  if (!projection || !title || !list) return;
  if (!sequence.length || !state.selectedCollege) {
    projection.style.display = 'none';
    list.innerHTML = '';
    return;
  }
  const startItem = sequence.find(item => item.key === selectedKey) || sequence[0];
  const termsPerYear = state.selectedCollege.system === 'quarter' ? 3 : 2;
  const projected = getFuturePlanningSequence(state.selectedCollege, startItem, termsPerYear * 4, { includeSummer: false });
  const startYear = projected[0]?.year ?? startItem.year;
  const endYear = projected[projected.length - 1]?.year ?? startItem.year;
  const current = getCurrentTermInfo(state.selectedCollege);
  projection.style.display = 'block';
  title.textContent = `Projected compulsory terms (${startYear}–${endYear})`;
  list.innerHTML = projected.map(item => {
    const isSel = item.key === selectedKey;
    const isCur = current && item.key === current.key;
    return `<span class="planner-term-chip${isSel ? ' selected' : ''}${isCur ? ' current' : ''}">${escHtml(item.label)}${isCur ? ' • Now' : ''}</span>`;
  }).join('');
}

function getAcademicTermIndex(college, date = new Date()) {
  const info = getCurrentTermInfo(college, date);
  return info ? info.termIndex + 1 : 1;
}

function getPlanForCurrentSelection() {
  return getActivePlan();
}

function getPlanTermIndex(termId) {
  const plan = getPlanForCurrentSelection();
  if (!plan) return null;
  const idx = plan.terms.findIndex(t => t.n === termId);
  return idx >= 0 ? idx : null;
}

function getCourseEntry(code, grade = 'A') {
  const major = getActiveMajor();
  const course = findCourse(major, code);
  if (!course) return null;
  return { code: course.code, name: course.name, credits: course.credits, grade };
}

function isPassedCourse(course) {
  if (!course) return false;
  return course.grade !== 'W' && course.grade !== 'F' && course.grade !== 'IP';
}

function onCustomPlanChanged() {
  if (state.semView === 'futurerecs') renderFutureRecsTimeline();
  if (state.selectedMajor) {
    state.recommendations = computeRecommendationsList();
  }
  if (state.roadmapMode === 'termschedule') renderTermScheduleRoadmap();
  else if (state.roadmapMode === 'plan') renderPlanRoadmap();
  else if (state.roadmapMode === 'fullmap') renderFullMap();
  else if (document.getElementById('roadmap-content')?.style.display !== 'none') renderRoadmap();
}

function syncPlannerStateFromTerms() {
  // Never overwrite state.takenCourses (Step 5 transcript) from state.customTerms (future plan).
  renderRequirements(state.currentReqTab);
  populateCourseSelect();
  updateTakenList();
  updateProgress();
  onCustomPlanChanged();
  if (state.semView === 'suggested') renderSuggestedTimeline(state.selectedCollege?.system === 'quarter');
}

function rebuildTermsFromPlan() {
  const plan = getPlanForCurrentSelection();
  if (!plan || !state.selectedCollege || !state.selectedMajor) return;
  const planStart = getPlanningStartTerm(state.selectedCollege);
  const mappedSeq = getFuturePlanningSequence(state.selectedCollege, planStart, plan.terms.length, { includeSummer: false });
  const terms = [];
  plan.terms.forEach((term, idx) => {
    const termInfo = mappedSeq[idx];
    const termCourses = term.courses
      .map(code => {
        if (code.startsWith('ELEC') || code === 'GEN-ELEC') {
          return { code, name: code === 'GEN-ELEC' ? 'Free Elective' : `Elective ${code}`, credits: 3, grade: 'Planned' };
        }
        return getCourseEntry(code, 'Planned');
      })
      .filter(Boolean);
    terms.push({
      id: term.n,
      termKey: termInfo?.key || null,
      name: termInfo ? termInfo.label : getTermLabel(term.n, state.selectedCollege.system === 'quarter'),
      courses: termCourses,
      locked: false,
      status: termInfo?.isCurrent ? 'current' : 'planned'
    });
  });
  state.customTerms = terms;
  state.activeCustomTermId = terms[0]?.id ?? null;
  state.expandedTerms = new Set(terms.map(t => t.id));
  syncPlannerStateFromTerms();
}

// ===== TAB NAVIGATION =====
function switchTab(tabId) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(el => el.classList.remove('active'));
  document.getElementById('tab-content-' + tabId).classList.add('active');
  document.getElementById('tab-' + tabId).classList.add('active');
  if (tabId === 'roadmap' && state.recommendations.length > 0) {
    if (state.roadmapMode === 'termschedule') renderTermScheduleRoadmap();
    else if (state.roadmapMode === 'plan') renderPlanRoadmap();
    else if (state.roadmapMode === 'fullmap') renderFullMap();
    else renderRoadmap();
  }
  if (tabId === 'semester') renderSemesterPlan();
}
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

// ===== COLLEGE SELECTOR =====
let highlightedCollegeIndex = -1;

function renderCollegeList(query = '') {
  const list = document.getElementById('college-list');
  if (!list) return;
  list.innerHTML = '';
  const lq = query.toLowerCase();
  const filtered = COLLEGES_DATA.filter(c =>
    c.name.toLowerCase().includes(lq) || c.location.toLowerCase().includes(lq)
  );

  if (filtered.length === 0) {
    const noResult = document.createElement('div');
    noResult.className = 'empty-state';
    noResult.style.padding = '12px';
    noResult.style.fontSize = '13px';
    noResult.textContent = 'No colleges found';
    list.appendChild(noResult);
    return;
  }

  filtered.forEach((col, index) => {
    const div = document.createElement('div');
    div.className = 'college-item' + (state.selectedCollege?.id === col.id ? ' selected' : '');
    div.dataset.id = col.id;
    div.onclick = (e) => {
      e.stopPropagation();
      selectCollege(col.id);
    };
    const isQ = col.system === 'quarter';
    div.innerHTML = `
      <span class="college-system-icon">${isQ ? '🗓️' : '📅'}</span>
      <div>
        <div class="college-item-name">${escHtml(col.name)}</div>
        <div class="college-item-loc">${escHtml(col.location)}</div>
      </div>
      <span class="college-item-pill ${isQ ? 'pill-quarter' : 'pill-semester'}">${isQ ? 'Quarter' : 'Semester'}</span>
    `;
    list.appendChild(div);
  });
}

function highlightCollegeItem(index) {
  const list = document.getElementById('college-list');
  if (!list) return;
  const items = list.querySelectorAll('.college-item');
  items.forEach(item => item.classList.remove('highlighted'));

  if (index >= 0 && index < items.length) {
    const activeItem = items[index];
    activeItem.classList.add('highlighted');
    activeItem.scrollIntoView({ block: 'nearest' });
  }
}

function handleCollegeSearchKeydown(e) {
  const dropdown = document.getElementById('college-dropdown');
  const list = document.getElementById('college-list');
  if (!dropdown || !list) return;
  const items = list.querySelectorAll('.college-item');

  if (!dropdown.classList.contains('open')) {
    if (e.key === 'ArrowDown' || e.key === 'Enter') {
      dropdown.classList.add('open');
      renderCollegeList(this.value);
      highlightedCollegeIndex = -1;
      e.preventDefault();
    }
    return;
  }

  if (e.key === 'ArrowDown') {
    highlightedCollegeIndex++;
    if (highlightedCollegeIndex >= items.length) {
      highlightedCollegeIndex = 0;
    }
    highlightCollegeItem(highlightedCollegeIndex);
    e.preventDefault();
  } else if (e.key === 'ArrowUp') {
    highlightedCollegeIndex--;
    if (highlightedCollegeIndex < 0) {
      highlightedCollegeIndex = items.length - 1;
    }
    highlightCollegeItem(highlightedCollegeIndex);
    e.preventDefault();
  } else if (e.key === 'Enter') {
    if (highlightedCollegeIndex >= 0 && highlightedCollegeIndex < items.length) {
      const activeItem = items[highlightedCollegeIndex];
      const colId = activeItem.dataset.id;
      selectCollege(colId);
      e.preventDefault();
    } else if (items.length > 0) {
      const colId = items[0].dataset.id;
      selectCollege(colId);
      e.preventDefault();
    }
  } else if (e.key === 'Escape') {
    dropdown.classList.remove('open');
    this.blur();
    e.preventDefault();
  }
}

function initCollegeDropdown() {
  const searchInput = document.getElementById('college-search');
  const dropdown = document.getElementById('college-dropdown');
  if (!searchInput || !dropdown) return;

  searchInput.addEventListener('focus', () => {
    dropdown.classList.add('open');
    renderCollegeList(searchInput.value);
    highlightedCollegeIndex = -1;
  });

  searchInput.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdown.classList.add('open');
  });

  searchInput.addEventListener('keydown', handleCollegeSearchKeydown);

  document.addEventListener('click', (e) => {
    if (!dropdown.contains(e.target)) {
      dropdown.classList.remove('open');
    }
  });
}

function filterColleges(val) {
  const dropdown = document.getElementById('college-dropdown');
  if (dropdown && !dropdown.classList.contains('open')) {
    dropdown.classList.add('open');
  }
  highlightedCollegeIndex = -1;
  renderCollegeList(val);
}

function populateTermSelect() {
  const plannerControls = document.getElementById('planner-controls');
  const plannerSummary = document.getElementById('planner-system-summary');
  const startYearInput = document.getElementById('planner-start-year');
  const anchorDateInput = document.getElementById('planner-anchor-date');
  const termSelect = document.getElementById('term-select');
  if (!termSelect || !plannerControls) return;
  if (!state.selectedCollege) {
    plannerControls.style.display = 'none';
    termSelect.innerHTML = '<option value="">— Select a start term —</option>';
    termSelect.disabled = true;
    if (startYearInput) startYearInput.value = '';
    if (anchorDateInput) anchorDateInput.value = '';
    if (plannerSummary) plannerSummary.textContent = '';
    renderPlannerProjection([], '');
    return;
  }
  plannerControls.style.display = 'block';
  if (!state.plannerAnchorDate) state.plannerAnchorDate = formatDateInput(new Date());
  if (!state.plannerStartYear) state.plannerStartYear = String(getPlannerAnchorDate().getFullYear());
  if (startYearInput) startYearInput.value = state.plannerStartYear;
  if (anchorDateInput) anchorDateInput.value = state.plannerAnchorDate;
  const terms = getCalendarOrderedTerms(state.selectedCollege);
  const sequence = getPlannerTermSequence(state.selectedCollege);
  termSelect.innerHTML = '<option value="">— Select a start term —</option>';
  sequence.forEach(item => {
    const opt = document.createElement('option');
    opt.value = item.key;
    opt.textContent = item.label + (item.isCurrent ? ' (Current Term)' : '');
    termSelect.appendChild(opt);
  });
  let selectedKey = state.selectedTermKey && sequence.some(item => item.key === state.selectedTermKey)
    ? state.selectedTermKey
    : getDefaultPlannerTermKey(sequence);
  if (!selectedKey && sequence.length) selectedKey = sequence[0].key;
  const selected = sequence.find(item => item.key === selectedKey) || null;
  state.selectedTerm = selected ? selected.term : null;
  state.selectedTermYear = selected ? selected.year : null;
  state.selectedTermKey = selected ? selected.key : null;
  termSelect.disabled = sequence.length === 0;
  termSelect.value = selected?.key || '';
  if (plannerSummary) {
    const systemLabel = state.selectedCollege.system === 'quarter' ? 'Quarter' : 'Semester';
    const current = getCurrentTermInfo(state.selectedCollege);
    const planStart = getPlanningStartTerm(state.selectedCollege);
    plannerSummary.textContent = `${systemLabel} system · Current term: ${current ? current.label : '—'} · Planning starts from ${planStart ? planStart.label : '—'} onwards`;
  }
  renderPlannerProjection(sequence, state.selectedTermKey);
}

function refreshAfterPlannerAnchorChange() {
  if (!state.selectedCollege) return;
  const current = getCurrentTermInfo(state.selectedCollege);
  const planOpts = getPlanningTermsList(state.selectedCollege);
  if (!state.planStartTermKey || !planOpts.some(t => t.key === state.planStartTermKey)) {
    state.planStartTermKey = current ? current.key : null;
    state.recommenderTerm = current;
  }
  const logOpts = getLoggingTermsList(state.selectedCollege);
  if (!state.loggingTermKey || !logOpts.some(t => t.key === state.loggingTermKey)) {
    state.loggingTermKey = current ? current.key : null;
  }
  renderTermRecommenderStep();
  populateLoggingTermSelect();
  syncPlanStartSelectors();
  updateTakenList();
  if (state.selectedMajor) {
    const planStart = getPlanningStartTerm(state.selectedCollege);
    const subtitleEl = document.getElementById('step-taken-subtitle');
    if (subtitleEl && planStart) {
      subtitleEl.textContent = `Log completed or in-progress courses. Planning starts from ${planStart.label} (unit limit: ${getCollegeMaxCredits(state.selectedCollege)} credits/term).`;
    }
    renderSemesterPlan();
    if (state.roadmapMode === 'termschedule') renderTermScheduleRoadmap();
    else if (state.roadmapMode === 'fullmap') renderFullMap();
    else if (state.roadmapMode === 'plan') renderPlanRoadmap();
  }
}

function setSelectedTerm(term) {
  setSelectedPlannerTerm(term);
}

function setSelectedPlannerTerm(termKey) {
  const sequence = getPlannerTermSequence(state.selectedCollege);
  const selected = sequence.find(item => item.key === termKey) || null;
  state.selectedTerm = selected ? selected.term : null;
  state.selectedTermYear = selected ? selected.year : null;
  state.selectedTermKey = selected ? selected.key : null;
  renderPlannerProjection(sequence, state.selectedTermKey);
  refreshAfterPlannerAnchorChange();
}

function updatePlannerStartYear(value) {
  const trimmed = String(value ?? '').trim();
  const parsed = parseInt(trimmed, 10);
  if (trimmed && (!Number.isFinite(parsed) || parsed < PLANNER_YEAR_MIN || parsed > PLANNER_YEAR_MAX)) {
    showUserAlert(`Enter a valid start year between ${PLANNER_YEAR_MIN} and ${PLANNER_YEAR_MAX}.`, 'warning');
    return;
  }
  state.plannerStartYear = trimmed && Number.isFinite(parsed) ? String(parsed) : '';
  state.selectedTermKey = null;
  state.selectedTerm = null;
  state.selectedTermYear = null;
  populateTermSelect();
  refreshAfterPlannerAnchorChange();
}

function updatePlannerAnchorDate(value) {
  state.plannerAnchorDate = value || '';
  state.selectedTermKey = null;
  state.selectedTerm = null;
  state.selectedTermYear = null;
  state.planStartTermKey = null;
  state.loggingTermKey = null;
  populateTermSelect();
  refreshAfterPlannerAnchorChange();
}

function clearAiRequirementsPanel() {
  const resultsEl = document.getElementById('ai-requirements-results');
  const alertEl = document.getElementById('ai-licensing-alert');
  const statusEl = document.getElementById('ai-fetch-status');
  if (resultsEl) resultsEl.style.display = 'none';
  if (alertEl) alertEl.style.display = 'none';
  if (statusEl) statusEl.textContent = '';
}

function updateAiCatalogIndicators() {
  const major = state.selectedMajor ? getActiveMajor() : null;
  const isAi = Boolean(major && major.isAiFetched);
  const resetBtn = document.getElementById('ai-reset-catalog-btn');
  const badgeEl = document.getElementById('req-catalog-source');
  if (resetBtn) resetBtn.style.display = isAi ? 'inline-flex' : 'none';
  if (badgeEl) {
    if (isAi && state.selectedCollege) {
      badgeEl.style.display = 'inline-flex';
      badgeEl.innerHTML = `✨ Using AI-fetched catalog for ${escHtml(state.selectedCollege.name)} — ${escHtml(major.name)} <button class="ai-catalog-reset-link" onclick="resetAiRequirementsCatalog()">Reset to built-in</button>`;
    } else {
      badgeEl.style.display = 'none';
      badgeEl.innerHTML = '';
    }
  }
}

function applyActiveCatalogToAllViews() {
  updateAiCatalogIndicators();
  if (!state.selectedCollege || !state.selectedMajor) return;

  // Refresh Course Planner
  renderRequirements(state.currentReqTab);
  populateCourseSelect();
  updateTakenList();
  updateGPA();

  // Refresh My Roadmap without switching away from the active tab
  state.recommendations = computeRecommendationsList();
  const toggleEl = document.getElementById('roadmap-mode-toggle');
  if (toggleEl) toggleEl.style.display = (state.recommendations.length > 0 || state.selectedMajor) ? 'flex' : 'none';
  if (state.roadmapMode === 'plan') renderPlanRoadmap();
  else if (state.roadmapMode === 'termschedule') renderTermScheduleRoadmap();
  else if (state.roadmapMode === 'fullmap') renderFullMap();
  else renderRoadmap();

  // Refresh Semester Plan (Suggested / My Plan + pool / Future Recs)
  renderSemesterPlan();
}

function resetAiRequirementsCatalog() {
  const key = getActiveCatalogKey();
  if (key) {
    delete state.aiMajorCatalogs[key];
    delete state.aiSuggestedPlans[key];
  }
  const resultsEl = document.getElementById('ai-requirements-results');
  const alertEl = document.getElementById('ai-licensing-alert');
  const statusEl = document.getElementById('ai-fetch-status');
  if (resultsEl) resultsEl.style.display = 'none';
  if (alertEl) alertEl.style.display = 'none';
  if (statusEl) statusEl.textContent = '↩ Restored built-in catalog.';
  applyActiveCatalogToAllViews();
}

function selectCollege(id) {
  state.selectedCollege = COLLEGES_DATA.find(c => c.id === id);
  state.selectedTerm = null;
  state.selectedTermYear = null;
  state.selectedTermKey = null;
  state.plannerAnchorDate = formatDateInput(new Date());
  state.plannerStartYear = String(new Date().getFullYear());
  state.showPastSuggestedTerms = false;

  const current = getCurrentTermInfo(state.selectedCollege);
  state.planStartTermKey = current ? current.key : null;
  state.recommenderTerm = current;
  state.loggingTermKey = current ? current.key : null;

  const dropdown = document.getElementById('college-dropdown');
  if (dropdown) {
    dropdown.style.display = 'none';
    dropdown.classList.remove('open');
  }

  renderCollegeList(document.getElementById('college-search').value);
  const col = state.selectedCollege;
  const isQ = col.system === 'quarter';
  const orderedTerms = getCalendarOrderedTerms(col);
  document.getElementById('selected-college-bar').style.display = 'flex';
  document.getElementById('sel-college-name').textContent = col.name;
  document.getElementById('sel-college-location').textContent = col.location;
  document.getElementById('system-icon').textContent = isQ ? '🗓️' : '📅';
  document.getElementById('system-label').textContent = isQ
    ? `Quarter System · ${orderedTerms.join(', ')}`
    : `Semester System · ${orderedTerms.join(', ')}`;
  document.getElementById('college-badge').style.display = 'flex';
  document.getElementById('badge-college-name').textContent = col.name;
  const pill = document.getElementById('badge-system');
  pill.textContent = isQ ? 'Quarter' : 'Semester';
  pill.className = 'system-pill' + (isQ ? ' quarter' : '');
  populateTermSelect();
  renderTermRecommenderStep();
  populateLoggingTermSelect();
  syncPlanStartSelectors();
  // Step 2 defaults to Current Term, so unlock Major selection immediately
  document.getElementById('step-major').classList.remove('hidden');
  renderMajorList();
  document.getElementById('step-requirements').classList.add('hidden');
  document.getElementById('step-taken').classList.add('hidden');
  clearAiRequirementsPanel();
  updateAiCatalogIndicators();
}

function clearCollege() {
  state.selectedCollege = null;
  state.selectedTerm = null;
  state.selectedTermYear = null;
  state.selectedTermKey = null;
  state.plannerStartYear = '';
  state.plannerAnchorDate = '';
  state.recommenderTerm = null;
  state.planStartTermKey = null;
  state.loggingTermKey = null;
  state.showPastSuggestedTerms = false;
  state.activeCustomTermId = null;
  state.selectedMajor = null;
  state.takenCourses = {};
  state.recommendations = [];
  state.customTerms = [];
  termDrafts.clear();

  const dropdown = document.getElementById('college-dropdown');
  if (dropdown) {
    dropdown.style.display = 'block';
  }
  const searchInput = document.getElementById('college-search');
  if (searchInput) {
    searchInput.value = '';
  }

  renderCollegeList();
  document.getElementById('selected-college-bar').style.display = 'none';
  document.getElementById('college-badge').style.display = 'none';
  const termSelect = document.getElementById('term-select');
  termSelect.innerHTML = '<option value="">— Select a start term —</option>';
  termSelect.disabled = true;
  const startYearInput = document.getElementById('planner-start-year');
  const anchorDateInput = document.getElementById('planner-anchor-date');
  if (startYearInput) startYearInput.value = '';
  if (anchorDateInput) anchorDateInput.value = '';
  document.getElementById('planner-controls').style.display = 'none';
  const plannerSummary = document.getElementById('planner-system-summary');
  if (plannerSummary) plannerSummary.textContent = '';
  renderPlannerProjection([], '');
  syncPlanStartSelectors();
  populateLoggingTermSelect();
  document.getElementById('step-term-recommender').classList.add('hidden');
  document.getElementById('step-major').classList.add('hidden');
  document.getElementById('step-requirements').classList.add('hidden');
  document.getElementById('step-taken').classList.add('hidden');
  clearAiRequirementsPanel();
  updateAiCatalogIndicators();
}

// ===== MAJOR SELECTION =====
let highlightedMajorIndex = -1;

function renderMajorList(query = '') {
  const list = document.getElementById('major-list');
  if (!list) return;
  list.innerHTML = '';
  const lq = query.toLowerCase();
  const majorsData = getMajorsData();
  const filtered = Object.entries(majorsData).filter(([key, major]) =>
    major.name.toLowerCase().includes(lq) || major.dept.toLowerCase().includes(lq)
  );

  if (filtered.length === 0) {
    const noResult = document.createElement('div');
    noResult.className = 'empty-state';
    noResult.style.padding = '12px';
    noResult.style.fontSize = '13px';
    noResult.textContent = 'No majors found';
    list.appendChild(noResult);
    return;
  }

  filtered.forEach(([key, major], index) => {
    const div = document.createElement('div');
    div.className = 'major-item' + (state.selectedMajor === key ? ' selected' : '');
    div.dataset.id = key;
    div.onclick = (e) => {
      e.stopPropagation();
      selectMajor(key);
    };
    div.innerHTML = `
      <span class="major-icon-span">${major.icon}</span>
      <div>
        <div class="major-item-name">${escHtml(major.name)}</div>
        <div class="major-item-dept">${escHtml(major.dept)}</div>
      </div>
      <span class="major-item-pill">${major.totalCredits} cr</span>
    `;
    list.appendChild(div);
  });
}

function highlightMajorItem(index) {
  const list = document.getElementById('major-list');
  if (!list) return;
  const items = list.querySelectorAll('.major-item');
  items.forEach(item => item.classList.remove('highlighted'));

  if (index >= 0 && index < items.length) {
    const activeItem = items[index];
    activeItem.classList.add('highlighted');
    activeItem.scrollIntoView({ block: 'nearest' });
  }
}

function handleMajorSearchKeydown(e) {
  const dropdown = document.getElementById('major-dropdown');
  const list = document.getElementById('major-list');
  if (!dropdown || !list) return;
  const items = list.querySelectorAll('.major-item');

  if (!dropdown.classList.contains('open')) {
    if (e.key === 'ArrowDown' || e.key === 'Enter') {
      dropdown.classList.add('open');
      renderMajorList(this.value);
      highlightedMajorIndex = -1;
      e.preventDefault();
    }
    return;
  }

  if (e.key === 'ArrowDown') {
    highlightedMajorIndex++;
    if (highlightedMajorIndex >= items.length) {
      highlightedMajorIndex = 0;
    }
    highlightMajorItem(highlightedMajorIndex);
    e.preventDefault();
  } else if (e.key === 'ArrowUp') {
    highlightedMajorIndex--;
    if (highlightedMajorIndex < 0) {
      highlightedMajorIndex = items.length - 1;
    }
    highlightMajorItem(highlightedMajorIndex);
    e.preventDefault();
  } else if (e.key === 'Enter') {
    if (highlightedMajorIndex >= 0 && highlightedMajorIndex < items.length) {
      const activeItem = items[highlightedMajorIndex];
      const majorId = activeItem.dataset.id;
      selectMajor(majorId);
      e.preventDefault();
    } else if (items.length > 0) {
      const majorId = items[0].dataset.id;
      selectMajor(majorId);
      e.preventDefault();
    }
  } else if (e.key === 'Escape') {
    dropdown.classList.remove('open');
    this.blur();
    e.preventDefault();
  }
}

function initMajorDropdown() {
  const searchInput = document.getElementById('major-search');
  const dropdown = document.getElementById('major-dropdown');
  if (!searchInput || !dropdown) return;

  searchInput.addEventListener('focus', () => {
    dropdown.classList.add('open');
    renderMajorList(searchInput.value);
    highlightedMajorIndex = -1;
  });

  searchInput.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdown.classList.add('open');
  });

  searchInput.addEventListener('keydown', handleMajorSearchKeydown);

  document.addEventListener('click', (e) => {
    if (!dropdown.contains(e.target)) {
      dropdown.classList.remove('open');
    }
  });
}

function filterMajors(val) {
  const dropdown = document.getElementById('major-dropdown');
  if (dropdown && !dropdown.classList.contains('open')) {
    dropdown.classList.add('open');
  }
  highlightedMajorIndex = -1;
  renderMajorList(val);
}

function selectMajor(key) {
  state.selectedMajor = key;
  state.takenCourses = {};
  state.recommendations = [];
  state.customTerms = [];
  termDrafts.clear();

  const dropdown = document.getElementById('major-dropdown');
  if (dropdown) {
    dropdown.style.display = 'none';
    dropdown.classList.remove('open');
  }

  renderMajorList(document.getElementById('major-search').value);
  const major = getActiveMajor();
  document.getElementById('selected-major-icon').textContent = major.icon;
  document.getElementById('selected-major-name').textContent = major.name;
  document.getElementById('selected-major-bar').style.display = 'flex';
  document.getElementById('step-requirements').classList.remove('hidden');
  document.getElementById('step-taken').classList.remove('hidden');

  const subtitleEl = document.getElementById('step-taken-subtitle');
  const planStart = state.selectedCollege ? getPlanningStartTerm(state.selectedCollege) : null;
  if (subtitleEl && planStart && state.selectedCollege) {
    const maxCr = getCollegeMaxCredits(state.selectedCollege);
    subtitleEl.textContent =
      `Log completed or in-progress courses. Planning starts from ${planStart.label} (unit limit: ${maxCr} credits/term).`;
  } else if (subtitleEl) {
    subtitleEl.textContent = 'Enter your completed courses and grades.';
  }

  state.showPastSuggestedTerms = false;
  clearAiRequirementsPanel();
  updateAiCatalogIndicators();
  populateLoggingTermSelect();
  syncPlanStartSelectors();
  renderRequirements('core');
  populateCourseSelect();
  updateTakenList();
  document.getElementById('taken-empty').style.display = 'block';
  document.getElementById('gpa-banner').style.display = 'none';
  document.getElementById('roadmap-empty').style.display = 'block';
  document.getElementById('roadmap-content').style.display = 'none';
  initCustomTerms();
}

function clearMajor() {
  state.selectedMajor = null;
  state.takenCourses = {};
  state.recommendations = [];
  state.customTerms = [];
  termDrafts.clear();

  const dropdown = document.getElementById('major-dropdown');
  if (dropdown) {
    dropdown.style.display = 'block';
  }
  const searchInput = document.getElementById('major-search');
  if (searchInput) {
    searchInput.value = '';
  }

  renderMajorList();
  document.getElementById('selected-major-bar').style.display = 'none';
  document.getElementById('step-requirements').classList.add('hidden');
  document.getElementById('step-taken').classList.add('hidden');
  clearAiRequirementsPanel();
  updateAiCatalogIndicators();
}

// ===== REQUIREMENTS =====
function switchReqTab(tab) {
  state.currentReqTab = tab;
  document.querySelectorAll('.req-tab-btn').forEach(b => b.classList.toggle('active', b.dataset.req === tab));
  renderRequirements(tab);
}

function renderRequirements(tab) {
  if (!state.selectedMajor) return;
  const major = getActiveMajor();
  const cat = major.categories[tab];
  const content = document.getElementById('req-content');
  if (!cat || !Array.isArray(cat.courses) || cat.courses.length === 0) {
    content.innerHTML = '<p style="color:var(--text-muted);font-size:14px;">No courses listed in this category.</p>';
    updateProgress();
    return;
  }
  content.innerHTML = '';
  cat.courses.forEach(course => {
    const taken = state.takenCourses[course.code];
    const isIP = taken && taken.grade === 'IP';
    const isCompleted = taken && taken.grade !== 'IP' && taken.grade !== 'W' && taken.grade !== 'F';
    const item = document.createElement('div');
    item.className = 'req-course-item' + (isCompleted ? ' completed' : '') + (isIP ? ' in-progress' : '');
    let statusIcon = '○';
    let gradeHtml = '';
    if (isCompleted) {
      statusIcon = '✓';
      const pts = GRADE_POINTS[taken.grade];
      const cls = pts === null ? '' : pts < 2.0 ? 'low' : pts < 3.0 ? 'mid' : '';
      gradeHtml = `<span class="req-grade-badge ${cls}">${escHtml(taken.grade)}</span>`;
    } else if (isIP) {
      statusIcon = '⏳';
      gradeHtml = `<span class="req-grade-badge mid">In Progress</span>`;
    }
    item.innerHTML = `
      <span class="req-status">${statusIcon}</span>
      <span class="req-course-code">${escHtml(course.code)}</span>
      <span class="req-course-name">${escHtml(course.name)}${course.note ? ` <em style="font-size:11px;color:var(--text-muted)">(${escHtml(course.note)})</em>` : ''}</span>
      ${gradeHtml}
      <span class="req-course-credits">${course.credits} cr</span>
    `;
    content.appendChild(item);
  });
  updateProgress();
}

function updateProgress() {
  if (!state.selectedMajor) return;
  const major = getActiveMajor();
  let totalReq = 0, completed = 0;
  ['core', 'general'].forEach(cat => {
    (major.categories[cat]?.courses || []).forEach(c => {
      if (c.code === 'GEN-ELEC') return;
      totalReq++;
      const t = state.takenCourses[c.code];
      if (t && t.grade !== 'W' && t.grade !== 'F' && t.grade !== 'IP') completed++;
    });
  });
  const pct = totalReq > 0 ? Math.round((completed / totalReq) * 100) : 0;
  document.getElementById('progress-stats').innerHTML = `<span>${completed} of ${totalReq} required courses completed</span><span>${pct}%</span>`;
  document.getElementById('progress-bar').style.width = pct + '%';
}

// ===== COURSES TAKEN =====
function toggleCustomCourseFields(val) {
  const isCustom = val === '__custom__';
  const codeGrp = document.getElementById('custom-course-code-group');
  const nameGrp = document.getElementById('custom-course-name-group');
  const unitsGrp = document.getElementById('custom-course-units-group');
  if (codeGrp) codeGrp.style.display = isCustom ? 'block' : 'none';
  if (nameGrp) nameGrp.style.display = isCustom ? 'block' : 'none';
  if (unitsGrp) unitsGrp.style.display = isCustom ? 'block' : 'none';
}

function populateCourseSelect() {
  if (!state.selectedMajor) return;
  const major = getActiveMajor();
  const sel = document.getElementById('course-select');
  if (!sel) return;
  sel.innerHTML = '<option value="">— Select a course —</option><option value="__custom__">✏️ Custom Course Code (e.g. SPRK 001)…</option>';

  const addedCodes = new Set();

  // 1. Primary Major Requirements
  const primaryGrp = document.createElement('optgroup');
  primaryGrp.label = major.isAiFetched
    ? `✨ ${major.name} Requirements (AI-Fetched)`
    : `⭐ ${major.name} Requirements`;
  Object.entries(major.categories).forEach(([, cat]) => {
    cat.courses.forEach(c => {
      if (c.code === 'GEN-ELEC') return;
      addedCodes.add(c.code);
      const t = state.takenCourses[c.code];
      if (t && t.grade !== 'F' && t.grade !== 'W') return;
      const opt = document.createElement('option');
      opt.value = c.code;
      opt.dataset.credits = c.credits;
      opt.dataset.name = c.name;
      opt.textContent = `${c.code} – ${c.name} (${c.credits} cr)`;
      primaryGrp.appendChild(opt);
    });
  });
  if (primaryGrp.children.length) sel.appendChild(primaryGrp);

  // 2. University-Specific Other Majors
  const currentCollegeId = state.selectedCollege?.id;
  if (currentCollegeId && typeof UNIVERSITY_MAJORS !== 'undefined' && UNIVERSITY_MAJORS[currentCollegeId]) {
    Object.entries(UNIVERSITY_MAJORS[currentCollegeId]).forEach(([mKey, mObj]) => {
      if (mKey === state.selectedMajor) return;
      const otherGrp = document.createElement('optgroup');
      otherGrp.label = `🏛️ ${mObj.name} (Other Major)`;
      Object.entries(mObj.categories).forEach(([, cat]) => {
        cat.courses?.forEach(c => {
          if (c.code === 'GEN-ELEC' || addedCodes.has(c.code)) return;
          addedCodes.add(c.code);
          const t = state.takenCourses[c.code];
          if (t && t.grade !== 'F' && t.grade !== 'W') return;
          const opt = document.createElement('option');
          opt.value = c.code;
          opt.dataset.credits = c.credits;
          opt.dataset.name = c.name;
          opt.textContent = `${c.code} – ${c.name} (${c.credits} cr)`;
          otherGrp.appendChild(opt);
        });
      });
      if (otherGrp.children.length) sel.appendChild(otherGrp);
    });
  }

  // 3. Generic Catalog Other Majors
  if (typeof MAJORS_DATA !== 'undefined') {
    Object.entries(MAJORS_DATA).forEach(([mKey, mObj]) => {
      if (mKey === state.selectedMajor) return;
      const otherGrp = document.createElement('optgroup');
      otherGrp.label = `${mObj.icon || '📚'} ${mObj.name}`;
      Object.entries(mObj.categories).forEach(([, cat]) => {
        cat.courses?.forEach(c => {
          if (c.code === 'GEN-ELEC' || addedCodes.has(c.code)) return;
          addedCodes.add(c.code);
          const t = state.takenCourses[c.code];
          if (t && t.grade !== 'F' && t.grade !== 'W') return;
          const opt = document.createElement('option');
          opt.value = c.code;
          opt.dataset.credits = c.credits;
          opt.dataset.name = c.name;
          opt.textContent = `${c.code} – ${c.name} (${c.credits} cr)`;
          otherGrp.appendChild(opt);
        });
      });
      if (otherGrp.children.length) sel.appendChild(otherGrp);
    });
  }
}

function addCourse() {
  const sel = document.getElementById('course-select');
  const gradeEl = document.getElementById('grade-select');
  if (!sel || !sel.value) {
    showUserAlert('Select a course from the dropdown before clicking Add.', 'warning');
    sel?.focus();
    return;
  }

  let code = '';
  let name = '';
  let credits = 3;

  if (sel.value === '__custom__') {
    const codeInput = document.getElementById('custom-course-code-input');
    const nameInput = document.getElementById('custom-course-name-input');
    const unitsInput = document.getElementById('custom-course-units-input');
    
    code = (codeInput?.value || '').trim().toUpperCase();
    if (!code) {
      showUserAlert('Enter a course code (e.g., CS 101) before adding a custom course.', 'warning');
      codeInput?.focus();
      return;
    }
    name = (nameInput?.value || '').trim() || code;
    const parsedUnits = parseInt(unitsInput?.value || '4', 10);
    if (!Number.isFinite(parsedUnits) || parsedUnits < 1 || parsedUnits > 20) {
      showUserAlert('Course units must be between 1 and 20 — defaulted to 4 units.', 'warning');
      credits = 4;
    } else {
      credits = parsedUnits;
    }
    
    // Clear custom input fields
    if (codeInput) codeInput.value = '';
    if (nameInput) nameInput.value = '';
    toggleCustomCourseFields('');
  } else {
    code = sel.value;
    const opt = sel.querySelector(`option[value="${code}"]`);
    name = opt?.dataset.name || code;
    credits = parseInt(opt?.dataset.credits || 3, 10);
  }

  const activeLogTerm = state.selectedCollege
    ? (getTermInfoByKey(state.selectedCollege, state.loggingTermKey) || getCurrentTermInfo(state.selectedCollege))
    : null;
  const termKey = activeLogTerm ? activeLogTerm.key : '';
  const termLabel = activeLogTerm ? activeLogTerm.label : '';

  state.takenCourses[code] = {
    code,
    name,
    credits,
    grade: gradeEl.value,
    termKey,
    termLabel,
    prereqs: []
  };
  populateCourseSelect();
  updateTakenList();
  renderRequirements(state.currentReqTab);
  refreshViewsAfterTranscriptChange();
  sel.value = '';
}

async function addQuickCustomCourse() {
  const codeInput = document.getElementById('quick-custom-code-input');
  const nameInput = document.getElementById('quick-custom-name-input');
  const gradeEl = document.getElementById('quick-custom-grade-select');
  const statusEl = document.getElementById('quick-custom-status');
  if (!codeInput) return;

  const rawCode = codeInput.value.trim().toUpperCase();
  if (!rawCode) {
    showUserAlert('Enter a course code (e.g., MATH 20A) before adding.', 'warning');
    codeInput.focus();
    return;
  }

  const collegeName = state.selectedCollege ? state.selectedCollege.name : 'University';
  const majorObj = getActiveMajor();
  const majorName = majorObj ? majorObj.name : '';

  // 1. Check local catalog first
  const found = findCourse(majorObj, rawCode);

  let finalName = (nameInput?.value || '').trim();
  let finalCredits = 4;
  let finalPrereqs = [];
  let statusMessage = '';

  if (found) {
    // Recognized in local catalog!
    finalName = finalName || found.name;
    finalCredits = found.credits || 4;
    finalPrereqs = found.prereqs || [];
    statusMessage = `✅ <strong>Recognized in Local Catalog:</strong> ${rawCode} — ${escHtml(finalName)} (${finalCredits} cr)`;
  } else {
    // Not found in local preset catalog — check if AI API is available
    const cfg = getChatAiConfig();
    if (cfg) {
      const providerLabel = getProviderLabel(cfg.provider);
      if (statusEl) {
        statusEl.style.display = 'block';
        statusEl.style.color = '#fbbf24';
        statusEl.innerHTML = `⏳ <em>${rawCode}</em> not in local catalog list. Checking ${escHtml(providerLabel)} for catalog details at ${collegeName}…`;
      }
      try {
        const aiResult = await lookupCourseWithAI(rawCode, collegeName, majorName);
        if (aiResult && aiResult.name && aiResult.name !== 'Course Info Unavailable') {
          finalName = finalName || aiResult.name;
          finalCredits = aiResult.credits || 4;
          finalPrereqs = aiResult.prereqs || [];
          statusMessage = `✨ <strong>AI Verified Catalog Course:</strong> ${rawCode} — ${escHtml(finalName)} (${finalCredits} cr)`;
        } else {
          finalName = finalName || rawCode;
          statusMessage = `❌ <strong>AI Catalog Lookup:</strong> <em>${rawCode}</em> was not recognized in ${escHtml(collegeName)}'s official course catalog. <em>(Added as custom ${finalCredits}-unit elective)</em>`;
        }
      } catch (err) {
        finalName = finalName || rawCode;
        statusMessage = `⚠️ <strong>AI Connection Error:</strong> Could not verify <em>${rawCode}</em> via ${escHtml(providerLabel)} (${escHtml(err?.message || 'Offline or quota limit')}). Added as custom ${finalCredits}-unit course.`;
      }
    } else {
      // No API key configured
      finalName = finalName || rawCode;
      statusMessage = `ℹ️ <strong>Not in preset catalog:</strong> Added <em>${rawCode}</em> as a custom ${finalCredits}-unit course. <em>(Save an API key in AI Advisor tab for live AI catalog verification)</em>`;
    }
  }

  const activeLogTerm = state.selectedCollege
    ? (getTermInfoByKey(state.selectedCollege, state.loggingTermKey) || getCurrentTermInfo(state.selectedCollege))
    : null;
  const termKey = activeLogTerm ? activeLogTerm.key : '';
  const termLabel = activeLogTerm ? activeLogTerm.label : '';

  state.takenCourses[rawCode] = {
    code: rawCode,
    name: finalName,
    credits: finalCredits,
    grade: gradeEl ? gradeEl.value : 'A',
    termKey,
    termLabel,
    prereqs: finalPrereqs
  };

  codeInput.value = '';
  if (nameInput) nameInput.value = '';
  if (statusEl) {
    statusEl.style.display = 'block';
    statusEl.style.color = statusMessage.includes('✅') || statusMessage.includes('✨') ? 'var(--green, #34d399)' : 'var(--text-secondary)';
    statusEl.innerHTML = statusMessage;
  }

  populateCourseSelect();
  updateTakenList();
  renderRequirements(state.currentReqTab);
  refreshViewsAfterTranscriptChange();
}

function removeCourse(code) {
  delete state.takenCourses[code];
  populateCourseSelect();
  updateTakenList();
  renderRequirements(state.currentReqTab);
  refreshViewsAfterTranscriptChange();
}

function refreshViewsAfterTranscriptChange() {
  if (!state.selectedCollege || !state.selectedMajor) return;
  if (state.semView === 'suggested') renderSuggestedTimeline(state.selectedCollege?.system === 'quarter');
  else if (state.semView === 'custom') renderCustomPlan();
  else if (state.semView === 'futurerecs') renderFutureRecsTimeline();

  state.recommendations = computeRecommendationsList();
  if (state.roadmapMode === 'plan') renderPlanRoadmap();
  else if (state.roadmapMode === 'termschedule') renderTermScheduleRoadmap();
  else if (state.roadmapMode === 'fullmap') renderFullMap();
  else if (document.getElementById('roadmap-content')?.style.display !== 'none') renderRoadmap();
}

function updateTakenList() {
  const list = document.getElementById('taken-list');
  const empty = document.getElementById('taken-empty');
  const gpa = document.getElementById('gpa-banner');
  if (!list) return;

  list.querySelectorAll('.taken-item, .taken-term-group').forEach(i => i.remove());

  const entries = Object.values(state.takenCourses);
  if (!entries.length) { empty.style.display = 'block'; gpa.style.display = 'none'; return; }
  empty.style.display = 'none'; gpa.style.display = 'flex';

  const grouped = {};
  const fallbackKey = 'other';

  entries.forEach(c => {
    const key = c.termKey || fallbackKey;
    if (!grouped[key]) {
      const resolved = state.selectedCollege && key !== fallbackKey
        ? getTermInfoByKey(state.selectedCollege, key)
        : null;
      grouped[key] = {
        label: key === fallbackKey ? 'Other / Unassigned' : (c.termLabel || resolved?.label || key),
        courses: []
      };
    }
    grouped[key].courses.push(c);
  });

  // Render every logged term key chronologically so no course is ever silently hidden
  const orderedKeys = Object.keys(grouped)
    .filter(k => k !== fallbackKey)
    .sort((a, b) => compareTermKeys(a, b));
  if (grouped[fallbackKey]) orderedKeys.push(fallbackKey);

  orderedKeys.forEach(key => {
    const group = grouped[key];
    if (!group || group.courses.length === 0) return;

    const groupDiv = document.createElement('div');
    groupDiv.className = 'taken-term-group';
    groupDiv.innerHTML = `<div class="taken-term-title">${escHtml(group.label)}</div>`;

    group.courses.forEach(c => {
      const div = document.createElement('div');
      div.className = 'taken-item';
      const gcls = c.grade.startsWith('A') ? 'A' : c.grade.startsWith('B') ? 'B' : c.grade.startsWith('C') ? 'C' : (c.grade === 'D' || c.grade === 'F') ? 'D' : 'W';
      div.innerHTML = `
        <span class="taken-code">${escHtml(c.code)}</span>
        <span class="taken-name">${escHtml(c.name)}</span>
        <span class="taken-credits">${c.credits} cr</span>
        <span class="grade-pill grade-${gcls}">${escHtml(c.grade)}</span>
        <button class="btn-icon" onclick="removeCourse('${escHtml(c.code)}')" title="Remove">✕</button>
      `;
      groupDiv.appendChild(div);
    });

    list.insertBefore(groupDiv, empty);
  });

  updateGPA();
}

function updateGPA() {
  const entries = Object.values(state.takenCourses);
  let pts = 0, wtd = 0, total = 0;
  entries.forEach(c => {
    const p = GRADE_POINTS[c.grade];
    total += c.credits;
    if (p !== null && p !== undefined) { pts += p * c.credits; wtd += c.credits; }
  });
  const gpa = wtd > 0 ? (pts / wtd).toFixed(2) : '0.00';
  document.getElementById('gpa-value').textContent = gpa;
  document.getElementById('credits-value').textContent = total;
  const major = getActiveMajor();
  document.getElementById('credits-remaining').textContent = Math.max(0, major.totalCredits - total);
}

// ===== RECOMMENDATION ENGINE =====
function getPlannedCourseCodes() {
  return new Set(
    state.customTerms.flatMap(t => (t.courses || []).map(c => normalizeCourseCode(c.code)))
  );
}

function getInProgressCourseCodes() {
  return new Set(
    Object.values(state.takenCourses)
      .filter(c => c.grade === 'IP')
      .map(c => normalizeCourseCode(c.code))
  );
}

function findTakenEntry(code) {
  if (!code) return null;
  if (state.takenCourses[code]) return state.takenCourses[code];
  const norm = normalizeCourseCode(code);
  return Object.values(state.takenCourses).find(c => normalizeCourseCode(c.code) === norm) || null;
}

function prereqsMet(prereqs, { includeInProgress = false, plannedCodes = null } = {}) {
  return (prereqs || []).every(pre => {
    const t = findTakenEntry(pre);
    if (t && t.grade !== 'W' && t.grade !== 'F' && t.grade !== 'IP') return true;
    if (includeInProgress && t && t.grade === 'IP') return true;
    if (plannedCodes && plannedCodes.has(normalizeCourseCode(pre))) return true;
    return false;
  });
}

function describePrereqSources(prereqs, plannedCodes = null) {
  const ipPrereqs = [];
  const plannedPrereqs = [];
  (prereqs || []).forEach(pre => {
    const t = findTakenEntry(pre);
    if (t && t.grade !== 'W' && t.grade !== 'F' && t.grade !== 'IP') return;
    if (t && t.grade === 'IP') {
      ipPrereqs.push(pre);
      return;
    }
    if (plannedCodes && plannedCodes.has(normalizeCourseCode(pre))) {
      plannedPrereqs.push(pre);
    }
  });
  return { ipPrereqs, plannedPrereqs };
}

function computeRecommendationsList() {
  if (!state.selectedMajor) return [];
  const major = getActiveMajor();
  if (!major) return [];
  const taken = state.takenCourses;
  const plannedCodes = getPlannedCourseCodes();
  const recs = [];
  Object.values(taken).forEach(c => {
    const pts = GRADE_POINTS[c.grade];
    if (pts !== null && pts !== undefined && pts < 2.0) {
      const tags = ['retake'];
      if (plannedCodes.has(normalizeCourseCode(c.code))) tags.push('planned');
      recs.push({ code: c.code, name: c.name, credits: c.credits, type: 'retake', priority: 'retake',
        reason: `You received a ${c.grade}. Retaking will improve your GPA and strengthen your foundation.`, tags });
    }
  });

  const formatUnlockSuffix = (prereqs) => {
    const { ipPrereqs, plannedPrereqs } = describePrereqSources(prereqs, plannedCodes);
    const notes = [];
    if (ipPrereqs.length) notes.push(`Unlocks after In-Progress: ${ipPrereqs.join(', ')}`);
    if (plannedPrereqs.length) notes.push(`Unlocks after My Plan: ${plannedPrereqs.join(', ')}`);
    return notes.length ? ` (${notes.join('; ')})` : '';
  };

  (major.categories.core?.courses || []).forEach(course => {
    if (course.code === 'GEN-ELEC') return;
    const t = findTakenEntry(course.code);
    if (t && t.grade !== 'F' && t.grade !== 'W') return;
    if (!prereqsMet(course.prereqs || [], { includeInProgress: true, plannedCodes })) return;
    const diff = COURSE_DIFFICULTY[course.code] || 'medium';
    const tags = ['required', diff];
    if (plannedCodes.has(normalizeCourseCode(course.code))) tags.push('planned');
    recs.push({ code: course.code, name: course.name, credits: course.credits, type: 'required', priority: 'high',
      reason: `Required for ${major.name}. Prerequisites are met!${formatUnlockSuffix(course.prereqs)}`, tags });
  });
  (major.categories.general?.courses || []).forEach(course => {
    if (course.code === 'GEN-ELEC') return;
    const t = findTakenEntry(course.code);
    if (t && t.grade !== 'F' && t.grade !== 'W') return;
    if (!prereqsMet(course.prereqs || [], { includeInProgress: true, plannedCodes })) return;
    const tags = ['required'];
    if (plannedCodes.has(normalizeCourseCode(course.code))) tags.push('planned');
    recs.push({ code: course.code, name: course.name, credits: course.credits, type: 'required', priority: 'medium',
      reason: `General education requirement. Typically lighter workload.${formatUnlockSuffix(course.prereqs)}`, tags });
  });
  const electives = major.categories.electives?.courses || [];
  const takenElec = electives.filter(e => {
    const t = findTakenEntry(e.code);
    return t && t.grade !== 'F' && t.grade !== 'W';
  });
  const elecNeeded = (major.categories.electives?.required || 0) - takenElec.length;
  if (elecNeeded > 0) {
    electives.forEach(course => {
      const t = findTakenEntry(course.code);
      if (t && t.grade !== 'F' && t.grade !== 'W') return;
      if (!prereqsMet(course.prereqs || [], { includeInProgress: true, plannedCodes })) return;
      const tags = ['elective'];
      if (plannedCodes.has(normalizeCourseCode(course.code))) tags.push('planned');
      recs.push({ code: course.code, name: course.name, credits: course.credits, type: 'elective', priority: 'low',
        reason: `Elective option. You need ${elecNeeded} more elective(s).${formatUnlockSuffix(course.prereqs)}`, tags });
    });
  }
  const order = { retake: 0, high: 1, medium: 2, low: 3 };
  recs.sort((a, b) => order[a.priority] - order[b.priority]);
  return recs;
}

function generateRecommendations() {
  if (!state.selectedCollege) {
    showUserAlert('Select a college and major in Course Planner first to get course recommendations.', 'warning');
    switchTab('planner');
    return;
  }
  if (!state.selectedMajor) {
    showUserAlert('Select a major in Course Planner first to get course recommendations.', 'warning');
    switchTab('planner');
    return;
  }
  state.recommendations = computeRecommendationsList();
  // Reset to basic mode each time recommendations are regenerated
  state.roadmapMode = 'basic';
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
  const basicBtn = document.getElementById('mode-btn-basic');
  if (basicBtn) basicBtn.classList.add('active');
  document.getElementById('roadmap-plan-content').style.display = 'none';
  const termScheduleReset = document.getElementById('roadmap-termschedule-content');
  if (termScheduleReset) termScheduleReset.style.display = 'none';
  document.getElementById('roadmap-fullmap-content').style.display = 'none';
  renderRoadmap();
  // Show mode toggle now that we have results
  const toggleEl = document.getElementById('roadmap-mode-toggle');
  if (toggleEl) toggleEl.style.display = 'flex';
  switchTab('roadmap');
}

// ===== ROADMAP MODE TOGGLE =====
function switchRoadmapMode(mode, btn) {
  state.roadmapMode = mode;
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  const basicEl        = document.getElementById('roadmap-content');
  const planEl         = document.getElementById('roadmap-plan-content');
  const termScheduleEl = document.getElementById('roadmap-termschedule-content');
  const fullmapEl      = document.getElementById('roadmap-fullmap-content');
  const subtitle       = document.getElementById('roadmap-subtitle');
  basicEl.style.display        = 'none';
  planEl.style.display         = 'none';
  if (termScheduleEl) termScheduleEl.style.display = 'none';
  fullmapEl.style.display      = 'none';
  if (mode === 'basic') {
    basicEl.style.display = 'block';
    if (subtitle) subtitle.textContent = 'Prerequisite-aware recommendations based on your completed courses and grades.';
  } else if (mode === 'plan') {
    planEl.style.display  = 'block';
    if (subtitle) subtitle.textContent = 'Courses still needed beyond what you have taken or already planned.';
    renderPlanRoadmap();
  } else if (mode === 'termschedule') {
    if (termScheduleEl) termScheduleEl.style.display = 'block';
    if (subtitle) subtitle.textContent = 'Term-by-term schedule that respects your future plan and chains prerequisites.';
    renderTermScheduleRoadmap();
  } else {
    fullmapEl.style.display = 'block';
    if (subtitle) subtitle.textContent = 'Your full semester-by-semester plan with suggestions for empty terms.';
    renderFullMap();
  }
}

// ===== PLAN-BASED RECOMMENDER =====
function generatePlanBasedRecommendations() {
  if (!state.selectedMajor) return { recs: [], plannedCount: 0 };
  const major = getActiveMajor();
  if (!major) return { recs: [], plannedCount: 0 };
  const taken = state.takenCourses;

  // All course codes already in the user's custom semester plan (normalized)
  const plannedCodes = getPlannedCourseCodes();
  const recs = [];

  const formatUnlockSuffix = (prereqs) => {
    const { ipPrereqs, plannedPrereqs } = describePrereqSources(prereqs, plannedCodes);
    const notes = [];
    if (ipPrereqs.length) notes.push(`Unlocks after In-Progress: ${ipPrereqs.join(', ')}`);
    if (plannedPrereqs.length) notes.push(`Unlocks after My Plan: ${plannedPrereqs.join(', ')}`);
    return notes.length ? ` (${notes.join('; ')})` : '';
  };

  // Retakes needed (D/F) that are not yet scheduled in My Plan
  Object.values(taken).forEach(c => {
    const pts = GRADE_POINTS[c.grade];
    if (pts !== null && pts !== undefined && pts < 2.0 && !plannedCodes.has(normalizeCourseCode(c.code))) {
      recs.push({
        ...c,
        type: 'retake',
        priority: 'retake',
        reason: `You received a ${c.grade}. Not yet scheduled for retake in your plan.`
      });
    }
  });

  // Required core: skip if already passed, IP, or already planned; unlock via passed + IP + My Plan
  (major.categories.core?.courses || []).forEach(course => {
    if (course.code === 'GEN-ELEC') return;
    const t = findTakenEntry(course.code);
    if (t && t.grade !== 'F' && t.grade !== 'W') return;
    if (plannedCodes.has(normalizeCourseCode(course.code))) return;
    if (!prereqsMet(course.prereqs || [], { includeInProgress: true, plannedCodes })) return;
    recs.push({ ...course, type: 'required', priority: 'high',
      reason: `Required for ${major.name}. Not yet taken or in your plan.${formatUnlockSuffix(course.prereqs)}` });
  });

  // General education: same logic
  (major.categories.general?.courses || []).forEach(course => {
    if (course.code === 'GEN-ELEC') return;
    const t = findTakenEntry(course.code);
    if (t && t.grade !== 'F' && t.grade !== 'W') return;
    if (plannedCodes.has(normalizeCourseCode(course.code))) return;
    if (!prereqsMet(course.prereqs || [], { includeInProgress: true, plannedCodes })) return;
    recs.push({ ...course, type: 'required', priority: 'medium',
      reason: `Gen Ed requirement. Not yet taken or in your plan.${formatUnlockSuffix(course.prereqs)}` });
  });

  // Electives: subtract passed, IP, and planned electives from how many are still needed
  const electives   = major.categories.electives?.courses || [];
  const takenElec   = electives.filter(e => {
    const t = findTakenEntry(e.code);
    return t && t.grade !== 'F' && t.grade !== 'W';
  });
  const plannedElec = electives.filter(e => plannedCodes.has(normalizeCourseCode(e.code)));
  const elecNeeded  = (major.categories.electives?.required || 0) - takenElec.length - plannedElec.length;
  if (elecNeeded > 0) {
    electives.forEach(course => {
      const t = findTakenEntry(course.code);
      if (t && t.grade !== 'F' && t.grade !== 'W') return;
      if (plannedCodes.has(normalizeCourseCode(course.code))) return;
      if (!prereqsMet(course.prereqs || [], { includeInProgress: true, plannedCodes })) return;
      recs.push({ ...course, type: 'elective', priority: 'low',
        reason: `Elective option. Still need ${elecNeeded} more beyond your plan.${formatUnlockSuffix(course.prereqs)}` });
    });
  }

  const order = { retake: 0, high: 1, medium: 2, low: 3 };
  recs.sort((a, b) => order[a.priority] - order[b.priority]);
  return { recs, plannedCount: plannedCodes.size };
}

function renderPlanRoadmap() {
  const summaryEl = document.getElementById('plan-recs-summary');
  const listEl    = document.getElementById('plan-recs-list');
  const emptyEl   = document.getElementById('plan-recs-empty');

  const hasPlan = state.customTerms.some(t => t.courses.length > 0);
  if (!hasPlan) {
    if (summaryEl) summaryEl.innerHTML = '';
    if (listEl)    listEl.innerHTML    = '';
    if (emptyEl)   emptyEl.style.display = 'block';
    return;
  }
  if (emptyEl) emptyEl.style.display = 'none';

  const { recs, plannedCount } = generatePlanBasedRecommendations();

  // Summary banner
  if (summaryEl) {
    summaryEl.innerHTML = `
      <div class="plan-summary-banner">
        ✅ <strong>${plannedCount} course${plannedCount !== 1 ? 's' : ''}</strong> already accounted for by your semester plan.
        ${recs.length === 0
          ? ' All remaining requirements are covered! 🎉'
          : ` <strong>${recs.length}</strong> gap${recs.length !== 1 ? 's' : ''} still need scheduling.`}
      </div>`;
  }

  if (!listEl) return;
  listEl.innerHTML = '';
  if (!recs.length) return;

  const groups = { retake: [], high: [], medium: [], low: [] };
  recs.forEach(r => groups[r.priority].push(r));
  const labels = {
    retake: '🔄 Courses to Retake',
    high:   '⭐ Still Required — Core',
    medium: '📘 Still Required — Gen Ed',
    low:    '🎯 Electives Still Needed'
  };

  Object.entries(groups).forEach(([key, items]) => {
    if (!items.length) return;
    const group = document.createElement('div');
    group.className = 'recommendation-group';
    group.innerHTML = `<div class="rec-group-title">${labels[key]}</div>`;
    items.forEach(rec => {
      const card = document.createElement('div');
      card.className = `rec-card priority-${rec.priority}`;
      card.innerHTML = `
        <div class="rec-priority-dot priority-${rec.priority}"></div>
        <div class="rec-info">
          <div class="rec-code">${rec.code}</div>
          <div class="rec-name">${rec.name}</div>
          <div class="rec-reason">${rec.reason}</div>
        </div>
        <div class="rec-credits">${rec.credits} cr</div>`;
      group.appendChild(card);
    });
    listEl.appendChild(group);
  });
}

// ===== FULL MAP RENDERER =====
function renderFullMap() {
  const listEl  = document.getElementById('fullmap-list');
  const emptyEl = document.getElementById('fullmap-empty');
  if (!state.customTerms.length) {
    if (listEl)  listEl.innerHTML = '';
    if (emptyEl) emptyEl.style.display = 'block';
    return;
  }
  if (emptyEl) emptyEl.style.display = 'none';
  if (!listEl) return;
  listEl.innerHTML = '';

  if (!state.selectedMajor) return;
  const major = getActiveMajor();

  // Build a flat list of all major courses (excluding placeholders)
  const allMajorCourses = [];
  Object.values(major.categories).forEach(cat => {
    (cat.courses || []).forEach(c => {
      if (c.code !== 'GEN-ELEC' && !c.code.startsWith('ELEC')) allMajorCourses.push(c);
    });
  });

  // Running set of codes "available as completed" for prereq checking per term
  // Starts from passed courses; IP courses unlock after the current term (or immediately if plan starts after current term)
  const completedCodes = new Set(
    Object.values(state.takenCourses)
      .filter(c => c.grade !== 'F' && c.grade !== 'W' && c.grade !== 'IP')
      .map(c => normalizeCourseCode(c.code))
  );
  const inProgressCourses = Object.values(state.takenCourses).filter(c => c.grade === 'IP');
  const inProgressCodes = new Set(inProgressCourses.map(c => normalizeCourseCode(c.code)));
  const currentInfo = state.selectedCollege ? getCurrentTermInfo(state.selectedCollege) : null;
  const planStart = state.selectedCollege ? getPlanningStartTerm(state.selectedCollege) : null;
  const firstTerm = state.customTerms[0];
  const startsAfterCurrent = Boolean(
    currentInfo && (
      (firstTerm?.termKey && compareTermKeys(firstTerm.termKey, currentInfo.key) > 0) ||
      (!firstTerm?.termKey && planStart && compareTermKeys(planStart.key, currentInfo.key) > 0)
    )
  );
  if (startsAfterCurrent) {
    inProgressCodes.forEach(code => completedCodes.add(code));
  }

  // Codes already placed in some term (to avoid duplicate suggestions)
  const allPlannedCodes = getPlannedCourseCodes();

  state.customTerms.forEach((term, idx) => {
    const block = document.createElement('div');
    block.className = 'fullmap-term-block';

    const isCurrentTerm = Boolean(
      currentInfo && (
        (term.termKey && term.termKey === currentInfo.key) ||
        (!term.termKey && !startsAfterCurrent && idx === 0)
      )
    );
    const termIsAfterCurrent = Boolean(
      currentInfo && (
        (term.termKey && compareTermKeys(term.termKey, currentInfo.key) > 0) ||
        (!term.termKey && (startsAfterCurrent || idx > 0))
      )
    );
    if (termIsAfterCurrent) {
      inProgressCodes.forEach(code => completedCodes.add(code));
    }

    const plannedCodeSetInTerm = new Set((term.courses || []).map(c => normalizeCourseCode(c.code)));
    const ipInThisTerm = isCurrentTerm
      ? inProgressCourses.filter(c => !plannedCodeSetInTerm.has(normalizeCourseCode(c.code)))
      : [];

    const credCount = term.courses.reduce((s, c) => s + (c.credits || 0), 0)
      + ipInThisTerm.reduce((s, c) => s + (c.credits || 0), 0);
    const isEmpty = term.courses.length === 0 && ipInThisTerm.length === 0;

    // Header
    const header = document.createElement('div');
    header.className = 'fullmap-term-header';
    header.innerHTML = `
      <div class="fullmap-term-title">
        <span class="fullmap-term-name">${escHtml(term.name)}</span>
        ${isCurrentTerm ? '<span class="term-current-badge">Current</span>' : ''}
        ${isEmpty ? '<span class="fullmap-badge-empty">Empty</span>' : ''}
      </div>
      <span class="fullmap-term-credits">${credCount} cr</span>`;
    block.appendChild(header);

    const body = document.createElement('div');
    body.className = 'fullmap-term-body';

    if (!isEmpty) {
      ipInThisTerm.forEach(c => {
        const card = document.createElement('div');
        card.className = 'rec-card fullmap-planned-card';
        card.innerHTML = `
          <div class="rec-priority-dot priority-medium"></div>
          <div class="rec-info">
            <div class="rec-code">${escHtml(c.code)}</div>
            <div class="rec-name">${escHtml(c.name)}</div>
            <div class="rec-reason">⏳ In Progress this term (unlocks follow-on courses next term)</div>
          </div>
          <div class="rec-credits">${c.credits} cr</div>`;
        body.appendChild(card);
      });
      // Render planned courses as solid rec-cards
      term.courses.forEach(c => {
        const card = document.createElement('div');
        card.className = 'rec-card fullmap-planned-card';
        card.innerHTML = `
          <div class="rec-priority-dot priority-high"></div>
          <div class="rec-info">
            <div class="rec-code">${escHtml(c.code)}</div>
            <div class="rec-name">${escHtml(c.name)}</div>
            <div class="rec-reason">Planned for this term</div>
          </div>
          <div class="rec-credits">${c.credits} cr</div>`;
        body.appendChild(card);
      });
    } else {
      // Find courses whose prereqs are met by completedCodes so far
      // and that aren't already taken, IP, or placed in another term
      const suggestions = allMajorCourses.filter(c => {
        const nc = normalizeCourseCode(c.code);
        if (allPlannedCodes.has(nc)) return false;
        if (completedCodes.has(nc)) return false;
        if (inProgressCodes.has(nc)) return false;
        return (c.prereqs || []).every(pre => completedCodes.has(normalizeCourseCode(pre)));
      });

      if (suggestions.length === 0) {
        const msg = document.createElement('div');
        msg.className = 'fullmap-no-suggestions';
        msg.textContent = 'No courses available yet — prerequisites not met for remaining courses.';
        body.appendChild(msg);
      } else {
        const label = document.createElement('div');
        label.className = 'fullmap-suggest-label';
        label.textContent = '💡 Available to schedule in this term:';
        body.appendChild(label);
        suggestions.forEach(c => {
          const card = document.createElement('div');
          card.className = 'rec-card fullmap-suggest-card';
          card.innerHTML = `
            <div class="rec-priority-dot priority-low"></div>
            <div class="rec-info">
              <div class="rec-code">${escHtml(c.code)}</div>
              <div class="rec-name">${escHtml(c.name)}</div>
              <div class="rec-reason">Prerequisites met by this point in your plan</div>
            </div>
            <div class="rec-credits">${c.credits} cr</div>`;
          body.appendChild(card);
        });
      }
    }

    block.appendChild(body);
    listEl.appendChild(block);

    // After processing this term, mark its planned & IP courses as completed
    // so subsequent terms can use them as met prerequisites
    if (isCurrentTerm) {
      inProgressCodes.forEach(code => completedCodes.add(code));
    }
    term.courses.forEach(c => completedCodes.add(normalizeCourseCode(c.code)));
  });
}

function renderRoadmap(filter = 'all') {
  const emptyEl = document.getElementById('roadmap-empty');
  const contentEl = document.getElementById('roadmap-content');
  const listEl = document.getElementById('recommendations-list');
  if (!state.recommendations.length) { emptyEl.style.display = 'block'; contentEl.style.display = 'none'; return; }
  emptyEl.style.display = 'none'; contentEl.style.display = 'block'; listEl.innerHTML = '';
  let filtered = state.recommendations;
  if (filter === 'required') filtered = filtered.filter(r => r.type === 'required');
  if (filter === 'elective') filtered = filtered.filter(r => r.type === 'elective');
  if (filter === 'retake') filtered = filtered.filter(r => r.type === 'retake');
  if (!filtered.length) { listEl.innerHTML = '<div class="empty-state"><div class="empty-icon">🎉</div><p>No courses in this category!</p></div>'; return; }
  const groups = { retake: [], high: [], medium: [], low: [] };
  filtered.forEach(r => groups[r.priority].push(r));
  const labels = { retake: '🔄 Courses to Retake', high: '⭐ High Priority — Required Core', medium: '📘 Required — Gen Ed & Support', low: '🎯 Available Electives' };
  Object.entries(groups).forEach(([key, items]) => {
    if (!items.length) return;
    const group = document.createElement('div'); group.className = 'recommendation-group';
    group.innerHTML = `<div class="rec-group-title">${labels[key]}</div>`;
    items.forEach(rec => {
      const card = document.createElement('div'); card.className = `rec-card priority-${rec.priority}`;
      const tagsHtml = rec.tags.map(tag => {
        const cls = tag === 'required' ? 'tag-required' : tag === 'elective' ? 'tag-elective' : tag === 'retake' ? 'tag-retake' : 'tag-prereq';
        const lbl = tag === 'hard' ? '⚠ Challenging' : tag === 'medium' ? 'Medium Difficulty' : tag === 'planned' ? '📌 In My Plan' : tag;
        return `<span class="rec-tag ${cls}">${lbl}</span>`;
      }).join('');
      card.innerHTML = `
        <div class="rec-priority-dot priority-${rec.priority}"></div>
        <div class="rec-info">
          <div class="rec-code">${rec.code}</div>
          <div class="rec-name">${rec.name}</div>
          <div class="rec-reason">${rec.reason}</div>
          <div class="rec-meta">${tagsHtml}</div>
        </div>
        <div class="rec-credits">${rec.credits} cr</div>
      `;
      group.appendChild(card);
    });
    listEl.appendChild(group);
  });
}

function filterRoadmap(filter, btn) {
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderRoadmap(filter);
}

// ===== SEMESTER PLAN =====
function getTermLabel(n, isQuarter) {
  if (!state.selectedCollege) return `${isQuarter ? 'Quarter' : 'Semester'} ${n}`;
  const col = state.selectedCollege;
  const termsPerYear = isQuarter ? 3 : 2;
  const year = Math.ceil(n / termsPerYear);
  const termIndex = ((n - 1) % termsPerYear);
  const termName = col.terms[termIndex % col.terms.length];
  return `${termName} — Year ${year}`;
}

function getYearLabel(n, isQuarter) {
  const tpy = isQuarter ? 3 : 2;
  return `Year ${Math.ceil(n / tpy)}`;
}

function setSemView(view, btn) {
  state.semView = view;
  document.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('sem-suggested-view').style.display = view === 'suggested' ? 'block' : 'none';
  document.getElementById('sem-custom-view').style.display = view === 'custom' ? 'block' : 'none';
  const futureRecsEl = document.getElementById('sem-futurerecs-view');
  if (futureRecsEl) futureRecsEl.style.display = view === 'futurerecs' ? 'block' : 'none';
  if (view === 'custom') renderCustomPlan();
  if (view === 'futurerecs') renderFutureRecsTimeline();
}

function renderSemesterPlan() {
  const emptyEl = document.getElementById('sem-empty');
  const suggestedView = document.getElementById('sem-suggested-view');
  const customView = document.getElementById('sem-custom-view');
  const futureRecsView = document.getElementById('sem-futurerecs-view');
  const controls = document.getElementById('sem-controls');
  if (!state.selectedMajor || !state.selectedCollege) {
    emptyEl.style.display = 'block'; suggestedView.style.display = 'none';
    customView.style.display = 'none';
    if (futureRecsView) futureRecsView.style.display = 'none';
    controls.style.display = 'none'; return;
  }
  emptyEl.style.display = 'none'; controls.style.display = 'flex';
  syncPlanStartSelectors();
  const addSummerBtn = document.getElementById('add-summer-btn');
  if (addSummerBtn) {
    const hasSummer = getCalendarOrderedTerms(state.selectedCollege).some(t => isSummerTerm(t));
    addSummerBtn.style.display = hasSummer ? 'inline-flex' : 'none';
  }
  const isQ = state.selectedCollege.system === 'quarter';
  const termLabelWord = isQ ? 'quarters' : 'semesters';
  document.getElementById('custom-term-label').textContent = termLabelWord;
  const planStart = getPlanningStartTerm(state.selectedCollege);
  document.getElementById('sem-plan-subtitle').textContent =
    `Schedule for ${getActiveMajor()?.name} at ${state.selectedCollege.name} — planning from ${planStart ? planStart.label : 'current term'} onwards.`;
  suggestedView.style.display = 'none';
  customView.style.display = 'none';
  if (futureRecsView) futureRecsView.style.display = 'none';
  if (state.semView === 'suggested') {
    suggestedView.style.display = 'block';
    renderSuggestedTimeline(isQ);
  } else if (state.semView === 'custom') {
    customView.style.display = 'block';
    renderCustomPlan();
  } else if (state.semView === 'futurerecs') {
    if (futureRecsView) futureRecsView.style.display = 'block';
    renderFutureRecsTimeline();
  }
}

function togglePastSuggestedTerms() {
  state.showPastSuggestedTerms = !state.showPastSuggestedTerms;
  renderSuggestedTimeline(state.selectedCollege?.system === 'quarter');
}

function addSuggestedTermToMyPlan(termKey, termLabel, courseCodes) {
  if (!state.selectedCollege || !state.selectedMajor) return;
  const major = getActiveMajor();
  const taken = state.takenCourses;
  const resolved = getTermInfoByKey(state.selectedCollege, termKey);

  let term = state.customTerms.find(t => t.termKey === termKey);
  if (!term) {
    term = {
      id: _customTermCounter++,
      termKey: termKey || null,
      name: termLabel || resolved?.label || 'Planned Term',
      courses: [],
      status: resolved?.isCurrent ? 'current' : 'planned'
    };
    state.customTerms.push(term);
    state.customTerms.sort((a, b) => compareTermKeys(a.termKey, b.termKey));
  }

  (courseCodes || []).forEach(code => {
    if (term.courses.some(c => c.code === code)) return;
    const t = taken[code];
    if (t && isPassedCourse(t)) return;
    if (code.startsWith('ELEC') || code === 'GEN-ELEC') {
      term.courses.push({
        code,
        name: code === 'GEN-ELEC' ? 'Free Elective' : `Technical Elective ${code.replace('ELEC', '#')}`,
        credits: 3,
        grade: 'Planned'
      });
      return;
    }
    const course = findCourse(major, code);
    if (course) {
      term.courses.push({
        code: course.code,
        name: course.name,
        credits: course.credits,
        grade: 'Planned'
      });
    }
  });

  state.activeCustomTermId = term.id;
  state.semView = 'custom';
  document.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b.dataset.view === 'custom'));
  renderSemesterPlan();
  onCustomPlanChanged();
}

function renderSuggestedTimeline(isQ) {
  const plan = getActivePlan();
  const timeline = document.getElementById('sem-timeline');
  const toggleWrap = document.getElementById('sem-past-toggle-wrap');
  if (!plan || !timeline) return;
  const major = getActiveMajor();
  timeline.innerHTML = '';
  const taken = state.takenCourses;
  const currentInfo = getCurrentTermInfo(state.selectedCollege);
  const planStart = getPlanningStartTerm(state.selectedCollege);

  const anchorStartTerm = (state.selectedTermKey && getTermInfoByKey(state.selectedCollege, state.selectedTermKey))
    ? getTermInfoByKey(state.selectedCollege, state.selectedTermKey)
    : planStart;

  let mappedTerms = getFuturePlanningSequence(state.selectedCollege, anchorStartTerm, plan.terms.length, { includeSummer: false });
  let pastCount = mappedTerms.filter(m => planStart && compareTermKeys(m.key, planStart.key) < 0).length;

  // If every template term falls before planStart, re-anchor directly at planStart so the view is never blank
  if (pastCount === plan.terms.length && planStart) {
    mappedTerms = getFuturePlanningSequence(state.selectedCollege, planStart, plan.terms.length, { includeSummer: false });
    pastCount = 0;
  }

  if (toggleWrap) {
    if (pastCount > 0) {
      toggleWrap.style.display = 'block';
      toggleWrap.innerHTML = `<button class="btn-ghost sem-past-toggle-btn" onclick="togglePastSuggestedTerms()">${state.showPastSuggestedTerms ? 'Hide' : 'Show'} ${pastCount} earlier term${pastCount !== 1 ? 's' : ''} (before ${escHtml(planStart.label)})</button>`;
    } else {
      toggleWrap.style.display = 'none';
      toggleWrap.innerHTML = '';
    }
  }

  plan.terms.forEach((term, idx) => {
    const mapped = mappedTerms[idx];
    const isBeforePlanStart = Boolean(mapped && planStart && compareTermKeys(mapped.key, planStart.key) < 0);
    if (isBeforePlanStart && !state.showPastSuggestedTerms) return;

    const isCurrent = Boolean(mapped && currentInfo && mapped.key === currentInfo.key);
    const isPast = Boolean(mapped && currentInfo && compareTermKeys(mapped.key, currentInfo.key) < 0);
    const block = document.createElement('div');
    block.className = 'sem-term-block' + (isCurrent ? ' current-term' : '') + (isPast ? ' past-term' : '');
    const label = mapped ? mapped.label : getTermLabel(term.n, isQ);
    const yearLabel = getYearLabel(term.n, isQ);
    let termCredits = 0;
    const courseRows = term.courses.map(code => {
      const isElec = code.startsWith('ELEC');
      const isGenElec = code === 'GEN-ELEC';
      if (isElec || isGenElec) {
        termCredits += 3;
        return { code, name: isElec ? `Technical Elective ${code.replace('ELEC','#')}` : 'Free Elective', credits: 3, status: 'pending' };
      }
      const course = findCourse(major, code);
      if (!course) return null;
      termCredits += course.credits;
      const t = taken[course.code];
      let status = 'pending';
      if (t) {
        const pts = GRADE_POINTS[t.grade];
        if (t.grade === 'IP') status = 'inprogress';
        else if (pts !== null && pts !== undefined && pts < 2.0) status = 'retake';
        else if (t.grade !== 'W' && t.grade !== 'F') status = 'done';
      }
      return { ...course, status, grade: t?.grade };
    }).filter(Boolean);
    const completedCount = courseRows.filter(r => r.status === 'done' || r.status === 'inprogress').length;
    const isExpanded = state.expandedTerms.has(term.n) || isCurrent || (mapped && planStart && mapped.key === planStart.key);
    const safeTermKey = escHtml(mapped ? mapped.key : '');
    const safeLabel = escHtml(label);
    const codesArg = JSON.stringify(term.courses).replace(/"/g, '&quot;');

    block.innerHTML = `
      <div class="sem-term-header" onclick="toggleTerm(${term.n})">
        <div class="sem-term-label">
          ${safeLabel}
          <span class="term-year-badge">${yearLabel}</span>
          ${isCurrent ? '<span class="term-current-badge">Current</span>' : ''}
          ${isPast ? '<span class="term-current-badge term-completed-badge">Past Term</span>' : ''}
        </div>
        <div class="sem-term-meta">
          <span class="term-credit-count">${termCredits} credits</span>
          <span class="term-status-pct">${completedCount}/${courseRows.length} logged</span>
          <span class="sem-term-toggle">${isExpanded ? '▲' : '▼'}</span>
        </div>
      </div>
      <div class="sem-term-body ${isExpanded ? '' : 'collapsed'}" id="term-body-${term.n}">
        <div class="term-controls">
          <button class="btn-ghost term-action-btn" onclick="addSuggestedTermToMyPlan('${safeTermKey}', '${safeLabel.replace(/'/g, "\\'")}', ${codesArg})">+ Copy to My Plan</button>
          <button class="btn-ghost term-action-btn" onclick="toggleTerm(${term.n})">${isExpanded ? 'Hide' : 'Show'} term</button>
        </div>
        ${courseRows.map(c => {
          const pts = c.grade ? GRADE_POINTS[c.grade] : null;
          const gradeCls = pts === null ? '' : pts < 2.0 ? 'low' : pts < 3.0 ? 'mid' : '';
          const gradeHtml = c.grade && c.grade !== 'IP' ? `<span class="sem-course-grade ${gradeCls}">${escHtml(c.grade)}</span>` : c.grade === 'IP' ? '<span class="sem-course-grade mid">IP</span>' : '';
          return `
            <div class="sem-course-row status-${c.status}">
              <span class="sem-course-code">${escHtml(c.code)}</span>
              <span class="sem-course-name">${escHtml(c.name)}</span>
              <span class="sem-course-credits">${c.credits} cr</span>
              ${gradeHtml}
              <button class="btn-icon" onclick="editTermCourse(${term.n}, '${escHtml(c.code)}')" title="Log or edit grade">✎</button>
            </div>`;
        }).join('')}
      </div>
    `;
    timeline.appendChild(block);
    if (isExpanded) state.expandedTerms.add(term.n);
  });
}
// ===== FUTURE RECS TIMELINE (plan-aware) =====

function getFutureAlignedCustomTerms() {
  const planStart = state.selectedCollege ? getPlanningStartTerm(state.selectedCollege) : null;
  return state.customTerms.filter(t => {
    if (t.status === 'completed' || t.locked) return false;
    if (t.termKey && planStart && compareTermKeys(t.termKey, planStart.key) < 0) return false;
    return true;
  });
}

function buildMajorCoursePool(excludeCodes) {
  if (!state.selectedMajor) return [];
  const major = getActiveMajor();
  const prioritized = [];
  const catPriority = { core: 'high', general: 'medium', electives: 'low' };
  Object.entries(major.categories).forEach(([catKey, cat]) => {
    (cat.courses || []).forEach(c => {
      if (c.code === 'GEN-ELEC' || c.code.startsWith('ELEC')) return;
      if (excludeCodes.has(c.code)) return;
      prioritized.push({ ...c, priority: catPriority[catKey] || 'low', catKey });
    });
  });
  return prioritized;
}

function pickRecommendedForTerm(prioritized, completedBeforeTerm, scheduledCodes, maxCr, existingCredCount, electivesState) {
  const available = prioritized.filter(c => {
    if (scheduledCodes.has(c.code)) return false;
    if (c.catKey === 'electives' && electivesState && electivesState.remaining <= 0) return false;
    return (c.prereqs || []).every(pre => completedBeforeTerm.has(pre));
  });
  if (!available.length) return [];

  const order = { high: 0, medium: 1, low: 2 };
  available.sort((a, b) => order[a.priority] - order[b.priority]);

  let credCount = existingCredCount;
  const picked = [];
  for (const c of available) {
    if (c.catKey === 'electives' && electivesState && electivesState.remaining <= 0) continue;
    if (credCount + c.credits > maxCr) continue;
    picked.push({ ...c, source: 'recommended' });
    scheduledCodes.add(c.code);
    if (c.catKey === 'electives' && electivesState) electivesState.remaining--;
    credCount += c.credits;
  }
  return picked;
}

/**
 * generateFutureRecsTimeline — walks terms starting from Plan Starting Term (default: Current Term),
 * chaining prerequisites cleanly across terms, preserving In-Progress courses on Current Term,
 * honoring My Plan courses before auto-filling gaps, and capping electives at `required`.
 */
function generateFutureRecsTimeline(options = {}) {
  const ignoreCustomPlan = Boolean(options.ignoreCustomPlan);
  if (!state.selectedCollege || !state.selectedMajor) return { terms: [], plannedCount: 0 };
  const major = getActiveMajor();
  const maxCr = getCollegeMaxCredits(state.selectedCollege);
  const currentInfo = getCurrentTermInfo(state.selectedCollege);
  const planStart = getPlanningStartTerm(state.selectedCollege) || currentInfo;

  const passedCodes = new Set(
    Object.values(state.takenCourses)
      .filter(c => isPassedCourse(c))
      .map(c => c.code)
  );
  const inProgressCourses = Object.values(state.takenCourses).filter(c => c.grade === 'IP');
  const inProgressCodes = new Set(inProgressCourses.map(c => c.code));

  const alignedPlanTerms = ignoreCustomPlan ? [] : getFutureAlignedCustomTerms();
  const allPlannedCodes = new Set(
    alignedPlanTerms.flatMap(t => (t.courses || []).map(c => c.code))
  );
  const plannedCount = allPlannedCodes.size;

  const baseExclude = new Set([...passedCodes, ...inProgressCodes]);
  const prioritized = buildMajorCoursePool(baseExclude);

  const electiveCourses = major.categories.electives?.courses || [];
  const electiveCodeSet = new Set(electiveCourses.map(e => e.code));
  const electivesRequired = major.categories.electives?.required ?? electiveCourses.length;
  const electivesAccounted = new Set(
    [...passedCodes, ...inProgressCodes, ...allPlannedCodes].filter(code => electiveCodeSet.has(code))
  );
  const electivesState = { remaining: Math.max(0, electivesRequired - electivesAccounted.size) };

  // Build regular terms starting at planStart, and merge any user-added Summer plan terms in order
  const baseSequence = getFuturePlanningSequence(state.selectedCollege, planStart, 18, { includeSummer: false });
  const seqMap = new Map(baseSequence.map(item => [item.key, item]));
  alignedPlanTerms.forEach(pt => {
    if (pt.termKey && !seqMap.has(pt.termKey) && compareTermKeys(pt.termKey, planStart.key) >= 0) {
      const info = getTermInfoByKey(state.selectedCollege, pt.termKey);
      if (info) seqMap.set(info.key, info);
    }
  });
  const futureSequence = [...seqMap.values()].sort((a, b) => compareTermKeys(a.key, b.key));

  // Map aligned custom terms by termKey first; fallback to positional index for keyless custom terms
  const planByKey = new Map();
  const keylessPlanTerms = [];
  alignedPlanTerms.forEach(pt => {
    if (pt.termKey) planByKey.set(pt.termKey, pt);
    else keylessPlanTerms.push(pt);
  });

  const termResults = [];
  const completedBeforeTerm = new Set(passedCodes);
  const scheduledCodes = new Set([...passedCodes, ...inProgressCodes, ...allPlannedCodes]);
  const startsAfterCurrent = Boolean(currentInfo && compareTermKeys(planStart.key, currentInfo.key) > 0);
  const startsAtCurrent = Boolean(currentInfo && planStart.key === currentInfo.key);
  if (startsAfterCurrent) {
    inProgressCodes.forEach(code => completedBeforeTerm.add(code));
  }

  let keylessIdx = 0;
  for (let idx = 0; idx < futureSequence.length; idx++) {
    const termItem = futureSequence[idx];
    const planTerm = planByKey.get(termItem.key) || (!termItem.isSummer ? keylessPlanTerms[keylessIdx++] : null);

    const ipRows = (startsAtCurrent && idx === 0)
      ? inProgressCourses.map(c => ({
          code: c.code,
          name: c.name,
          credits: c.credits,
          priority: 'high',
          source: 'inprogress',
          prereqs: findCourse(major, c.code)?.prereqs || []
        }))
      : [];

    const ipCodesInTerm = new Set(ipRows.map(c => c.code));
    const plannedCourses = (planTerm?.courses || [])
      .filter(c => !ipCodesInTerm.has(c.code))
      .map(c => ({
        code: c.code,
        name: c.name,
        credits: c.credits,
        priority: 'high',
        source: 'plan',
        prereqs: findCourse(major, c.code)?.prereqs || []
      }));

    let credCount = ipRows.reduce((s, c) => s + c.credits, 0) +
      plannedCourses.reduce((s, c) => s + c.credits, 0);

    // Do NOT add current term's IP or planned courses to completedBeforeTerm until AFTER pickRecommendedForTerm!
    const recommended = pickRecommendedForTerm(
      prioritized,
      completedBeforeTerm,
      scheduledCodes,
      maxCr,
      credCount,
      electivesState
    );
    credCount += recommended.reduce((s, c) => s + c.credits, 0);

    const termCourses = [...ipRows, ...plannedCourses, ...recommended];
    const empty = termCourses.length === 0;

    termResults.push({
      termLabel: termItem.label,
      termKey: termItem.key,
      isCurrent: Boolean(currentInfo && termItem.key === currentInfo.key),
      planTermName: planTerm?.name && planTerm.name !== termItem.label ? planTerm.name : '',
      courses: termCourses,
      credCount,
      plannedInTerm: plannedCourses.length,
      inProgressInTerm: ipRows.length,
      recommendedInTerm: recommended.length,
      empty
    });

    // Advance completedBeforeTerm AFTER this term completes
    ipRows.forEach(c => completedBeforeTerm.add(c.code));
    plannedCourses.forEach(c => completedBeforeTerm.add(c.code));
    recommended.forEach(c => completedBeforeTerm.add(c.code));

    const remainingRequired = prioritized.filter(c => {
      if (scheduledCodes.has(c.code)) return false;
      if (c.catKey === 'electives' && electivesState.remaining <= 0) return false;
      return true;
    });
    const hasMorePlanTerms = futureSequence.slice(idx + 1).some(fi => planByKey.has(fi.key)) || keylessIdx < keylessPlanTerms.length;
    if (remainingRequired.length === 0 && !hasMorePlanTerms) break;
    if (empty && remainingRequired.length > 0 && !hasMorePlanTerms) {
      const canScheduleLater = remainingRequired.some(c =>
        (c.prereqs || []).every(pre => completedBeforeTerm.has(pre))
      );
      if (!canScheduleLater) break;
    }
  }

  return { terms: termResults, plannedCount };
}

function renderFutureRecsTimelineView(targets = {}) {
  const timelineId  = targets.timelineId || 'futurerecs-timeline';
  const summaryId   = targets.summaryId || 'futurerecs-summary-strip';
  const emptyId     = targets.emptyId || 'futurerecs-empty';
  const bannerId    = targets.bannerId || null;
  const blockPrefix = targets.blockPrefix || 'frt';

  const timelineEl = document.getElementById(timelineId);
  const emptyEl    = emptyId ? document.getElementById(emptyId) : null;
  const summaryEl  = summaryId ? document.getElementById(summaryId) : null;
  const bannerEl   = bannerId ? document.getElementById(bannerId) : null;

  if (!state.selectedCollege || !state.selectedMajor) {
    if (timelineEl) timelineEl.innerHTML = '';
    if (emptyEl) emptyEl.style.display = 'block';
    if (summaryEl) summaryEl.style.display = 'none';
    if (bannerEl) bannerEl.innerHTML = '';
    return;
  }
  if (emptyEl) emptyEl.style.display = 'none';

  const { terms: data, plannedCount } = generateFutureRecsTimeline();

  if (bannerEl) {
    if (plannedCount > 0) {
      bannerEl.innerHTML = `<div class="plan-summary-banner">📅 <strong>${plannedCount} course${plannedCount !== 1 ? 's' : ''}</strong> from your <strong>My Plan</strong> are locked into this schedule. Remaining credits are filled with recommendations.</div>`;
    } else {
      bannerEl.innerHTML = `<div class="plan-summary-banner plan-summary-neutral">No courses in <strong>My Plan</strong> yet — showing a fully auto-generated schedule. Add courses in <strong>Semester Plan → My Plan</strong> to personalize.</div>`;
    }
  }

  if (!data.length) {
    if (timelineEl) timelineEl.innerHTML = '<div class="futurerecs-all-done"><span class="empty-icon">🎉</span><p>All required courses are already taken or planned — you\'re on track for graduation!</p></div>';
    if (summaryEl) summaryEl.style.display = 'none';
    return;
  }

  const totalTerms   = data.filter(t => !t.empty).length;
  const totalCourses = data.reduce((s, t) => s + t.courses.length, 0);
  const totalCredits = data.reduce((s, t) => s + t.credCount, 0);
  const totalPlanned = data.reduce((s, t) => s + t.plannedInTerm, 0);
  const lastTermLabel = data[data.length - 1]?.termLabel || '';
  if (summaryEl) {
    summaryEl.style.display = 'flex';
    summaryEl.innerHTML = `
      <div class="futurerecs-stat"><span class="futurerecs-stat-val">${totalTerms}</span><span class="futurerecs-stat-lbl">Terms projected</span></div>
      <div class="futurerecs-stat"><span class="futurerecs-stat-val">${totalPlanned}</span><span class="futurerecs-stat-lbl">From your plan</span></div>
      <div class="futurerecs-stat"><span class="futurerecs-stat-val">${totalCourses}</span><span class="futurerecs-stat-lbl">Total courses</span></div>
      <div class="futurerecs-stat"><span class="futurerecs-stat-val">${totalCredits}</span><span class="futurerecs-stat-lbl">Credits scheduled</span></div>
      <div class="futurerecs-stat"><span class="futurerecs-stat-val est">${escHtml(lastTermLabel)}</span><span class="futurerecs-stat-lbl">Est. final term</span></div>
    `;
  }

  if (!timelineEl) return;
  timelineEl.innerHTML = '';

  const priorityMeta = {
    high:   { label: 'Core Required',   dotClass: 'priority-high',   icon: '⭐' },
    medium: { label: 'Gen Ed Required', dotClass: 'priority-medium', icon: '📘' },
    low:    { label: 'Elective',        dotClass: 'priority-low',    icon: '🎯' }
  };

  data.forEach((term, idx) => {
    const block = document.createElement('div');
    block.className = 'futurerec-term-block' + (term.empty ? ' futurerec-empty-term' : '');
    const isFirst = idx === 0;
    const bodyId = `${blockPrefix}-${idx}`;

    block.innerHTML = `
      <div class="futurerec-term-header">
        <div class="futurerec-term-left">
          <div class="futurerec-term-label">${escHtml(term.termLabel)}</div>
          ${term.planTermName ? `<span class="futurerec-plan-name">${escHtml(term.planTermName)}</span>` : ''}
          ${isFirst ? `<span class="futurerec-badge-next">${term.isCurrent ? 'Current Term' : 'Plan Start'}</span>` : ''}
          ${term.empty ? '<span class="futurerec-badge-empty">No courses available yet</span>' : ''}
        </div>
        <div class="futurerec-term-right">
          ${!term.empty ? `<span class="futurerec-credits">${term.credCount} cr</span><span class="futurerec-course-count">${term.courses.length} course${term.courses.length !== 1 ? 's' : ''}</span>` : ''}
          <button class="futurerec-toggle" onclick="toggleFutureRecsTerm('${bodyId}')" aria-expanded="${isFirst ? 'true' : 'false'}">${isFirst ? '▲' : '▼'}</button>
        </div>
      </div>
      <div class="futurerec-term-body ${isFirst ? '' : 'collapsed'}" id="${bodyId}">
        ${term.empty
          ? '<div class="futurerec-waiting">⏳ Waiting for prerequisites to become available from earlier terms.</div>'
          : term.courses.map(c => {
              const isPlanned = c.source === 'plan';
              const isInProgress = c.source === 'inprogress';
              const meta = isInProgress
                ? { label: 'In Progress', dotClass: 'priority-medium', icon: '⏳' }
                : isPlanned
                  ? { label: 'In Your Plan', dotClass: 'priority-high', icon: '📌' }
                  : (priorityMeta[c.priority] || priorityMeta.low);
              const tagClass = isInProgress
                ? 'priority-tag-inprogress'
                : isPlanned
                  ? 'priority-tag-plan'
                  : `priority-tag-${c.priority}`;
              return `
                <div class="futurerec-course-row${isPlanned ? ' futurerec-planned-row' : ''}">
                  <div class="rec-priority-dot ${meta.dotClass}"></div>
                  <div class="futurerec-course-info">
                    <div class="futurerec-course-code">${escHtml(c.code)}</div>
                    <div class="futurerec-course-name">${escHtml(c.name)}</div>
                    ${c.prereqs && c.prereqs.length ? `<div class="futurerec-prereqs">Prereqs: ${c.prereqs.map(p => escHtml(p)).join(', ')}</div>` : ''}
                  </div>
                  <div class="futurerec-course-meta">
                    <span class="futurerec-priority-tag ${tagClass}">${meta.icon} ${meta.label}</span>
                    <span class="futurerec-credits-badge">${c.credits} cr</span>
                  </div>
                </div>`;
            }).join('')
        }
      </div>
    `;
    timelineEl.appendChild(block);
  });
}

function renderFutureRecsTimeline() {
  renderFutureRecsTimelineView({ bannerId: 'futurerecs-plan-banner' });
}

function renderTermScheduleRoadmap() {
  renderFutureRecsTimelineView({
    timelineId: 'roadmap-termschedule-timeline',
    summaryId: 'roadmap-termschedule-summary',
    emptyId: null,
    bannerId: 'roadmap-termschedule-plan-banner',
    blockPrefix: 'rts'
  });
}

function toggleFutureRecsTerm(id) {
  const body = document.getElementById(id);
  if (!body) return;
  const btn = body.previousElementSibling?.querySelector('.futurerec-toggle');
  if (body.classList.contains('collapsed')) {
    body.classList.remove('collapsed');
    if (btn) { btn.textContent = '▲'; btn.setAttribute('aria-expanded', 'true'); }
  } else {
    body.classList.add('collapsed');
    if (btn) { btn.textContent = '▼'; btn.setAttribute('aria-expanded', 'false'); }
  }
}

/** Render the recommendation cards into the new section */
function renderRecommendations(list) {
  const container = document.getElementById("recommendations");
  if (!container) return;

  if (!list || list.length === 0) {
    container.innerHTML = `<p class="no-recs">No recommendations available for the selected term.</p>`;
    return;
  }

  container.innerHTML = list
    .map(rec => `
      <div class="rec-card glass-card">
        <h3>${rec.courseCode}: ${rec.courseName}</h3>
        <p class="rec-term">${rec.termLabel}</p>
        <p class="rec-reason">${rec.reason}</p>
      </div>
    `)
    .join("");
}

function setActiveTerm(termId) {
  const term = state.customTerms.find(t => t.id === termId);
  if (term) termDrafts.set('activeTerm', termId);
}

function editTermCourse(termId, code) {
  if (!state.selectedMajor) return;
  const major = getActiveMajor();
  const course = findCourse(major, code);
  const existing = state.takenCourses[code];
  const promptLabel = existing ? `Update grade for ${code} (A, B+, C, F, W, IP):` : `Log grade for ${code} (A, B+, C, F, W, IP):`;
  const newGrade = prompt(promptLabel, existing?.grade || 'A');
  if (!newGrade) return;
  const normalized = newGrade.trim().toUpperCase();
  const activeLogTerm = state.selectedCollege
    ? (getTermInfoByKey(state.selectedCollege, state.loggingTermKey) || getCurrentTermInfo(state.selectedCollege))
    : null;
  state.takenCourses[code] = {
    code,
    name: existing?.name || course?.name || code,
    credits: existing?.credits || course?.credits || 3,
    grade: normalized,
    termKey: existing?.termKey || activeLogTerm?.key || '',
    termLabel: existing?.termLabel || activeLogTerm?.label || '',
    prereqs: existing?.prereqs || course?.prereqs || []
  };
  populateCourseSelect();
  updateTakenList();
  renderRequirements(state.currentReqTab);
  renderSuggestedTimeline(state.selectedCollege?.system === 'quarter');
  onCustomPlanChanged();
}

function toggleTerm(n) {
  const body = document.getElementById('term-body-' + n);
  const toggle = body?.previousElementSibling?.querySelector('.sem-term-toggle');
  if (!body) return;
  if (body.classList.contains('collapsed')) {
    body.classList.remove('collapsed');
    state.expandedTerms.add(n);
    if (toggle) toggle.textContent = '▲';
  } else {
    body.classList.add('collapsed');
    state.expandedTerms.delete(n);
    if (toggle) toggle.textContent = '▼';
  }
}

// ===== CUSTOM PLAN =====
let _customTermCounter = 0;

function initCustomTerms() {
  if (!state.selectedCollege || !state.selectedMajor) return;
  const planStart = getPlanningStartTerm(state.selectedCollege);
  _customTermCounter = 0;
  if (planStart) {
    state.customTerms = [{
      id: _customTermCounter++,
      termKey: planStart.key,
      name: planStart.label,
      courses: [],
      status: planStart.isCurrent ? 'current' : 'planned'
    }];
    state.activeCustomTermId = state.customTerms[0].id;
  } else {
    state.customTerms = [];
    state.activeCustomTermId = null;
  }
  renderSemesterPlan();
}

function selectCustomTargetTerm(termIdVal) {
  const id = Number(termIdVal);
  if (!state.customTerms.some(t => t.id === id)) return;
  state.activeCustomTermId = id;
  renderCustomPlan();
}

function addCustomTerm({ summer = false } = {}) {
  if (!state.selectedCollege) {
    showUserAlert('Select a college in Course Planner first before adding terms.', 'warning');
    return;
  }
  const col = state.selectedCollege;
  let nextTerm = null;

  if (state.customTerms.length === 0) {
    const planStart = getPlanningStartTerm(col);
    nextTerm = summer && planStart && !planStart.isSummer
      ? getNextSummerTerm(col, planStart.key)
      : planStart;
  } else {
    const withKeys = state.customTerms.filter(t => t.termKey);
    const lastKey = withKeys.length
      ? withKeys.sort((a, b) => compareTermKeys(a.termKey, b.termKey))[withKeys.length - 1].termKey
      : getPlanningStartTerm(col)?.key;
    nextTerm = summer
      ? getNextSummerTerm(col, lastKey)
      : getNextChronologicalTerm(col, lastKey, { includeSummer: false });
  }

  if (!nextTerm) return;
  const existing = state.customTerms.find(t => t.termKey === nextTerm.key);
  if (existing) {
    showUserAlert(`${existing.name} is already in your plan — selected it for you.`, 'info');
    state.activeCustomTermId = existing.id;
    renderCustomPlan();
    return;
  }

  const newTerm = {
    id: _customTermCounter++,
    termKey: nextTerm.key,
    name: nextTerm.label,
    courses: [],
    status: nextTerm.isCurrent ? 'current' : 'planned'
  };
  state.customTerms.push(newTerm);
  state.customTerms.sort((a, b) => compareTermKeys(a.termKey, b.termKey));
  state.activeCustomTermId = newTerm.id;
  renderCustomPlan();
  onCustomPlanChanged();
}

function autoFillCustomPlanFromStartTerm() {
  if (!state.selectedCollege || !state.selectedMajor) {
    showUserAlert('Select a college and major in Course Planner first to auto-fill your plan.', 'warning');
    return;
  }
  const { terms } = generateFutureRecsTimeline({ ignoreCustomPlan: true });
  const filled = terms.filter(t => t.courses.length > 0);
  if (!filled.length) {
    showUserAlert('All major requirements are already completed or scheduled — nothing left to auto-fill.', 'info');
    return;
  }

  _customTermCounter = 0;
  state.customTerms = filled.map(t => ({
    id: _customTermCounter++,
    termKey: t.termKey,
    name: t.termLabel,
    courses: t.courses
      .filter(c => c.source !== 'inprogress')
      .map(c => ({
        code: c.code,
        name: c.name,
        credits: c.credits,
        grade: 'Planned'
      })),
    status: t.isCurrent ? 'current' : 'planned'
  })).filter((t, idx) => idx === 0 || t.courses.length > 0);

  state.activeCustomTermId = state.customTerms[0]?.id ?? null;
  renderCustomPlan();
  onCustomPlanChanged();
}

function removeCustomTerm(id) {
  state.customTerms = state.customTerms.filter(t => t.id !== id);
  if (state.activeCustomTermId === id) {
    state.activeCustomTermId = state.customTerms[0]?.id ?? null;
  }
  renderCustomPlan();
  onCustomPlanChanged();
}

function addCourseToTerm(termId, code) {
  const term = state.customTerms.find(t => t.id === termId);
  if (!term) return;
  const major = getActiveMajor();
  const course = findCourse(major, code);
  if (!course) return;
  if (term.courses.some(c => c.code === code)) {
    showUserAlert(`${code} is already added to ${term.name}.`, 'info');
    return;
  }
  term.courses.push({ code: course.code, name: course.name, credits: course.credits, grade: 'Planned' });
  termDrafts.set(termId, term.courses);
  renderCustomPlan();
  onCustomPlanChanged();
}

function removeCourseFromTerm(termId, code) {
  const term = state.customTerms.find(t => t.id === termId);
  if (!term) return;
  term.courses = term.courses.filter(c => c.code !== code);
  renderCustomPlan();
  onCustomPlanChanged();
}

function updateTermName(id, val) {
  const term = state.customTerms.find(t => t.id === id);
  if (term) term.name = val;
}

const termStatusMessages = new Map();

function checkTermCourseStatus(termId) {
  const input = document.getElementById(`term-custom-input-${termId}`);
  const statusEl = document.getElementById(`term-status-${termId}`);
  if (!input || !statusEl) return;

  const rawCode = input.value.trim().toUpperCase();
  if (!rawCode) {
    statusEl.style.display = 'none';
    statusEl.innerHTML = '';
    return;
  }

  const collegeName = state.selectedCollege ? state.selectedCollege.name : 'University';
  const majorObj = getActiveMajor();
  const found = findCourse(majorObj, rawCode);

  let msg = '';
  let isGood = false;

  if (found) {
    isGood = true;
    msg = `✅ <strong>Recognized in Local Catalog:</strong> ${rawCode} — ${escHtml(found.name)} (${found.credits} cr)`;
  } else {
    const cfg = getChatAiConfig();
    if (cfg) {
      msg = `ℹ️ <em>${rawCode}</em> is not in local preset catalog. Clicking '+ Add to Term' will check ${escHtml(getProviderLabel(cfg.provider))} for catalog details at ${collegeName}.`;
    } else {
      msg = `⚠️ <em>${rawCode}</em> is not in local preset catalog (will add as custom 4-unit course). Save an API key in AI Advisor for live catalog verification.`;
    }
  }

  statusEl.style.display = 'block';
  statusEl.style.color = isGood ? 'var(--green, #34d399)' : '#fbbf24';
  statusEl.innerHTML = msg;
}

function renderCustomPlan() {
  const container = document.getElementById('custom-terms-list');
  if (!container) return;
  container.innerHTML = '';
  const scheduledCodes = new Set(state.customTerms.flatMap(t => t.courses.map(c => c.code)));
  if (state.customTerms.length > 0 && !state.customTerms.some(t => t.id === state.activeCustomTermId)) {
    state.activeCustomTermId = state.customTerms[0].id;
  }

  state.customTerms.forEach(term => {
    const termEl = document.createElement('div');
    const isTarget = term.id === state.activeCustomTermId;
    termEl.className = 'custom-term' + (isTarget ? ' active-target-term' : '');
    const credCount = term.courses.reduce((s, c) => s + c.credits, 0);
    const statusClass = term.locked ? 'locked-term' : term.status === 'current' ? 'current-term-card' : '';
    const savedMsg = termStatusMessages.get(term.id) || '';

    termEl.innerHTML = `
      <div class="custom-term-header ${statusClass}" onclick="if(event.target.tagName!=='INPUT'&&event.target.tagName!=='BUTTON') selectCustomTargetTerm(${term.id})" style="cursor:pointer;">
        <div class="custom-term-title-wrap">
          <input type="text" class="custom-term-name-input" value="${escHtml(term.name)}"
            oninput="updateTermName(${term.id}, this.value)" placeholder="Term name…" />
          <span class="custom-term-state">${term.status === 'completed' ? 'Completed' : term.status === 'current' ? 'Current' : 'Planned'}</span>
          ${isTarget ? '<span class="term-current-badge">Target</span>' : ''}
        </div>
        <span class="custom-term-credits-badge">${credCount} credits</span>
        <button class="btn-icon" onclick="removeCustomTerm(${term.id})" title="Remove term">✕</button>
      </div>
      <div class="custom-term-courses" id="custom-courses-${term.id}">
        ${term.courses.length === 0
          ? '<div class="custom-term-empty">No courses in this term yet. Click a course below or enter a code below.</div>'
          : term.courses.map(c => {
              const displayGrade = c.grade || 'Planned';
              const isPlanned = displayGrade === 'Planned';
              return `
              <div class="custom-course-chip">
                <span class="custom-chip-code">${escHtml(c.code)}</span>
                <span class="custom-chip-name">${c.name !== c.code ? escHtml(c.name) : ''}</span>
                <span class="custom-chip-credits">${c.credits} cr</span>
                <span class="custom-chip-grade${isPlanned ? ' planned' : ''}" style="font-size:11px;padding:1px 5px;border-radius:4px;${isPlanned ? '' : 'background:rgba(99,102,241,0.15);color:var(--primary);'}font-weight:600;">${escHtml(displayGrade)}</span>
                <button class="custom-chip-remove" onclick="removeCourseFromTerm(${term.id},'${escHtml(c.code)}')">✕</button>
              </div>`;
            }).join('')}
      </div>
      <div style="padding: 10px 14px; background: rgba(255,255,255,0.02); border-top: 1px dashed var(--border); display: flex; flex-direction: column; gap: 6px;">
        <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
          <input type="text" id="term-custom-input-${term.id}" placeholder="Course code (e.g. SPRK 001)…" 
            style="width: 160px; padding: 6px 12px; font-size: 13px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--surface-3); color: var(--text-primary);" 
            oninput="checkTermCourseStatus(${term.id})"
            onkeydown="if(event.key==='Enter') addCustomCourseToTerm(${term.id})" />
          <input type="text" id="term-custom-name-${term.id}" placeholder="Title (optional)" 
            style="width: 150px; padding: 6px 12px; font-size: 13px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--surface-3); color: var(--text-primary);" 
            onkeydown="if(event.key==='Enter') addCustomCourseToTerm(${term.id})" />
          <select id="term-custom-grade-${term.id}" style="padding: 6px 4px; font-size: 12px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--surface-3); color: var(--text-primary);">
            <option value="Planned" selected>Planned</option>
            <option value="IP">IP</option>
            <option value="A+">A+</option>
            <option value="A">A</option>
            <option value="A-">A-</option>
            <option value="B+">B+</option>
            <option value="B">B</option>
            <option value="B-">B-</option>
            <option value="C+">C+</option>
            <option value="C">C</option>
            <option value="C-">C-</option>
            <option value="D">D</option>
            <option value="F">F</option>
            <option value="W">W</option>
          </select>
          <button class="btn-ghost" style="padding: 6px 12px; font-size: 12px; white-space: nowrap;" onclick="addCustomCourseToTerm(${term.id})">+ Add to Term</button>
        </div>
        <div id="term-status-${term.id}" style="font-size: 11px; line-height: 1.4; display: ${savedMsg ? 'block' : 'none'};">${savedMsg}</div>
      </div>
    `;
    container.appendChild(termEl);
  });
  renderCoursePool(scheduledCodes);
}

async function addCustomCourseToTerm(termId) {
  const input = document.getElementById(`term-custom-input-${termId}`);
  const nameInput = document.getElementById(`term-custom-name-${termId}`);
  const gradeEl = document.getElementById(`term-custom-grade-${termId}`);
  const statusEl = document.getElementById(`term-status-${termId}`);
  if (!input) return;
  const rawCode = input.value.trim().toUpperCase();
  if (!rawCode) {
    showUserAlert('Enter a course code before adding it to this term.', 'warning');
    input.focus();
    return;
  }

  const term = state.customTerms.find(t => t.id === termId);
  if (!term) return;

  if (term.courses.some(c => c.code === rawCode)) {
    showUserAlert(`${rawCode} is already in ${term.name}.`, 'info');
    input.value = '';
    return;
  }

  const userTitle = (nameInput?.value || '').trim();
  const userGrade = gradeEl ? gradeEl.value : 'A';

  const collegeName = state.selectedCollege ? state.selectedCollege.name : 'University';
  const majorObj = getActiveMajor();
  const majorName = majorObj ? majorObj.name : '';

  // 1. Check local catalog first
  const found = findCourse(majorObj, rawCode);

  let finalName = rawCode;
  let finalCredits = 4;
  let statusMessage = '';

  if (found) {
    // Recognized in local catalog!
    finalName = userTitle || found.name;
    finalCredits = found.credits || 4;
    statusMessage = `✅ <strong>Recognized in Local Catalog:</strong> ${rawCode} — ${escHtml(finalName)} (${finalCredits} cr)`;
  } else {
    // Not found in local preset catalog — check if AI API is available
    const cfg = getChatAiConfig();
    if (cfg) {
      const providerLabel = getProviderLabel(cfg.provider);
      if (statusEl) {
        statusEl.style.display = 'block';
        statusEl.style.color = '#fbbf24';
        statusEl.innerHTML = `⏳ <em>${rawCode}</em> not in local catalog list. Checking ${escHtml(providerLabel)} for catalog details at ${collegeName}…`;
      }
      try {
        const aiResult = await lookupCourseWithAI(rawCode, collegeName, majorName);
        if (aiResult && aiResult.name && aiResult.name !== 'Course Info Unavailable') {
          finalName = userTitle || aiResult.name;
          finalCredits = aiResult.credits || 4;
          statusMessage = `✨ <strong>AI Verified Catalog Course:</strong> ${rawCode} — ${escHtml(finalName)} (${finalCredits} cr)`;
        } else {
          finalName = userTitle || rawCode;
          statusMessage = `❌ <strong>AI Catalog Lookup:</strong> <em>${rawCode}</em> was not recognized in ${escHtml(collegeName)}'s official course catalog. <em>(Added as custom ${finalCredits}-unit elective)</em>`;
        }
      } catch (err) {
        finalName = userTitle || rawCode;
        statusMessage = `⚠️ <strong>AI Connection Error:</strong> Could not verify <em>${rawCode}</em> via ${escHtml(providerLabel)} (${escHtml(err?.message || 'Offline or quota limit')}). Added as custom ${finalCredits}-unit course.`;
      }
    } else {
      // No API key configured
      finalName = userTitle || rawCode;
      statusMessage = `ℹ️ <strong>Not in preset catalog:</strong> Added <em>${rawCode}</em> as custom ${finalCredits}-unit course. <em>(Save an API key in AI Advisor tab for live AI catalog verification)</em>`;
    }
  }

  const courseObj = {
    code: rawCode,
    name: finalName,
    credits: finalCredits,
    grade: userGrade
  };

  term.courses.push(courseObj);
  termDrafts.set(termId, term.courses);
  termStatusMessages.set(termId, statusMessage);

  input.value = '';
  if (nameInput) nameInput.value = '';
  renderCustomPlan();
  onCustomPlanChanged();
}

function renderCoursePool(scheduledCodes) {
  if (!state.selectedMajor) return;
  const major = getActiveMajor();
  const taken = state.takenCourses;
  const pool = document.getElementById('course-pool');
  const targetSel = document.getElementById('pool-target-term');
  if (!pool) return;
  pool.innerHTML = '';

  // Populate target term selector
  if (targetSel) {
    targetSel.innerHTML = '';
    if (!state.customTerms.length) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = 'New starter term';
      targetSel.appendChild(opt);
    } else {
      state.customTerms.forEach(t => {
        const opt = document.createElement('option');
        opt.value = String(t.id);
        opt.textContent = t.name;
        targetSel.appendChild(opt);
      });
      targetSel.value = String(state.activeCustomTermId ?? state.customTerms[0].id);
    }
  }

  const targetIdx = state.customTerms.findIndex(t => t.id === state.activeCustomTermId);
  const resolvedTargetIdx = targetIdx >= 0 ? targetIdx : (state.customTerms.length > 0 ? 0 : 0);
  const currentInfo = state.selectedCollege ? getCurrentTermInfo(state.selectedCollege) : null;
  const planStart = state.selectedCollege ? getPlanningStartTerm(state.selectedCollege) : null;
  const targetTerm = state.customTerms[resolvedTargetIdx] || null;
  const targetIsAfterCurrent = Boolean(
    currentInfo && (
      (targetTerm?.termKey && compareTermKeys(targetTerm.termKey, currentInfo.key) > 0) ||
      (!targetTerm?.termKey && planStart && compareTermKeys(planStart.key, currentInfo.key) > 0) ||
      resolvedTargetIdx > 0
    )
  );

  // Build prereq satisfaction set from passed courses + (IP if target term is after current) + earlier planned terms
  const ipCodeSet = getInProgressCourseCodes();
  const prereqSatisfied = new Set(
    Object.values(taken)
      .filter(c => isPassedCourse(c) || (targetIsAfterCurrent && c.grade === 'IP'))
      .map(c => normalizeCourseCode(c.code))
  );
  for (let i = 0; i < resolvedTargetIdx; i++) {
    (state.customTerms[i]?.courses || []).forEach(c => prereqSatisfied.add(normalizeCourseCode(c.code)));
  }

  const allCourses = [];
  Object.values(major.categories).forEach(cat => {
    cat.courses.forEach(c => {
      if (c.code === 'GEN-ELEC') return;
      const t = findTakenEntry(c.code);
      if (t && t.grade !== 'F' && t.grade !== 'W') return;
      allCourses.push(c);
    });
  });
  const scheduledNorm = new Set([...scheduledCodes].map(c => normalizeCourseCode(c)));
  const available = allCourses.filter(c => !scheduledNorm.has(normalizeCourseCode(c.code)));
  document.getElementById('pool-count').textContent = available.length;
  if (!available.length) {
    pool.innerHTML = '<p style="color:var(--text-muted);font-size:13px;grid-column:1/-1">All available courses have been scheduled! 🎉</p>';
    return;
  }
  const hasTerms = state.customTerms.length > 0;
  available.forEach(c => {
    const prereqs = c.prereqs || [];
    const missingNow = prereqs.filter(pre => !prereqSatisfied.has(normalizeCourseCode(pre)));
    const locked = missingNow.length > 0;
    const ipMissingOnly = locked && !targetIsAfterCurrent && missingNow.every(pre => ipCodeSet.has(normalizeCourseCode(pre)));
    const card = document.createElement('div');
    card.className = 'pool-course-card' + (locked ? ' locked' : '');
    card.title = ipMissingOnly
      ? `Unlocks next term after In-Progress: ${missingNow.join(', ')} — add/select a future term to plan it`
      : locked
        ? `Prereqs needed: ${missingNow.join(', ')}`
        : `Add to ${targetTerm ? targetTerm.name : 'next term'}`;
    if (!locked && hasTerms) {
      card.onclick = () => addCourseToCustomTermPicker(c.code);
    }
    card.innerHTML = `
      <div>
        <div class="pool-course-code">${escHtml(c.code)}</div>
        <div class="pool-course-name">${escHtml(c.name)}</div>
      </div>
      <span class="pool-course-credits">${c.credits} cr</span>
      ${locked ? '<span class="pool-course-lock">🔒</span>' : '<span style="color:var(--primary);font-size:12px">+</span>'}
    `;
    pool.appendChild(card);
  });
}

function addCourseToCustomTermPicker(code) {
  if (!state.customTerms.length) { addCustomTerm(); }
  const targetTerm = state.customTerms.find(t => t.id === state.activeCustomTermId)
    || state.customTerms[state.customTerms.length - 1];
  if (targetTerm) addCourseToTerm(targetTerm.id, code);
}

// ===== CHATBOT =====
const chatMessages = document.getElementById('chat-messages');
const chatInput = document.getElementById('chat-input');
const advisorStatus = document.getElementById('advisor-status');
const chatAiStatusText = document.getElementById('chat-ai-status-text');
const AI_CHAT_TIMEOUT_MS = 30000;
const AI_TEMPERATURE = 0.2;
const AI_MAX_OUTPUT_TOKENS = 1200;
// Model priority list — tried in order, falls back on 404 (not found), 429 (rate limit/quota),
// 503 (unavailable/high demand), or request timeout.
// Ordered by observed reliability and latency from live tests with free-tier/recent models.
const GEMINI_MODEL_FALLBACKS = [
  'gemini-3.5-flash-lite', // Fast, reliable (200 OK in ~0.6s, minimal/no thinking overhead)
  'gemini-3.6-flash',      // Reliable for summaries & chat (200 OK, uses thinking tokens)
  'gemini-3.8-flash',      // Works for summaries & chat, occasionally slow/times out
  'gemini-4-hydrogen',     // Newest model; fast when available, but can return 503 or time out
  'gemini-3.7-flash',      // Prone to timeouts in live testing — kept as late fallback
  'gemini-2.5-flash'       // Legacy fallback if newer models are unavailable
];
let lastWorkingGeminiModel = '';

function extractGeminiCandidateText(data) {
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const nonThought = parts.filter(p => !p?.thought && typeof p?.text === 'string');
  const chosen = nonThought.length ? nonThought : parts.filter(p => typeof p?.text === 'string');
  return chosen.map(p => p.text).join('\n').trim();
}

function parseJsonFromAiText(raw) {
  const stripped = String(raw || '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/i, '')
    .trim();
  if (!stripped) {
    throw new SyntaxError('Empty response text (expected JSON)');
  }
  try {
    return JSON.parse(stripped);
  } catch (firstErr) {
    const start = stripped.indexOf('{');
    const end = stripped.lastIndexOf('}');
    if (start !== -1 && end > start) {
      const sliced = stripped.slice(start, end + 1);
      try {
        return JSON.parse(sliced);
      } catch (sliceErr) {
        throw new SyntaxError(`${sliceErr.message} — preview: ${sliced.slice(0, 160)}`);
      }
    }
    throw new SyntaxError(`${firstErr.message} — preview: ${stripped.slice(0, 160)}`);
  }
}

function normalizeCourseCode(code) {
  return String(code || '').trim().toUpperCase().replace(/\s+/g, ' ');
}

function normalizeAiRequirementsPayload(result) {
  if (!result || typeof result !== 'object') return null;
  const src = (result.categories && typeof result.categories === 'object') ? result.categories : result;
  const pickArray = (obj, keys) => {
    for (const k of keys) {
      if (Array.isArray(obj?.[k])) return obj[k];
    }
    return [];
  };
  const normalizeCourse = (c) => ({
    code: normalizeCourseCode(c?.code || c?.course_code || c?.courseCode || '???'),
    name: String(c?.name || c?.title || c?.course_name || 'Unknown').trim(),
    credits: Number.isFinite(Number(c?.credits ?? c?.units)) ? Number(c?.credits ?? c?.units) : (c?.credits ?? c?.units ?? '?'),
    prereqs: Array.isArray(c?.prereqs)
      ? c.prereqs.map(p => String(p))
      : Array.isArray(c?.prerequisites)
        ? c.prerequisites.map(p => String(p))
        : []
  });

  const core = pickArray(src, ['core', 'required', 'core_courses', 'coreCourses']).map(normalizeCourse);
  const electives = pickArray(src, ['electives', 'elective_options', 'electiveOptions']).map(normalizeCourse);
  const general_education = pickArray(src, ['general_education', 'generalEducation', 'general', 'gen_ed', 'genEd']).map(normalizeCourse);
  const licensing_restrictions = pickArray(result, ['licensing_restrictions', 'licensingRestrictions']).map(r => String(r));
  const rawElecReq = result.electives_required ?? result.electivesRequired ?? src.electives_required ?? src.electivesRequired;
  const rawTotalCredits = result.total_credits ?? result.totalCredits;
  const electives_required = Number.isFinite(Number(rawElecReq)) && Number(rawElecReq) > 0 ? Math.floor(Number(rawElecReq)) : null;
  const total_credits = Number.isFinite(Number(rawTotalCredits)) && Number(rawTotalCredits) > 0 ? Number(rawTotalCredits) : null;

  if (!core.length && !electives.length && !general_education.length) {
    return null;
  }
  return {
    university: result.university || '',
    major: result.major || '',
    electives_required,
    total_credits,
    categories: { core, electives, general_education },
    licensing_restrictions
  };
}

function buildAiMajorCatalog(normalizedResult, baseMajor, college) {
  const defaultCredits = college?.system === 'quarter' ? 4 : 3;
  const seenCodes = new Set();

  const dedupeCategory = (arr) => {
    const out = [];
    for (const c of (arr || [])) {
      const code = normalizeCourseCode(c?.code);
      if (!code || code === '???' || seenCodes.has(code)) continue;
      seenCodes.add(code);
      const numCredits = Number(c?.credits);
      const credits = Number.isFinite(numCredits) && numCredits > 0 ? numCredits : defaultCredits;
      out.push({
        code,
        name: String(c?.name || code).trim(),
        credits,
        prereqs: Array.isArray(c?.prereqs) ? c.prereqs.map(p => String(p).trim()).filter(Boolean) : []
      });
    }
    return out;
  };

  // Deduplicate in priority order: core -> general_education -> electives
  const coreCourses = dedupeCategory(normalizedResult.categories.core);
  const genEdCourses = dedupeCategory(normalizedResult.categories.general_education);
  const electiveCourses = dedupeCategory(normalizedResult.categories.electives);
  const allCourses = [...coreCourses, ...genEdCourses, ...electiveCourses];
  const catalogCodeSet = new Set(allCourses.map(c => c.code));

  // Sanitize prereqs so prose / non-catalog entries never deadlock scheduling
  for (const course of allCourses) {
    const cleanPrereqs = [];
    const proseNotes = [];
    const seenPre = new Set();

    for (const rawPre of course.prereqs) {
      const norm = normalizeCourseCode(rawPre);
      if (catalogCodeSet.has(norm) && norm !== course.code) {
        if (!seenPre.has(norm)) { seenPre.add(norm); cleanPrereqs.push(norm); }
        continue;
      }
      if (/\bor\b|\//i.test(rawPre)) {
        const tokens = rawPre.split(/\s+or\s+|\//i).map(t => normalizeCourseCode(t));
        const matched = tokens.find(t => catalogCodeSet.has(t) && t !== course.code);
        if (matched) {
          if (!seenPre.has(matched)) { seenPre.add(matched); cleanPrereqs.push(matched); }
          continue;
        }
      }
      if (rawPre && rawPre !== course.code) {
        proseNotes.push(rawPre);
      }
    }

    course.prereqs = cleanPrereqs;
    if (proseNotes.length) {
      course.note = `Other prereq: ${proseNotes.join('; ')}`;
    }
  }

  // DFS cycle-breaker so circular AI-reported prerequisites can never stall scheduling
  const byCode = new Map(allCourses.map(c => [c.code, c]));
  const visitState = new Map(); // 0/undefined = unvisited, 1 = visiting, 2 = done
  function breakCycles(code) {
    visitState.set(code, 1);
    const course = byCode.get(code);
    if (course && Array.isArray(course.prereqs)) {
      course.prereqs = course.prereqs.filter(pre => {
        const st = visitState.get(pre);
        if (st === 1) return false; // drop back-edge causing cycle
        if (!st) breakCycles(pre);
        return true;
      });
    }
    visitState.set(code, 2);
  }
  for (const c of allCourses) {
    if (!visitState.get(c.code)) breakCycles(c.code);
  }

  const electivesRequired = normalizedResult.electives_required
    ? Math.min(normalizedResult.electives_required, electiveCourses.length)
    : Math.min(baseMajor?.categories?.electives?.required || 4, electiveCourses.length);

  const totalCredits = normalizedResult.total_credits
    || baseMajor?.totalCredits
    || (college?.system === 'quarter' ? 180 : 120);

  return {
    name: baseMajor?.name || normalizedResult.major || state.selectedMajor,
    dept: baseMajor?.dept || 'AI-Fetched Catalog',
    icon: baseMajor?.icon || '🎓',
    totalCredits,
    minGPA: baseMajor?.minGPA ?? 2.0,
    isAiFetched: true,
    aiSourceUniversity: college?.name || normalizedResult.university || '',
    categories: {
      core: { label: 'Core Required Courses (AI)', courses: coreCourses },
      electives: {
        label: electivesRequired > 0 ? `Elective Options (Choose ${electivesRequired})` : 'Elective Options (AI)',
        required: electivesRequired,
        courses: electiveCourses
      },
      general: { label: 'General Education (AI)', courses: genEdCourses }
    }
  };
}

function buildSuggestedPlanFromMajor(major, college) {
  const maxCr = getCollegeMaxCredits(college);
  const core = major?.categories?.core?.courses || [];
  const general = major?.categories?.general?.courses || [];
  const electivesAll = major?.categories?.electives?.courses || [];
  const elecCount = Math.min(major?.categories?.electives?.required || 0, electivesAll.length);
  const electives = electivesAll.slice(0, elecCount);

  const queue = [
    ...core.map(c => ({ ...c, pri: 0 })),
    ...general.map(c => ({ ...c, pri: 1 })),
    ...electives.map(c => ({ ...c, pri: 2 }))
  ];
  const terms = [];
  const completed = new Set();
  const scheduled = new Set();
  const MAX_TERMS = 16;

  for (let termNum = 1; termNum <= MAX_TERMS; termNum++) {
    const remaining = queue.filter(c => !scheduled.has(c.code));
    if (!remaining.length) break;

    const unlocked = remaining
      .filter(c => (c.prereqs || []).every(pre => completed.has(pre)))
      .sort((a, b) => a.pri - b.pri);

    const termCourses = [];
    let credSum = 0;

    if (unlocked.length) {
      for (const c of unlocked) {
        const cr = Number(c.credits) > 0 ? Number(c.credits) : 3;
        if (termCourses.length > 0 && credSum + cr > maxCr) continue;
        termCourses.push(c.code);
        scheduled.add(c.code);
        credSum += cr;
      }
    } else {
      // Fallback: place remaining course(s) so nothing is ever silently dropped
      const fallback = remaining[0];
      termCourses.push(fallback.code);
      scheduled.add(fallback.code);
    }

    terms.push({ n: termNum, courses: termCourses });
    termCourses.forEach(code => completed.add(code));
  }

  return { termsTotal: terms.length, terms };
}
const MIN_TYPING_DELAY_MS = 600;
const MAX_TYPING_JITTER_MS = 400;
chatInput.addEventListener('keydown', e => { if (e.key === 'Enter') sendChatMessage(); });

function sendQuickQuestion(btn) {
  switchTab('chat');
  chatInput.value = btn.textContent.trim();
  setTimeout(sendChatMessage, 100);
}

// ── Multi-provider AI key detection & management ──────────────
const AI_API_KEY_STORAGE = 'AI_API_KEY';

const AI_PROVIDERS = {
  gemini: {
    label: 'Google Gemini',
    models: GEMINI_MODEL_FALLBACKS,
    storageKey: 'GEMINI_API_KEY',
    keyUrl: 'https://aistudio.google.com/apikey'
  },
  openai: {
    label: 'OpenAI',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    models: ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4o'],
    storageKey: 'OPENAI_API_KEY',
    keyUrl: 'https://platform.openai.com/api-keys'
  },
  anthropic: {
    label: 'Anthropic Claude',
    endpoint: 'https://api.anthropic.com/v1/messages',
    models: ['claude-haiku-4-5', 'claude-sonnet-4-5', 'claude-3-5-haiku-latest'],
    storageKey: 'ANTHROPIC_API_KEY',
    keyUrl: 'https://console.anthropic.com/settings/keys'
  },
  groq: {
    label: 'Groq',
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
    storageKey: 'GROQ_API_KEY',
    keyUrl: 'https://console.groq.com/keys'
  },
  openrouter: {
    label: 'OpenRouter',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions',
    models: ['google/gemini-2.5-flash', 'openai/gpt-4o-mini', 'anthropic/claude-3.5-haiku'],
    storageKey: 'OPENROUTER_API_KEY',
    keyUrl: 'https://openrouter.ai/keys'
  },
  endpoint: {
    label: 'Built-in Endpoint',
    models: ['custom-endpoint'],
    storageKey: '',
    keyUrl: ''
  }
};

function getProviderLabel(provider) {
  return AI_PROVIDERS[provider]?.label || provider || 'AI';
}

function detectAiProviderFromKey(rawKey) {
  const key = String(rawKey || '').trim();
  if (!key) return null;
  if (key.startsWith('sk-ant-')) return 'anthropic';
  if (key.startsWith('sk-or-'))  return 'openrouter';
  if (key.startsWith('gsk_'))    return 'groq';
  if (key.startsWith('AIza'))    return 'gemini';
  if (key.startsWith('sk-'))     return 'openai';
  return 'gemini';
}

function getDefaultHintHtml() {
  return 'Paste a <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Gemini</a>, OpenAI, Anthropic, Groq, or OpenRouter key — the API is detected automatically, with built-in APIs/planner used as fallback.';
}

function previewApiKeyProvider(rawValue) {
  const hint = document.getElementById('api-key-hint');
  if (!hint) return;
  const key = String(rawValue || '').trim();
  if (!key) {
    const fallback = getAiConfigCandidates()[0];
    if (fallback) {
      hint.innerHTML = `ℹ️ Using built-in fallback: <strong>${escHtml(getProviderLabel(fallback.provider))}</strong>.`;
      hint.style.color = '';
    } else {
      hint.innerHTML = getDefaultHintHtml();
      hint.style.color = '';
    }
    return;
  }
  const provider = detectAiProviderFromKey(key);
  hint.innerHTML = `🔎 Detected <strong>${escHtml(getProviderLabel(provider))}</strong> — click <strong>Save</strong> to activate.`;
  hint.style.color = '';
}

function initApiKeyPanel() {
  const input = document.getElementById('gemini-api-key-input');
  const hint  = document.getElementById('api-key-hint');
  if (!input || !hint) return;
  const saved = safeGetStoredKey(AI_API_KEY_STORAGE) || safeGetStoredKey('GEMINI_API_KEY') || '';
  if (saved) {
    const provider = detectAiProviderFromKey(saved);
    const meta = AI_PROVIDERS[provider] || AI_PROVIDERS.gemini;
    input.value = saved;
    hint.innerHTML = `✅ <strong>${escHtml(meta.label)} key active.</strong> Built-in APIs/planner remain available as fallback.`;
    hint.style.color = 'var(--success, #4ade80)';
    setChatAiStatus('ready', `AI ready · ${meta.label}`);
    return;
  }
  const fallback = getAiConfigCandidates()[0];
  if (fallback) {
    hint.innerHTML = `✅ Using built-in <strong>${escHtml(getProviderLabel(fallback.provider))}</strong> fallback. Paste your own key to override.`;
    hint.style.color = 'var(--success, #4ade80)';
    setChatAiStatus('ready', `AI ready · ${getProviderLabel(fallback.provider)} (built-in)`);
  }
}

function saveGeminiKey() {
  const input = document.getElementById('gemini-api-key-input');
  const hint  = document.getElementById('api-key-hint');
  const btn   = document.getElementById('gemini-api-key-save');
  if (!input) return;
  const key = input.value.trim();
  try {
    if (!key) {
      localStorage.removeItem(AI_API_KEY_STORAGE);
      localStorage.removeItem('GEMINI_API_KEY');
      const fallback = getAiConfigCandidates()[0];
      if (fallback) {
        hint.innerHTML = `Key cleared. Falling back to built-in <strong>${escHtml(getProviderLabel(fallback.provider))}</strong>.`;
        hint.style.color = '';
        setChatAiStatus('ready', `AI ready · ${getProviderLabel(fallback.provider)} (built-in)`);
        showUserAlert(`Custom API key cleared. Using built-in ${getProviderLabel(fallback.provider)} fallback.`, 'info');
      } else {
        hint.innerHTML = 'Key cleared. ' + getDefaultHintHtml();
        hint.style.color = '';
        setChatAiStatus('fallback', 'Planner fallback');
        showUserAlert('API key cleared.', 'info');
      }
      return;
    }
    const provider = detectAiProviderFromKey(key);
    localStorage.setItem(AI_API_KEY_STORAGE, key);
    if (provider === 'gemini') {
      localStorage.setItem('GEMINI_API_KEY', key);
    } else {
      localStorage.removeItem('GEMINI_API_KEY');
    }
    const label = getProviderLabel(provider);
    hint.innerHTML = `✅ <strong>${escHtml(label)} key saved!</strong> Built-in APIs/planner will be used as fallback.`;
    hint.style.color = 'var(--success, #4ade80)';
    if (btn) { btn.textContent = 'Saved ✓'; setTimeout(() => { btn.textContent = 'Save'; }, 1800); }
    setChatAiStatus('ready', `AI ready · ${label}`);
  } catch (err) {
    showUserAlert('Browser storage is blocked in this window — your API key could not be saved locally.', 'error');
  }
}

function setChatAiStatus(mode, message) {
  if (!advisorStatus || !chatAiStatusText) return;
  advisorStatus.classList.remove('ai-ready', 'ai-fallback', 'ai-error');
  advisorStatus.classList.add(`ai-${mode}`);
  chatAiStatusText.textContent = message;
}

// ── AI health-check + data accuracy summary ───────────────────
async function checkAiHealth() {
  const btn  = document.getElementById('gemini-api-key-check');
  const hint = document.getElementById('api-key-hint');
  const candidates = getAiConfigCandidates();

  console.log('[checkAiHealth] candidates:', candidates.map(c => ({ provider: c.provider, source: c.source })));

  // Immediately switch to chat and show a status message — proves the button fired
  switchTab('chat');

  if (!candidates.length) {
    if (hint) { hint.textContent = '⚠️ No API key saved.'; hint.style.color = 'orange'; }
    appendAssistantMsg('⚠️ <strong>Check AI:</strong> No API key or built-in endpoint found. Paste your key (Gemini, OpenAI, Anthropic, Groq, or OpenRouter) and click Save first.');
    return;
  }

  const orderLabel = candidates.map(c => `${getProviderLabel(c.provider)} (${c.source})`).join(' → ');
  appendAssistantMsg(`🔄 <strong>Check AI:</strong> Trying ${escHtml(orderLabel)}…`);

  if (btn)  { btn.textContent = 'Checking…'; btn.disabled = true; }
  if (hint) { hint.textContent = 'Testing connection to AI API…'; hint.style.color = ''; }
  setChatAiStatus('fallback', 'AI health check…');

  let usedModel = '';
  let usedProvider = '';
  let usedFallback = false;
  try {
    const res = await callAiWithFallback('Reply with only: OK', {
      temperature: AI_TEMPERATURE,
      maxOutputTokens: 512,
      timeoutMs: AI_CHAT_TIMEOUT_MS
    });
    if (!res.text) {
      throw Object.assign(new Error('Empty ping response'), { code: 'empty' });
    }
    usedModel = res.model;
    usedProvider = res.provider;
    usedFallback = res.usedFallback;
  } catch (err) {
    const details = classifyAiError(err);
    console.error('[checkAiHealth] Ping failed:', err);
    if (hint) { hint.textContent = '❌ Connection failed'; hint.style.color = 'var(--error, #f87171)'; }
    if (btn)  { btn.textContent = 'Check AI'; btn.disabled = false; }
    setChatAiStatus('error', 'AI error');
    appendAssistantMsg(`❌ <strong>Check AI — Connection Failed</strong><br>${escHtml(details.chatMessage)}<br><small>Tried: ${escHtml(orderLabel)}</small>`);
    return;
  }

  const providerLabel = getProviderLabel(usedProvider);
  if (hint) { hint.textContent = `✅ Connected via ${providerLabel} (${usedModel})! Fetching summary…`; hint.style.color = 'var(--success, #4ade80)'; }

  const college = state.selectedCollege ? state.selectedCollege.name : 'a UC campus';
  const majorName = state.selectedMajor ? (getActiveMajor()?.name ?? state.selectedMajor) : 'Computer Science';
  const accuracyPrompt = `In 2 short plain sentences (no markdown), note that hardcoded ${majorName} requirements for ${college} can drift from official catalogs and advise students to verify prereqs and units.`;

  let summaryText = '';
  try {
    const res2 = await callAiWithFallback(accuracyPrompt, {
      temperature: 0.3,
      maxOutputTokens: 1024,
      preferredModel: usedModel
    });
    summaryText = res2.text;
  } catch (err) {
    console.warn('[checkAiHealth] Summary fetch failed:', err);
    summaryText = '(Could not fetch accuracy summary, but the API connection is working.)';
  }

  const fallbackNote = usedFallback ? ' <em>(built-in fallback used)</em>' : '';
  appendAssistantMsg(
    `<strong>✅ AI Connection: OK</strong> — via <em>${escHtml(providerLabel)} · ${escHtml(usedModel)}</em>${fallbackNote}<br>` +
    `<small>Fallback order: ${escHtml(orderLabel)}</small><br><br>` +
    `<strong>📋 Data Accuracy Note (AI-generated):</strong><br>${escHtml(summaryText)}`
  );

  if (btn)  { btn.textContent = 'Check AI'; btn.disabled = false; }
  if (hint) {
    hint.innerHTML = `✅ <strong>${escHtml(providerLabel)} active</strong> — using <em>${escHtml(usedModel)}</em>${fallbackNote}.`;
    hint.style.color = 'var(--success, #4ade80)';
  }
  setChatAiStatus('ready', `AI ready · ${usedModel}`);
}


function getAiConfigCandidates() {
  const candidates = [];
  const seen = new Set();
  const push = (cfg) => {
    if (!cfg) return;
    const dedupeKey = cfg.provider === 'endpoint'
      ? `endpoint:${cfg.endpoint}`
      : `${cfg.provider}:${cfg.apiKey}`;
    if (seen.has(dedupeKey)) return;
    seen.add(dedupeKey);
    candidates.push(cfg);
  };

  // 1. Primary: user-inputted key saved in AI Advisor (auto-detected provider)
  const userKey = String(safeGetStoredKey(AI_API_KEY_STORAGE) || safeGetStoredKey('GEMINI_API_KEY') || '').trim();
  if (userKey) {
    const provider = detectAiProviderFromKey(userKey);
    push({
      provider,
      apiKey: userKey,
      source: 'user key',
      models: AI_PROVIDERS[provider]?.models || GEMINI_MODEL_FALLBACKS
    });
  }

  // 2. Built-in / stored fallback APIs (window globals & legacy stored keys)
  const endpoint = String(window.AI_ENDPOINT || '').trim();
  if (endpoint) {
    push({
      provider: 'endpoint',
      endpoint,
      apiKey: String(window.AI_ENDPOINT_API_KEY || '').trim(),
      source: 'built-in endpoint',
      models: ['custom-endpoint']
    });
  }

  const builtInSources = [
    { provider: 'gemini',     key: window.GEMINI_API_KEY || window.GOOGLE_API_KEY },
    { provider: 'openai',     key: window.OPENAI_API_KEY },
    { provider: 'anthropic',  key: window.ANTHROPIC_API_KEY },
    { provider: 'groq',       key: window.GROQ_API_KEY },
    { provider: 'openrouter', key: window.OPENROUTER_API_KEY },
    { provider: 'gemini',     key: safeGetStoredKey('GEMINI_API_KEY') },
    { provider: 'openai',     key: safeGetStoredKey('OPENAI_API_KEY') },
    { provider: 'anthropic',  key: safeGetStoredKey('ANTHROPIC_API_KEY') },
    { provider: 'groq',       key: safeGetStoredKey('GROQ_API_KEY') },
    { provider: 'openrouter', key: safeGetStoredKey('OPENROUTER_API_KEY') }
  ];

  for (const entry of builtInSources) {
    const key = String(entry.key || '').trim();
    if (!key) continue;
    const provider = entry.provider || detectAiProviderFromKey(key);
    push({
      provider,
      apiKey: key,
      source: 'built-in fallback',
      models: AI_PROVIDERS[provider]?.models || GEMINI_MODEL_FALLBACKS
    });
  }

  return candidates;
}

function getChatAiConfig() {
  return getAiConfigCandidates()[0] || null;
}

function buildChatPlannerContext() {
  const college = state.selectedCollege;
  const major = state.selectedMajor ? getActiveMajor() : null;
  const takenList = Object.values(state.takenCourses);
  const completedList = takenList.filter(c => isPassedCourse(c));
  const inProgressList = takenList.filter(c => c.grade === 'IP');
  const completedCredits = completedList.reduce((sum, c) => sum + c.credits, 0);
  const gpa = takenList.length ? calculateGPA() : null;

  const hasCustomPlan = state.customTerms.some(t => (t.courses || []).length > 0);
  const activeRecs = state.selectedMajor
    ? (hasCustomPlan ? generatePlanBasedRecommendations().recs : computeRecommendationsList())
    : [];
  if (state.selectedMajor && !state.recommendations.length) {
    state.recommendations = computeRecommendationsList();
  }
  const recommendations = activeRecs.slice(0, 8).map(r => ({
    code: r.code,
    name: r.name,
    credits: r.credits,
    priority: r.priority,
    type: r.type,
    reason: r.reason
  }));
  const plannedTerms = state.customTerms
    .filter(t => (t.courses || []).length > 0)
    .map(t => ({ term: t.name, courses: t.courses.map(c => c.code) }));

  return {
    selectedCollege: college ? college.name : null,
    selectedMajor: major ? major.name : null,
    termSystem: college ? college.system : null,
    gpa: gpa === null ? null : Number(gpa.toFixed(2)),
    completedCredits,
    remainingCredits: major ? Math.max(0, major.totalCredits - completedCredits) : null,
    completedCourses: completedList.map(c => ({ code: c.code, name: c.name, credits: c.credits, grade: c.grade })),
    inProgressCourses: inProgressList.map(c => ({ code: c.code, name: c.name, credits: c.credits, grade: c.grade })),
    plannedTerms,
    recommendations
  };
}

function buildAiPrompt(userInput, context) {
  const lines = [
    'You are AI Advisor for college course planning.',
    'Give concise, supportive, practical advising guidance.',
    'CRITICAL: Keep the entire response under 300 words so it never cuts off.',
    'Do not use Markdown formatting. Use plain sentences and line breaks only.',
  ];
  if (context) {
    if (context.selectedCollege) lines.push(`Student's university: ${context.selectedCollege}.`);
    if (context.selectedMajor)   lines.push(`Major: ${context.selectedMajor}.`);
    if (context.termSystem)      lines.push(`Term system: ${context.termSystem}.`);
    if (context.gpa !== null && context.gpa !== undefined) lines.push(`Current GPA: ${context.gpa}.`);
    if (context.completedCredits) lines.push(`Completed credits: ${context.completedCredits}.`);
    if (context.remainingCredits !== null && context.remainingCredits !== undefined)
      lines.push(`Remaining credits: ${context.remainingCredits}.`);
    if (context.completedCourses?.length)
      lines.push(`Completed courses: ${context.completedCourses.map(c => c.code).join(', ')}.`);
    if (context.inProgressCourses?.length)
      lines.push(`In-progress courses (current term, will unlock follow-on prereqs next term): ${context.inProgressCourses.map(c => c.code).join(', ')}.`);
    if (context.plannedTerms?.length)
      lines.push(`Planned future courses (My Plan): ${context.plannedTerms.map(t => `${t.term}: ${t.courses.join(', ')}`).join('; ')}.`);
    if (context.recommendations?.length)
      lines.push(`Top recommended next courses: ${context.recommendations.map(r => `${r.code} (${r.name})`).join(', ')}.`);
  }
  lines.push(`Student question: ${userInput}`);
  return lines.join('\n');
}


/**
 * lookupWithAI — sends a structured catalog-lookup query to Gemini and returns
 * a parsed JSON object. Use for validating/enriching course data.
 *
 * @param {string} query  - Natural-language question, e.g. "What is MATH 032 at UC Merced?"
 * @param {string} schema - JSON schema hint describing the expected output shape.
 * @returns {Promise<object|null>} Parsed JSON from Gemini, or null if unavailable.
 */
async function lookupWithAI(query, schema = '', options = {}) {
  const {
    maxOutputTokens = 2048,
    timeoutMs = AI_CHAT_TIMEOUT_MS,
    preferJson = true,
    throwOnError = false,
    preferredModel = ''
  } = options;

  const cfg = getChatAiConfig();
  if (!cfg) {
    if (throwOnError) {
      throw Object.assign(new Error('No AI API key configured.'), { code: 'missing-config' });
    }
    return null;
  }

  const systemPrompt = [
    'You are a university course catalog expert with accurate knowledge of UC campus offerings.',
    'Answer the following question by returning ONLY a valid JSON object matching the schema provided.',
    'Do not add markdown fences, explanations, or extra text — only raw JSON.',
    schema ? `Expected JSON schema: ${schema}` : ''
  ].filter(Boolean).join('\n');

  const prompt = `${systemPrompt}\n\nQuestion: ${query}`;
  let usedModel = '';
  let usedProvider = '';
  let raw = '';
  try {
    const res = await callAiWithFallback(prompt, {
      temperature: 0.1,
      maxOutputTokens,
      preferJson,
      preferredModel,
      timeoutMs
    });
    usedModel = res.model;
    usedProvider = res.provider;
    raw = res.text;
    if (!raw) {
      throw Object.assign(
        new Error(`Empty response from ${usedModel || usedProvider}.`),
        { code: 'empty', model: usedModel }
      );
    }
    return parseJsonFromAiText(raw);
  } catch (err) {
    console.warn('lookupWithAI failed:', {
      provider: usedProvider || undefined,
      model: usedModel || undefined,
      error: err?.message || err,
      rawPreview: raw ? raw.slice(0, 200) : undefined
    });
    if (throwOnError) {
      if (err instanceof SyntaxError) {
        const parseErr = new Error(`Malformed JSON from ${usedModel || getProviderLabel(usedProvider)}: ${err.message}`);
        parseErr.code = 'invalid-json';
        throw parseErr;
      }
      throw err;
    }
    return null;
  }
}

/**
 * lookupCourseWithAI — looks up a specific course at a university and returns
 * a catalog-ready course object: { code, name, credits, prereqs, description }.
 *
 * @param {string} courseCode   - e.g. "MATH 032"
 * @param {string} university   - e.g. "UC Merced"
 * @param {string} major        - e.g. "Computer Science" (context hint, optional)
 * @returns {Promise<{code:string,name:string,credits:number,prereqs:string[],description:string}|null>}
 */
async function lookupCourseWithAI(courseCode, university, major = '') {
  const majorHint = major ? ` (in the context of the ${major} major)` : '';
  const query = `What is ${courseCode} at ${university}${majorHint}? Provide: course code, full name, units/credits (as a number), list of prerequisite course codes, a one-sentence description, and any extra university-wide or department requirements (e.g. surveys, forms, special approvals). If no extra requirements, return an empty array.`;
  const schema = '{"code":"string","name":"string","credits":number,"prereqs":["string"],"description":"string","extra_requirements":["string"]}';
  
  const result = await lookupWithAI(query, schema);
  if (result) {
    result.extra_requirements = result.extra_requirements || [];
    return result;
  }
  
  // Graceful fallback if the API fails (e.g., rate limits or no data)
  return {
    code: courseCode,
    name: 'Course Info Unavailable',
    credits: 0,
    prereqs: [],
    description: 'Course catalog details could not be retrieved at this time.',
    extra_requirements: []
  };
}

/**
 * fetchCourseRequirementsFromAI — uses the Gemini API to fetch the full set
 * of course requirements for the currently selected university + major.
 * Displays the results as a human-readable list with prerequisites in the
 * Roadmap tab, and shows a licensing alert if restrictions are detected.
 * All raw API data is logged to the console for transparency.
 */
async function fetchCourseRequirementsFromAI() {
  const btn = document.getElementById('ai-fetch-requirements-btn');
  const statusEl = document.getElementById('ai-fetch-status');
  const resultsEl = document.getElementById('ai-requirements-results');
  const resultsBody = document.getElementById('ai-requirements-results-body');
  const alertEl = document.getElementById('ai-licensing-alert');
  const alertBody = document.getElementById('ai-licensing-alert-body');

  // --- Guard: college + major must be selected ---
  if (!state.selectedCollege || !state.selectedMajor) {
    if (statusEl) statusEl.textContent = '⚠️ Select a college and major first.';
    showUserAlert('Select a college and major first before fetching AI course requirements.', 'warning');
    console.warn('[AI Requirements] Cannot fetch — no college or major selected.');
    return;
  }

  const collegeName = state.selectedCollege.name;
  const baseMajor = getBuiltInMajor();
  const majorObj = getActiveMajor();
  const majorName = baseMajor ? baseMajor.name : (majorObj ? majorObj.name : state.selectedMajor);
  const catalogKey = getActiveCatalogKey();

  // --- Guard: API key ---
  const cfg = getChatAiConfig();
  if (!cfg) {
    if (statusEl) statusEl.textContent = '⚠️ No AI API key — save one in the AI Advisor tab.';
    showUserAlert('Save an API key in the AI Advisor tab first to fetch requirements with AI.', 'warning');
    console.warn('[AI Requirements] No AI API key configured.');
    return;
  }

  // UI: loading state
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Fetching…'; }
  if (statusEl) statusEl.textContent = 'Asking AI for course requirements…';
  if (alertEl) alertEl.style.display = 'none';
  if (resultsEl) resultsEl.style.display = 'none';

  // --- Build the prompt (keep concise so JSON stays complete and fast) ---
  const query = [
    `List the core graduation requirements for the ${majorName} major at ${collegeName}.`,
    'Keep the response concise and complete valid JSON: include core required courses, up to 10 key elective options, and concise general education requirements/courses.',
    'For each course, provide: course code, course name, number of units/credits, and a list of prerequisite course codes (empty array if none).',
    'In "prereqs", list ONLY exact course codes that appear in your returned courses (or an empty array if none).',
    'Group courses into categories: "core", "electives", and "general_education".',
    'Also include optional integer "electives_required" and "total_credits" if known.',
    `Also list any known data licensing restrictions, terms of use, or API access policies that ${collegeName} places on its course catalog data (empty array if none).`,
    'Return ONLY a valid JSON object with this exact shape:',
    '{ "university": "string", "major": "string", "electives_required": number, "total_credits": number, "categories": { "core": [{ "code": "string", "name": "string", "credits": number, "prereqs": ["string"] }], "electives": [{ "code": "string", "name": "string", "credits": number, "prereqs": ["string"] }], "general_education": [{ "code": "string", "name": "string", "credits": number, "prereqs": ["string"] }] }, "licensing_restrictions": ["string"] }',
  ].join('\n');

  let rawResult = null;
  let fetchError = null;
  try {
    rawResult = await lookupWithAI(query, '', {
      maxOutputTokens: 8192,
      timeoutMs: 60000,
      preferJson: true,
      throwOnError: true
    });
  } catch (err) {
    fetchError = err;
    console.error('[AI Requirements] API call failed:', err);
  }

  // Reset button
  if (btn) { btn.disabled = false; btn.textContent = '🔍 Fetch Requirements via AI'; }

  // --- Handle failure with exact cause ---
  const result = normalizeAiRequirementsPayload(rawResult);
  if (!result) {
    const reason = fetchError
      ? (fetchError.status ? `HTTP ${fetchError.status}: ${fetchError.message}` : (fetchError.message || String(fetchError)))
      : 'Response JSON did not contain core, electives, or general_education course arrays.';
    if (statusEl) statusEl.textContent = `❌ Failed: ${reason}`;
    console.warn('[AI Requirements] Failed to normalize response:', { reason, rawResult, fetchError });
    return;
  }

  // --- Console: log the full raw result ---
  console.log('%c[AI Requirements] Full API response for ' + collegeName + ' — ' + majorName, 'color: #6C63FF; font-weight: bold;');
  console.log('[AI Requirements] Raw JSON:', JSON.stringify(result, null, 2));

  // --- Licensing restrictions ---
  const restrictions = result.licensing_restrictions || [];
  if (restrictions.length > 0) {
    console.warn('%c[AI Licensing] ⚠️ Restrictions detected for ' + collegeName, 'color: #fbbf24; font-weight: bold;');
    restrictions.forEach((r, i) => console.warn(`  ${i + 1}. ${r}`));

    if (alertEl && alertBody) {
      alertBody.innerHTML = '<ul style="margin:0; padding-left: 18px;">' +
        restrictions.map(r => `<li>${escHtml(r)}</li>`).join('') +
        '</ul>';
      alertEl.style.display = 'block';
    }
  } else {
    console.log('[AI Licensing] No licensing restrictions reported for ' + collegeName + '.');
    if (alertEl) alertEl.style.display = 'none';
  }

  // --- Build the readable course list ---
  const categoryLabels = {
    core: '⭐ Core Required Courses',
    electives: '🎯 Elective Options',
    general_education: '📘 General Education'
  };

  let html = '';
  for (const [catKey, label] of Object.entries(categoryLabels)) {
    const courses = result.categories[catKey];
    if (!courses || !courses.length) continue;

    html += `<div style="margin-bottom: 14px;">`;
    html += `<div style="font-weight: 600; margin-bottom: 6px;">${label} (${courses.length} courses)</div>`;
    html += '<ul style="margin: 0; padding-left: 20px;">';

    for (const c of courses) {
      const code = escHtml(c.code || '???');
      const name = escHtml(c.name || 'Unknown');
      const credits = c.credits ?? '?';
      const prereqs = (c.prereqs || []);

      let prereqText = '';
      if (prereqs.length > 0) {
        prereqText = ` — <em>Prereqs: ${prereqs.map(p => escHtml(p)).join(', ')}</em>`;
      } else {
        prereqText = ' — <em style="color: var(--green);">No prerequisites</em>';
      }

      html += `<li><strong>${code}</strong> ${name} (${credits} cr)${prereqText}</li>`;

      // Console: per-course detail
      console.log(`[AI Requirements] ${catKey.toUpperCase()}: ${c.code} — ${c.name} (${credits} cr) | Prereqs: ${prereqs.length ? prereqs.join(', ') : 'none'}`);
    }

    html += '</ul></div>';
  }

  // --- Apply AI catalog across all tabs & course pickers ---
  const aiMajor = buildAiMajorCatalog(result, baseMajor, state.selectedCollege);
  const aiPlan = buildSuggestedPlanFromMajor(aiMajor, state.selectedCollege);
  if (catalogKey) {
    state.aiMajorCatalogs[catalogKey] = aiMajor;
    state.aiSuggestedPlans[catalogKey] = aiPlan;
  }
  applyActiveCatalogToAllViews();

  const totalLoadedCourses =
    (aiMajor.categories.core?.courses.length || 0) +
    (aiMajor.categories.electives?.courses.length || 0) +
    (aiMajor.categories.general?.courses.length || 0);

  // --- Render into the results box ---
  if (resultsBody) resultsBody.innerHTML = html;
  if (resultsEl) resultsEl.style.display = 'block';
  if (statusEl) {
    statusEl.textContent = `✅ Loaded ${totalLoadedCourses} AI-fetched courses into Course Planner, Semester Plan, Roadmap, and AI Advisor.`;
  }

  console.log('%c[AI Requirements] ✅ Done — catalog applied across all tabs and rendered on Roadmap tab.', 'color: #34d399; font-weight: bold;');
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = AI_CHAT_TIMEOUT_MS) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    let res;
    try {
      res = await fetch(url, { ...options, signal: ctrl.signal });
    } catch (err) {
      if (err?.name === 'AbortError') {
        const timeoutErr = new Error(`Request timed out after ${timeoutMs}ms`);
        timeoutErr.code = 'timeout';
        throw timeoutErr;
      }
      const networkErr = new Error(err?.message || 'Network request failed');
      networkErr.code = 'network';
      networkErr.cause = err;
      throw networkErr;
    }
    if (!res.ok) {
      let responseText = '';
      try {
        responseText = await res.text();
      } catch (_err) {
        responseText = '';
      }
      const httpErr = new Error(`HTTP ${res.status}`);
      httpErr.code = 'http';
      httpErr.status = res.status;
      httpErr.statusText = res.statusText;
      httpErr.url = url;
      httpErr.responseText = responseText ? responseText.slice(0, 400) : '';
      throw httpErr;
    }
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

/**
 * callGeminiWithFallback — tries each model in GEMINI_MODEL_FALLBACKS in order.
 * Falls back to the next model on HTTP 404 (not found), 429 (rate limit/quota reached),
 * 503 (service unavailable), or request timeout. Retries once without responseMimeType
 * on HTTP 400 if JSON mode was requested. All other errors are re-thrown immediately.
 *
 * @param {string} apiKey
 * @param {object} body             - The generateContent request body (without model in URL)
 * @param {string} [preferredModel] - Optional model to try first (defaults to lastWorkingGeminiModel)
 * @param {number} [timeoutMs]      - Per-request timeout in milliseconds
 * @returns {Promise<{data: object, model: string}>}
 */
async function callGeminiWithFallback(apiKey, body, preferredModel = '', timeoutMs = AI_CHAT_TIMEOUT_MS) {
  const effectivePreferred = preferredModel || lastWorkingGeminiModel;
  // Allow override via window global (e.g. for testing a specific model)
  const modelList = window.GEMINI_MODEL
    ? [String(window.GEMINI_MODEL).trim()]
    : effectivePreferred
      ? [effectivePreferred, ...GEMINI_MODEL_FALLBACKS.filter(m => m !== effectivePreferred)]
      : GEMINI_MODEL_FALLBACKS;

  let lastErr = null;
  for (const model of modelList) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    try {
      const data = await fetchJsonWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify(body)
      }, timeoutMs);
      lastWorkingGeminiModel = model;
      return { data, model };
    } catch (err) {
      // If a model rejects responseMimeType JSON mode with HTTP 400, retry once without it
      if (err?.code === 'http' && err?.status === 400 && body?.generationConfig?.responseMimeType) {
        console.warn(`[callGeminiWithFallback] Model "${model}" rejected responseMimeType (400), retrying without it…`);
        const retryBody = {
          ...body,
          generationConfig: { ...body.generationConfig }
        };
        delete retryBody.generationConfig.responseMimeType;
        try {
          const data = await fetchJsonWithTimeout(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
            body: JSON.stringify(retryBody)
          }, timeoutMs);
          lastWorkingGeminiModel = model;
          return { data, model };
        } catch (retryErr) {
          err = retryErr;
        }
      }

      // Fall back if model is not found (404), rate limited / quota reached (429),
      // temporarily unavailable (503), or timed out.
      const isFallbackHttp = err?.code === 'http' && (err?.status === 404 || err?.status === 429 || err?.status === 503);
      const isTimeout = err?.code === 'timeout';
      if (isFallbackHttp || isTimeout) {
        const reason = isTimeout
          ? 'timed out'
          : err.status === 404
            ? 'not found (404)'
            : err.status === 429
              ? 'rate limited/quota reached (429)'
              : 'unavailable (503)';
        console.warn(`[callGeminiWithFallback] Model "${model}" ${reason}, trying next fallback model…`);
        lastErr = err;
        continue;
      }
      throw err; // auth/network — surface immediately
    }
  }
  // All models exhausted
  throw lastErr || new Error('All Gemini models in fallback list failed.');
}

async function callOpenAiCompatibleWithFallback(cfg, prompt, options = {}) {
  const {
    temperature = AI_TEMPERATURE,
    maxOutputTokens = AI_MAX_OUTPUT_TOKENS,
    preferJson = false,
    preferredModel = '',
    timeoutMs = AI_CHAT_TIMEOUT_MS
  } = options;
  const meta = AI_PROVIDERS[cfg.provider];
  const baseModels = cfg.models?.length ? cfg.models : (meta?.models || []);
  const modelList = preferredModel && baseModels.includes(preferredModel)
    ? [preferredModel, ...baseModels.filter(m => m !== preferredModel)]
    : baseModels;

  let lastErr = null;
  for (const model of modelList) {
    const body = {
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature,
      max_tokens: maxOutputTokens
    };
    if (preferJson && cfg.provider === 'openai') {
      body.response_format = { type: 'json_object' };
    }
    try {
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${cfg.apiKey}`
      };
      const data = await fetchJsonWithTimeout(meta.endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(body)
      }, timeoutMs);
      const text = String(data?.choices?.[0]?.message?.content || '').trim();
      return { text, model };
    } catch (err) {
      const isFallbackHttp = err?.code === 'http' && (err?.status === 404 || err?.status === 429 || err?.status === 503);
      const isTimeout = err?.code === 'timeout';
      if (isFallbackHttp || isTimeout) {
        console.warn(`[callOpenAiCompatibleWithFallback] ${cfg.provider} model "${model}" failed (${err.status || err.code}), trying next…`);
        lastErr = err;
        continue;
      }
      throw err;
    }
  }
  throw lastErr || new Error(`All ${getProviderLabel(cfg.provider)} models failed.`);
}

async function callAnthropicWithFallback(cfg, prompt, options = {}) {
  const {
    temperature = AI_TEMPERATURE,
    maxOutputTokens = AI_MAX_OUTPUT_TOKENS,
    preferredModel = '',
    timeoutMs = AI_CHAT_TIMEOUT_MS
  } = options;
  const meta = AI_PROVIDERS.anthropic;
  const baseModels = cfg.models?.length ? cfg.models : meta.models;
  const modelList = preferredModel && baseModels.includes(preferredModel)
    ? [preferredModel, ...baseModels.filter(m => m !== preferredModel)]
    : baseModels;

  let lastErr = null;
  for (const model of modelList) {
    try {
      const data = await fetchJsonWithTimeout(meta.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': cfg.apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model,
          max_tokens: maxOutputTokens,
          temperature,
          messages: [{ role: 'user', content: prompt }]
        })
      }, timeoutMs);
      const text = (data?.content || [])
        .filter(block => block?.type === 'text' && typeof block?.text === 'string')
        .map(block => block.text)
        .join('\n')
        .trim();
      return { text, model };
    } catch (err) {
      const isFallbackHttp = err?.code === 'http' && (err?.status === 404 || err?.status === 429 || err?.status === 503);
      const isTimeout = err?.code === 'timeout';
      if (isFallbackHttp || isTimeout) {
        console.warn(`[callAnthropicWithFallback] model "${model}" failed (${err.status || err.code}), trying next…`);
        lastErr = err;
        continue;
      }
      throw err;
    }
  }
  throw lastErr || new Error('All Anthropic models failed.');
}

async function callAiWithFallback(prompt, options = {}) {
  const {
    temperature = AI_TEMPERATURE,
    maxOutputTokens = AI_MAX_OUTPUT_TOKENS,
    preferJson = false,
    preferredModel = '',
    timeoutMs = AI_CHAT_TIMEOUT_MS,
    context = null,
    userInput = ''
  } = options;

  const candidates = getAiConfigCandidates();
  if (!candidates.length) {
    throw Object.assign(new Error('No AI API key configured.'), { code: 'missing-config' });
  }

  let lastErr = null;
  for (let i = 0; i < candidates.length; i++) {
    const cfg = candidates[i];
    try {
      if (cfg.provider === 'endpoint') {
        const headers = { 'Content-Type': 'application/json' };
        if (cfg.apiKey) headers['x-api-key'] = cfg.apiKey;
        const data = await fetchJsonWithTimeout(cfg.endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify({ message: userInput, prompt, context })
        }, timeoutMs);
        const text = extractAiTextFromResponse(data, ['reply', 'text', 'message', 'output']) || '';
        return { text, model: 'custom-endpoint', provider: 'endpoint', source: cfg.source, usedFallback: i > 0 };
      }
      if (cfg.provider === 'gemini') {
        const generationConfig = { temperature, maxOutputTokens };
        if (preferJson) generationConfig.responseMimeType = 'application/json';
        const { data, model } = await callGeminiWithFallback(cfg.apiKey, {
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig
        }, preferredModel, timeoutMs);
        const finishReason = data?.candidates?.[0]?.finishReason || '';
        const text = extractGeminiCandidateText(data);
        if (preferJson && finishReason === 'MAX_TOKENS') {
          throw Object.assign(new Error(`Response truncated (MAX_TOKENS) on ${model}.`), { code: 'truncated', model, finishReason });
        }
        return { text, model, provider: 'gemini', source: cfg.source, usedFallback: i > 0 };
      }
      if (cfg.provider === 'anthropic') {
        const { text, model } = await callAnthropicWithFallback(cfg, prompt, { temperature, maxOutputTokens, preferredModel, timeoutMs });
        return { text, model, provider: 'anthropic', source: cfg.source, usedFallback: i > 0 };
      }
      if (cfg.provider === 'openai' || cfg.provider === 'groq' || cfg.provider === 'openrouter') {
        const { text, model } = await callOpenAiCompatibleWithFallback(cfg, prompt, { temperature, maxOutputTokens, preferJson, preferredModel, timeoutMs });
        return { text, model, provider: cfg.provider, source: cfg.source, usedFallback: i > 0 };
      }
    } catch (err) {
      lastErr = err;
      console.warn(`[callAiWithFallback] ${cfg.provider} (${cfg.source}) failed, trying next fallback…`, err?.message || err);
    }
  }
  throw lastErr || new Error('All configured AI providers failed.');
}

async function requestAiText(userInput, context) {
  const prompt = buildAiPrompt(userInput, context);
  const res = await callAiWithFallback(prompt, {
    temperature: AI_TEMPERATURE,
    maxOutputTokens: AI_MAX_OUTPUT_TOKENS,
    userInput,
    context
  });
  console.log(`[requestAiText] Responded with ${res.provider} / ${res.model} (${res.source})`);
  return res;
}

function extractAiTextFromResponse(payload, fields) {
  for (const key of fields) {
    const val = payload?.[key];
    if (typeof val === 'string' && val.trim()) return val.trim();
  }
  return null;
}

function formatAiTextAsHtml(text) {
  return escHtml(text).replace(/\n{2,}/g, '<br><br>').replace(/\n/g, '<br>');
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function classifyAiError(err) {
  if (err?.code === 'missing-config') {
    return {
      statusMode: 'fallback',
      statusText: 'AI missing config · Planner fallback',
      chatMessage: '⚠️ AI unavailable: missing API configuration or key.'
    };
  }
  if (err?.status === 401 || err?.status === 403) {
    return {
      statusMode: 'error',
      statusText: `AI ${err.status} unauthorized · Security/Key error`,
      chatMessage: '⚠️ Security Error (HTTP ' + err.status + '): Invalid API key or unauthorized access.'
    };
  }
  if (err?.status === 404) {
    return {
      statusMode: 'error',
      statusText: 'AI 404 model error · Fallback active',
      chatMessage: '⚠️ Model Error (HTTP 404): Endpoint or model not found.'
    };
  }
  if (err?.status === 429) {
    return {
      statusMode: 'error',
      statusText: 'AI 429 rate limited · Quota reached',
      chatMessage: '⚠️ Quota Error (HTTP 429): Rate limit or quota reached.'
    };
  }
  if (err?.code === 'timeout' || err?.name === 'AbortError') {
    return {
      statusMode: 'error',
      statusText: 'AI timeout · Network error',
      chatMessage: '⚠️ Network Error: Request timed out.'
    };
  }
  if (err?.code === 'network' || err instanceof TypeError) {
    return {
      statusMode: 'error',
      statusText: 'AI network error · Connection failed',
      chatMessage: '⚠️ Network Error: Failed to connect to AI server.'
    };
  }
  return {
    statusMode: 'error',
    statusText: `AI error: ${err?.message || 'Unknown'}`,
    chatMessage: `⚠️ AI Error: ${escHtml(err?.message || 'Unknown error')} ${err?.code ? `(Code: ${err.code})` : ''}`
  };
}

function buildAiFallbackHtml(warningText, fallbackHtml) {
  return `<p><strong>${escHtml(warningText)}</strong> Using local planner fallback.</p><div style="font-size: 11px; opacity: 0.75; margin-top: 4px;">⚙️ Engine: Local Offline Planner</div><br>${fallbackHtml}`;
}

async function getAssistantResponseHtml(userInput) {
  const fallback = generateChatResponse(userInput);
  const cfg = getChatAiConfig();
  if (!cfg) {
    const cfgErr = { code: 'missing-config' };
    const details = classifyAiError(cfgErr);
    setChatAiStatus(details.statusMode, details.statusText);
    console.warn('AI chat unavailable, using local fallback:', {
      code: cfgErr.code,
      reason: 'No runtime AI config found'
    });
    return buildAiFallbackHtml(details.chatMessage, fallback);
  }
  try {
    const context = buildChatPlannerContext();
    const { text: aiText, model: usedModel, provider: usedProvider, usedFallback } = await requestAiText(userInput, context, cfg);
    if (!aiText) throw new Error('No AI text returned');
    const providerLabel = getProviderLabel(usedProvider);
    const fallbackBadge = usedFallback ? ' · fallback' : '';
    setChatAiStatus('ready', `AI ready · ${usedModel}${fallbackBadge}`);
    return formatAiTextAsHtml(aiText) + `<br><br><small style="opacity: 0.7; font-size: 11px;">⚡ Model: <strong>${escHtml(providerLabel)} · ${escHtml(usedModel)}</strong>${usedFallback ? ' (built-in fallback)' : ''}</small>`;
  } catch (err) {
    const details = classifyAiError(err);
    console.warn('AI chat unavailable, using local fallback:', err);
    setChatAiStatus(details.statusMode, details.statusText);
    return buildAiFallbackHtml(details.chatMessage, fallback);
  }
}

async function sendChatMessage() {
  const raw = chatInput.value.trim();
  if (!raw) {
    showUserAlert('Type a question for the AI Advisor before sending.', 'warning');
    chatInput?.focus();
    return;
  }
  chatInput.value = '';
  appendUserMsg(raw);
  showTyping();
  try {
    const [replyHtml] = await Promise.all([
      getAssistantResponseHtml(raw),
      sleep(MIN_TYPING_DELAY_MS + Math.random() * MAX_TYPING_JITTER_MS)
    ]);
    removeTyping();
    appendAssistantMsg(replyHtml);
  } catch (err) {
    console.error('Unexpected chat failure:', err);
    removeTyping();
    appendAssistantMsg(generateChatResponse(raw));
  }
}

function appendUserMsg(text) {
  const div = document.createElement('div');
  div.className = 'chat-msg user';
  div.innerHTML = `<div class="msg-avatar">🧑‍🎓</div><div class="msg-bubble">${escHtml(text)}</div>`;
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function appendAssistantMsg(html) {
  const div = document.createElement('div');
  div.className = 'chat-msg assistant';
  div.innerHTML = `<div class="msg-avatar">🤖</div><div class="msg-bubble">${html}</div>`;
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function showTyping() {
  const div = document.createElement('div');
  div.className = 'chat-msg assistant'; div.id = 'typing-indicator';
  div.innerHTML = `<div class="msg-avatar">🤖</div><div class="msg-bubble"><div class="typing-indicator"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div></div>`;
  chatMessages.appendChild(div); chatMessages.scrollTop = chatMessages.scrollHeight;
}
function removeTyping() { document.getElementById('typing-indicator')?.remove(); }

// ===== CHAT RESPONSE ENGINE =====
function generateChatResponse(input) {
// ==========================================
  // UPDATED COURSE CODE PARSER & LOOKUP
  // ==========================================
  const upperInput = String(input || '').toUpperCase().replace(/\s+/g, ' ');
  const activeMajor = state.selectedMajor ? getActiveMajor() : null;
  let course = null;
  let code = '';

  // First check exact codes from the active major (handles MIT-style 6.1210, HASS-H, etc.)
  if (activeMajor && activeMajor.categories) {
    const activeCourses = Object.values(activeMajor.categories).flatMap(cat => cat.courses || []);
    const matched = activeCourses.find(c => {
      const nc = normalizeCourseCode(c.code);
      if (!nc) return false;
      const escaped = nc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(?:^|[^A-Z0-9.])${escaped}(?:$|[^A-Z0-9.])`).test(upperInput);
    });
    if (matched) {
      course = matched;
      code = matched.code;
    }
  }

  const codeMatch = !course ? input.match(/\b([A-Z]{2,6})\s*(0?\d{2,3}[A-Z]?)\b/i) : null;
  if (codeMatch) {
    const dept = codeMatch[1].toUpperCase();
    const rawNum = codeMatch[2].toUpperCase();
    let paddedNum = rawNum;

    // Normalize digit padding for 3-digit catalogs (e.g., "CSE 31" -> "031")
    if (paddedNum.length === 2) paddedNum = "0" + paddedNum;
    if (paddedNum.length === 1) paddedNum = "00" + paddedNum;

    const rawCode = `${dept} ${rawNum}`;
    const paddedCode = `${dept} ${paddedNum}`;

    // Scan active major, all university majors, and global catalog (try exact first, then padded)
    course = findCourse(activeMajor, rawCode) || findCourse(activeMajor, paddedCode);
    code = course ? course.code : rawCode;
  }

  if (course || codeMatch) {
    if (!course) {
      return `<strong>${escHtml(code)}</strong> isn't explicitly found in your active curriculum catalog list. Verify the active selection in your Requirements panel.`;
    }
    
    // Track localized transcript + My Plan values out of state
    const plannedCodes = getPlannedCourseCodes();
    const prereqs = course.prereqs || [];
    const statuses = prereqs.map(p => {
      const t = findTakenEntry(p);
      if (t && t.grade !== 'F' && t.grade !== 'W' && t.grade !== 'IP') {
        return `<li>${escHtml(p)} ✅ (Completed)</li>`;
      }
      if (t && t.grade === 'IP') {
        return `<li>${escHtml(p)} ⏳ (In Progress — unlocks next term)</li>`;
      }
      if (plannedCodes.has(normalizeCourseCode(p))) {
        return `<li>${escHtml(p)} 📌 (Planned in My Plan)</li>`;
      }
      return `<li>${escHtml(p)} ❌ (Missing)</li>`;
    }).join('');
    
    const metNow = prereqsMet(prereqs);
    const metAfterIpOrPlan = prereqsMet(prereqs, { includeInProgress: true, plannedCodes });
    const verdict = metNow
      ? '✅ <strong>All clear!</strong> You have met the requirements and can schedule this course now.'
      : metAfterIpOrPlan
        ? '⏳ <strong>Ready for an upcoming term!</strong> Your In-Progress and/or My Plan prerequisites cover this course.'
        : '❌ <strong>Path locked.</strong> Complete the missing prerequisite courses shown above first.';
    return `<strong>${escHtml(course.code)} — ${escHtml(course.name)}</strong> (${course.credits} units)<br><br>
            <strong>Pathway Status Check:</strong><br>
            <ul>${statuses || '<li>No prerequisites required! Enrolls freely.</li>'}</ul><br>
            ${verdict}`;
  }
  // ==========================================
  const major = state.selectedMajor ? getActiveMajor() : null;
  const college = state.selectedCollege;
  if (!college || !major) {
    return 'Select your college and major in the <strong>Course Planner</strong> tab first, then ask me about a specific course code (like <em>CSE 100</em>) or save a Gemini API key for full advising.';
  }
  const takenList = Object.values(state.takenCourses);
  const completedCredits = takenList.reduce((sum, c) => sum + (isPassedCourse(c) ? c.credits : 0), 0);
  const planStart = getPlanningStartTerm(college);
  return `I'm running in local planner mode for <strong>${escHtml(major.name)}</strong> at <strong>${escHtml(college.name)}</strong> (${completedCredits} credits completed; planning from <strong>${escHtml(planStart ? planStart.label : 'current term')}</strong>). Ask about a specific course code (e.g. <em>${escHtml(major.categories.core?.courses?.[0]?.code || 'CS101')}</em>) to check prerequisites, or add a Gemini API key for open-ended advising.`;
}

// ===== HELPERS =====
function calculateGPA() {
  let pts = 0, wtd = 0;
  Object.values(state.takenCourses).forEach(c => {
    const p = GRADE_POINTS[c.grade];
    if (p !== null && p !== undefined) { pts += p * c.credits; wtd += c.credits; }
  });
  return wtd > 0 ? pts / wtd : 0;
}
function getAllCourseCodes(major) {
  const codes = [];
  Object.values(major.categories).forEach(cat => cat.courses.forEach(c => codes.push(c.code)));
  return codes;
}
function findCourse(major, code) {
  if (!code) return null;
  const target = normalizeCourseCode(code);
  // 1. Check passed active major
  if (major && major.categories) {
    for (const cat of Object.values(major.categories)) {
      const found = cat.courses?.find(c => normalizeCourseCode(c.code) === target);
      if (found) return found;
    }
  }

  const currentCollegeId = state.selectedCollege?.id;

  // 2. Scan all majors for the active university
  if (currentCollegeId && typeof UNIVERSITY_MAJORS !== 'undefined' && UNIVERSITY_MAJORS[currentCollegeId]) {
    for (const majorObj of Object.values(UNIVERSITY_MAJORS[currentCollegeId])) {
      if (majorObj?.categories) {
        for (const cat of Object.values(majorObj.categories)) {
          const found = cat.courses?.find(c => normalizeCourseCode(c.code) === target);
          if (found) return found;
        }
      }
    }
  }

  // 3. Scan all generic majors in MAJORS_DATA
  if (typeof MAJORS_DATA !== 'undefined') {
    for (const majorObj of Object.values(MAJORS_DATA)) {
      if (majorObj?.categories) {
        for (const cat of Object.values(majorObj.categories)) {
          const found = cat.courses?.find(c => normalizeCourseCode(c.code) === target);
          if (found) return found;
        }
      }
    }
  }

  return null;
}

// ===== INIT =====
renderCollegeList();
initCollegeDropdown();
renderMajorList();
initMajorDropdown();
const initialAiCfg = getChatAiConfig();
setChatAiStatus(initialAiCfg ? 'ready' : 'fallback', initialAiCfg ? 'AI + planner context' : 'AI missing config · Planner fallback');

// ===== GLOBAL EXPORTS FOR INLINE HTML HANDLERS =====
// app.js is loaded as type="module" so functions are scoped to the module.
// Every function referenced by onclick/oninput/onchange in the HTML must be
// explicitly assigned to window so the browser's inline handler can find it.
Object.assign(window, {
  // College selection
  filterColleges,
  selectCollege,
  clearCollege,

  // Major selection
  filterMajors,
  selectMajor,
  clearMajor,

  // Planner controls
  updatePlannerStartYear,
  updatePlannerAnchorDate,
  setSelectedPlannerTerm,
  setPlanStartTerm,
  setLoggingTerm,
  selectRecommenderTerm,

  // Req tabs / course management
  switchReqTab,
  toggleCustomCourseFields,
  addCourse,
  addQuickCustomCourse,
  removeCourse,

  // Recommendations
  GenerateRecommendations,
  generateRecommendations,

  // Tab navigation
  switchTab,

  // Semester plan
  setSemView,
  toggleTerm,
  togglePastSuggestedTerms,
  addSuggestedTermToMyPlan,
  setActiveTerm,
  editTermCourse,
  addCustomTerm,
  autoFillCustomPlanFromStartTerm,
  removeCustomTerm,
  selectCustomTargetTerm,
  checkTermCourseStatus,
  addCustomCourseToTerm,
  removeCourseFromTerm,

  // Roadmap
  filterRoadmap,
  switchRoadmapMode,
  renderPlanRoadmap,
  renderFullMap,

  // Future Recs / term schedule
  renderFutureRecsTimeline,
  renderTermScheduleRoadmap,
  toggleFutureRecsTerm,

  // Chat
  sendChatMessage,
  sendQuickQuestion,
  saveGeminiKey,
  previewApiKeyProvider,
  checkAiHealth,

  // AI course/university lookup
  lookupWithAI,
  lookupCourseWithAI,
  fetchCourseRequirementsFromAI,
  resetAiRequirementsCatalog,

  // User alerts
  showUserAlert,
});

// Initialise API key panel after DOM is ready
initApiKeyPanel();
