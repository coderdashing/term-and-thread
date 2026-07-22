
// Global wrapper so HTML onclick="GenerateRecommendations()" works (exposed via window.* block at bottom)
function GenerateRecommendations() {
  generateRecommendations();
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
  recommenderTerm: null,   // selected term from the term recommender list
  takenCourses: {},        // { code: { code, name, credits, grade } }
  recommendations: [],
  currentReqTab: 'core',
  semView: 'suggested',    // 'suggested' | 'custom'
  customTerms: [],         // [{ id, name, courses: [courseObj] }]
  expandedTerms: new Set(),// term indices that are open
  roadmapMode: 'basic',    // 'basic' | 'plan' | 'termschedule' | 'fullmap'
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

/**
 * getActiveMajor() — returns the active major object for the currently selected major + college.
 */
function getActiveMajor() {
  if (!state.selectedMajor) return null;
  return getMajorsData()[state.selectedMajor] || MAJORS_DATA[state.selectedMajor] || null;
}

/**
 * getActivePlan() — returns the quarter/semester plan for the current college + major.
 * Uses UCD_QUARTER_PLANS for UC Davis, then QUARTER_PLANS / SEMESTER_PLANS otherwise.
 */
function getActivePlan() {
  if (!state.selectedMajor || !state.selectedCollege) return null;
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
  const terms = getCollegeTerms(college);
  const startYear = getPlannerStartYear();
  const endYear = startYear + 4;
  const seq = [];
  for (let year = startYear; year <= endYear; year++) {
    terms.forEach((term, termIndex) => {
      seq.push({ key: `${year}|${termIndex}`, year, term, termIndex, label: `${term} ${year}` });
    });
  }
  return seq;
}

// ===== TERM RECOMMENDER HELPERS =====
function getConsecutiveTermsList(college) {
  if (!college) return [];
  const sequence = getPlannerTermSequence(college);
  const startKey = state.selectedTermKey;
  const now = getPlannerAnchorDate();
  const currentYear = now.getFullYear();
  const terms = getCollegeTerms(college);
  const rawIdx = getAcademicTermIndex(college, now) - 1;
  const currentTermIdx = Math.max(0, Math.min(rawIdx, terms.length - 1));
  const currentKey = `${currentYear}|${currentTermIdx}`;

  const startIndex = sequence.findIndex(item => item.key === startKey);
  const currentIndex = sequence.findIndex(item => item.key === currentKey);

  if (startIndex === -1) {
    return getRecommenderTermListFallback(college);
  }

  let endIndex = currentIndex !== -1 ? currentIndex : sequence.length - 1;
  if (endIndex < startIndex) {
    endIndex = startIndex;
  }

  return sequence.slice(startIndex, endIndex + 1).map(item => {
    const isCurrent = item.key === currentKey;
    return {
      key: item.key,
      year: item.year,
      term: item.term,
      termIndex: item.termIndex,
      label: item.label,
      isCurrent: isCurrent
    };
  });
}

function getRecommenderTermListFallback(college) {
  if (!college) return [];
  const terms = getCollegeTerms(college);
  const now = getPlannerAnchorDate();
  const currentYear = now.getFullYear();
  const rawIdx = getAcademicTermIndex(college, now) - 1;
  const currentTermIdx = Math.max(0, Math.min(rawIdx, terms.length - 1));

  let prevTermIdx = currentTermIdx - 1;
  let prevYear = currentYear;
  if (prevTermIdx < 0) {
    prevTermIdx = terms.length - 1;
    prevYear = currentYear - 1;
  }

  return [
    {
      key: `${prevYear}|${prevTermIdx}`,
      year: prevYear,
      term: terms[prevTermIdx],
      termIndex: prevTermIdx,
      label: `${terms[prevTermIdx]} ${prevYear}`,
      isCurrent: false
    },
    {
      key: `${currentYear}|${currentTermIdx}`,
      year: currentYear,
      term: terms[currentTermIdx],
      termIndex: currentTermIdx,
      label: `${terms[currentTermIdx]} ${currentYear}`,
      isCurrent: true
    }
  ];
}

function getCollegeMaxCredits(college) {
  if (!college) return 18;
  if (college.maxCreditsPerTerm) return college.maxCreditsPerTerm;
  return college.system === 'quarter' ? 20 : 18;
}

function renderTermRecommenderStep() {
  const step = document.getElementById('step-term-recommender');
  const selectEl = document.getElementById('term-recommender-select');
  if (!step || !selectEl) return;

  if (!state.selectedCollege) {
    step.classList.add('hidden');
    return;
  }
  step.classList.remove('hidden');

  const termList = getConsecutiveTermsList(state.selectedCollege);

  selectEl.innerHTML = '<option value="">— Select a term —</option>';
  termList.forEach(t => {
    const opt = document.createElement('option');
    opt.value = t.key;
    opt.textContent = t.label + (t.isCurrent ? ' (Current Term)' : '');
    selectEl.appendChild(opt);
  });

  if (state.recommenderTerm) {
    selectEl.value = state.recommenderTerm.key;
  } else {
    selectEl.value = '';
  }
}

function selectRecommenderTerm(key) {
  if (!state.selectedCollege) return;
  const termList = getConsecutiveTermsList(state.selectedCollege);
  const found = termList.find(t => t.key === key);
  if (!found) return;
  state.recommenderTerm = found;
  renderTermRecommenderStep();

  document.getElementById('step-major').classList.remove('hidden');

  if (state.selectedMajor) {
    const subtitleEl = document.getElementById('step-taken-subtitle');
    const maxCr = getCollegeMaxCredits(state.selectedCollege);
    if (subtitleEl) {
      subtitleEl.textContent = `Enter courses and grades for ${state.recommenderTerm.label}. Unit limit: ${maxCr} credits.`;
    }
    populateCourseSelect();
  }
}

function clearRecommenderTerm() {
  state.recommenderTerm = null;
  state.selectedMajor = null;
  state.takenCourses = {};
  state.recommendations = [];
  state.customTerms = [];
  termDrafts.clear();
  renderTermRecommenderStep();
  document.getElementById('selected-major-bar').style.display = 'none';
  document.getElementById('step-major').classList.add('hidden');
  document.getElementById('step-requirements').classList.add('hidden');
  document.getElementById('step-taken').classList.add('hidden');
}

function getDefaultPlannerTermKey(sequence) {
  if (!sequence.length || !state.selectedCollege) return '';
  const terms = getCollegeTerms(state.selectedCollege);
  const anchorDate = getPlannerAnchorDate();
  const anchorYear = anchorDate.getFullYear();
  const rawIdx = getAcademicTermIndex(state.selectedCollege, anchorDate) - 1;
  const anchorTermIndex = Math.max(0, Math.min(rawIdx, terms.length - 1));
  const exact = sequence.find(item => item.year === anchorYear && item.termIndex === anchorTermIndex);
  if (exact) return exact.key;
  const byYear = sequence.find(item => item.year >= anchorYear);
  return byYear ? byYear.key : sequence[0].key;
}

function renderPlannerProjection(sequence, selectedKey) {
  const projection = document.getElementById('planner-projection');
  const title = document.getElementById('planner-projection-title');
  const list = document.getElementById('planner-term-sequence');
  if (!projection || !title || !list) return;
  if (!sequence.length) {
    projection.style.display = 'none';
    list.innerHTML = '';
    return;
  }
  const startYear = sequence[0].year;
  const endYear = sequence[sequence.length - 1].year;
  projection.style.display = 'block';
  title.textContent = `Projected compulsory terms (${startYear}–${endYear})`;
  list.innerHTML = sequence.map(item => `
    <span class="planner-term-chip${item.key === selectedKey ? ' selected' : ''}">${escHtml(item.label)}</span>
  `).join('');
}

function getAcademicTermIndex(college, date = new Date()) {
  if (!college) return 1;
  const month = date.getMonth() + 1;
  const termMonths = college.system === 'quarter' ? [1, 4, 7, 10] : [1, 3, 8];
  let idx = 0;
  while (idx < termMonths.length && month >= termMonths[idx]) idx++;
  return Math.max(1, idx);
}

function getPlanForCurrentSelection() {
  if (!state.selectedCollege || !state.selectedMajor) return null;
  const isQ = state.selectedCollege.system === 'quarter';
  return isQ ? QUARTER_PLANS[state.selectedMajor] : SEMESTER_PLANS[state.selectedMajor];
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

function syncPlannerStateFromTerms() {
  const taken = {};
  state.customTerms.forEach(term => {
    (term.courses || []).forEach(c => {
      taken[c.code] = { code: c.code, name: c.name, credits: c.credits, grade: c.grade || 'A' };
    });
  });
  state.takenCourses = taken;
  renderRequirements(state.currentReqTab);
  populateCourseSelect();
  updateTakenList();
  updateProgress();
  generateRecommendations();
  if (state.semView === 'suggested') renderSuggestedTimeline(state.selectedCollege?.system === 'quarter');
}

function rebuildTermsFromPlan() {
  const plan = getPlanForCurrentSelection();
  if (!plan || !state.selectedCollege || !state.selectedMajor) return;
  const startN = Math.min(plan.terms.length, getAcademicTermIndex(state.selectedCollege, new Date()));
  const terms = [];
  plan.terms.forEach(term => {
    const termCourses = term.courses
      .map(code => {
        if (code.startsWith('ELEC') || code === 'GEN-ELEC') {
          return { code, name: code === 'GEN-ELEC' ? 'Free Elective' : `Elective ${code}`, credits: 3, grade: 'A' };
        }
        return getCourseEntry(code, 'A');
      })
      .filter(Boolean);
    terms.push({
      id: term.n,
      name: getTermLabel(term.n, state.selectedCollege.system === 'quarter'),
      courses: termCourses,
      locked: term.n < startN,
      status: term.n < startN ? 'completed' : term.n === startN ? 'current' : 'planned'
    });
  });
  state.customTerms = terms;
  state.expandedTerms = new Set(terms.filter(t => t.status !== 'completed').map(t => t.id));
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
  const terms = getCollegeTerms(state.selectedCollege);
  const sequence = getPlannerTermSequence(state.selectedCollege);
  termSelect.innerHTML = '<option value="">— Select a start term —</option>';
  sequence.forEach(item => {
    const opt = document.createElement('option');
    opt.value = item.key;
    opt.textContent = item.label;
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
    plannerSummary.textContent = `${systemLabel} system · ${terms.join(' · ')} · term-first planning`;
  }
  renderPlannerProjection(sequence, state.selectedTermKey);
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
}

function updatePlannerStartYear(value) {
  const parsed = parseInt(value, 10);
  state.plannerStartYear = Number.isFinite(parsed) ? String(parsed) : '';
  state.selectedTermKey = null;
  state.selectedTerm = null;
  state.selectedTermYear = null;
  populateTermSelect();
}

function updatePlannerAnchorDate(value) {
  state.plannerAnchorDate = value || '';
  state.selectedTermKey = null;
  state.selectedTerm = null;
  state.selectedTermYear = null;
  populateTermSelect();
}

function selectCollege(id) {
  state.selectedCollege = COLLEGES_DATA.find(c => c.id === id);
  state.selectedTerm = null;
  state.selectedTermYear = null;
  state.selectedTermKey = null;
  state.plannerAnchorDate = formatDateInput(new Date());
  state.plannerStartYear = String(new Date().getFullYear());

  const dropdown = document.getElementById('college-dropdown');
  if (dropdown) {
    dropdown.style.display = 'none';
    dropdown.classList.remove('open');
  }

  renderCollegeList(document.getElementById('college-search').value);
  const col = state.selectedCollege;
  const isQ = col.system === 'quarter';
  document.getElementById('selected-college-bar').style.display = 'flex';
  document.getElementById('sel-college-name').textContent = col.name;
  document.getElementById('sel-college-location').textContent = col.location;
  document.getElementById('system-icon').textContent = isQ ? '🗓️' : '📅';
  document.getElementById('system-label').textContent = isQ
    ? `Quarter System · ${col.terms.join(', ')}`
    : `Semester System · ${col.terms.join(', ')}`;
  document.getElementById('college-badge').style.display = 'flex';
  document.getElementById('badge-college-name').textContent = col.name;
  const pill = document.getElementById('badge-system');
  pill.textContent = isQ ? 'Quarter' : 'Semester';
  pill.className = 'system-pill' + (isQ ? ' quarter' : '');
  populateTermSelect();
  state.recommenderTerm = null;
  renderTermRecommenderStep();
  // Major selection is gated behind term selection
  document.getElementById('step-major').classList.add('hidden');
  document.getElementById('step-requirements').classList.add('hidden');
  document.getElementById('step-taken').classList.add('hidden');
}

function clearCollege() {
  state.selectedCollege = null;
  state.selectedTerm = null;
  state.selectedTermYear = null;
  state.selectedTermKey = null;
  state.plannerStartYear = '';
  state.plannerAnchorDate = '';
  state.recommenderTerm = null;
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
  document.getElementById('step-term-recommender').classList.add('hidden');
  document.getElementById('step-major').classList.add('hidden');
  document.getElementById('step-requirements').classList.add('hidden');
  document.getElementById('step-taken').classList.add('hidden');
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
  if (subtitleEl && state.recommenderTerm && state.selectedCollege) {
    const maxCr = getCollegeMaxCredits(state.selectedCollege);
    subtitleEl.textContent =
      `Enter courses and grades for ${state.recommenderTerm.label}. Unit limit: ${maxCr} credits.`;
  } else if (subtitleEl) {
    subtitleEl.textContent = 'Enter your completed courses and grades.';
  }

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
  if (!cat) { content.innerHTML = '<p style="color:var(--text-muted);font-size:14px;">No data.</p>'; return; }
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
      gradeHtml = `<span class="req-grade-badge ${cls}">${taken.grade}</span>`;
    } else if (isIP) {
      statusIcon = '⏳';
      gradeHtml = `<span class="req-grade-badge mid">In Progress</span>`;
    }
    item.innerHTML = `
      <span class="req-status">${statusIcon}</span>
      <span class="req-course-code">${course.code}</span>
      <span class="req-course-name">${course.name}${course.note ? ` <em style="font-size:11px;color:var(--text-muted)">(${course.note})</em>` : ''}</span>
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
  primaryGrp.label = `⭐ ${major.name} Requirements`;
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
  if (!sel || !sel.value) { sel?.focus(); return; }

  let code = '';
  let name = '';
  let credits = 3;

  if (sel.value === '__custom__') {
    const codeInput = document.getElementById('custom-course-code-input');
    const nameInput = document.getElementById('custom-course-name-input');
    const unitsInput = document.getElementById('custom-course-units-input');
    
    code = (codeInput?.value || '').trim().toUpperCase();
    if (!code) { codeInput?.focus(); return; }
    name = (nameInput?.value || '').trim() || code;
    credits = parseInt(unitsInput?.value || '4', 10) || 4;
    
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

  const termKey = state.recommenderTerm ? state.recommenderTerm.key : '';
  const termLabel = state.recommenderTerm ? state.recommenderTerm.label : '';

  state.takenCourses[code] = {
    code,
    name,
    credits,
    grade: gradeEl.value,
    termKey: termKey,
    termLabel: termLabel,
    prereqs: []
  };
  populateCourseSelect();
  updateTakenList();
  renderRequirements(state.currentReqTab);
  if (state.semView === 'suggested') renderSuggestedTimeline(state.selectedCollege?.system === 'quarter');
  sel.value = '';
}

async function addQuickCustomCourse() {
  const codeInput = document.getElementById('quick-custom-code-input');
  const nameInput = document.getElementById('quick-custom-name-input');
  const gradeEl = document.getElementById('quick-custom-grade-select');
  const statusEl = document.getElementById('quick-custom-status');
  if (!codeInput) return;

  const rawCode = codeInput.value.trim().toUpperCase();
  if (!rawCode) { codeInput.focus(); return; }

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
    if (cfg && cfg.provider === 'gemini') {
      if (statusEl) {
        statusEl.style.display = 'block';
        statusEl.style.color = '#fbbf24';
        statusEl.innerHTML = `⏳ <em>${rawCode}</em> not in local catalog list. Checking Gemini AI for catalog details at ${collegeName}…`;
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
        statusMessage = `⚠️ <strong>AI Connection Error:</strong> Could not verify <em>${rawCode}</em> via Gemini API (${escHtml(err?.message || 'Offline or quota limit')}). Added as custom ${finalCredits}-unit course.`;
      }
    } else {
      // No API key configured
      finalName = finalName || rawCode;
      statusMessage = `ℹ️ <strong>Not in preset catalog:</strong> Added <em>${rawCode}</em> as a custom ${finalCredits}-unit course. <em>(Save a Gemini key in AI Advisor tab for live AI catalog verification)</em>`;
    }
  }

  const termKey = state.recommenderTerm ? state.recommenderTerm.key : '';
  const termLabel = state.recommenderTerm ? state.recommenderTerm.label : '';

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
  if (state.semView === 'suggested') renderSuggestedTimeline(state.selectedCollege?.system === 'quarter');
}

function removeCourse(code) {
  delete state.takenCourses[code];
  populateCourseSelect();
  updateTakenList();
  renderRequirements(state.currentReqTab);
  if (state.semView === 'suggested') renderSuggestedTimeline(state.selectedCollege?.system === 'quarter');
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

  const consecutiveTerms = getConsecutiveTermsList(state.selectedCollege);
  consecutiveTerms.forEach(t => {
    grouped[t.key] = { label: t.label, courses: [] };
  });

  const fallbackKey = 'other';
  grouped[fallbackKey] = { label: 'Other/Unassigned', courses: [] };

  entries.forEach(c => {
    const key = c.termKey || fallbackKey;
    if (!grouped[key]) {
      grouped[key] = { label: c.termLabel || 'Other/Unassigned', courses: [] };
    }
    grouped[key].courses.push(c);
  });

  consecutiveTerms.forEach(t => {
    const group = grouped[t.key];
    if (!group || group.courses.length === 0) return;

    const groupDiv = document.createElement('div');
    groupDiv.className = 'taken-term-group';
    groupDiv.innerHTML = `<div class="taken-term-title">${escHtml(group.label)}</div>`;

    group.courses.forEach(c => {
      const div = document.createElement('div');
      div.className = 'taken-item';
      const gcls = c.grade.startsWith('A') ? 'A' : c.grade.startsWith('B') ? 'B' : c.grade.startsWith('C') ? 'C' : (c.grade === 'D' || c.grade === 'F') ? 'D' : 'W';
      div.innerHTML = `
        <span class="taken-code">${c.code}</span>
        <span class="taken-name">${c.name}</span>
        <span class="taken-credits">${c.credits} cr</span>
        <span class="grade-pill grade-${gcls}">${c.grade}</span>
        <button class="btn-icon" onclick="removeCourse('${c.code}')" title="Remove">✕</button>
      `;
      groupDiv.appendChild(div);
    });

    list.insertBefore(groupDiv, empty);
  });

  const fallback = grouped[fallbackKey];
  if (fallback && fallback.courses.length > 0) {
    const groupDiv = document.createElement('div');
    groupDiv.className = 'taken-term-group';
    groupDiv.innerHTML = `<div class="taken-term-title">${escHtml(fallback.label)}</div>`;

    fallback.courses.forEach(c => {
      const div = document.createElement('div');
      div.className = 'taken-item';
      const gcls = c.grade.startsWith('A') ? 'A' : c.grade.startsWith('B') ? 'B' : c.grade.startsWith('C') ? 'C' : (c.grade === 'D' || c.grade === 'F') ? 'D' : 'W';
      div.innerHTML = `
        <span class="taken-code">${c.code}</span>
        <span class="taken-name">${c.name}</span>
        <span class="taken-credits">${c.credits} cr</span>
        <span class="grade-pill grade-${gcls}">${c.grade}</span>
        <button class="btn-icon" onclick="removeCourse('${c.code}')" title="Remove">✕</button>
      `;
      groupDiv.appendChild(div);
    });

    list.insertBefore(groupDiv, empty);
  }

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
function prereqsMet(prereqs) {
  return prereqs.every(pre => {
    const t = state.takenCourses[pre];
    return t && t.grade !== 'W' && t.grade !== 'F' && t.grade !== 'IP';
  });
}

function generateRecommendations() {
  if (!state.selectedMajor) return;
  const major = getActiveMajor();
  const taken = state.takenCourses;
  const recs = [];
  Object.values(taken).forEach(c => {
    const pts = GRADE_POINTS[c.grade];
    if (pts !== null && pts !== undefined && pts < 2.0) {
      recs.push({ code: c.code, name: c.name, credits: c.credits, type: 'retake', priority: 'retake',
        reason: `You received a ${c.grade}. Retaking will improve your GPA and strengthen your foundation.`, tags: ['retake'] });
    }
  });
  (major.categories.core?.courses || []).forEach(course => {
    if (course.code === 'GEN-ELEC') return;
    const t = taken[course.code];
    if (t && t.grade !== 'F' && t.grade !== 'W') return;
    if (!prereqsMet(course.prereqs)) return;
    const diff = COURSE_DIFFICULTY[course.code] || 'medium';
    recs.push({ code: course.code, name: course.name, credits: course.credits, type: 'required', priority: 'high',
      reason: `Required for ${major.name}. Prerequisites are met!`, tags: ['required', diff] });
  });
  (major.categories.general?.courses || []).forEach(course => {
    if (course.code === 'GEN-ELEC') return;
    const t = taken[course.code];
    if (t && t.grade !== 'F' && t.grade !== 'W') return;
    if (!prereqsMet(course.prereqs)) return;
    recs.push({ code: course.code, name: course.name, credits: course.credits, type: 'required', priority: 'medium',
      reason: `General education requirement. Typically lighter workload.`, tags: ['required'] });
  });
  const electives = major.categories.electives?.courses || [];
  const takenElec = electives.filter(e => taken[e.code] && taken[e.code].grade !== 'F' && taken[e.code].grade !== 'W');
  const elecNeeded = (major.categories.electives?.required || 0) - takenElec.length;
  if (elecNeeded > 0) {
    electives.forEach(course => {
      const t = taken[course.code];
      if (t && t.grade !== 'F' && t.grade !== 'W') return;
      if (!prereqsMet(course.prereqs)) return;
      recs.push({ code: course.code, name: course.name, credits: course.credits, type: 'elective', priority: 'low',
        reason: `Elective option. You need ${elecNeeded} more elective(s).`, tags: ['elective'] });
    });
  }
  const order = { retake: 0, high: 1, medium: 2, low: 3 };
  recs.sort((a, b) => order[a.priority] - order[b.priority]);
  state.recommendations = recs;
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
  const taken = state.takenCourses;

  // All course codes already in the user's custom semester plan
  const plannedCodes = new Set(
    state.customTerms.flatMap(t => t.courses.map(c => c.code))
  );

  const recs = [];

  // Required core: skip if already passed OR already planned
  (major.categories.core?.courses || []).forEach(course => {
    if (course.code === 'GEN-ELEC') return;
    const t = taken[course.code];
    if (t && t.grade !== 'F' && t.grade !== 'W') return;
    if (plannedCodes.has(course.code)) return;
    if (!prereqsMet(course.prereqs)) return;
    recs.push({ ...course, type: 'required', priority: 'high',
      reason: `Required for ${major.name}. Not yet taken or in your plan.` });
  });

  // General education: same logic
  (major.categories.general?.courses || []).forEach(course => {
    if (course.code === 'GEN-ELEC') return;
    const t = taken[course.code];
    if (t && t.grade !== 'F' && t.grade !== 'W') return;
    if (plannedCodes.has(course.code)) return;
    if (!prereqsMet(course.prereqs)) return;
    recs.push({ ...course, type: 'required', priority: 'medium',
      reason: `Gen Ed requirement. Not yet taken or in your plan.` });
  });

  // Electives: subtract both taken and planned from how many are still needed
  const electives   = major.categories.electives?.courses || [];
  const takenElec   = electives.filter(e => taken[e.code] && taken[e.code].grade !== 'F' && taken[e.code].grade !== 'W');
  const plannedElec = electives.filter(e => plannedCodes.has(e.code));
  const elecNeeded  = (major.categories.electives?.required || 0) - takenElec.length - plannedElec.length;
  if (elecNeeded > 0) {
    electives.forEach(course => {
      const t = taken[course.code];
      if (t && t.grade !== 'F' && t.grade !== 'W') return;
      if (plannedCodes.has(course.code)) return;
      if (!prereqsMet(course.prereqs)) return;
      recs.push({ ...course, type: 'elective', priority: 'low',
        reason: `Elective option. Still need ${elecNeeded} more beyond your plan.` });
    });
  }

  const order = { high: 0, medium: 1, low: 2 };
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

  const groups = { high: [], medium: [], low: [] };
  recs.forEach(r => groups[r.priority].push(r));
  const labels = {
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
  // Starts from takenCourses (already passed), grows as we walk through terms
  const completedCodes = new Set(
    Object.values(state.takenCourses)
      .filter(c => c.grade !== 'F' && c.grade !== 'W' && c.grade !== 'IP')
      .map(c => c.code)
  );

  // Codes already placed in some term (to avoid duplicate suggestions)
  const allPlannedCodes = new Set(
    state.customTerms.flatMap(t => t.courses.map(c => c.code))
  );

  state.customTerms.forEach((term, idx) => {
    const block = document.createElement('div');
    block.className = 'fullmap-term-block';

    const credCount = term.courses.reduce((s, c) => s + (c.credits || 0), 0);
    const isEmpty   = term.courses.length === 0;

    // Header
    const header = document.createElement('div');
    header.className = 'fullmap-term-header';
    header.innerHTML = `
      <div class="fullmap-term-title">
        <span class="fullmap-term-name">${escHtml(term.name)}</span>
        ${isEmpty ? '<span class="fullmap-badge-empty">Empty</span>' : ''}
      </div>
      <span class="fullmap-term-credits">${credCount} cr</span>`;
    block.appendChild(header);

    const body = document.createElement('div');
    body.className = 'fullmap-term-body';

    if (!isEmpty) {
      // Render planned courses as solid rec-cards
      term.courses.forEach(c => {
        const card = document.createElement('div');
        card.className = 'rec-card fullmap-planned-card';
        card.innerHTML = `
          <div class="rec-priority-dot priority-high"></div>
          <div class="rec-info">
            <div class="rec-code">${c.code}</div>
            <div class="rec-name">${c.name}</div>
            <div class="rec-reason">Planned for this term</div>
          </div>
          <div class="rec-credits">${c.credits} cr</div>`;
        body.appendChild(card);
      });
    } else {
      // Find courses whose prereqs are met by completedCodes so far
      // and that aren't already placed in another term
      const suggestions = allMajorCourses.filter(c => {
        if (allPlannedCodes.has(c.code)) return false;          // already in plan
        if (completedCodes.has(c.code))  return false;          // already taken
        return (c.prereqs || []).every(pre => completedCodes.has(pre)); // prereqs met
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
              <div class="rec-code">${c.code}</div>
              <div class="rec-name">${c.name}</div>
              <div class="rec-reason">Prerequisites met by this point in your plan</div>
            </div>
            <div class="rec-credits">${c.credits} cr</div>`;
          body.appendChild(card);
        });
      }
    }

    block.appendChild(body);
    listEl.appendChild(block);

    // After processing this term, mark its planned courses as completed
    // so subsequent terms can use them as met prerequisites
    term.courses.forEach(c => completedCodes.add(c.code));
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
        const lbl = tag === 'hard' ? '⚠ Challenging' : tag === 'medium' ? 'Medium Difficulty' : tag;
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
  const isQ = state.selectedCollege.system === 'quarter';
  const termLabelWord = isQ ? 'quarters' : 'semesters';
  document.getElementById('custom-term-label').textContent = termLabelWord;
  document.getElementById('sem-plan-subtitle').textContent =
    `View the suggested ${termLabelWord} schedule for ${getActiveMajor()?.name} at ${state.selectedCollege.name}.`;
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

function renderSuggestedTimeline(isQ) {
  const plan = getActivePlan();
  if (!plan) return;
  const major = getActiveMajor();
  const timeline = document.getElementById('sem-timeline');
  timeline.innerHTML = '';
  const taken = state.takenCourses;
  const currentTermN = Math.min(plan.terms.length, getAcademicTermIndex(state.selectedCollege, new Date()));
  plan.terms.forEach(term => {
    const isCurrent = term.n === currentTermN;
    const isPast = term.n < currentTermN;
    const block = document.createElement('div');
    block.className = 'sem-term-block' + (isCurrent ? ' current-term' : '') + (isPast ? ' past-term' : '');
    const label = getTermLabel(term.n, isQ);
    const yearLabel = getYearLabel(term.n, isQ);
    let termCredits = 0, termDone = 0;
    const courseRows = term.courses.map(code => {
      const isElec = code.startsWith('ELEC');
      const isGenElec = code === 'GEN-ELEC';
      if (isElec || isGenElec) {
        return { code, name: isElec ? `Technical Elective ${code.replace('ELEC','#')}` : 'Free Elective', credits: 3, status: isPast ? 'done' : 'pending' };
      }
      const course = findCourse(major, code);
      if (!course) return null;
      termCredits += course.credits;
      const t = taken[course.code];
      let status = isPast ? 'done' : 'pending';
      if (t) {
        const pts = GRADE_POINTS[t.grade];
        if (t.grade === 'IP' && isCurrent) status = 'inprogress';
        else if (pts !== null && pts !== undefined && pts < 2.0) status = 'retake';
        else if (t.grade !== 'W' && t.grade !== 'F') { status = 'done'; termDone++; }
      } else if (isCurrent) {
        status = 'pending';
      }
      if (isPast && status === 'pending') status = 'done';
      return { ...course, status, grade: t?.grade };
    }).filter(Boolean);
    const completedCount = courseRows.filter(r => r.status === 'done' || r.status === 'inprogress').length;
    const pct = courseRows.length > 0 ? Math.round((completedCount / courseRows.length) * 100) : 0;
    const isExpanded = state.expandedTerms.has(term.n) || isCurrent;
    block.innerHTML = `
      <div class="sem-term-header" onclick="toggleTerm(${term.n})">
        <div class="sem-term-label">
          ${label}
          <span class="term-year-badge">${yearLabel}</span>
          ${isCurrent ? '<span class="term-current-badge">Current</span>' : ''}
          ${isPast ? '<span class="term-current-badge term-completed-badge">Completed</span>' : ''}
        </div>
        <div class="sem-term-meta">
          <span class="term-credit-count">${termCredits} credits</span>
          <span class="term-status-pct">${completedCount}/${courseRows.length} done</span>
          <span class="sem-term-toggle">${isExpanded ? '▲' : '▼'}</span>
        </div>
      </div>
      <div class="sem-term-body ${isExpanded ? '' : 'collapsed'}" id="term-body-${term.n}">
        <div class="term-controls">
          <button class="btn-ghost term-action-btn" onclick="setActiveTerm(${term.n})">Add to this term</button>
          <button class="btn-ghost term-action-btn" onclick="toggleTerm(${term.n})">${isExpanded ? 'Hide' : 'Show'} term</button>
        </div>
        ${courseRows.map(c => {
          const pts = c.grade ? GRADE_POINTS[c.grade] : null;
          const gradeCls = pts === null ? '' : pts < 2.0 ? 'low' : pts < 3.0 ? 'mid' : '';
          const gradeHtml = c.grade && c.grade !== 'IP' ? `<span class="sem-course-grade ${gradeCls}">${c.grade}</span>` : c.grade === 'IP' ? '<span class="sem-course-grade mid">IP</span>' : '';
          return `
            <div class="sem-course-row status-${c.status}">
              <span class="sem-course-code">${c.code}</span>
              <span class="sem-course-name">${c.name}</span>
              <span class="sem-course-credits">${c.credits} cr</span>
              ${gradeHtml}
              <button class="btn-icon" onclick="editTermCourse(${term.n}, '${c.code}')" title="Edit course">✎</button>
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
  const startIdx = state.customTerms.findIndex(t => t.status !== 'completed' && !t.locked);
  if (startIdx === -1) return state.customTerms.length ? [] : [];
  return state.customTerms.slice(startIdx);
}

function buildMajorCoursePool(completedCodes) {
  if (!state.selectedMajor) return [];
  const major = getActiveMajor();
  const prioritized = [];
  const catPriority = { core: 'high', general: 'medium', electives: 'low' };
  Object.entries(major.categories).forEach(([catKey, cat]) => {
    (cat.courses || []).forEach(c => {
      if (c.code === 'GEN-ELEC' || c.code.startsWith('ELEC')) return;
      if (completedCodes.has(c.code)) return;
      prioritized.push({ ...c, priority: catPriority[catKey] || 'low', catKey });
    });
  });
  return prioritized;
}

function pickRecommendedForTerm(prioritized, placedCodes, maxCr, existingCredCount) {
  const available = prioritized.filter(c => {
    if (placedCodes.has(c.code)) return false;
    return (c.prereqs || []).every(pre => placedCodes.has(pre));
  });
  if (!available.length) return [];

  const order = { high: 0, medium: 1, low: 2 };
  available.sort((a, b) => order[a.priority] - order[b.priority]);

  let credCount = existingCredCount;
  const picked = [];
  for (const c of available) {
    if (credCount + c.credits > maxCr) continue;
    picked.push({ ...c, source: 'recommended' });
    placedCodes.add(c.code);
    credCount += c.credits;
  }
  return picked;
}

/**
 * generateFutureRecsTimeline — walks future terms in order, chaining prereqs.
 * Honors courses already placed in My Plan (customTerms) before auto-filling gaps.
 */
function generateFutureRecsTimeline() {
  if (!state.selectedCollege || !state.selectedMajor) return { terms: [], plannedCount: 0 };
  const major = getActiveMajor();
  const maxCr = getCollegeMaxCredits(state.selectedCollege);

  const completedCodes = new Set(
    Object.values(state.takenCourses)
      .filter(c => c.grade !== 'F' && c.grade !== 'W' && c.grade !== 'IP')
      .map(c => c.code)
  );

  const alignedPlanTerms = getFutureAlignedCustomTerms();
  const plannedCount = new Set(
    alignedPlanTerms.flatMap(t => (t.courses || []).map(c => c.code))
  ).size;

  const prioritized = buildMajorCoursePool(completedCodes);

  const now = getPlannerAnchorDate();
  const currentYear = now.getFullYear();
  const terms = getCollegeTerms(state.selectedCollege);
  const rawIdx = getAcademicTermIndex(state.selectedCollege, now) - 1;
  const currentTermIdx = Math.max(0, Math.min(rawIdx, terms.length - 1));
  const currentKey = `${currentYear}|${currentTermIdx}`;

  const sequence = getPlannerTermSequence(state.selectedCollege);
  let startIdx = sequence.findIndex(item => item.key === currentKey);
  if (startIdx === -1) startIdx = 0;
  const futureSequence = sequence.slice(startIdx);

  const termResults = [];
  const placedCodes = new Set(completedCodes);

  for (let idx = 0; idx < futureSequence.length; idx++) {
    const termItem = futureSequence[idx];
    const planTerm = alignedPlanTerms[idx];
    const plannedCourses = (planTerm?.courses || []).map(c => ({
      code: c.code,
      name: c.name,
      credits: c.credits,
      priority: 'high',
      source: 'plan',
      prereqs: findCourse(getActiveMajor(), c.code)?.prereqs || []
    }));

    let credCount = plannedCourses.reduce((s, c) => s + c.credits, 0);
    plannedCourses.forEach(c => placedCodes.add(c.code));

    const recommended = pickRecommendedForTerm(prioritized, placedCodes, maxCr, credCount);
    credCount += recommended.reduce((s, c) => s + c.credits, 0);

    const termCourses = [...plannedCourses, ...recommended];
    const empty = termCourses.length === 0;

    termResults.push({
      termLabel: termItem.label,
      termKey: termItem.key,
      planTermName: planTerm?.name || '',
      courses: termCourses,
      credCount,
      plannedInTerm: plannedCourses.length,
      recommendedInTerm: recommended.length,
      empty
    });

    const remaining = prioritized.filter(c => !placedCodes.has(c.code));
    const hasMorePlanTerms = idx < alignedPlanTerms.length - 1;
    if (remaining.length === 0 && !hasMorePlanTerms) break;
    if (empty && remaining.length > 0 && !hasMorePlanTerms) {
      const canScheduleLater = remaining.some(c =>
        !(c.prereqs || []).every(pre => placedCodes.has(pre))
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
          ${isFirst ? '<span class="futurerec-badge-next">Next Up</span>' : ''}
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
              const meta = isPlanned
                ? { label: 'In Your Plan', dotClass: 'priority-high', icon: '📌' }
                : (priorityMeta[c.priority] || priorityMeta.low);
              return `
                <div class="futurerec-course-row${isPlanned ? ' futurerec-planned-row' : ''}">
                  <div class="rec-priority-dot ${meta.dotClass}"></div>
                  <div class="futurerec-course-info">
                    <div class="futurerec-course-code">${escHtml(c.code)}</div>
                    <div class="futurerec-course-name">${escHtml(c.name)}</div>
                    ${c.prereqs && c.prereqs.length ? `<div class="futurerec-prereqs">Prereqs: ${c.prereqs.map(p => escHtml(p)).join(', ')}</div>` : ''}
                  </div>
                  <div class="futurerec-course-meta">
                    <span class="futurerec-priority-tag ${isPlanned ? 'priority-tag-plan' : `priority-tag-${c.priority}`}">${meta.icon} ${meta.label}</span>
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
  const term = state.customTerms.find(t => t.id === termId);
  if (!term) return;
  const existing = term.courses.find(c => c.code === code);
  if (!existing) return;
  const newGrade = prompt(`Set grade for ${code} in ${term.name} (A, B+, C, F, W, IP):`, existing.grade || 'A');
  if (!newGrade) return;
  existing.grade = newGrade.trim().toUpperCase();
  syncPlannerStateFromTerms();
  renderSuggestedTimeline(state.selectedCollege?.system === 'quarter');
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
  // Start with an empty custom plan instead of pre-populating from the suggested plan
  state.customTerms = [];
  _customTermCounter = 0;
  renderSemesterPlan();
}

function addCustomTerm() {
  if (!state.selectedCollege) return;
  const col = state.selectedCollege;
  state.customTerms.push({ id: _customTermCounter++, name: `${col.terms[state.customTerms.length % col.terms.length]} — Term ${state.customTerms.length + 1}`, courses: [] });
  renderCustomPlan();
}

function removeCustomTerm(id) {
  state.customTerms = state.customTerms.filter(t => t.id !== id);
  renderCustomPlan();
}

function addCourseToTerm(termId, code) {
  const term = state.customTerms.find(t => t.id === termId);
  if (!term) return;
  const major = getActiveMajor();
  const course = findCourse(major, code);
  if (!course) return;
  if (term.courses.some(c => c.code === code)) return;
  term.courses.push({ code: course.code, name: course.name, credits: course.credits, grade: 'A' });
  termDrafts.set(termId, term.courses);
  renderCustomPlan();
  syncPlannerStateFromTerms();
}

function removeCourseFromTerm(termId, code) {
  const term = state.customTerms.find(t => t.id === termId);
  if (!term) return;
  term.courses = term.courses.filter(c => c.code !== code);
  renderCustomPlan();
  syncPlannerStateFromTerms();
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
    if (cfg && cfg.provider === 'gemini') {
      msg = `ℹ️ <em>${rawCode}</em> is not in local preset catalog. Clicking '+ Add to Term' will check Gemini AI for catalog details at ${collegeName}.`;
    } else {
      msg = `⚠️ <em>${rawCode}</em> is not in local preset catalog (will add as custom 4-unit course). Save a Gemini key in AI Advisor for live catalog verification.`;
    }
  }

  statusEl.style.display = 'block';
  statusEl.style.color = isGood ? 'var(--green, #34d399)' : '#fbbf24';
  statusEl.innerHTML = msg;
}

function renderCustomPlan() {
  const container = document.getElementById('custom-terms-list');
  container.innerHTML = '';
  const scheduledCodes = new Set(state.customTerms.flatMap(t => t.courses.map(c => c.code)));
  state.customTerms.forEach(term => {
    const termEl = document.createElement('div');
    termEl.className = 'custom-term';
    const credCount = term.courses.reduce((s, c) => s + c.credits, 0);
    const statusClass = term.locked ? 'locked-term' : term.status === 'current' ? 'current-term-card' : '';
    const savedMsg = termStatusMessages.get(term.id) || '';

    termEl.innerHTML = `
      <div class="custom-term-header ${statusClass}">
        <div class="custom-term-title-wrap">
          <input type="text" class="custom-term-name-input" value="${escHtml(term.name)}"
            oninput="updateTermName(${term.id}, this.value)" placeholder="Term name…" />
          <span class="custom-term-state">${term.status === 'completed' ? 'Completed' : term.status === 'current' ? 'Current' : 'Planned'}</span>
        </div>
        <span class="custom-term-credits-badge">${credCount} credits</span>
        <button class="btn-icon" onclick="removeCustomTerm(${term.id})" title="Remove term">✕</button>
      </div>
      <div class="custom-term-courses" id="custom-courses-${term.id}">
        ${term.courses.length === 0
          ? '<div class="custom-term-empty">No courses in this term yet. Click a course below or enter a code below.</div>'
          : term.courses.map(c => `
              <div class="custom-course-chip">
                <span class="custom-chip-code">${c.code}</span>
                <span class="custom-chip-name">${c.name !== c.code ? c.name : ''}</span>
                <span class="custom-chip-credits">${c.credits} cr</span>
                <span class="custom-chip-grade" style="font-size:11px;padding:1px 5px;border-radius:4px;background:rgba(99,102,241,0.15);color:var(--primary);font-weight:600;">${c.grade || 'A'}</span>
                <button class="custom-chip-remove" onclick="removeCourseFromTerm(${term.id},'${c.code}')">✕</button>
              </div>`).join('')}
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
            <option value="A+" >A+</option>
            <option value="A" selected>A</option>
            <option value="A-">A-</option>
            <option value="B+">B+</option>
            <option value="B" >B</option>
            <option value="B-">B-</option>
            <option value="C+">C+</option>
            <option value="C" >C</option>
            <option value="C-">C-</option>
            <option value="D" >D</option>
            <option value="F" >F</option>
            <option value="W" >W</option>
            <option value="IP">IP</option>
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
  if (!rawCode) { input.focus(); return; }

  const term = state.customTerms.find(t => t.id === termId);
  if (!term) return;

  if (term.courses.some(c => c.code === rawCode)) {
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
    if (cfg && cfg.provider === 'gemini') {
      if (statusEl) {
        statusEl.style.display = 'block';
        statusEl.style.color = '#fbbf24';
        statusEl.innerHTML = `⏳ <em>${rawCode}</em> not in local catalog list. Checking Gemini AI for catalog details at ${collegeName}…`;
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
        statusMessage = `⚠️ <strong>AI Connection Error:</strong> Could not verify <em>${rawCode}</em> via Gemini API (${escHtml(err?.message || 'Offline or quota limit')}). Added as custom ${finalCredits}-unit course.`;
      }
    } else {
      // No API key configured
      finalName = userTitle || rawCode;
      statusMessage = `ℹ️ <strong>Not in preset catalog:</strong> Added <em>${rawCode}</em> as custom ${finalCredits}-unit course. <em>(Save a Gemini key in AI Advisor tab for live AI catalog verification)</em>`;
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
  syncPlannerStateFromTerms();
}

function renderCoursePool(scheduledCodes) {
  if (!state.selectedMajor) return;
  const major = getActiveMajor();
  const taken = state.takenCourses;
  const pool = document.getElementById('course-pool');
  pool.innerHTML = '';
  const allCourses = [];
  Object.values(major.categories).forEach(cat => {
    cat.courses.forEach(c => {
      if (c.code === 'GEN-ELEC') return;
      const t = taken[c.code];
      if (t && t.grade !== 'F' && t.grade !== 'W') return;
      allCourses.push(c);
    });
  });
  const available = allCourses.filter(c => !scheduledCodes.has(c.code));
  document.getElementById('pool-count').textContent = available.length;
  if (!available.length) {
    pool.innerHTML = '<p style="color:var(--text-muted);font-size:13px;grid-column:1/-1">All available courses have been scheduled! 🎉</p>';
    return;
  }
  const termId = state.customTerms.length > 0 ? state.customTerms[state.customTerms.length - 1].id : null;
  available.forEach(c => {
    const locked = !prereqsMet(c.prereqs);
    const card = document.createElement('div');
    card.className = 'pool-course-card' + (locked ? ' locked' : '');
    card.title = locked ? `Prereqs needed: ${c.prereqs.join(', ')}` : `Add to selected term`;
    if (!locked && termId !== null) {
      card.onclick = () => addCourseToCustomTermPicker(c.code);
    }
    card.innerHTML = `
      <div>
        <div class="pool-course-code">${c.code}</div>
        <div class="pool-course-name">${c.name}</div>
      </div>
      <span class="pool-course-credits">${c.credits} cr</span>
      ${locked ? '<span class="pool-course-lock">🔒</span>' : '<span style="color:var(--primary);font-size:12px">+</span>'}
    `;
    pool.appendChild(card);
  });
}

function addCourseToCustomTermPicker(code) {
  if (!state.customTerms.length) { addCustomTerm(); }
  const lastTerm = state.customTerms[state.customTerms.length - 1];
  addCourseToTerm(lastTerm.id, code);
}

// ===== CHATBOT =====
const chatMessages = document.getElementById('chat-messages');
const chatInput = document.getElementById('chat-input');
const advisorStatus = document.getElementById('advisor-status');
const chatAiStatusText = document.getElementById('chat-ai-status-text');
const AI_CHAT_TIMEOUT_MS = 12000;
const AI_TEMPERATURE = 0.2;
const AI_MAX_OUTPUT_TOKENS = 1200;
// Model priority list — tried in order, falls back on 404 (model not found)
const GEMINI_MODEL_FALLBACKS = [
  'gemini-3.6-flash',
  'gemini-3.5-flash',
  'gemini-2.5-flash',
  'gemini-1.5-flash'
];
const MIN_TYPING_DELAY_MS = 600;
const MAX_TYPING_JITTER_MS = 400;
chatInput.addEventListener('keydown', e => { if (e.key === 'Enter') sendChatMessage(); });

function sendQuickQuestion(btn) {
  switchTab('chat');
  chatInput.value = btn.textContent.trim();
  setTimeout(sendChatMessage, 100);
}

// ── Gemini API key management ────────────────────────────────
function initApiKeyPanel() {
  const input = document.getElementById('gemini-api-key-input');
  const hint  = document.getElementById('api-key-hint');
  if (!input || !hint) return;
  const saved = localStorage.getItem('UNIPATH_GEMINI_API_KEY') || '';
  if (saved) {
    input.value = saved;
    hint.innerHTML = '✅ <strong>Key active.</strong> AI responses enabled. <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Change key</a>';
    hint.style.color = 'var(--success, #4ade80)';
    setChatAiStatus('ready', 'AI ready');
  }
}

function saveGeminiKey() {
  const input = document.getElementById('gemini-api-key-input');
  const hint  = document.getElementById('api-key-hint');
  const btn   = document.getElementById('gemini-api-key-save');
  if (!input) return;
  const key = input.value.trim();
  if (!key) {
    localStorage.removeItem('UNIPATH_GEMINI_API_KEY');
    hint.innerHTML = 'Key cleared. Enter a new <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a> key to enable AI.';
    hint.style.color = '';
    setChatAiStatus('fallback', 'Planner fallback');
    return;
  }
  localStorage.setItem('UNIPATH_GEMINI_API_KEY', key);
  hint.innerHTML = '✅ <strong>Key saved!</strong> AI responses are now enabled.';
  hint.style.color = 'var(--success, #4ade80)';
  if (btn) { btn.textContent = 'Saved ✓'; setTimeout(() => { btn.textContent = 'Save'; }, 1800); }
  setChatAiStatus('ready', 'AI ready');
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
  const cfg  = getChatAiConfig();

  console.log('[checkAiHealth] cfg:', cfg);

  // Immediately switch to chat and show a status message — proves the button fired
  switchTab('chat');

  if (!cfg) {
    if (hint) { hint.textContent = '⚠️ No API key saved.'; hint.style.color = 'orange'; }
    appendAssistantMsg('⚠️ <strong>Check AI:</strong> No API key found. Enter your Gemini key and click Save first.');
    return;
  }

  if (cfg.provider === 'endpoint') {
    appendAssistantMsg('ℹ️ <strong>Check AI:</strong> Custom endpoint detected — health check requires a direct Gemini API key.');
    return;
  }

  appendAssistantMsg(`🔄 <strong>Check AI:</strong> Trying models: ${GEMINI_MODEL_FALLBACKS.join(' → ')}…`);

  // Update UI to "checking…"
  if (btn)  { btn.textContent = 'Checking…'; btn.disabled = true; }
  if (hint) { hint.textContent = 'Testing connection to Gemini API…'; hint.style.color = ''; }
  setChatAiStatus('fallback', 'AI health check…');

  console.log('[checkAiHealth] Step 1: ping with fallback chain');

  // Step 1: Ping with fallback chain
  let usedModel = '';
  try {
    const { data, model: m } = await callGeminiWithFallback(cfg.apiKey, {
      contents: [{ role: 'user', parts: [{ text: 'Hello, this is a connection test. Please reply with exactly the word: OK.' }] }],
      generationConfig: { temperature: AI_TEMPERATURE, maxOutputTokens: 50 }
    });
    const pong = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
    console.log(`[checkAiHealth] Ping OK via ${m}:`, pong);
    if (!pong) {
      throw Object.assign(new Error('Empty ping response'), { code: 'empty' });
    }
    usedModel = m;
  } catch (err) {
    const details = classifyAiError(err);
    console.error('[checkAiHealth] Ping failed:', err);
    if (hint) { hint.textContent = '❌ Connection failed'; hint.style.color = 'var(--error, #f87171)'; }
    if (btn)  { btn.textContent = 'Check AI'; btn.disabled = false; }
    setChatAiStatus('error', 'AI error');
    appendAssistantMsg(`❌ <strong>Check AI — Connection Failed</strong><br>${escHtml(details.chatMessage)}<br><small>Tried: ${GEMINI_MODEL_FALLBACKS.join(', ')}</small>`);
    return;
  }

  // Step 2: API is alive — ask for a data-accuracy summary using the winning model
  if (hint) { hint.textContent = `✅ Connected via ${usedModel}! Fetching summary…`; hint.style.color = 'var(--success, #4ade80)'; }
  console.log('[checkAiHealth] Step 2: accuracy summary');

  const college = state.selectedCollege ? state.selectedCollege.name : 'a UC campus';
  const majorName = state.selectedMajor ? (getActiveMajor()?.name ?? state.selectedMajor) : 'Computer Science';
  const accuracyPrompt = [
    `You are reviewing a web app that stores hardcoded ${majorName} major requirements for ${college}.`,
    'In 60 words or fewer, give an honest accuracy disclaimer: what types of info (course codes, prereqs, units) are likely correct vs. likely to drift from real catalogs, and one tip for students.',
    'Plain sentences only, no Markdown, no bullet points.'
  ].join(' ');

  let summaryText = '';
  try {
    const { data: data2 } = await callGeminiWithFallback(cfg.apiKey, {
      contents: [{ role: 'user', parts: [{ text: accuracyPrompt }] }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 150 }
    });
    summaryText = data2?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
    console.log('[checkAiHealth] Summary:', summaryText);
  } catch (err) {
    console.warn('[checkAiHealth] Summary fetch failed:', err);
    summaryText = '(Could not fetch accuracy summary, but the API connection is working.)';
  }

  // Show result in chat (replace the 🔄 "trying…" message by appending the final result)
  appendAssistantMsg(
    `<strong>✅ AI Connection: OK</strong> — via <em>${escHtml(usedModel)}</em><br>` +
    `<small>Fallback chain: ${GEMINI_MODEL_FALLBACKS.map(m => m === usedModel ? `<strong>${escHtml(m)}</strong>` : `<s>${escHtml(m)}</s>`).join(' → ')}</small><br><br>` +
    `<strong>📋 Data Accuracy Note (AI-generated):</strong><br>${escHtml(summaryText)}`
  );

  // Reset button
  if (btn)  { btn.textContent = 'Check AI'; btn.disabled = false; }
  if (hint) { hint.innerHTML = `✅ <strong>Key active</strong> — using <em>${escHtml(usedModel)}</em>. <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Change key</a>`; hint.style.color = 'var(--success, #4ade80)'; }
  setChatAiStatus('ready', `AI ready · ${usedModel}`);
}


function getChatAiConfig() {
  const endpoint = String(window.UNIPATH_AI_ENDPOINT || '').trim();

  if (endpoint) {
    return {
      provider: 'endpoint',
      endpoint,
      apiKey: String(window.UNIPATH_AI_ENDPOINT_API_KEY || '').trim()
    };
  }
  const geminiKey = String(
    window.UNIPATH_GEMINI_API_KEY ||
    window.GOOGLE_API_KEY ||
    localStorage.getItem('UNIPATH_GEMINI_API_KEY') ||
    ''
  ).trim();
  if (!geminiKey) return null;
  return {
    provider: 'gemini',
    apiKey: geminiKey,
    model: String(window.UNIPATH_GEMINI_MODEL || GEMINI_MODEL_FALLBACKS[0]).trim()
  };
}

function buildChatPlannerContext() {
  const college = state.selectedCollege;
  const major = state.selectedMajor ? getActiveMajor() : null;
  const takenList = Object.values(state.takenCourses);
  const completedCredits = takenList.reduce((sum, c) => sum + (isPassedCourse(c) ? c.credits : 0), 0);
  const gpa = takenList.length ? calculateGPA() : null;

  if (state.selectedMajor && !state.recommendations.length) generateRecommendations();
  const recommendations = state.recommendations.slice(0, 8).map(r => ({
    code: r.code,
    name: r.name,
    credits: r.credits,
    priority: r.priority,
    type: r.type,
    reason: r.reason
  }));

  return {
    selectedCollege: college ? college.name : null,
    selectedMajor: major ? major.name : null,
    termSystem: college ? college.system : null,
    gpa: gpa === null ? null : Number(gpa.toFixed(2)),
    completedCredits,
    remainingCredits: major ? Math.max(0, major.totalCredits - completedCredits) : null,
    completedCourses: takenList.map(c => ({ code: c.code, name: c.name, credits: c.credits, grade: c.grade })),
    recommendations
  };
}

function buildAiPrompt(userInput, context) {
  const lines = [
    'You are UniPath AI Advisor for college course planning.',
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
async function lookupWithAI(query, schema = '') {
  const cfg = getChatAiConfig();
  if (!cfg || cfg.provider !== 'gemini') return null;

  const systemPrompt = [
    'You are a university course catalog expert with accurate knowledge of UC campus offerings.',
    'Answer the following question by returning ONLY a valid JSON object matching the schema provided.',
    'Do not add markdown fences, explanations, or extra text — only raw JSON.',
    schema ? `Expected JSON schema: ${schema}` : ''
  ].filter(Boolean).join('\n');

  try {
    const { data } = await callGeminiWithFallback(cfg.apiKey, {
      contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\nQuestion: ${query}` }] }],
      generationConfig: { temperature: 0.1, maxOutputTokens: 800 }
    });
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    // Strip markdown fences if present
    const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim();
    return JSON.parse(cleaned);
  } catch (err) {
    console.warn('lookupWithAI failed:', err?.message || err);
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
    console.warn('[AI Requirements] Cannot fetch — no college or major selected.');
    return;
  }

  const collegeName = state.selectedCollege.name;
  const majorObj = getActiveMajor();
  const majorName = majorObj ? majorObj.name : state.selectedMajor;

  // --- Guard: API key ---
  const cfg = getChatAiConfig();
  if (!cfg || cfg.provider !== 'gemini') {
    if (statusEl) statusEl.textContent = '⚠️ No Gemini API key — save one in the AI Advisor tab.';
    console.warn('[AI Requirements] No Gemini API key configured.');
    return;
  }

  // UI: loading state
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Fetching…'; }
  if (statusEl) statusEl.textContent = 'Asking AI for course requirements…';
  if (alertEl) alertEl.style.display = 'none';
  if (resultsEl) resultsEl.style.display = 'none';

  // --- Build the prompt ---
  const query = [
    `List the complete graduation requirements for the ${majorName} major at ${collegeName}.`,
    'For each required course, provide: course code, course name, number of units/credits, and a list of prerequisite course codes (empty array if none).',
    'Group courses into categories: "core" (required courses), "electives" (choose-from options), and "general_education".',
    `Also, list any known data licensing restrictions, terms of use, or API access policies that ${collegeName} places on its course catalog data. If there are no known restrictions, return an empty array.`,
    'Return ONLY a valid JSON object with this exact shape:',
    '{ "university": "string", "major": "string", "categories": { "core": [{ "code": "string", "name": "string", "credits": number, "prereqs": ["string"] }], "electives": [{ "code": "string", "name": "string", "credits": number, "prereqs": ["string"] }], "general_education": [{ "code": "string", "name": "string", "credits": number, "prereqs": ["string"] }] }, "licensing_restrictions": ["string"] }',
  ].join('\n');

  let result = null;
  try {
    result = await lookupWithAI(query);
  } catch (err) {
    console.error('[AI Requirements] API call failed:', err);
  }

  // Reset button
  if (btn) { btn.disabled = false; btn.textContent = '🔍 Fetch Requirements via AI'; }

  // --- Handle failure ---
  if (!result || !result.categories) {
    if (statusEl) statusEl.textContent = '❌ AI could not retrieve requirements. Try again.';
    console.warn('[AI Requirements] Empty or malformed response:', result);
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

  // --- Render into the results box ---
  if (resultsBody) resultsBody.innerHTML = html;
  if (resultsEl) resultsEl.style.display = 'block';
  if (statusEl) statusEl.textContent = `✅ Requirements fetched for ${majorName} at ${collegeName}.`;

  console.log('%c[AI Requirements] ✅ Done — results rendered on Roadmap tab.', 'color: #34d399; font-weight: bold;');
}

async function fetchJsonWithTimeout(url, options = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), AI_CHAT_TIMEOUT_MS);
  try {
    let res;
    try {
      res = await fetch(url, { ...options, signal: ctrl.signal });
    } catch (err) {
      if (err?.name === 'AbortError') {
        const timeoutErr = new Error(`Request timed out after ${AI_CHAT_TIMEOUT_MS}ms`);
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
 * Falls back to the next model only on HTTP 404 (model not found/unavailable).
 * All other errors are re-thrown immediately.
 *
 * @param {string} apiKey
 * @param {object} body      - The generateContent request body (without model in URL)
 * @returns {Promise<{data: object, model: string}>}
 */
async function callGeminiWithFallback(apiKey, body) {
  // Allow override via window global (e.g. for testing a specific model)
  const modelList = window.UNIPATH_GEMINI_MODEL
    ? [String(window.UNIPATH_GEMINI_MODEL).trim()]
    : GEMINI_MODEL_FALLBACKS;

  let lastErr = null;
  for (const model of modelList) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    try {
      const data = await fetchJsonWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify(body)
      });
      return { data, model };
    } catch (err) {
      // Fall back if model is not found (404) OR if rate limited / quota reached (429)
      if (err?.code === 'http' && (err?.status === 404 || err?.status === 429)) {
        const reason = err.status === 404 ? 'not found (404)' : 'rate limited/quota reached (429)';
        console.warn(`[callGeminiWithFallback] Model "${model}" ${reason}, trying next fallback model…`);
        lastErr = err;
        continue;
      }
      throw err; // auth/network/timeout — surface immediately
    }
  }
  // All models exhausted
  throw lastErr || new Error('All Gemini models in fallback list returned 404.');
}

async function requestAiText(userInput, context, cfg) {
  const prompt = buildAiPrompt(userInput, context);
  if (cfg.provider === 'endpoint') {
    const headers = { 'Content-Type': 'application/json' };
    if (cfg.apiKey) headers['x-api-key'] = cfg.apiKey;
    const data = await fetchJsonWithTimeout(cfg.endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({ message: userInput, prompt, context })
    });
    const text = extractAiTextFromResponse(data, ['reply', 'text', 'message', 'output']);
    return { text, model: 'custom-endpoint' };
  }

  const { data, model: usedModel } = await callGeminiWithFallback(cfg.apiKey, {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature: AI_TEMPERATURE, maxOutputTokens: AI_MAX_OUTPUT_TOKENS }
  });
  console.log(`[requestAiText] Responded with model: ${usedModel}`);
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const text = parts.map(p => p?.text || '').join('\n').trim();
  return { text, model: usedModel };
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
    const { text: aiText, model: usedModel } = await requestAiText(userInput, context, cfg);
    if (!aiText) throw new Error('No AI text returned');
    setChatAiStatus('ready', `AI ready · ${usedModel}`);
    return formatAiTextAsHtml(aiText) + `<br><br><small style="opacity: 0.7; font-size: 11px;">⚡ Model: <strong>${escHtml(usedModel)}</strong></small>`;
  } catch (err) {
    const details = classifyAiError(err);
    console.warn('AI chat unavailable, using local fallback:', err);
    setChatAiStatus(details.statusMode, details.statusText);
    return buildAiFallbackHtml(details.chatMessage, fallback);
  }
}

async function sendChatMessage() {
  const raw = chatInput.value.trim();
  if (!raw) return;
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
  const codeMatch = input.match(/\b([A-Z]{2,6})\s*(0?\d{2,3}[A-Z]?)\b/i);
  if (codeMatch) {
    const dept = codeMatch[1].toUpperCase();
    let num = codeMatch[2].toUpperCase();
    
    // Normalize digit padding (e.g., "CSE 31" -> "031")
    if (num.length === 2) num = "0" + num;
    if (num.length === 1) num = "00" + num;
    
    const code = `${dept} ${num}`; 
    
    // Scan active major, all university majors, and global catalog
    const course = findCourse(getActiveMajor(), code);
    
    if (!course) {
      return `<strong>${code}</strong> isn't explicitly found in your active curriculum catalog list. Verify the active selection in your Requirements panel.`;
    }
    
    // Track localized transcript values out of state
    const statuses = course.prereqs.map(p => {
      const t = taken[p]; 
      const ok = t && t.grade !== 'F' && t.grade !== 'W' && t.grade !== 'IP';
      return `<li>${p} ${ok ? '✅ (Completed)' : '❌ (Missing)'}</li>`;
    }).join('');
    
    const allMet = prereqsMet(course.prereqs);
    return `<strong>${course.code} — ${course.name}</strong> (${course.credits} units)<br><br>
            <strong>Pathway Status Check:</strong><br>
            <ul>${statuses || '<li>No prerequisites required! Enrolls freely.</li>'}</ul><br>
            ${allMet 
            ? '✅ <strong>All clear!</strong> You have met the requirements and can schedule this course.' 
              : '❌ <strong>Path locked.</strong> Complete the missing prerequisite courses shown above first.'}`;
  }
  // ==========================================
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
  // 1. Check passed active major
  if (major && major.categories) {
    for (const cat of Object.values(major.categories)) {
      const found = cat.courses?.find(c => c.code === code);
      if (found) return found;
    }
  }

  const currentCollegeId = state.selectedCollege?.id;

  // 2. Scan all majors for the active university
  if (currentCollegeId && typeof UNIVERSITY_MAJORS !== 'undefined' && UNIVERSITY_MAJORS[currentCollegeId]) {
    for (const majorObj of Object.values(UNIVERSITY_MAJORS[currentCollegeId])) {
      if (majorObj?.categories) {
        for (const cat of Object.values(majorObj.categories)) {
          const found = cat.courses?.find(c => c.code === code);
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
          const found = cat.courses?.find(c => c.code === code);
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
  setActiveTerm,
  editTermCourse,
  addCustomTerm,
  removeCustomTerm,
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

  // AI course/university lookup
  lookupWithAI,
  lookupCourseWithAI,
  fetchCourseRequirementsFromAI,
});

// Initialise API key panel after DOM is ready
initApiKeyPanel();
