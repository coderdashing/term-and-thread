// ===== UNIVERSITY COURSE DATA =====
// Majors with graduation requirements and available courses

const MAJORS_DATA = {
  cs: {
    name: "Computer Science",
    dept: "Engineering",
    icon: "💻",
    totalCredits: 120,
    minGPA: 2.0,
    categories: {
      core: {
        label: "Core Required Courses",
        courses: [
          { code: "CS101", name: "Introduction to Programming", credits: 3, prereqs: [] },
          { code: "CS201", name: "Data Structures", credits: 3, prereqs: ["CS101"] },
          { code: "CS301", name: "Algorithms & Complexity", credits: 3, prereqs: ["CS201"] },
          { code: "CS202", name: "Computer Organization", credits: 3, prereqs: ["CS101"] },
          { code: "CS302", name: "Operating Systems", credits: 3, prereqs: ["CS201", "CS202"] },
          { code: "CS303", name: "Computer Networks", credits: 3, prereqs: ["CS202"] },
          { code: "CS401", name: "Software Engineering", credits: 3, prereqs: ["CS301"] },
          { code: "CS402", name: "Database Systems", credits: 3, prereqs: ["CS201"] },
          { code: "CS403", name: "Artificial Intelligence", credits: 3, prereqs: ["CS301"] },
          { code: "CS499", name: "Senior Capstone Project", credits: 4, prereqs: ["CS401", "CS402"] },
          { code: "MATH101", name: "Calculus I", credits: 4, prereqs: [] },
          { code: "MATH102", name: "Calculus II", credits: 4, prereqs: ["MATH101"] },
          { code: "MATH201", name: "Discrete Mathematics", credits: 3, prereqs: ["MATH101"] },
          { code: "MATH202", name: "Linear Algebra", credits: 3, prereqs: ["MATH101"] },
          { code: "MATH301", name: "Probability & Statistics", credits: 3, prereqs: ["MATH102"] },
        ]
      },
      electives: {
        label: "Technical Electives (Choose 4)",
        required: 4,
        courses: [
          { code: "CS450", name: "Machine Learning", credits: 3, prereqs: ["CS403", "MATH301"] },
          { code: "CS451", name: "Computer Vision", credits: 3, prereqs: ["CS403"] },
          { code: "CS452", name: "Natural Language Processing", credits: 3, prereqs: ["CS403"] },
          { code: "CS460", name: "Cybersecurity", credits: 3, prereqs: ["CS302", "CS303"] },
          { code: "CS461", name: "Cloud Computing", credits: 3, prereqs: ["CS302", "CS303"] },
          { code: "CS470", name: "Mobile App Development", credits: 3, prereqs: ["CS401"] },
          { code: "CS480", name: "Distributed Systems", credits: 3, prereqs: ["CS302", "CS303"] },
          { code: "CS490", name: "Human-Computer Interaction", credits: 3, prereqs: ["CS201"] },
        ]
      },
      general: {
        label: "General Education",
        courses: [
          { code: "ENG101", name: "English Composition", credits: 3, prereqs: [] },
          { code: "ENG201", name: "Technical Writing", credits: 3, prereqs: ["ENG101"] },
          { code: "PHIL101", name: "Ethics in Technology", credits: 3, prereqs: [] },
          { code: "SOC201", name: "Social Impact of Tech", credits: 3, prereqs: [] },
          { code: "GEN-ELEC", name: "Free Elective (Any field)", credits: 9, prereqs: [], note: "9 credits total" },
        ]
      }
    }
  },

  biology: {
    name: "Biology",
    dept: "Natural Sciences",
    icon: "🧬",
    totalCredits: 124,
    minGPA: 2.5,
    categories: {
      core: {
        label: "Core Required Courses",
        courses: [
          { code: "BIO101", name: "General Biology I", credits: 4, prereqs: [] },
          { code: "BIO102", name: "General Biology II", credits: 4, prereqs: ["BIO101"] },
          { code: "BIO201", name: "Cell Biology", credits: 3, prereqs: ["BIO102"] },
          { code: "BIO202", name: "Genetics", credits: 3, prereqs: ["BIO102"] },
          { code: "BIO301", name: "Molecular Biology", credits: 3, prereqs: ["BIO201", "BIO202"] },
          { code: "BIO302", name: "Ecology", credits: 3, prereqs: ["BIO102"] },
          { code: "BIO401", name: "Biochemistry", credits: 4, prereqs: ["BIO301", "CHEM201"] },
          { code: "BIO402", name: "Evolution", credits: 3, prereqs: ["BIO202", "BIO302"] },
          { code: "BIO403", name: "Research Methods in Biology", credits: 3, prereqs: ["BIO201"] },
          { code: "BIO499", name: "Senior Thesis Research", credits: 4, prereqs: ["BIO401"] },
          { code: "CHEM101", name: "General Chemistry I", credits: 4, prereqs: [] },
          { code: "CHEM102", name: "General Chemistry II", credits: 4, prereqs: ["CHEM101"] },
          { code: "CHEM201", name: "Organic Chemistry I", credits: 4, prereqs: ["CHEM102"] },
          { code: "MATH101", name: "Calculus I", credits: 4, prereqs: [] },
          { code: "MATH301", name: "Probability & Statistics", credits: 3, prereqs: ["MATH101"] },
        ]
      },
      electives: {
        label: "Biology Electives (Choose 4)",
        required: 4,
        courses: [
          { code: "BIO450", name: "Neuroscience", credits: 3, prereqs: ["BIO301"] },
          { code: "BIO451", name: "Immunology", credits: 3, prereqs: ["BIO301"] },
          { code: "BIO452", name: "Microbiology", credits: 3, prereqs: ["BIO201"] },
          { code: "BIO453", name: "Plant Biology", credits: 3, prereqs: ["BIO102"] },
          { code: "BIO460", name: "Marine Biology", credits: 3, prereqs: ["BIO302"] },
          { code: "BIO461", name: "Conservation Biology", credits: 3, prereqs: ["BIO302"] },
          { code: "BIO470", name: "Bioinformatics", credits: 3, prereqs: ["BIO301"] },
          { code: "BIO480", name: "Developmental Biology", credits: 3, prereqs: ["BIO201", "BIO202"] },
        ]
      },
      general: {
        label: "General Education",
        courses: [
          { code: "ENG101", name: "English Composition", credits: 3, prereqs: [] },
          { code: "ENG201", name: "Technical Writing", credits: 3, prereqs: ["ENG101"] },
          { code: "PHIL201", name: "Bioethics", credits: 3, prereqs: [] },
          { code: "SOC101", name: "Introduction to Sociology", credits: 3, prereqs: [] },
          { code: "GEN-ELEC", name: "Free Elective (Any field)", credits: 6, prereqs: [], note: "6 credits total" },
        ]
      }
    }
  },

  psychology: {
    name: "Psychology",
    dept: "Social Sciences",
    icon: "🧠",
    totalCredits: 120,
    minGPA: 2.0,
    categories: {
      core: {
        label: "Core Required Courses",
        courses: [
          { code: "PSY101", name: "Introduction to Psychology", credits: 3, prereqs: [] },
          { code: "PSY201", name: "Research Methods & Stats", credits: 4, prereqs: ["PSY101"] },
          { code: "PSY202", name: "Biopsychology", credits: 3, prereqs: ["PSY101"] },
          { code: "PSY301", name: "Cognitive Psychology", credits: 3, prereqs: ["PSY201"] },
          { code: "PSY302", name: "Developmental Psychology", credits: 3, prereqs: ["PSY101"] },
          { code: "PSY303", name: "Social Psychology", credits: 3, prereqs: ["PSY201"] },
          { code: "PSY401", name: "Abnormal Psychology", credits: 3, prereqs: ["PSY301"] },
          { code: "PSY402", name: "Personality Theories", credits: 3, prereqs: ["PSY301"] },
          { code: "PSY403", name: "Psychological Testing", credits: 3, prereqs: ["PSY201"] },
          { code: "PSY499", name: "Research Capstone", credits: 4, prereqs: ["PSY401", "PSY403"] },
          { code: "STAT201", name: "Statistics for Behavioral Science", credits: 3, prereqs: [] },
          { code: "BIO101", name: "General Biology I", credits: 4, prereqs: [] },
        ]
      },
      electives: {
        label: "Psychology Electives (Choose 5)",
        required: 5,
        courses: [
          { code: "PSY450", name: "Clinical Psychology", credits: 3, prereqs: ["PSY401"] },
          { code: "PSY451", name: "Forensic Psychology", credits: 3, prereqs: ["PSY401"] },
          { code: "PSY452", name: "Health Psychology", credits: 3, prereqs: ["PSY302"] },
          { code: "PSY453", name: "Neuropsychology", credits: 3, prereqs: ["PSY202", "PSY301"] },
          { code: "PSY460", name: "Industrial/Org Psychology", credits: 3, prereqs: ["PSY303"] },
          { code: "PSY461", name: "Child & Adolescent Psychology", credits: 3, prereqs: ["PSY302"] },
          { code: "PSY470", name: "Cross-Cultural Psychology", credits: 3, prereqs: ["PSY303"] },
          { code: "PSY480", name: "Positive Psychology", credits: 3, prereqs: ["PSY301"] },
        ]
      },
      general: {
        label: "General Education",
        courses: [
          { code: "ENG101", name: "English Composition", credits: 3, prereqs: [] },
          { code: "ENG201", name: "Technical Writing", credits: 3, prereqs: ["ENG101"] },
          { code: "SOC101", name: "Introduction to Sociology", credits: 3, prereqs: [] },
          { code: "PHIL101", name: "Introduction to Ethics", credits: 3, prereqs: [] },
          { code: "GEN-ELEC", name: "Free Elective (Any field)", credits: 9, prereqs: [], note: "9 credits total" },
        ]
      }
    }
  },

  business: {
    name: "Business Administration",
    dept: "Business",
    icon: "📊",
    totalCredits: 120,
    minGPA: 2.0,
    categories: {
      core: {
        label: "Core Business Courses",
        courses: [
          { code: "BUS101", name: "Introduction to Business", credits: 3, prereqs: [] },
          { code: "BUS201", name: "Principles of Marketing", credits: 3, prereqs: ["BUS101"] },
          { code: "BUS202", name: "Financial Accounting", credits: 3, prereqs: ["BUS101"] },
          { code: "BUS203", name: "Managerial Accounting", credits: 3, prereqs: ["BUS202"] },
          { code: "BUS301", name: "Corporate Finance", credits: 3, prereqs: ["BUS202", "MATH101"] },
          { code: "BUS302", name: "Operations Management", credits: 3, prereqs: ["BUS201"] },
          { code: "BUS303", name: "Organizational Behavior", credits: 3, prereqs: ["BUS101"] },
          { code: "BUS401", name: "Strategic Management", credits: 3, prereqs: ["BUS301", "BUS303"] },
          { code: "BUS402", name: "Business Ethics & Law", credits: 3, prereqs: ["BUS201"] },
          { code: "BUS499", name: "Business Capstone", credits: 3, prereqs: ["BUS401"] },
          { code: "MATH101", name: "Calculus I", credits: 4, prereqs: [] },
          { code: "STAT101", name: "Business Statistics", credits: 3, prereqs: [] },
          { code: "ECO201", name: "Microeconomics", credits: 3, prereqs: [] },
          { code: "ECO202", name: "Macroeconomics", credits: 3, prereqs: ["ECO201"] },
        ]
      },
      electives: {
        label: "Business Electives (Choose 4)",
        required: 4,
        courses: [
          { code: "BUS450", name: "Entrepreneurship", credits: 3, prereqs: ["BUS401"] },
          { code: "BUS451", name: "International Business", credits: 3, prereqs: ["BUS302"] },
          { code: "BUS452", name: "Digital Marketing", credits: 3, prereqs: ["BUS201"] },
          { code: "BUS453", name: "Investment Analysis", credits: 3, prereqs: ["BUS301"] },
          { code: "BUS460", name: "Human Resource Management", credits: 3, prereqs: ["BUS303"] },
          { code: "BUS461", name: "Supply Chain Management", credits: 3, prereqs: ["BUS302"] },
          { code: "BUS470", name: "Real Estate Finance", credits: 3, prereqs: ["BUS301"] },
          { code: "BUS480", name: "Data Analytics for Business", credits: 3, prereqs: ["STAT101"] },
        ]
      },
      general: {
        label: "General Education",
        courses: [
          { code: "ENG101", name: "English Composition", credits: 3, prereqs: [] },
          { code: "ENG201", name: "Technical Writing", credits: 3, prereqs: ["ENG101"] },
          { code: "COM201", name: "Business Communication", credits: 3, prereqs: [] },
          { code: "PHIL101", name: "Introduction to Ethics", credits: 3, prereqs: [] },
          { code: "GEN-ELEC", name: "Free Elective (Any field)", credits: 9, prereqs: [], note: "9 credits total" },
        ]
      }
    }
  },

  nursing: {
    name: "Nursing",
    dept: "Health Sciences",
    icon: "🏥",
    totalCredits: 126,
    minGPA: 2.75,
    categories: {
      core: {
        label: "Nursing Core Courses",
        courses: [
          { code: "NUR101", name: "Foundations of Nursing", credits: 5, prereqs: [] },
          { code: "NUR201", name: "Pharmacology", credits: 3, prereqs: ["NUR101"] },
          { code: "NUR202", name: "Medical-Surgical Nursing I", credits: 6, prereqs: ["NUR101"] },
          { code: "NUR203", name: "Health Assessment", credits: 3, prereqs: ["NUR101"] },
          { code: "NUR301", name: "Medical-Surgical Nursing II", credits: 6, prereqs: ["NUR202"] },
          { code: "NUR302", name: "Obstetric Nursing", credits: 5, prereqs: ["NUR202"] },
          { code: "NUR303", name: "Pediatric Nursing", credits: 5, prereqs: ["NUR202"] },
          { code: "NUR401", name: "Psychiatric Mental Health Nursing", credits: 5, prereqs: ["NUR301"] },
          { code: "NUR402", name: "Community Health Nursing", credits: 3, prereqs: ["NUR301"] },
          { code: "NUR499", name: "Nursing Capstone & NCLEX Prep", credits: 4, prereqs: ["NUR401", "NUR402"] },
          { code: "BIO201", name: "Anatomy & Physiology I", credits: 4, prereqs: [] },
          { code: "BIO202", name: "Anatomy & Physiology II", credits: 4, prereqs: ["BIO201"] },
          { code: "CHEM101", name: "General Chemistry I", credits: 4, prereqs: [] },
          { code: "MICRO301", name: "Microbiology", credits: 4, prereqs: ["BIO202"] },
          { code: "NUTR201", name: "Nutrition", credits: 3, prereqs: [] },
        ]
      },
      electives: {
        label: "Clinical Electives (Choose 3)",
        required: 3,
        courses: [
          { code: "NUR450", name: "Critical Care Nursing", credits: 3, prereqs: ["NUR301"] },
          { code: "NUR451", name: "Oncology Nursing", credits: 3, prereqs: ["NUR301"] },
          { code: "NUR452", name: "Emergency Nursing", credits: 3, prereqs: ["NUR301"] },
          { code: "NUR460", name: "Gerontological Nursing", credits: 3, prereqs: ["NUR202"] },
          { code: "NUR461", name: "Informatics in Nursing", credits: 3, prereqs: ["NUR201"] },
        ]
      },
      general: {
        label: "General Education",
        courses: [
          { code: "ENG101", name: "English Composition", credits: 3, prereqs: [] },
          { code: "PSY101", name: "Introduction to Psychology", credits: 3, prereqs: [] },
          { code: "SOC101", name: "Introduction to Sociology", credits: 3, prereqs: [] },
          { code: "STAT101", name: "Statistics for Health Sciences", credits: 3, prereqs: [] },
          { code: "GEN-ELEC", name: "Free Elective", credits: 3, prereqs: [] },
        ]
      }
    }
  },

  mechanical_eng: {
    name: "Mechanical Engineering",
    dept: "Engineering",
    icon: "⚙️",
    totalCredits: 128,
    minGPA: 2.0,
    categories: {
      core: {
        label: "Engineering Core Courses",
        courses: [
          { code: "ME101", name: "Intro to Mechanical Engineering", credits: 3, prereqs: [] },
          { code: "ME201", name: "Statics", credits: 3, prereqs: ["MATH101"] },
          { code: "ME202", name: "Dynamics", credits: 3, prereqs: ["ME201"] },
          { code: "ME203", name: "Mechanics of Materials", credits: 3, prereqs: ["ME201"] },
          { code: "ME301", name: "Thermodynamics", credits: 3, prereqs: ["MATH102", "PHYS102"] },
          { code: "ME302", name: "Fluid Mechanics", credits: 3, prereqs: ["ME301"] },
          { code: "ME303", name: "Heat Transfer", credits: 3, prereqs: ["ME301"] },
          { code: "ME401", name: "Machine Design", credits: 3, prereqs: ["ME203", "ME302"] },
          { code: "ME402", name: "Control Systems", credits: 3, prereqs: ["ME202"] },
          { code: "ME499", name: "Senior Design Project", credits: 4, prereqs: ["ME401", "ME402"] },
          { code: "MATH101", name: "Calculus I", credits: 4, prereqs: [] },
          { code: "MATH102", name: "Calculus II", credits: 4, prereqs: ["MATH101"] },
          { code: "MATH203", name: "Differential Equations", credits: 3, prereqs: ["MATH102"] },
          { code: "PHYS101", name: "Physics I: Mechanics", credits: 4, prereqs: ["MATH101"] },
          { code: "PHYS102", name: "Physics II: Electricity & Magnetism", credits: 4, prereqs: ["PHYS101"] },
        ]
      },
      electives: {
        label: "Technical Electives (Choose 3)",
        required: 3,
        courses: [
          { code: "ME450", name: "Robotics & Automation", credits: 3, prereqs: ["ME402"] },
          { code: "ME451", name: "Finite Element Analysis", credits: 3, prereqs: ["ME203"] },
          { code: "ME452", name: "Aerospace Engineering", credits: 3, prereqs: ["ME302"] },
          { code: "ME460", name: "Sustainable Energy Systems", credits: 3, prereqs: ["ME301"] },
          { code: "ME461", name: "Combustion Engineering", credits: 3, prereqs: ["ME303"] },
          { code: "ME470", name: "Biomechanics", credits: 3, prereqs: ["ME202"] },
        ]
      },
      general: {
        label: "General Education",
        courses: [
          { code: "ENG101", name: "English Composition", credits: 3, prereqs: [] },
          { code: "ENG201", name: "Technical Writing", credits: 3, prereqs: ["ENG101"] },
          { code: "PHIL101", name: "Engineering Ethics", credits: 3, prereqs: [] },
          { code: "ECO201", name: "Microeconomics", credits: 3, prereqs: [] },
          { code: "GEN-ELEC", name: "Free Elective", credits: 6, prereqs: [], note: "6 credits total" },
        ]
      }
    }
  },

  custom_university: {
    name: "Aurelia University",
    dept: "Interdisciplinary Studies",
    icon: "🏛️",
    totalCredits: 122,
    minGPA: 2.2,
    dashboard: {
      title: "Aurelia Dashboard",
      subtitle: "Track your semester progress from the home page.",
      defaultView: "semester",
      showTermSelector: true
    },
    categories: {
      core: {
        label: "Foundational Core Courses",
        courses: [
          { code: "AUR101", name: "University Seminar & Academic Writing", credits: 3, prereqs: [] },
          { code: "AUR102", name: "Critical Thinking and Research", credits: 3, prereqs: [] },
          { code: "AUR201", name: "Data Literacy", credits: 3, prereqs: ["AUR101"] },
          { code: "AUR202", name: "Ethics and Society", credits: 3, prereqs: ["AUR102"] },
          { code: "AUR301", name: "Applied Problem Solving", credits: 3, prereqs: ["AUR201"] },
          { code: "AUR302", name: "Project Design Studio", credits: 3, prereqs: ["AUR201", "AUR202"] },
          { code: "AUR401", name: "Capstone Seminar", credits: 4, prereqs: ["AUR301", "AUR302"] },
          { code: "MATH110", name: "College Algebra", credits: 3, prereqs: [] },
          { code: "MATH120", name: "Statistics", credits: 3, prereqs: ["MATH110"] },
          { code: "SCI130", name: "Scientific Inquiry", credits: 4, prereqs: [] },
          { code: "SCI230", name: "Laboratory Methods", credits: 3, prereqs: ["SCI130"] },
          { code: "TECH140", name: "Digital Tools for Learning", credits: 2, prereqs: [] },
        ]
      },
      electives: {
        label: "University Electives (Choose 4)",
        required: 4,
        courses: [
          { code: "AUR450", name: "Entrepreneurship and Innovation", credits: 3, prereqs: ["AUR301"] },
          { code: "AUR451", name: "Environmental Sustainability", credits: 3, prereqs: ["SCI130"] },
          { code: "AUR452", name: "Global Cultures and Communication", credits: 3, prereqs: ["AUR202"] },
          { code: "AUR453", name: "Human-Computer Interaction", credits: 3, prereqs: ["TECH140"] },
          { code: "AUR460", name: "Community Leadership", credits: 3, prereqs: ["AUR102"] },
          { code: "AUR461", name: "AI for Everyday Life", credits: 3, prereqs: ["AUR201"] },
          { code: "AUR470", name: "Creative Writing Workshop", credits: 3, prereqs: ["AUR101"] },
          { code: "AUR480", name: "Internship Practicum", credits: 3, prereqs: ["AUR302"] },
        ]
      },
      general: {
        label: "General Education",
        courses: [
          { code: "ENG150", name: "College Composition II", credits: 3, prereqs: ["AUR101"] },
          { code: "HIST101", name: "World History", credits: 3, prereqs: [] },
          { code: "ART101", name: "Introduction to the Arts", credits: 3, prereqs: [] },
          { code: "SOC150", name: "Social Issues in the Modern World", credits: 3, prereqs: [] },
          { code: "GEN-ELEC", name: "Open Elective", credits: 8, prereqs: [], note: "8 credits total" },
        ]
      }
    }
  }
};

// Grade point mapping
const GRADE_POINTS = {
  "A+": 4.0, "A": 4.0, "A-": 3.7,
  "B+": 3.3, "B": 3.0, "B-": 2.7,
  "C+": 2.3, "C": 2.0, "C-": 1.7,
  "D": 1.0, "F": 0.0,
  "W": null, "IP": null
};

// Difficulty ratings (for chatbot recommendations)
const COURSE_DIFFICULTY = {
  "CS301": "hard", "CS302": "hard", "CS402": "medium", "CS403": "hard",
  "MATH102": "hard", "MATH201": "medium", "MATH202": "medium", "MATH301": "medium",
  "BIO401": "hard", "CHEM201": "hard", "BIO301": "hard",
  "ME301": "hard", "ME302": "hard", "ME401": "hard",
  "NUR202": "medium", "NUR301": "hard", "NUR401": "medium",
  "PSY201": "medium", "PSY401": "medium",
  "AUR301": "medium", "AUR302": "medium", "AUR401": "hard"
};

// ===== COLLEGES DATABASE =====
const COLLEGES_DATA = [
  // --- Semester schools ---
  { id: "mit", name: "MIT", location: "Cambridge, MA", system: "semester", terms: ["Spring", "Fall"], dashboard: { enabled: true, view: "semester" } },
  { id: "stanford", name: "Stanford University", location: "Stanford, CA", system: "quarter", terms: ["Autumn", "Winter", "Spring", "Summer"], dashboard: { enabled: true, view: "semester" } },
  { id: "uc_berkeley", name: "UC Berkeley", location: "Berkeley, CA", system: "semester", terms: ["Spring", "Fall"], dashboard: { enabled: true, view: "semester" } },
  { id: "caltech", name: "Caltech", location: "Pasadena, CA", system: "quarter", terms: ["Fall", "Winter", "Spring"], dashboard: { enabled: true, view: "semester" } },
  { id: "harvard", name: "Harvard University", location: "Cambridge, MA", system: "semester", terms: ["Spring", "Fall"], dashboard: { enabled: true, view: "semester" } },
  { id: "carnegie", name: "Carnegie Mellon University", location: "Pittsburgh, PA", system: "semester", terms: ["Spring", "Fall"], dashboard: { enabled: true, view: "semester" } },
  { id: "georgia_tech", name: "Georgia Tech", location: "Atlanta, GA", system: "semester", terms: ["Spring", "Summer", "Fall"], dashboard: { enabled: true, view: "semester" } },
  { id: "michigan", name: "University of Michigan", location: "Ann Arbor, MI", system: "semester", terms: ["Winter", "Fall"], dashboard: { enabled: true, view: "semester" } },
  { id: "ucla", name: "UCLA", location: "Los Angeles, CA", system: "quarter", terms: ["Fall", "Winter", "Spring", "Summer"], dashboard: { enabled: true, view: "semester" } },
  { id: "ucsd", name: "UC San Diego", location: "San Diego, CA", system: "quarter", terms: ["Fall", "Winter", "Spring", "Summer"], dashboard: { enabled: true, view: "semester" } },
  { id: "uc_davis", name: "UC Davis", location: "Davis, CA", system: "quarter", terms: ["Fall", "Winter", "Spring", "Summer"], dashboard: { enabled: true, view: "semester" } },
  { id: "uc_merced", name: "UC Merced", location: "Merced, CA", system: "semester", terms: ["Spring", "Summer", "Fall"], dashboard: { enabled: true, view: "semester" } },
  { id: "usc", name: "USC", location: "Los Angeles, CA", system: "semester", terms: ["Spring", "Fall"], dashboard: { enabled: true, view: "semester" } },
  { id: "uw", name: "University of Washington", location: "Seattle, WA", system: "quarter", terms: ["Autumn", "Winter", "Spring", "Summer"], dashboard: { enabled: true, view: "semester" } },
  { id: "purdue", name: "Purdue University", location: "West Lafayette, IN", system: "semester", terms: ["Spring", "Fall"], dashboard: { enabled: true, view: "semester" } },
  { id: "ut_austin", name: "UT Austin", location: "Austin, TX", system: "semester", terms: ["Spring", "Summer", "Fall"], dashboard: { enabled: true, view: "semester" } },
  { id: "nyu", name: "New York University", location: "New York, NY", system: "semester", terms: ["Spring", "Summer", "Fall"], dashboard: { enabled: true, view: "semester" } },
  { id: "boston_u", name: "Boston University", location: "Boston, MA", system: "semester", terms: ["Spring", "Fall"], dashboard: { enabled: true, view: "semester" } },
  { id: "northwestern", name: "Northwestern University", location: "Evanston, IL", system: "quarter", terms: ["Fall", "Winter", "Spring", "Summer"], dashboard: { enabled: true, view: "semester" } },
  { id: "duke", name: "Duke University", location: "Durham, NC", system: "semester", terms: ["Spring", "Fall"], dashboard: { enabled: true, view: "semester" } },
  { id: "columbia", name: "Columbia University", location: "New York, NY", system: "semester", terms: ["Spring", "Fall"], dashboard: { enabled: true, view: "semester" } },
  { id: "cornell", name: "Cornell University", location: "Ithaca, NY", system: "semester", terms: ["Spring", "Fall"], dashboard: { enabled: true, view: "semester" } },
  { id: "other_semester", name: "Other (Semester)", location: "Custom", system: "semester", terms: ["Spring", "Fall"], dashboard: { enabled: true, view: "semester" } },
  { id: "other_quarter", name: "Other (Quarter)", location: "Custom", system: "quarter", terms: ["Fall", "Winter", "Spring"], dashboard: { enabled: true, view: "semester" } },
];

// ===== SUGGESTED SEMESTER PLANS =====
// termsPerYear: 2 = semester system, 3 = quarter system
// Each entry: { term: number (1-based), label: string, courses: [code], credits: number }

const SEMESTER_PLANS = {
  cs: {
    termsTotal: 8, // 4 years × 2 semesters
    terms: [
      { n: 1, courses: ["CS101", "MATH101", "ENG101", "PHIL101"] },
      { n: 2, courses: ["CS201", "MATH102", "ENG201", "SOC201"] },
      { n: 3, courses: ["CS301", "CS202", "MATH201", "MATH202"] },
      { n: 4, courses: ["CS302", "CS402", "MATH301", "CS303"] },
      { n: 5, courses: ["CS401", "CS403", "ELEC1"] },
      { n: 6, courses: ["CS499", "ELEC2", "ELEC3"] },
      { n: 7, courses: ["ELEC4", "GEN-ELEC"] },
      { n: 8, courses: ["GEN-ELEC"] },
    ]
  },
  biology: {
    termsTotal: 8,
    terms: [
      { n: 1, courses: ["BIO101", "CHEM101", "MATH101", "ENG101"] },
      { n: 2, courses: ["BIO102", "CHEM102", "MATH301", "PHIL201"] },
      { n: 3, courses: ["BIO201", "BIO202", "CHEM201", "SOC101"] },
      { n: 4, courses: ["BIO301", "BIO302", "BIO403", "ENG201"] },
      { n: 5, courses: ["BIO401", "BIO402", "ELEC1"] },
      { n: 6, courses: ["BIO499", "ELEC2", "ELEC3"] },
      { n: 7, courses: ["ELEC4", "GEN-ELEC"] },
      { n: 8, courses: ["GEN-ELEC"] },
    ]
  },
  psychology: {
    termsTotal: 8,
    terms: [
      { n: 1, courses: ["PSY101", "STAT201", "ENG101", "PHIL101"] },
      { n: 2, courses: ["PSY201", "PSY202", "BIO101", "SOC101"] },
      { n: 3, courses: ["PSY301", "PSY302", "PSY303", "ENG201"] },
      { n: 4, courses: ["PSY401", "PSY402", "PSY403"] },
      { n: 5, courses: ["ELEC1", "ELEC2", "GEN-ELEC"] },
      { n: 6, courses: ["PSY499", "ELEC3", "ELEC4"] },
      { n: 7, courses: ["ELEC5", "GEN-ELEC"] },
      { n: 8, courses: ["GEN-ELEC"] },
    ]
  },
  business: {
    termsTotal: 8,
    terms: [
      { n: 1, courses: ["BUS101", "MATH101", "ECO201", "ENG101"] },
      { n: 2, courses: ["BUS201", "BUS202", "STAT101", "COM201"] },
      { n: 3, courses: ["BUS203", "BUS303", "ECO202", "PHIL101"] },
      { n: 4, courses: ["BUS301", "BUS302", "BUS402", "ENG201"] },
      { n: 5, courses: ["BUS401", "ELEC1", "ELEC2"] },
      { n: 6, courses: ["BUS499", "ELEC3", "ELEC4"] },
      { n: 7, courses: ["GEN-ELEC"] },
      { n: 8, courses: ["GEN-ELEC"] },
    ]
  },
  nursing: {
    termsTotal: 8,
    terms: [
      { n: 1, courses: ["BIO201", "CHEM101", "ENG101", "PSY101"] },
      { n: 2, courses: ["BIO202", "NUTR201", "STAT101", "SOC101"] },
      { n: 3, courses: ["NUR101", "MICRO301"] },
      { n: 4, courses: ["NUR201", "NUR202", "NUR203"] },
      { n: 5, courses: ["NUR301", "NUR302"] },
      { n: 6, courses: ["NUR303", "NUR401"] },
      { n: 7, courses: ["NUR402", "ELEC1", "ELEC2"] },
      { n: 8, courses: ["NUR499", "ELEC3", "GEN-ELEC"] },
    ]
  },
  mechanical_eng: {
    termsTotal: 8,
    terms: [
      { n: 1, courses: ["ME101", "MATH101", "PHYS101", "ENG101"] },
      { n: 2, courses: ["ME201", "MATH102", "PHYS102", "ENG201"] },
      { n: 3, courses: ["ME202", "ME203", "MATH203", "PHIL101"] },
      { n: 4, courses: ["ME301", "ME302", "ECO201"] },
      { n: 5, courses: ["ME303", "ME401", "ME402"] },
      { n: 6, courses: ["ME499", "ELEC1", "ELEC2"] },
      { n: 7, courses: ["ELEC3", "GEN-ELEC"] },
      { n: 8, courses: ["GEN-ELEC"] },
    ]
  }
};

// Quarter plan adaptation — squeeze 8 sem into 12 quarters
const QUARTER_PLANS = {
  cs: {
    termsTotal: 12,
    terms: [
      { n: 1, courses: ["CS101", "MATH101"] },
      { n: 2, courses: ["ENG101", "PHIL101", "SOC201"] },
      { n: 3, courses: ["CS201", "MATH102"] },
      { n: 4, courses: ["CS202", "MATH201", "ENG201"] },
      { n: 5, courses: ["CS301", "MATH202"] },
      { n: 6, courses: ["CS302", "MATH301"] },
      { n: 7, courses: ["CS303", "CS402"] },
      { n: 8, courses: ["CS401", "CS403"] },
      { n: 9, courses: ["ELEC1", "ELEC2"] },
      { n: 10, courses: ["CS499", "ELEC3"] },
      { n: 11, courses: ["ELEC4", "GEN-ELEC"] },
      { n: 12, courses: ["GEN-ELEC"] },
    ]
  },
  biology: {
    termsTotal: 12,
    terms: [
      { n: 1, courses: ["BIO101", "CHEM101"] },
      { n: 2, courses: ["MATH101", "ENG101"] },
      { n: 3, courses: ["BIO102", "CHEM102"] },
      { n: 4, courses: ["MATH301", "PHIL201"] },
      { n: 5, courses: ["BIO201", "CHEM201"] },
      { n: 6, courses: ["BIO202", "SOC101", "ENG201"] },
      { n: 7, courses: ["BIO301", "BIO302"] },
      { n: 8, courses: ["BIO403", "BIO402"] },
      { n: 9, courses: ["BIO401", "ELEC1"] },
      { n: 10, courses: ["BIO499", "ELEC2"] },
      { n: 11, courses: ["ELEC3", "ELEC4"] },
      { n: 12, courses: ["GEN-ELEC"] },
    ]
  },
  psychology: {
    termsTotal: 12,
    terms: [
      { n: 1, courses: ["PSY101", "STAT201"] },
      { n: 2, courses: ["ENG101", "PHIL101"] },
      { n: 3, courses: ["PSY201", "BIO101"] },
      { n: 4, courses: ["PSY202", "SOC101"] },
      { n: 5, courses: ["PSY301", "PSY302"] },
      { n: 6, courses: ["PSY303", "ENG201"] },
      { n: 7, courses: ["PSY401", "PSY402"] },
      { n: 8, courses: ["PSY403", "ELEC1"] },
      { n: 9, courses: ["PSY499", "ELEC2"] },
      { n: 10, courses: ["ELEC3", "GEN-ELEC"] },
      { n: 11, courses: ["ELEC4", "ELEC5"] },
      { n: 12, courses: ["GEN-ELEC"] },
    ]
  },
  business: {
    termsTotal: 12,
    terms: [
      { n: 1, courses: ["BUS101", "MATH101"] },
      { n: 2, courses: ["ECO201", "ENG101"] },
      { n: 3, courses: ["BUS201", "STAT101"] },
      { n: 4, courses: ["BUS202", "COM201"] },
      { n: 5, courses: ["BUS203", "ECO202"] },
      { n: 6, courses: ["BUS303", "PHIL101"] },
      { n: 7, courses: ["BUS301", "BUS402"] },
      { n: 8, courses: ["BUS302", "ENG201"] },
      { n: 9, courses: ["BUS401", "ELEC1"] },
      { n: 10, courses: ["BUS499", "ELEC2"] },
      { n: 11, courses: ["ELEC3", "ELEC4"] },
      { n: 12, courses: ["GEN-ELEC"] },
    ]
  },
  nursing: {
    termsTotal: 12,
    terms: [
      { n: 1, courses: ["BIO201", "ENG101"] },
      { n: 2, courses: ["CHEM101", "PSY101"] },
      { n: 3, courses: ["BIO202", "NUTR201"] },
      { n: 4, courses: ["STAT101", "SOC101"] },
      { n: 5, courses: ["NUR101"] },
      { n: 6, courses: ["MICRO301", "NUR203"] },
      { n: 7, courses: ["NUR201", "NUR202"] },
      { n: 8, courses: ["NUR301", "NUR302"] },
      { n: 9, courses: ["NUR303", "ELEC1"] },
      { n: 10, courses: ["NUR401", "NUR402"] },
      { n: 11, courses: ["ELEC2", "ELEC3"] },
      { n: 12, courses: ["NUR499", "GEN-ELEC"] },
    ]
  },
  mechanical_eng: {
    termsTotal: 12,
    terms: [
      { n: 1, courses: ["ME101", "MATH101"] },
      { n: 2, courses: ["PHYS101", "ENG101"] },
      { n: 3, courses: ["ME201", "MATH102"] },
      { n: 4, courses: ["PHYS102", "ENG201"] },
      { n: 5, courses: ["ME202", "MATH203"] },
      { n: 6, courses: ["ME203", "PHIL101"] },
      { n: 7, courses: ["ME301", "ECO201"] },
      { n: 8, courses: ["ME302", "ME402"] },
      { n: 9, courses: ["ME303", "ME401"] },
      { n: 10, courses: ["ME499", "ELEC1"] },
      { n: 11, courses: ["ELEC2", "ELEC3"] },
      { n: 12, courses: ["GEN-ELEC"] },
    ]
  }
};
// ===== UNIVERSITY-SPECIFIC MAJOR DATA =====
// Keyed by college ID -> major key -> major data object (same shape as MAJORS_DATA entries)
// Falls back to MAJORS_DATA when a university entry is missing.

const UNIVERSITY_MAJORS = {

  // ─────────────────────────────────────────
  // UC DAVIS  (quarter system — ECS, MAT, CHE, PHY, BIS, NPB, EME, ENG, PSC, MGT prefix)
  // ─────────────────────────────────────────
  uc_davis: {

    cs: {
      name: "Computer Science",
      dept: "Engineering",
      icon: "💻",
      totalCredits: 180,   // UCD uses units, ~180 quarter units ≈ 120 semester credits
      minGPA: 2.0,
      categories: {
        core: {
          label: "Core Required Courses",
          courses: [
            // Lower-division programming sequence
            { code: "ECS 36A", name: "Programming & Problem Solving", credits: 4, prereqs: [] },
            { code: "ECS 36B", name: "Software Development & OOP in C++", credits: 4, prereqs: ["ECS 36A"] },
            { code: "ECS 36C", name: "Data Structures, Algorithms & Programming", credits: 4, prereqs: ["ECS 36B"] },
            // Discrete math
            { code: "ECS 20",  name: "Discrete Mathematics for Computer Science", credits: 4, prereqs: ["ECS 36A"] },
            // Math sequence
            { code: "MAT 21A", name: "Calculus", credits: 4, prereqs: [] },
            { code: "MAT 21B", name: "Calculus", credits: 4, prereqs: ["MAT 21A"] },
            { code: "MAT 21C", name: "Calculus", credits: 4, prereqs: ["MAT 21B"] },
            { code: "MAT 22A", name: "Linear Algebra", credits: 4, prereqs: ["MAT 21B"] },
            // Physics
            { code: "PHY 7A",  name: "Physics for Scientists and Engineers", credits: 4, prereqs: ["MAT 21A"] },
            { code: "PHY 7B",  name: "Physics for Scientists and Engineers", credits: 4, prereqs: ["PHY 7A", "MAT 21B"] },
            // Upper-division core
            { code: "ECS 120", name: "Theory of Computation", credits: 4, prereqs: ["ECS 20", "ECS 36C"] },
            { code: "ECS 122A", name: "Algorithm Design & Analysis", credits: 4, prereqs: ["ECS 36C", "ECS 20"] },
            { code: "ECS 140A", name: "Programming Languages", credits: 4, prereqs: ["ECS 36C"] },
            { code: "ECS 150", name: "Operating Systems & System Programming", credits: 4, prereqs: ["ECS 36C"] },
            { code: "ECS 154A", name: "Computer Architecture", credits: 4, prereqs: ["ECS 36C"] },
            { code: "ECS 132",  name: "Probability & Statistical Modeling for CS", credits: 4, prereqs: ["MAT 21B", "ECS 36C"] },
          ]
        },
        electives: {
          label: "CS Electives (Choose 7 courses, ≥4 ECS)",
          required: 7,
          courses: [
            { code: "ECS 160",  name: "Software Engineering", credits: 4, prereqs: ["ECS 36C"] },
            { code: "ECS 165A", name: "Database Systems", credits: 4, prereqs: ["ECS 36C"] },
            { code: "ECS 170",  name: "Introduction to Artificial Intelligence", credits: 4, prereqs: ["ECS 122A"] },
            { code: "ECS 171",  name: "Machine Learning", credits: 4, prereqs: ["ECS 122A", "ECS 132"] },
            { code: "ECS 175",  name: "Computer Graphics", credits: 4, prereqs: ["ECS 36C", "MAT 22A"] },
            { code: "ECS 152A", name: "Computer Networks", credits: 4, prereqs: ["ECS 150"] },
            { code: "ECS 153",  name: "Computer Security", credits: 4, prereqs: ["ECS 150"] },
            { code: "ECS 189G", name: "Deep Learning & Neural Networks", credits: 4, prereqs: ["ECS 171"] },
            { code: "ECS 193A", name: "Senior Design Project — Part A", credits: 4, prereqs: ["ECS 122A"] },
            { code: "ECS 193B", name: "Senior Design Project — Part B", credits: 4, prereqs: ["ECS 193A"] },
          ]
        },
        general: {
          label: "General Education (IGETC / UCD GE)",
          courses: [
            { code: "UWP 104A", name: "Writing in the Disciplines — Engineering", credits: 4, prereqs: [] },
            { code: "SOC 1",   name: "Introduction to Sociology", credits: 4, prereqs: [] },
            { code: "PHI 12",  name: "Technology & Human Values", credits: 4, prereqs: [] },
            { code: "GEN-ELEC", name: "Free Elective", credits: 8, prereqs: [], note: "8 units" },
          ]
        }
      }
    }, // end uc_davis.cs

    biology: {
      name: "Biology — Biological Sciences",
      dept: "Biological Sciences",
      icon: "🧬",
      totalCredits: 180,
      minGPA: 2.0,
      categories: {
        core: {
          label: "Core Required Courses",
          courses: [
            // Intro bio series
            { code: "BIS 2A",  name: "Introductory Biology: Cell & Molecular Biology", credits: 5, prereqs: [] },
            { code: "BIS 2B",  name: "Introductory Biology: Ecology & Evolution", credits: 5, prereqs: ["BIS 2A"] },
            { code: "BIS 2C",  name: "Introductory Biology: Organismal Biology", credits: 5, prereqs: ["BIS 2B"] },
            // Chemistry
            { code: "CHE 2A",  name: "General Chemistry", credits: 5, prereqs: [] },
            { code: "CHE 2B",  name: "General Chemistry", credits: 5, prereqs: ["CHE 2A"] },
            { code: "CHE 2C",  name: "General Chemistry", credits: 5, prereqs: ["CHE 2B"] },
            { code: "CHE 118A", name: "Organic Chemistry", credits: 5, prereqs: ["CHE 2C"] },
            { code: "CHE 118B", name: "Organic Chemistry", credits: 5, prereqs: ["CHE 118A"] },
            // Math & Stats
            { code: "MAT 16A", name: "Short Calculus", credits: 4, prereqs: [] },
            { code: "MAT 16B", name: "Short Calculus", credits: 4, prereqs: ["MAT 16A"] },
            { code: "STA 100", name: "Applied Statistics", credits: 4, prereqs: ["MAT 16A"] },
            // Upper div core
            { code: "BIS 101",  name: "Genes & Gene Expression", credits: 5, prereqs: ["BIS 2A", "BIS 2B", "CHE 2B"] },
            { code: "BIS 102",  name: "Structure & Function of Biomolecules", credits: 4, prereqs: ["CHE 118A", "BIS 101"] },
            { code: "BIS 103",  name: "Bioenergetics & Metabolism", credits: 4, prereqs: ["BIS 102"] },
            { code: "EVE 100", name: "Ecology", credits: 4, prereqs: ["BIS 2B"] },
          ]
        },
        electives: {
          label: "Upper-Division Biology Electives (Choose 5)",
          required: 5,
          courses: [
            { code: "NPB 101",  name: "Mammalian Physiology", credits: 4, prereqs: ["BIS 2A"] },
            { code: "NPB 110",  name: "Neurobiology", credits: 4, prereqs: ["BIS 2A", "NPB 101"] },
            { code: "MCB 120L", name: "Molecular Genetics Laboratory", credits: 4, prereqs: ["BIS 101"] },
            { code: "EVE 101",  name: "Evolution", credits: 4, prereqs: ["BIS 2B"] },
            { code: "EVE 103",  name: "Phylogenetics", credits: 4, prereqs: ["EVE 101"] },
            { code: "MIC 102",  name: "General Microbiology", credits: 5, prereqs: ["BIS 2A", "CHE 2B"] },
            { code: "BIS 180",  name: "Bioinformatics", credits: 4, prereqs: ["BIS 101", "ECS 36A"] },
            { code: "PMB 112",  name: "Plant Biology", credits: 4, prereqs: ["BIS 2C"] },
          ]
        },
        general: {
          label: "General Education",
          courses: [
            { code: "UWP 101",  name: "Advanced Composition", credits: 4, prereqs: [] },
            { code: "PHI 12",   name: "Technology & Human Values", credits: 4, prereqs: [] },
            { code: "SOC 1",    name: "Introduction to Sociology", credits: 4, prereqs: [] },
            { code: "GEN-ELEC", name: "Free Elective", credits: 8, prereqs: [], note: "8 units" },
          ]
        }
      }
    }, // end uc_davis.biology

    psychology: {
      name: "Psychology",
      dept: "Social Sciences",
      icon: "🧠",
      totalCredits: 180,
      minGPA: 2.5,
      categories: {
        core: {
          label: "Core Required Courses",
          courses: [
            { code: "PSC 1",    name: "General Psychology", credits: 4, prereqs: [] },
            { code: "PSC 41",   name: "Research Methods in Psychology", credits: 4, prereqs: ["PSC 1"] },
            { code: "STA 13",   name: "Elementary Statistics", credits: 4, prereqs: [] },
            { code: "PSC 101",  name: "Introduction to Biological Psychology", credits: 4, prereqs: ["PSC 1"] },
            { code: "PSC 110",  name: "Cognitive Psychology", credits: 4, prereqs: ["PSC 41"] },
            { code: "PSC 120",  name: "Social Psychology", credits: 4, prereqs: ["PSC 41"] },
            { code: "PSC 130",  name: "Developmental Psychology", credits: 4, prereqs: ["PSC 1"] },
            { code: "PSC 140",  name: "Personality", credits: 4, prereqs: ["PSC 41"] },
            { code: "PSC 150",  name: "Abnormal Psychology", credits: 4, prereqs: ["PSC 110"] },
            { code: "PSC 190",  name: "Senior Thesis", credits: 4, prereqs: ["PSC 41", "PSC 150"] },
            { code: "BIO 1A",   name: "Intro to Biological Sciences", credits: 4, prereqs: [] },
          ]
        },
        electives: {
          label: "Psychology Electives (Choose 5)",
          required: 5,
          courses: [
            { code: "PSC 160",  name: "Industrial & Organizational Psychology", credits: 4, prereqs: ["PSC 120"] },
            { code: "PSC 161",  name: "Human Factors & Ergonomics", credits: 4, prereqs: ["PSC 110"] },
            { code: "PSC 170",  name: "Neuropsychology", credits: 4, prereqs: ["PSC 101"] },
            { code: "PSC 175",  name: "Health Psychology", credits: 4, prereqs: ["PSC 130"] },
            { code: "PSC 180",  name: "Cross-Cultural Psychology", credits: 4, prereqs: ["PSC 120"] },
            { code: "PSC 185",  name: "Forensic Psychology", credits: 4, prereqs: ["PSC 150"] },
            { code: "PSC 195",  name: "Quantitative Methods in Psychology", credits: 4, prereqs: ["STA 13", "PSC 41"] },
            { code: "PSC 198",  name: "Directed Research", credits: 4, prereqs: ["PSC 41"] },
          ]
        },
        general: {
          label: "General Education",
          courses: [
            { code: "UWP 101",  name: "Advanced Composition", credits: 4, prereqs: [] },
            { code: "SOC 1",    name: "Introduction to Sociology", credits: 4, prereqs: [] },
            { code: "PHI 12",   name: "Technology & Human Values", credits: 4, prereqs: [] },
            { code: "GEN-ELEC", name: "Free Elective", credits: 8, prereqs: [], note: "8 units" },
          ]
        }
      }
    }, // end uc_davis.psychology

    business: {
      name: "Business — Managerial Economics",
      dept: "Agricultural & Resource Economics",
      icon: "📊",
      totalCredits: 180,
      minGPA: 2.0,
      categories: {
        core: {
          label: "Core Required Courses",
          courses: [
            { code: "ECN 1A",   name: "Principles of Microeconomics", credits: 4, prereqs: [] },
            { code: "ECN 1B",   name: "Principles of Macroeconomics", credits: 4, prereqs: ["ECN 1A"] },
            { code: "MAT 16A",  name: "Short Calculus", credits: 4, prereqs: [] },
            { code: "STA 13",   name: "Elementary Statistics", credits: 4, prereqs: [] },
            { code: "ACC 1",    name: "Financial Accounting", credits: 4, prereqs: [] },
            { code: "ARE 100A", name: "Intermediate Microeconomics", credits: 4, prereqs: ["ECN 1A", "MAT 16A"] },
            { code: "ARE 100B", name: "Intermediate Microeconomics: Applications", credits: 4, prereqs: ["ARE 100A"] },
            { code: "ARE 106",  name: "Econometrics", credits: 4, prereqs: ["ARE 100A", "STA 13"] },
            { code: "MGT 11A",  name: "Principles of Financial Accounting", credits: 4, prereqs: [] },
            { code: "MGT 102",  name: "Corporate Finance", credits: 4, prereqs: ["MGT 11A", "ARE 100A"] },
            { code: "MGT 160",  name: "Business Policy & Strategy", credits: 4, prereqs: ["MGT 102"] },
            { code: "MGT 192",  name: "Senior Seminar in Management", credits: 4, prereqs: ["MGT 160"] },
          ]
        },
        electives: {
          label: "Business Electives (Choose 4)",
          required: 4,
          courses: [
            { code: "ARE 155",  name: "Agricultural Marketing", credits: 4, prereqs: ["ARE 100A"] },
            { code: "ARE 171",  name: "Financial Management", credits: 4, prereqs: ["MGT 102"] },
            { code: "MGT 163",  name: "Entrepreneurship", credits: 4, prereqs: ["MGT 160"] },
            { code: "MGT 164",  name: "Real Estate Finance", credits: 4, prereqs: ["MGT 102"] },
            { code: "MGT 174",  name: "International Business", credits: 4, prereqs: ["ARE 100A"] },
            { code: "MGT 180",  name: "Business Analytics", credits: 4, prereqs: ["STA 13"] },
            { code: "MGT 167",  name: "Marketing Management", credits: 4, prereqs: ["MGT 160"] },
            { code: "MGT 168",  name: "Human Resource Management", credits: 4, prereqs: ["MGT 160"] },
          ]
        },
        general: {
          label: "General Education",
          courses: [
            { code: "ENL 3",    name: "Academic Literacy & Writing", credits: 4, prereqs: [] },
            { code: "UWP 101",  name: "Advanced Composition", credits: 4, prereqs: [] },
            { code: "SOC 1",    name: "Introduction to Sociology", credits: 4, prereqs: [] },
            { code: "GEN-ELEC", name: "Free Elective", credits: 8, prereqs: [], note: "8 units" },
          ]
        }
      }
    }, // end uc_davis.business

    nursing: {
      name: "Nursing Science",
      dept: "School of Nursing",
      icon: "🏥",
      totalCredits: 180,
      minGPA: 2.75,
      categories: {
        core: {
          label: "Nursing Core Courses",
          courses: [
            { code: "NRS 1",    name: "Introduction to the Nursing Profession", credits: 3, prereqs: [] },
            { code: "BIS 2A",   name: "Introductory Biology: Cell & Molecular", credits: 5, prereqs: [] },
            { code: "NPB 101",  name: "Mammalian Physiology", credits: 4, prereqs: ["BIS 2A"] },
            { code: "NPB 101L", name: "Mammalian Physiology Lab", credits: 2, prereqs: ["NPB 101"] },
            { code: "MIC 102",  name: "General Microbiology", credits: 5, prereqs: ["BIS 2A"] },
            { code: "CHE 2A",   name: "General Chemistry", credits: 5, prereqs: [] },
            { code: "NRS 110",  name: "Foundations of Nursing Practice", credits: 5, prereqs: ["NRS 1", "NPB 101"] },
            { code: "NRS 111",  name: "Pharmacology for Nursing", credits: 4, prereqs: ["NRS 110"] },
            { code: "NRS 120",  name: "Medical-Surgical Nursing I", credits: 5, prereqs: ["NRS 110"] },
            { code: "NRS 125",  name: "Mental Health Nursing", credits: 4, prereqs: ["NRS 120"] },
            { code: "NRS 130",  name: "Maternal-Newborn Nursing", credits: 4, prereqs: ["NRS 120"] },
            { code: "NRS 135",  name: "Pediatric Nursing", credits: 4, prereqs: ["NRS 120"] },
            { code: "NRS 140",  name: "Medical-Surgical Nursing II", credits: 5, prereqs: ["NRS 120"] },
            { code: "NRS 190",  name: "Community & Public Health Nursing", credits: 4, prereqs: ["NRS 140"] },
            { code: "NRS 195",  name: "Senior Clinical Capstone", credits: 5, prereqs: ["NRS 190"] },
          ]
        },
        electives: {
          label: "Clinical Electives (Choose 3)",
          required: 3,
          courses: [
            { code: "NRS 150",  name: "Critical Care Nursing", credits: 4, prereqs: ["NRS 140"] },
            { code: "NRS 155",  name: "Oncology Nursing", credits: 4, prereqs: ["NRS 140"] },
            { code: "NRS 160",  name: "Nursing Informatics", credits: 3, prereqs: ["NRS 110"] },
            { code: "NRS 170",  name: "Gerontological Nursing", credits: 3, prereqs: ["NRS 120"] },
            { code: "NRS 175",  name: "Emergency & Trauma Nursing", credits: 4, prereqs: ["NRS 140"] },
          ]
        },
        general: {
          label: "General Education",
          courses: [
            { code: "UWP 101",  name: "Advanced Composition", credits: 4, prereqs: [] },
            { code: "PSC 1",    name: "General Psychology", credits: 4, prereqs: [] },
            { code: "SOC 1",    name: "Introduction to Sociology", credits: 4, prereqs: [] },
            { code: "STA 13",   name: "Elementary Statistics", credits: 4, prereqs: [] },
            { code: "GEN-ELEC", name: "Free Elective", credits: 4, prereqs: [] },
          ]
        }
      }
    }, // end uc_davis.nursing

    mechanical_eng: {
      name: "Mechanical Engineering",
      dept: "Mechanical & Aerospace Engineering",
      icon: "⚙️",
      totalCredits: 180,
      minGPA: 2.0,
      categories: {
        core: {
          label: "Engineering Core Courses",
          courses: [
            // Math
            { code: "MAT 21A", name: "Calculus", credits: 4, prereqs: [] },
            { code: "MAT 21B", name: "Calculus", credits: 4, prereqs: ["MAT 21A"] },
            { code: "MAT 21C", name: "Calculus", credits: 4, prereqs: ["MAT 21B"] },
            { code: "MAT 21D", name: "Vector Analysis", credits: 4, prereqs: ["MAT 21C"] },
            { code: "MAT 22B", name: "Differential Equations", credits: 4, prereqs: ["MAT 21D"] },
            // Physics
            { code: "PHY 7A",  name: "Physics for Scientists & Engineers: Mechanics", credits: 4, prereqs: ["MAT 21A"] },
            { code: "PHY 7B",  name: "Physics for Scientists & Engineers: E&M", credits: 4, prereqs: ["PHY 7A", "MAT 21B"] },
            { code: "PHY 7C",  name: "Physics for Scientists & Engineers: Optics", credits: 4, prereqs: ["PHY 7B", "MAT 21C"] },
            // Engineering core
            { code: "ENG 4",   name: "Engineering Graphics & Problem Solving", credits: 3, prereqs: [] },
            { code: "ENG 6",   name: "Engineering Problem Solving with Computers", credits: 3, prereqs: [] },
            { code: "ENG 35",  name: "Statics", credits: 3, prereqs: ["PHY 7A", "MAT 21C"] },
            { code: "ENG 102", name: "Dynamics", credits: 3, prereqs: ["ENG 35"] },
            { code: "ENG 104", name: "Mechanics of Materials", credits: 3, prereqs: ["ENG 35"] },
            { code: "ENG 103", name: "Fluid Mechanics", credits: 3, prereqs: ["MAT 22B", "PHY 7A"] },
            { code: "ENG 105", name: "Thermodynamics", credits: 3, prereqs: ["PHY 7B", "MAT 21C"] },
            // ME-specific upper division
            { code: "EME 106", name: "Thermo-Fluid Dynamics", credits: 3, prereqs: ["ENG 103", "ENG 105"] },
            { code: "EME 150A", name: "Mechanical Design", credits: 3, prereqs: ["ENG 104"] },
            { code: "EME 165", name: "Heat Transfer", credits: 3, prereqs: ["ENG 103", "ENG 105"] },
            { code: "EME 172", name: "Automatic Control of Engineering Systems", credits: 3, prereqs: ["ENG 102", "MAT 22B"] },
            { code: "EME 185A", name: "Mechanical Systems Design Project I", credits: 3, prereqs: ["EME 150A", "EME 172"] },
            { code: "EME 185B", name: "Mechanical Systems Design Project II", credits: 3, prereqs: ["EME 185A"] },
          ]
        },
        electives: {
          label: "Technical Electives (Choose 3)",
          required: 3,
          courses: [
            { code: "EAE 130",  name: "Aerodynamics", credits: 3, prereqs: ["ENG 103"] },
            { code: "EAE 140",  name: "Spacecraft Dynamics", credits: 3, prereqs: ["ENG 102"] },
            { code: "EME 155",  name: "Thermal Systems Design", credits: 3, prereqs: ["EME 165"] },
            { code: "EME 170",  name: "Robotics & Automation", credits: 3, prereqs: ["EME 172"] },
            { code: "EME 150B", name: "Manufacturing & Tolerancing", credits: 3, prereqs: ["EME 150A"] },
            { code: "ENG 190",  name: "Engineering Ethics & Professional Responsibility", credits: 2, prereqs: [] },
          ]
        },
        general: {
          label: "General Education",
          courses: [
            { code: "UWP 104A", name: "Writing in the Disciplines — Engineering", credits: 4, prereqs: [] },
            { code: "ECN 1A",   name: "Principles of Microeconomics", credits: 4, prereqs: [] },
            { code: "SOC 1",    name: "Introduction to Sociology", credits: 4, prereqs: [] },
            { code: "GEN-ELEC", name: "Free Elective", credits: 6, prereqs: [], note: "6 units" },
          ]
        }
      }
    }, // end uc_davis.mechanical_eng

  }, // end uc_davis

}; // end UNIVERSITY_MAJORS

// ─────────────────────────────────────────────────────────────
// UC Davis quarter plans (12 quarters / 3 years for most majors)
// ─────────────────────────────────────────────────────────────
const UCD_QUARTER_PLANS = {
  cs: {
    termsTotal: 12,
    terms: [
      { n: 1,  courses: ["ECS 36A", "MAT 21A", "PHY 7A"] },
      { n: 2,  courses: ["ECS 36B", "MAT 21B", "ECS 20"] },
      { n: 3,  courses: ["ECS 36C", "MAT 21C", "PHY 7B"] },
      { n: 4,  courses: ["ECS 122A", "MAT 22A", "ECS 140A"] },
      { n: 5,  courses: ["ECS 120", "ECS 150", "ECS 132"] },
      { n: 6,  courses: ["ECS 154A", "UWP 104A", "ECS 160"] },
      { n: 7,  courses: ["ECS 165A", "ECS 152A", "SOC 1"] },
      { n: 8,  courses: ["ECS 170", "PHI 12", "ELEC1"] },
      { n: 9,  courses: ["ECS 171", "ECS 193A", "ELEC2"] },
      { n: 10, courses: ["ECS 193B", "ELEC3", "ELEC4"] },
      { n: 11, courses: ["ELEC5", "ELEC6", "ELEC7"] },
      { n: 12, courses: ["GEN-ELEC"] },
    ]
  },
  biology: {
    termsTotal: 12,
    terms: [
      { n: 1,  courses: ["BIS 2A", "CHE 2A", "MAT 16A"] },
      { n: 2,  courses: ["BIS 2B", "CHE 2B", "MAT 16B"] },
      { n: 3,  courses: ["BIS 2C", "CHE 2C", "STA 100"] },
      { n: 4,  courses: ["CHE 118A", "BIS 101", "UWP 101"] },
      { n: 5,  courses: ["CHE 118B", "BIS 102", "SOC 1"] },
      { n: 6,  courses: ["BIS 103", "EVE 100", "PHI 12"] },
      { n: 7,  courses: ["NPB 101", "MIC 102", "ELEC1"] },
      { n: 8,  courses: ["EVE 101", "BIS 180", "ELEC2"] },
      { n: 9,  courses: ["ELEC3", "ELEC4", "ELEC5"] },
      { n: 10, courses: ["GEN-ELEC"] },
    ]
  },
  psychology: {
    termsTotal: 12,
    terms: [
      { n: 1,  courses: ["PSC 1", "STA 13", "BIO 1A"] },
      { n: 2,  courses: ["PSC 41", "PSC 130", "SOC 1"] },
      { n: 3,  courses: ["PSC 101", "PSC 120", "UWP 101"] },
      { n: 4,  courses: ["PSC 110", "PHI 12", "ELEC1"] },
      { n: 5,  courses: ["PSC 140", "PSC 150", "ELEC2"] },
      { n: 6,  courses: ["PSC 190", "ELEC3", "ELEC4"] },
      { n: 7,  courses: ["ELEC5", "GEN-ELEC"] },
    ]
  },
  business: {
    termsTotal: 12,
    terms: [
      { n: 1,  courses: ["ECN 1A", "MAT 16A", "ACC 1"] },
      { n: 2,  courses: ["ECN 1B", "STA 13", "MGT 11A"] },
      { n: 3,  courses: ["ARE 100A", "ENL 3", "SOC 1"] },
      { n: 4,  courses: ["ARE 100B", "MGT 102", "UWP 101"] },
      { n: 5,  courses: ["ARE 106", "MGT 160", "ELEC1"] },
      { n: 6,  courses: ["MGT 192", "ELEC2", "ELEC3"] },
      { n: 7,  courses: ["ELEC4", "GEN-ELEC"] },
    ]
  },
  nursing: {
    termsTotal: 12,
    terms: [
      { n: 1,  courses: ["BIS 2A", "CHE 2A", "NRS 1"] },
      { n: 2,  courses: ["NPB 101", "PSC 1", "SOC 1"] },
      { n: 3,  courses: ["NPB 101L", "MIC 102", "STA 13"] },
      { n: 4,  courses: ["NRS 110", "UWP 101"] },
      { n: 5,  courses: ["NRS 111", "NRS 120"] },
      { n: 6,  courses: ["NRS 125", "NRS 130"] },
      { n: 7,  courses: ["NRS 135", "NRS 140", "ELEC1"] },
      { n: 8,  courses: ["NRS 190", "ELEC2", "ELEC3"] },
      { n: 9,  courses: ["NRS 195", "GEN-ELEC"] },
    ]
  },
  mechanical_eng: {
    termsTotal: 12,
    terms: [
      { n: 1,  courses: ["MAT 21A", "PHY 7A", "ENG 4"] },
      { n: 2,  courses: ["MAT 21B", "PHY 7B", "ENG 6"] },
      { n: 3,  courses: ["MAT 21C", "PHY 7C", "ENG 35"] },
      { n: 4,  courses: ["MAT 21D", "ENG 102", "ENG 104"] },
      { n: 5,  courses: ["MAT 22B", "ENG 103", "ENG 105"] },
      { n: 6,  courses: ["EME 106", "EME 150A", "UWP 104A"] },
      { n: 7,  courses: ["EME 165", "EME 172", "ECN 1A"] },
      { n: 8,  courses: ["EME 185A", "ELEC1", "ELEC2"] },
      { n: 9,  courses: ["EME 185B", "ELEC3", "SOC 1"] },
      { n: 10, courses: ["GEN-ELEC"] },
    ]
  },
};

// ─────────────────────────────────────────────────────────────
// UC BERKELEY  (semester school — CS, MCB, PSYCH, UGBA, PH, ME)
// ─────────────────────────────────────────────────────────────
UNIVERSITY_MAJORS.uc_berkeley = {

  cs: {
    name: "Electrical Engineering & Computer Sciences",
    dept: "Engineering",
    icon: "💻",
    totalCredits: 120,
    minGPA: 2.0,
    categories: {
      core: {
        label: "Core Required Courses",
        courses: [
          { code: "CS 61A",     name: "Structure & Interpretation of Computer Programs", credits: 4, prereqs: [] },
          { code: "CS 61B",     name: "Data Structures", credits: 4, prereqs: ["CS 61A"] },
          { code: "CS 61C",     name: "Machine Structures", credits: 4, prereqs: ["CS 61B"] },
          { code: "CS 70",      name: "Discrete Mathematics & Probability Theory", credits: 4, prereqs: ["MATH 1A"] },
          { code: "EECS 16A",   name: "Designing Information Devices & Systems I", credits: 4, prereqs: [] },
          { code: "EECS 16B",   name: "Designing Information Devices & Systems II", credits: 4, prereqs: ["EECS 16A", "MATH 1B"] },
          { code: "MATH 1A",    name: "Calculus", credits: 4, prereqs: [] },
          { code: "MATH 1B",    name: "Calculus", credits: 4, prereqs: ["MATH 1A"] },
          { code: "MATH 53",    name: "Multivariable Calculus", credits: 4, prereqs: ["MATH 1B"] },
          { code: "MATH 54",    name: "Linear Algebra & Differential Equations", credits: 4, prereqs: ["MATH 1B"] },
          { code: "PHYSICS 7A", name: "Physics for Scientists & Engineers", credits: 4, prereqs: ["MATH 1A"] },
          { code: "PHYSICS 7B", name: "Physics for Scientists & Engineers", credits: 4, prereqs: ["PHYSICS 7A", "MATH 1B"] },
          { code: "CS 162",     name: "Operating Systems & System Programming", credits: 4, prereqs: ["CS 61B", "CS 61C"] },
          { code: "CS 170",     name: "Efficient Algorithms & Intractable Problems", credits: 4, prereqs: ["CS 61B", "CS 70"] },
        ]
      },
      electives: {
        label: "Upper-Division Technical Electives (Choose 6)",
        required: 6,
        courses: [
          { code: "CS 186",   name: "Introduction to Database Systems", credits: 4, prereqs: ["CS 61B", "CS 61C"] },
          { code: "CS 188",   name: "Introduction to Artificial Intelligence", credits: 4, prereqs: ["CS 61B", "CS 70"] },
          { code: "CS 189",   name: "Introduction to Machine Learning", credits: 4, prereqs: ["CS 188", "MATH 53", "MATH 54"] },
          { code: "CS 164",   name: "Programming Languages & Compilers", credits: 4, prereqs: ["CS 61B", "CS 70"] },
          { code: "CS 168",   name: "Internet Architecture & Protocols", credits: 4, prereqs: ["CS 162"] },
          { code: "CS 184",   name: "Computer Graphics & Imaging", credits: 4, prereqs: ["CS 61B", "MATH 54"] },
          { code: "CS 161",   name: "Computer Security", credits: 4, prereqs: ["CS 61B", "CS 61C", "CS 70"] },
          { code: "EECS 127", name: "Optimization Models in Engineering", credits: 4, prereqs: ["MATH 53", "MATH 54", "CS 70"] },
          { code: "CS 176",   name: "Algorithms for Computational Biology", credits: 4, prereqs: ["CS 170"] },
          { code: "CS 194",   name: "Special Topics: Generative AI & LLMs", credits: 4, prereqs: ["CS 188"] },
        ]
      },
      general: {
        label: "General Education",
        courses: [
          { code: "RHETOR 1A", name: "Introduction to Reading & Composition", credits: 4, prereqs: [] },
          { code: "RHETOR 1B", name: "Reading, Composition & Rhetoric", credits: 4, prereqs: ["RHETOR 1A"] },
          { code: "ETHSTD 1",  name: "Introduction to Ethnic Studies", credits: 4, prereqs: [] },
          { code: "GEN-ELEC",  name: "Free Elective", credits: 8, prereqs: [], note: "8 credits" },
        ]
      }
    }
  }, // end uc_berkeley.cs

  biology: {
    name: "Molecular & Cell Biology",
    dept: "Biological Sciences",
    icon: "🧬",
    totalCredits: 120,
    minGPA: 2.0,
    categories: {
      core: {
        label: "Core Required Courses",
        courses: [
          { code: "BIOLOGY 1A", name: "Intro to Cell & Molecular Biology", credits: 4, prereqs: [] },
          { code: "BIOLOGY 1B", name: "Intro to Evolution, Ecology & Plant Biology", credits: 4, prereqs: ["BIOLOGY 1A"] },
          { code: "CHEM 1A",    name: "General Chemistry", credits: 3, prereqs: [] },
          { code: "CHEM 1B",    name: "General Chemistry", credits: 3, prereqs: ["CHEM 1A"] },
          { code: "CHEM 3A",    name: "Chemical Structure & Reactivity — Organic I", credits: 3, prereqs: ["CHEM 1B"] },
          { code: "CHEM 3B",    name: "Chemical Structure & Reactivity — Organic II", credits: 3, prereqs: ["CHEM 3A"] },
          { code: "MATH 1A",    name: "Calculus", credits: 4, prereqs: [] },
          { code: "MATH 1B",    name: "Calculus", credits: 4, prereqs: ["MATH 1A"] },
          { code: "STAT 2",     name: "Introduction to Statistics", credits: 4, prereqs: [] },
          { code: "PHYSICS 8A", name: "Introductory Physics", credits: 4, prereqs: ["MATH 1A"] },
          { code: "MCB 102",    name: "Biochemistry & Molecular Biology", credits: 4, prereqs: ["CHEM 3B", "BIOLOGY 1A"] },
          { code: "MCB 104",    name: "Genetics, Genomics & Cell Biology", credits: 4, prereqs: ["MCB 102"] },
          { code: "MCB 130",    name: "Cell Biology", credits: 4, prereqs: ["MCB 102"] },
          { code: "MCB 140",    name: "General Genetics", credits: 3, prereqs: ["BIOLOGY 1A", "BIOLOGY 1B"] },
          { code: "IB 131",     name: "Principles of Physiology", credits: 3, prereqs: ["BIOLOGY 1A", "CHEM 1B"] },
          { code: "IB 134",     name: "Ecology", credits: 4, prereqs: ["BIOLOGY 1B"] },
        ]
      },
      electives: {
        label: "Upper-Division Biology Electives (Choose 4)",
        required: 4,
        courses: [
          { code: "MCB 110",   name: "Molecular Biology: Macromolecular Synthesis", credits: 3, prereqs: ["MCB 102", "MCB 104"] },
          { code: "MCB 150",   name: "Molecular Immunology", credits: 3, prereqs: ["MCB 104"] },
          { code: "MCB 160",   name: "Neurobiology", credits: 3, prereqs: ["MCB 102", "IB 131"] },
          { code: "IB 151",    name: "Developmental Biology", credits: 4, prereqs: ["MCB 104"] },
          { code: "IB 153",    name: "Marine Biology", credits: 4, prereqs: ["BIOLOGY 1B", "IB 134"] },
          { code: "IB 162",    name: "Plant Physiology", credits: 4, prereqs: ["BIOLOGY 1B", "CHEM 3A"] },
          { code: "MCB 165",   name: "Computational Biology", credits: 4, prereqs: ["MCB 102", "CS 61A"] },
          { code: "IB 163",    name: "Evolution", credits: 3, prereqs: ["BIOLOGY 1B", "MCB 140"] },
        ]
      },
      general: {
        label: "General Education",
        courses: [
          { code: "RHETOR 1A", name: "Introduction to Reading & Composition", credits: 4, prereqs: [] },
          { code: "RHETOR 1B", name: "Reading, Composition & Rhetoric", credits: 4, prereqs: ["RHETOR 1A"] },
          { code: "GEN-ELEC",  name: "Free Elective", credits: 6, prereqs: [], note: "6 credits" },
        ]
      }
    }
  }, // end uc_berkeley.biology

  psychology: {
    name: "Psychology",
    dept: "Social Sciences",
    icon: "🧠",
    totalCredits: 120,
    minGPA: 2.0,
    categories: {
      core: {
        label: "Core Required Courses",
        courses: [
          { code: "PSYCH 1",    name: "General Psychology", credits: 3, prereqs: [] },
          { code: "STAT 2",     name: "Introduction to Statistics", credits: 4, prereqs: [] },
          { code: "BIOLOGY 1A", name: "Intro to Cell & Molecular Biology", credits: 4, prereqs: [] },
          { code: "PSYCH 101",  name: "Research & Data Analysis in Psychology", credits: 4, prereqs: ["PSYCH 1", "STAT 2"] },
          { code: "PSYCH 100",  name: "Introduction to Cognitive Science", credits: 3, prereqs: ["PSYCH 1"] },
          { code: "PSYCH 110",  name: "Introduction to Social Psychology", credits: 3, prereqs: ["PSYCH 1"] },
          { code: "PSYCH 120",  name: "Developmental Psychology", credits: 3, prereqs: ["PSYCH 1"] },
          { code: "PSYCH 130",  name: "Biological Psychology", credits: 3, prereqs: ["PSYCH 1"] },
          { code: "PSYCH 140",  name: "Abnormal Psychology", credits: 3, prereqs: ["PSYCH 100"] },
          { code: "PSYCH 150",  name: "Personality", credits: 3, prereqs: ["PSYCH 1"] },
          { code: "PSYCH C127", name: "Clinical Psychology", credits: 3, prereqs: ["PSYCH 140"] },
        ]
      },
      electives: {
        label: "Psychology Electives (Choose 5)",
        required: 5,
        courses: [
          { code: "PSYCH 111",  name: "Group Processes & Leadership", credits: 3, prereqs: ["PSYCH 110"] },
          { code: "PSYCH 125",  name: "Children's Thinking", credits: 3, prereqs: ["PSYCH 120"] },
          { code: "PSYCH 133",  name: "Sensation & Perception", credits: 3, prereqs: ["PSYCH 130"] },
          { code: "PSYCH 135",  name: "Behavioral Neuroscience", credits: 3, prereqs: ["PSYCH 130"] },
          { code: "PSYCH 160",  name: "Emotion", credits: 3, prereqs: ["PSYCH 100"] },
          { code: "PSYCH 164",  name: "Human Learning & Memory", credits: 3, prereqs: ["PSYCH 100"] },
          { code: "PSYCH 166",  name: "Perception", credits: 3, prereqs: ["PSYCH 100"] },
          { code: "PSYCH 198",  name: "Directed Group Research", credits: 3, prereqs: ["PSYCH 101"] },
        ]
      },
      general: {
        label: "General Education",
        courses: [
          { code: "RHETOR 1A", name: "Introduction to Reading & Composition", credits: 4, prereqs: [] },
          { code: "RHETOR 1B", name: "Reading, Composition & Rhetoric", credits: 4, prereqs: ["RHETOR 1A"] },
          { code: "SOCIOL 1",  name: "Introduction to Sociology", credits: 4, prereqs: [] },
          { code: "GEN-ELEC",  name: "Free Elective", credits: 9, prereqs: [], note: "9 credits" },
        ]
      }
    }
  }, // end uc_berkeley.psychology

  business: {
    name: "Business Administration (Haas)",
    dept: "Haas School of Business",
    icon: "📊",
    totalCredits: 120,
    minGPA: 3.5,
    categories: {
      core: {
        label: "Haas Core Courses",
        courses: [
          { code: "ECON 1",     name: "Introduction to Economics", credits: 4, prereqs: [] },
          { code: "UGBA 10",    name: "Principles of Business", credits: 3, prereqs: [] },
          { code: "MATH 16A",   name: "Calculus for Business & Social Sciences", credits: 3, prereqs: [] },
          { code: "STAT 20",    name: "Introduction to Probability & Statistics", credits: 4, prereqs: ["MATH 16A"] },
          { code: "UGBA 101A",  name: "Microeconomic Analysis for Business", credits: 3, prereqs: ["ECON 1", "MATH 16A"] },
          { code: "UGBA 101B",  name: "Macroeconomic Analysis for Business", credits: 3, prereqs: ["UGBA 101A"] },
          { code: "UGBA 102A",  name: "Financial Accounting", credits: 3, prereqs: ["UGBA 10"] },
          { code: "UGBA 102B",  name: "Managerial Accounting", credits: 3, prereqs: ["UGBA 102A"] },
          { code: "UGBA 103",   name: "Introduction to Finance", credits: 3, prereqs: ["UGBA 101A", "UGBA 102A"] },
          { code: "UGBA 104",   name: "Business Communications", credits: 2, prereqs: ["UGBA 10"] },
          { code: "UGBA 105",   name: "Leading People", credits: 3, prereqs: ["UGBA 10"] },
          { code: "UGBA 106",   name: "Marketing", credits: 3, prereqs: ["UGBA 101A"] },
          { code: "UGBA 107",   name: "Ethics & Responsibility in Business", credits: 3, prereqs: ["UGBA 10"] },
          { code: "UGBA 110",   name: "Corporate Finance", credits: 3, prereqs: ["UGBA 103"] },
          { code: "UGBA 196",   name: "Senior Capstone in Business Strategy", credits: 3, prereqs: ["UGBA 105", "UGBA 106", "UGBA 110"] },
        ]
      },
      electives: {
        label: "Business Electives (Choose 4)",
        required: 4,
        courses: [
          { code: "UGBA 108",  name: "Supply Chain & Operations Management", credits: 3, prereqs: ["UGBA 101A"] },
          { code: "UGBA 115",  name: "Entrepreneurship", credits: 3, prereqs: ["UGBA 103"] },
          { code: "UGBA 118",  name: "Investment Banking & Capital Markets", credits: 3, prereqs: ["UGBA 110"] },
          { code: "UGBA 140",  name: "International Business", credits: 3, prereqs: ["UGBA 101B"] },
          { code: "UGBA 143",  name: "Real Estate Finance & Investment", credits: 3, prereqs: ["UGBA 110"] },
          { code: "UGBA 150",  name: "Managing Diverse Workforce", credits: 3, prereqs: ["UGBA 105"] },
          { code: "UGBA 160",  name: "Marketing Research", credits: 3, prereqs: ["UGBA 106"] },
          { code: "UGBA 192",  name: "Data Analytics for Business", credits: 3, prereqs: ["STAT 20"] },
        ]
      },
      general: {
        label: "General Education",
        courses: [
          { code: "RHETOR 1A", name: "Introduction to Reading & Composition", credits: 4, prereqs: [] },
          { code: "RHETOR 1B", name: "Reading, Composition & Rhetoric", credits: 4, prereqs: ["RHETOR 1A"] },
          { code: "GEN-ELEC",  name: "Free Elective", credits: 9, prereqs: [], note: "9 credits" },
        ]
      }
    }
  }, // end uc_berkeley.business

  nursing: {
    name: "Public Health",
    dept: "School of Public Health",
    icon: "🏥",
    totalCredits: 120,
    minGPA: 2.5,
    categories: {
      core: {
        label: "Public Health Core Courses",
        courses: [
          { code: "PB HLTH 1",    name: "Introduction to Public Health", credits: 3, prereqs: [] },
          { code: "BIOLOGY 1A",   name: "Intro to Cell & Molecular Biology", credits: 4, prereqs: [] },
          { code: "CHEM 1A",      name: "General Chemistry", credits: 3, prereqs: [] },
          { code: "CHEM 1B",      name: "General Chemistry", credits: 3, prereqs: ["CHEM 1A"] },
          { code: "STAT 2",       name: "Introduction to Statistics", credits: 4, prereqs: [] },
          { code: "PSYCH 1",      name: "General Psychology", credits: 3, prereqs: [] },
          { code: "SOCIOL 1",     name: "Introduction to Sociology", credits: 4, prereqs: [] },
          { code: "IB 131",       name: "Principles of Physiology", credits: 3, prereqs: ["BIOLOGY 1A", "CHEM 1B"] },
          { code: "PB HLTH 102",  name: "Introduction to Epidemiology", credits: 3, prereqs: ["PB HLTH 1", "STAT 2"] },
          { code: "PB HLTH 115",  name: "Social & Behavioral Aspects of Health", credits: 3, prereqs: ["PSYCH 1", "PB HLTH 1"] },
          { code: "PB HLTH 142",  name: "Intro to Probability & Statistics in Biology", credits: 4, prereqs: ["STAT 2"] },
          { code: "PB HLTH 150C", name: "Global Health: Case Studies", credits: 3, prereqs: ["PB HLTH 102"] },
          { code: "PB HLTH 160",  name: "Health Policy & Management", credits: 3, prereqs: ["PB HLTH 1"] },
          { code: "PB HLTH 196",  name: "Senior Capstone in Public Health", credits: 3, prereqs: ["PB HLTH 160", "PB HLTH 102"] },
        ]
      },
      electives: {
        label: "Public Health Electives (Choose 3)",
        required: 3,
        courses: [
          { code: "PB HLTH 114", name: "Health & Human Rights", credits: 3, prereqs: ["PB HLTH 1"] },
          { code: "PB HLTH 126", name: "Mental Health & Society", credits: 3, prereqs: ["PSYCH 1"] },
          { code: "PB HLTH 155", name: "Environmental Health", credits: 3, prereqs: ["PB HLTH 102"] },
          { code: "PB HLTH 162", name: "Health Economics", credits: 3, prereqs: ["PB HLTH 160"] },
          { code: "PB HLTH 190", name: "Field Research in Public Health", credits: 4, prereqs: ["PB HLTH 102"] },
        ]
      },
      general: {
        label: "General Education",
        courses: [
          { code: "RHETOR 1A", name: "Introduction to Reading & Composition", credits: 4, prereqs: [] },
          { code: "RHETOR 1B", name: "Reading, Composition & Rhetoric", credits: 4, prereqs: ["RHETOR 1A"] },
          { code: "GEN-ELEC",  name: "Free Elective", credits: 6, prereqs: [], note: "6 credits" },
        ]
      }
    }
  }, // end uc_berkeley.nursing

  mechanical_eng: {
    name: "Mechanical Engineering",
    dept: "Engineering",
    icon: "⚙️",
    totalCredits: 120,
    minGPA: 2.0,
    categories: {
      core: {
        label: "Engineering Core Courses",
        courses: [
          { code: "MATH 1A",    name: "Calculus", credits: 4, prereqs: [] },
          { code: "MATH 1B",    name: "Calculus", credits: 4, prereqs: ["MATH 1A"] },
          { code: "MATH 53",    name: "Multivariable Calculus", credits: 4, prereqs: ["MATH 1B"] },
          { code: "MATH 54",    name: "Linear Algebra & Differential Equations", credits: 4, prereqs: ["MATH 1B"] },
          { code: "PHYSICS 7A", name: "Physics for Scientists & Engineers", credits: 4, prereqs: ["MATH 1A"] },
          { code: "PHYSICS 7B", name: "Physics for Scientists & Engineers", credits: 4, prereqs: ["PHYSICS 7A", "MATH 1B"] },
          { code: "E 7",        name: "Intro to Computer Programming for Scientists & Engineers", credits: 4, prereqs: [] },
          { code: "E 26",       name: "Engineering Thermodynamics", credits: 4, prereqs: ["MATH 53", "PHYSICS 7B"] },
          { code: "ME 104",     name: "Engineering Mechanics II — Dynamics", credits: 3, prereqs: ["MATH 54", "PHYSICS 7A"] },
          { code: "CE 130",     name: "Mechanics of Materials", credits: 3, prereqs: ["PHYSICS 7A", "MATH 54"] },
          { code: "ME 106",     name: "Fluid Mechanics", credits: 3, prereqs: ["E 26", "MATH 54"] },
          { code: "ME 109",     name: "Heat Transfer", credits: 3, prereqs: ["ME 106", "E 26"] },
          { code: "ME 128",     name: "Control Systems", credits: 4, prereqs: ["ME 104", "MATH 54"] },
          { code: "ME 170",     name: "Engineering Design: Graphics, Modeling & Prototyping", credits: 4, prereqs: ["ME 104"] },
          { code: "ME 190",     name: "Capstone Design Project", credits: 3, prereqs: ["ME 170", "ME 128"] },
        ]
      },
      electives: {
        label: "Technical Electives (Choose 3)",
        required: 3,
        courses: [
          { code: "ME 115",   name: "Introduction to Continuum Mechanics", credits: 3, prereqs: ["CE 130"] },
          { code: "ME 130",   name: "Advanced Engineering Dynamics", credits: 3, prereqs: ["ME 104"] },
          { code: "ME 135",   name: "Design of Microprocessor-Based Mechanical Systems", credits: 3, prereqs: ["ME 128"] },
          { code: "ME 136",   name: "Introduction to Robotics", credits: 3, prereqs: ["ME 128"] },
          { code: "ME 140",   name: "Combustion & Fuels", credits: 3, prereqs: ["E 26"] },
          { code: "ME 175",   name: "Advanced Design: Prototyping & Manufacturing", credits: 3, prereqs: ["ME 170"] },
        ]
      },
      general: {
        label: "General Education",
        courses: [
          { code: "RHETOR 1A", name: "Introduction to Reading & Composition", credits: 4, prereqs: [] },
          { code: "RHETOR 1B", name: "Reading, Composition & Rhetoric", credits: 4, prereqs: ["RHETOR 1A"] },
          { code: "ECON 1",    name: "Introduction to Economics", credits: 4, prereqs: [] },
          { code: "GEN-ELEC",  name: "Free Elective", credits: 6, prereqs: [], note: "6 credits" },
        ]
      }
    }
  }, // end uc_berkeley.mechanical_eng

}; // end uc_berkeley

// ─────────────────────────────────────────────────────────────
// UCLA  (quarter school — COM SCI, MATH, PHYSICS, LS, MCD BIO, MGMT, MECH&AE)
// ─────────────────────────────────────────────────────────────
UNIVERSITY_MAJORS.ucla = {

  cs: {
    name: "Computer Science",
    dept: "Engineering",
    icon: "💻",
    totalCredits: 180,
    minGPA: 2.0,
    categories: {
      core: {
        label: "Core Required Courses",
        courses: [
          { code: "COM SCI 31",   name: "Introduction to Computer Science I", credits: 4, prereqs: [] },
          { code: "COM SCI 32",   name: "Introduction to Computer Science II", credits: 4, prereqs: ["COM SCI 31"] },
          { code: "COM SCI 33",   name: "Introduction to Computer Organization", credits: 4, prereqs: ["COM SCI 32"] },
          { code: "COM SCI 35L",  name: "Software Construction Laboratory", credits: 4, prereqs: ["COM SCI 31"] },
          { code: "COM SCI M51A", name: "Logic Design of Digital Systems", credits: 5, prereqs: ["COM SCI 31"] },
          { code: "MATH 31A",     name: "Differential & Integral Calculus", credits: 4, prereqs: [] },
          { code: "MATH 31B",     name: "Integration & Infinite Series", credits: 4, prereqs: ["MATH 31A"] },
          { code: "MATH 32A",     name: "Calculus of Several Variables", credits: 4, prereqs: ["MATH 31B"] },
          { code: "MATH 32B",     name: "Calculus of Several Variables", credits: 4, prereqs: ["MATH 32A"] },
          { code: "MATH 33A",     name: "Linear Algebra & Applications", credits: 4, prereqs: ["MATH 31B"] },
          { code: "MATH 33B",     name: "Differential Equations", credits: 4, prereqs: ["MATH 31B"] },
          { code: "MATH 61",      name: "Introduction to Discrete Structures", credits: 4, prereqs: ["MATH 31A"] },
          { code: "PHYSICS 1A",   name: "Physics — Mechanics", credits: 5, prereqs: ["MATH 31A"] },
          { code: "PHYSICS 1B",   name: "Physics — Oscillations, Waves & E&M", credits: 5, prereqs: ["PHYSICS 1A", "MATH 31B"] },
          { code: "PHYSICS 1C",   name: "Physics — Electrodynamics, Optics & Special Relativity", credits: 5, prereqs: ["PHYSICS 1B", "MATH 32A"] },
          { code: "COM SCI 111",  name: "Operating Systems Principles", credits: 5, prereqs: ["COM SCI 32", "COM SCI 33", "COM SCI 35L"] },
          { code: "COM SCI 131",  name: "Programming Languages", credits: 4, prereqs: ["COM SCI 32", "MATH 61"] },
          { code: "COM SCI 180",  name: "Introduction to Algorithms & Complexity", credits: 5, prereqs: ["COM SCI 32", "MATH 61"] },
          { code: "COM SCI 181",  name: "Introduction to Formal Languages & Automata Theory", credits: 4, prereqs: ["COM SCI 180"] },
        ]
      },
      electives: {
        label: "Technical Electives (Choose 4)",
        required: 4,
        courses: [
          { code: "COM SCI 118",  name: "Computer Network Fundamentals", credits: 4, prereqs: ["COM SCI 111"] },
          { code: "COM SCI 130",  name: "Software Engineering", credits: 4, prereqs: ["COM SCI 35L"] },
          { code: "COM SCI 143",  name: "Database Systems", credits: 4, prereqs: ["COM SCI 32"] },
          { code: "COM SCI 161",  name: "Fundamentals of Artificial Intelligence", credits: 4, prereqs: ["COM SCI 32", "MATH 61"] },
          { code: "COM SCI 162",  name: "Artificial Intelligence II", credits: 4, prereqs: ["COM SCI 161"] },
          { code: "COM SCI 174A", name: "Introduction to Computer Vision", credits: 4, prereqs: ["COM SCI 180", "MATH 33A"] },
          { code: "COM SCI 188",  name: "Advanced Machine Learning", credits: 4, prereqs: ["COM SCI 161", "MATH 33A"] },
          { code: "COM SCI 191",  name: "Capstone Project in Computer Science I", credits: 4, prereqs: ["COM SCI 180"] },
          { code: "COM SCI 192",  name: "Capstone Project in Computer Science II", credits: 4, prereqs: ["COM SCI 191"] },
          { code: "COM SCI M152A", name: "Introductory Digital Design Lab", credits: 2, prereqs: ["COM SCI M51A"] },
        ]
      },
      general: {
        label: "General Education",
        courses: [
          { code: "ENGL 3",     name: "Writing II", credits: 5, prereqs: [] },
          { code: "ENGR 183EW", name: "Engineering Ethics & Society", credits: 4, prereqs: [] },
          { code: "GEN-ELEC",   name: "Free Elective", credits: 8, prereqs: [], note: "8 units" },
        ]
      }
    }
  }, // end ucla.cs

  biology: {
    name: "Molecular, Cell & Developmental Biology",
    dept: "Life Sciences",
    icon: "🧬",
    totalCredits: 180,
    minGPA: 2.0,
    categories: {
      core: {
        label: "Core Required Courses",
        courses: [
          { code: "LS 1",           name: "Principles of Cell & Molecular Biology", credits: 5, prereqs: [] },
          { code: "LS 2",           name: "Genetics", credits: 5, prereqs: ["LS 1"] },
          { code: "LS 3",           name: "Introduction to Molecular Biology", credits: 5, prereqs: ["LS 2"] },
          { code: "LS 4",           name: "Evolution, Ecology & Behavior", credits: 5, prereqs: ["LS 1"] },
          { code: "CHEM 14A",       name: "Atomic & Molecular Structure, Equilibria, Acids & Bases", credits: 4, prereqs: [] },
          { code: "CHEM 14B",       name: "Molecular Properties & Reactions", credits: 4, prereqs: ["CHEM 14A"] },
          { code: "CHEM 14C",       name: "Organic Chemistry: Structure, Mechanism & Synthesis", credits: 4, prereqs: ["CHEM 14B"] },
          { code: "CHEM 14D",       name: "Organic Chemistry: Reactions, Biosynthesis & Spectroscopy", credits: 4, prereqs: ["CHEM 14C"] },
          { code: "MATH 3A",        name: "Calculus for Life Sciences Students", credits: 4, prereqs: [] },
          { code: "MATH 3B",        name: "Calculus for Life Sciences Students", credits: 4, prereqs: ["MATH 3A"] },
          { code: "STATS 13",       name: "Introduction to Statistical Methods for Life Sciences", credits: 5, prereqs: [] },
          { code: "MCD BIO 144",    name: "Biochemistry", credits: 4, prereqs: ["CHEM 14D", "LS 3"] },
          { code: "MCD BIO 165A",   name: "Cell Biology", credits: 4, prereqs: ["MCD BIO 144"] },
          { code: "MCD BIO 172",    name: "Genetics & Genomics", credits: 4, prereqs: ["LS 2", "MCD BIO 144"] },
        ]
      },
      electives: {
        label: "Upper-Division Biology Electives (Choose 4)",
        required: 4,
        courses: [
          { code: "MCD BIO 162",   name: "Developmental Biology", credits: 4, prereqs: ["MCD BIO 165A"] },
          { code: "MCD BIO 168",   name: "Immunology", credits: 4, prereqs: ["MCD BIO 144"] },
          { code: "MCD BIO 175",   name: "Advanced Genetics", credits: 4, prereqs: ["MCD BIO 172"] },
          { code: "MCD BIO 180",   name: "Bioinformatics Laboratory", credits: 4, prereqs: ["LS 2", "STATS 13"] },
          { code: "MCD BIO 185",   name: "Virology", credits: 4, prereqs: ["MCD BIO 144"] },
          { code: "EEB 110",       name: "Evolution", credits: 4, prereqs: ["LS 4"] },
          { code: "EEB 116",       name: "Ecology", credits: 4, prereqs: ["LS 4"] },
          { code: "NEURO SCI 101A", name: "Cellular & Molecular Neuroscience", credits: 5, prereqs: ["LS 3"] },
        ]
      },
      general: {
        label: "General Education",
        courses: [
          { code: "ENGL 3",    name: "Writing II", credits: 5, prereqs: [] },
          { code: "PHYSICS 6A", name: "Physics for Life Sciences — Mechanics", credits: 4, prereqs: ["MATH 3A"] },
          { code: "GEN-ELEC",  name: "Free Elective", credits: 8, prereqs: [], note: "8 units" },
        ]
      }
    }
  }, // end ucla.biology

  psychology: {
    name: "Psychology",
    dept: "Social Sciences",
    icon: "🧠",
    totalCredits: 180,
    minGPA: 2.0,
    categories: {
      core: {
        label: "Core Required Courses",
        courses: [
          { code: "PSYCH 10",  name: "Introduction to Psychology", credits: 5, prereqs: [] },
          { code: "PSYCH 20A", name: "Biological Bases of Behavior I", credits: 4, prereqs: ["PSYCH 10"] },
          { code: "STATS 13",  name: "Introduction to Statistical Methods for Life Sciences", credits: 5, prereqs: [] },
          { code: "PSYCH 100A", name: "Psychological Statistics", credits: 4, prereqs: ["PSYCH 10", "STATS 13"] },
          { code: "PSYCH 100B", name: "Research Methods in Psychology", credits: 4, prereqs: ["PSYCH 100A"] },
          { code: "PSYCH 110",  name: "Personality Psychology", credits: 4, prereqs: ["PSYCH 10"] },
          { code: "PSYCH 115",  name: "Abnormal Psychology", credits: 4, prereqs: ["PSYCH 10"] },
          { code: "PSYCH 120A", name: "Cognitive Psychology", credits: 4, prereqs: ["PSYCH 10"] },
          { code: "PSYCH 130",  name: "Social Psychology", credits: 4, prereqs: ["PSYCH 10"] },
          { code: "PSYCH 135",  name: "Developmental Psychology", credits: 4, prereqs: ["PSYCH 10"] },
          { code: "PSYCH 195",  name: "Senior Proseminar in Psychology", credits: 4, prereqs: ["PSYCH 100B", "PSYCH 115"] },
        ]
      },
      electives: {
        label: "Psychology Electives (Choose 4)",
        required: 4,
        courses: [
          { code: "PSYCH 111",  name: "Psychology of Leadership", credits: 4, prereqs: ["PSYCH 130"] },
          { code: "PSYCH 116",  name: "Developmental Psychopathology", credits: 4, prereqs: ["PSYCH 135"] },
          { code: "PSYCH 120B", name: "Perception", credits: 4, prereqs: ["PSYCH 120A"] },
          { code: "PSYCH 123",  name: "Psychology of Language", credits: 4, prereqs: ["PSYCH 120A"] },
          { code: "PSYCH 127A", name: "Clinical Assessment", credits: 4, prereqs: ["PSYCH 115"] },
          { code: "PSYCH 137A", name: "Child Development", credits: 4, prereqs: ["PSYCH 135"] },
          { code: "PSYCH 191",  name: "Research in Psychological Science", credits: 4, prereqs: ["PSYCH 100B"] },
          { code: "PSYCH 133D", name: "Human Sexual Behavior", credits: 4, prereqs: ["PSYCH 10"] },
        ]
      },
      general: {
        label: "General Education",
        courses: [
          { code: "ENGL 3",   name: "Writing II", credits: 5, prereqs: [] },
          { code: "SOCIOL 1", name: "Introductory Sociology", credits: 5, prereqs: [] },
          { code: "GEN-ELEC", name: "Free Elective", credits: 8, prereqs: [], note: "8 units" },
        ]
      }
    }
  }, // end ucla.psychology

  business: {
    name: "Business Economics",
    dept: "Economics / Anderson School",
    icon: "📊",
    totalCredits: 180,
    minGPA: 2.0,
    categories: {
      core: {
        label: "Core Required Courses",
        courses: [
          { code: "ECON 1",      name: "Principles of Economics I (Micro)", credits: 5, prereqs: [] },
          { code: "ECON 2",      name: "Principles of Economics II (Macro)", credits: 5, prereqs: ["ECON 1"] },
          { code: "MATH 31A",    name: "Differential & Integral Calculus", credits: 4, prereqs: [] },
          { code: "MATH 31B",    name: "Integration & Infinite Series", credits: 4, prereqs: ["MATH 31A"] },
          { code: "STATS 10",    name: "Introduction to Statistical Reasoning", credits: 4, prereqs: [] },
          { code: "ECON 11",     name: "Microeconomic Theory", credits: 4, prereqs: ["ECON 1", "MATH 31A"] },
          { code: "ECON 101",    name: "Microeconomic Theory — Upper Division", credits: 4, prereqs: ["ECON 11"] },
          { code: "ECON 102",    name: "Macroeconomic Theory", credits: 4, prereqs: ["ECON 2", "ECON 11"] },
          { code: "ECON 103",    name: "Introduction to Econometrics", credits: 4, prereqs: ["ECON 11", "STATS 10"] },
          { code: "MGMT 1A",     name: "Principles of Accounting I", credits: 4, prereqs: [] },
          { code: "MGMT 120A",   name: "Financial Accounting", credits: 4, prereqs: ["MGMT 1A"] },
          { code: "MGMT 127A",   name: "Corporate Finance", credits: 4, prereqs: ["MGMT 120A", "ECON 101"] },
          { code: "MGMT 180",    name: "Business Strategy", credits: 4, prereqs: ["MGMT 127A", "ECON 101"] },
          { code: "MGMT 195",    name: "Senior Business Seminar", credits: 4, prereqs: ["MGMT 180"] },
        ]
      },
      electives: {
        label: "Business Electives (Choose 4)",
        required: 4,
        courses: [
          { code: "MGMT 109",   name: "Operations & Technology Management", credits: 4, prereqs: ["STATS 10"] },
          { code: "MGMT 110",   name: "Marketing Management", credits: 4, prereqs: ["ECON 101"] },
          { code: "MGMT 130B",  name: "Investment Management", credits: 4, prereqs: ["MGMT 127A"] },
          { code: "MGMT 168",   name: "Entrepreneurship & Venture Initiation", credits: 4, prereqs: ["MGMT 180"] },
          { code: "MGMT 188",   name: "International Business Strategy", credits: 4, prereqs: ["MGMT 180"] },
          { code: "ECON 106V",  name: "Economics of Information & Uncertainty", credits: 4, prereqs: ["ECON 101"] },
          { code: "ECON 106M",  name: "Organizational Economics", credits: 4, prereqs: ["ECON 101"] },
          { code: "MGMT 132",   name: "Fixed Income Securities", credits: 4, prereqs: ["MGMT 127A"] },
        ]
      },
      general: {
        label: "General Education",
        courses: [
          { code: "ENGL 3",   name: "Writing II", credits: 5, prereqs: [] },
          { code: "HIST 1C",  name: "History of Western Civilization", credits: 5, prereqs: [] },
          { code: "GEN-ELEC", name: "Free Elective", credits: 8, prereqs: [], note: "8 units" },
        ]
      }
    }
  }, // end ucla.business

  nursing: {
    name: "Nursing",
    dept: "School of Nursing",
    icon: "🏥",
    totalCredits: 180,
    minGPA: 3.0,
    categories: {
      core: {
        label: "Nursing Core Courses",
        courses: [
          { code: "LS 1",           name: "Principles of Cell & Molecular Biology", credits: 5, prereqs: [] },
          { code: "CHEM 14A",       name: "Atomic & Molecular Structure", credits: 4, prereqs: [] },
          { code: "CHEM 14B",       name: "Molecular Properties & Reactions", credits: 4, prereqs: ["CHEM 14A"] },
          { code: "PHYSIO 111A",    name: "Human Physiology I", credits: 5, prereqs: ["LS 1", "CHEM 14A"] },
          { code: "PHYSIO 111B",    name: "Human Physiology II", credits: 5, prereqs: ["PHYSIO 111A"] },
          { code: "MCD BIO M175C",  name: "Introduction to Microbiology", credits: 5, prereqs: ["LS 1"] },
          { code: "PSYCH 10",       name: "Introduction to Psychology", credits: 5, prereqs: [] },
          { code: "SOCIOL 1",       name: "Introductory Sociology", credits: 5, prereqs: [] },
          { code: "STATS 13",       name: "Statistics for Life Sciences", credits: 5, prereqs: [] },
          { code: "NURSING 50",     name: "Intro to Nursing Professional Practice", credits: 4, prereqs: [] },
          { code: "NURSING 101",    name: "Foundations of Clinical Nursing Practice", credits: 5, prereqs: ["NURSING 50", "PHYSIO 111A"] },
          { code: "NURSING 110",    name: "Pharmacology for Nursing Practice", credits: 4, prereqs: ["NURSING 101"] },
          { code: "NURSING 120",    name: "Medical-Surgical Nursing", credits: 5, prereqs: ["NURSING 101"] },
          { code: "NURSING 130",    name: "Mental Health Nursing", credits: 5, prereqs: ["NURSING 120"] },
          { code: "NURSING 140",    name: "Family & Community Health Nursing", credits: 5, prereqs: ["NURSING 120"] },
          { code: "NURSING 195",    name: "Senior Clinical Practicum", credits: 6, prereqs: ["NURSING 130", "NURSING 140"] },
        ]
      },
      electives: {
        label: "Clinical Electives (Choose 3)",
        required: 3,
        courses: [
          { code: "NURSING 150", name: "Critical Care Nursing", credits: 4, prereqs: ["NURSING 120"] },
          { code: "NURSING 155", name: "Oncology Nursing", credits: 4, prereqs: ["NURSING 120"] },
          { code: "NURSING 160", name: "Pediatric Nursing", credits: 4, prereqs: ["NURSING 120"] },
          { code: "NURSING 165", name: "Obstetrics & Neonatal Nursing", credits: 4, prereqs: ["NURSING 120"] },
          { code: "NURSING 170", name: "Public Health Nursing", credits: 4, prereqs: ["NURSING 140"] },
        ]
      },
      general: {
        label: "General Education",
        courses: [
          { code: "ENGL 3",   name: "Writing II", credits: 5, prereqs: [] },
          { code: "GEN-ELEC", name: "Free Elective", credits: 6, prereqs: [], note: "6 units" },
        ]
      }
    }
  }, // end ucla.nursing

  mechanical_eng: {
    name: "Mechanical Engineering",
    dept: "Engineering",
    icon: "⚙️",
    totalCredits: 180,
    minGPA: 2.0,
    categories: {
      core: {
        label: "Engineering Core Courses",
        courses: [
          { code: "MATH 31A",      name: "Differential & Integral Calculus", credits: 4, prereqs: [] },
          { code: "MATH 31B",      name: "Integration & Infinite Series", credits: 4, prereqs: ["MATH 31A"] },
          { code: "MATH 32A",      name: "Calculus of Several Variables", credits: 4, prereqs: ["MATH 31B"] },
          { code: "MATH 32B",      name: "Calculus of Several Variables", credits: 4, prereqs: ["MATH 32A"] },
          { code: "MATH 33A",      name: "Linear Algebra & Applications", credits: 4, prereqs: ["MATH 31B"] },
          { code: "MATH 33B",      name: "Differential Equations", credits: 4, prereqs: ["MATH 31B"] },
          { code: "PHYSICS 1A",    name: "Mechanics", credits: 5, prereqs: ["MATH 31A"] },
          { code: "PHYSICS 1B",    name: "Oscillations, Waves & E&M", credits: 5, prereqs: ["PHYSICS 1A", "MATH 31B"] },
          { code: "CHEM 20A",      name: "Chemical Structure", credits: 4, prereqs: [] },
          { code: "MECH&AE 82",    name: "Fundamentals of Mechanical & Aerospace Engineering", credits: 4, prereqs: [] },
          { code: "MECH&AE 101",   name: "Statics & Strength of Materials", credits: 4, prereqs: ["MATH 31B", "PHYSICS 1A"] },
          { code: "MECH&AE 102",   name: "Dynamics", credits: 4, prereqs: ["MECH&AE 101"] },
          { code: "MECH&AE 103",   name: "Elementary Fluid Mechanics", credits: 4, prereqs: ["MATH 33B", "PHYSICS 1A"] },
          { code: "MECH&AE 105A",  name: "Thermodynamics", credits: 4, prereqs: ["MATH 32B", "PHYSICS 1B"] },
          { code: "MECH&AE 157A",  name: "Systems Dynamics & Control", credits: 4, prereqs: ["MECH&AE 102", "MATH 33B"] },
          { code: "MECH&AE 150A",  name: "Mechanical Engineering Design I", credits: 4, prereqs: ["MECH&AE 101", "MECH&AE 102"] },
          { code: "MECH&AE 195",   name: "Senior Design Project", credits: 4, prereqs: ["MECH&AE 150A", "MECH&AE 157A"] },
        ]
      },
      electives: {
        label: "Technical Electives (Choose 3)",
        required: 3,
        courses: [
          { code: "MECH&AE 131A", name: "Introduction to Heat Transfer", credits: 4, prereqs: ["MECH&AE 103", "MECH&AE 105A"] },
          { code: "MECH&AE 133A", name: "Combustion & Fuels", credits: 4, prereqs: ["MECH&AE 105A"] },
          { code: "MECH&AE 154A", name: "Mechanical Engineering Design II", credits: 4, prereqs: ["MECH&AE 150A"] },
          { code: "MECH&AE 162A", name: "Rigid Body Dynamics", credits: 4, prereqs: ["MECH&AE 102"] },
          { code: "MECH&AE 166A", name: "Introduction to Robotics & Control", credits: 4, prereqs: ["MECH&AE 157A"] },
          { code: "MECH&AE 169",  name: "Engineering Acoustics", credits: 4, prereqs: ["MECH&AE 103"] },
        ]
      },
      general: {
        label: "General Education",
        courses: [
          { code: "ENGL 3",     name: "Writing II", credits: 5, prereqs: [] },
          { code: "ENGR 183EW", name: "Engineering Ethics & Society", credits: 4, prereqs: [] },
          { code: "ECON 1",     name: "Principles of Economics I", credits: 5, prereqs: [] },
          { code: "GEN-ELEC",   name: "Free Elective", credits: 6, prereqs: [], note: "6 units" },
        ]
      }
    }
  }, // end ucla.mechanical_eng

}; // end ucla

// ─────────────────────────────────────────────────────────────
// UC Berkeley semester plans  (8 semesters)
// ─────────────────────────────────────────────────────────────
const UCB_SEMESTER_PLANS = {
  cs: {
    termsTotal: 8,
    terms: [
      { n: 1, courses: ["CS 61A", "MATH 1A", "EECS 16A", "RHETOR 1A"] },
      { n: 2, courses: ["CS 61B", "MATH 1B", "EECS 16B", "PHYSICS 7A"] },
      { n: 3, courses: ["CS 70", "MATH 53", "PHYSICS 7B", "RHETOR 1B"] },
      { n: 4, courses: ["CS 61C", "MATH 54", "CS 162", "ETHSTD 1"] },
      { n: 5, courses: ["CS 170", "CS 186", "ELEC1"] },
      { n: 6, courses: ["CS 188", "ELEC2", "ELEC3"] },
      { n: 7, courses: ["CS 189", "ELEC4", "ELEC5"] },
      { n: 8, courses: ["ELEC6", "GEN-ELEC"] },
    ]
  },
  biology: {
    termsTotal: 8,
    terms: [
      { n: 1, courses: ["BIOLOGY 1A", "CHEM 1A", "MATH 1A", "RHETOR 1A"] },
      { n: 2, courses: ["BIOLOGY 1B", "CHEM 1B", "MATH 1B", "STAT 2"] },
      { n: 3, courses: ["CHEM 3A", "PHYSICS 8A", "IB 134", "RHETOR 1B"] },
      { n: 4, courses: ["CHEM 3B", "MCB 140", "IB 131"] },
      { n: 5, courses: ["MCB 102", "ELEC1"] },
      { n: 6, courses: ["MCB 104", "MCB 130", "ELEC2"] },
      { n: 7, courses: ["ELEC3", "ELEC4"] },
      { n: 8, courses: ["GEN-ELEC"] },
    ]
  },
  psychology: {
    termsTotal: 8,
    terms: [
      { n: 1, courses: ["PSYCH 1", "STAT 2", "BIOLOGY 1A", "RHETOR 1A"] },
      { n: 2, courses: ["PSYCH 100", "PSYCH 110", "PSYCH 101", "RHETOR 1B"] },
      { n: 3, courses: ["PSYCH 120", "PSYCH 130", "SOCIOL 1"] },
      { n: 4, courses: ["PSYCH 140", "PSYCH 150", "ELEC1"] },
      { n: 5, courses: ["PSYCH C127", "ELEC2", "ELEC3"] },
      { n: 6, courses: ["ELEC4", "ELEC5", "GEN-ELEC"] },
    ]
  },
  business: {
    termsTotal: 8,
    terms: [
      { n: 1, courses: ["ECON 1", "UGBA 10", "MATH 16A", "RHETOR 1A"] },
      { n: 2, courses: ["UGBA 102A", "UGBA 104", "STAT 20", "RHETOR 1B"] },
      { n: 3, courses: ["UGBA 101A", "UGBA 102B", "UGBA 105"] },
      { n: 4, courses: ["UGBA 101B", "UGBA 103", "UGBA 106", "UGBA 107"] },
      { n: 5, courses: ["UGBA 110", "ELEC1", "ELEC2"] },
      { n: 6, courses: ["UGBA 196", "ELEC3", "ELEC4"] },
      { n: 7, courses: ["GEN-ELEC"] },
    ]
  },
  nursing: {
    termsTotal: 8,
    terms: [
      { n: 1, courses: ["BIOLOGY 1A", "CHEM 1A", "PSYCH 1", "RHETOR 1A"] },
      { n: 2, courses: ["CHEM 1B", "STAT 2", "SOCIOL 1", "RHETOR 1B"] },
      { n: 3, courses: ["IB 131", "PB HLTH 1", "PB HLTH 142"] },
      { n: 4, courses: ["PB HLTH 102", "PB HLTH 115", "PB HLTH 160"] },
      { n: 5, courses: ["PB HLTH 150C", "ELEC1", "ELEC2"] },
      { n: 6, courses: ["PB HLTH 196", "ELEC3", "GEN-ELEC"] },
    ]
  },
  mechanical_eng: {
    termsTotal: 8,
    terms: [
      { n: 1, courses: ["MATH 1A", "PHYSICS 7A", "E 7", "RHETOR 1A"] },
      { n: 2, courses: ["MATH 1B", "PHYSICS 7B", "CE 130", "RHETOR 1B"] },
      { n: 3, courses: ["MATH 53", "MATH 54", "ME 104"] },
      { n: 4, courses: ["E 26", "ME 106", "ECON 1"] },
      { n: 5, courses: ["ME 109", "ME 128", "ME 170"] },
      { n: 6, courses: ["ELEC1", "ELEC2"] },
      { n: 7, courses: ["ME 190", "ELEC3"] },
      { n: 8, courses: ["GEN-ELEC"] },
    ]
  },
};

// ─────────────────────────────────────────────────────────────
// UCLA quarter plans  (12 quarters)
// ─────────────────────────────────────────────────────────────
const UCLA_QUARTER_PLANS = {
  cs: {
    termsTotal: 12,
    terms: [
      { n: 1,  courses: ["COM SCI 31", "MATH 31A", "ENGL 3"] },
      { n: 2,  courses: ["COM SCI 32", "COM SCI 35L", "MATH 31B"] },
      { n: 3,  courses: ["COM SCI 33", "COM SCI M51A", "MATH 32A"] },
      { n: 4,  courses: ["MATH 32B", "MATH 33A", "MATH 61"] },
      { n: 5,  courses: ["PHYSICS 1A", "MATH 33B", "ENGR 183EW"] },
      { n: 6,  courses: ["PHYSICS 1B", "COM SCI 131", "COM SCI 180"] },
      { n: 7,  courses: ["PHYSICS 1C", "COM SCI 111", "COM SCI 181"] },
      { n: 8,  courses: ["ELEC1", "ELEC2"] },
      { n: 9,  courses: ["ELEC3", "ELEC4"] },
      { n: 10, courses: ["GEN-ELEC"] },
    ]
  },
  biology: {
    termsTotal: 12,
    terms: [
      { n: 1,  courses: ["LS 1", "CHEM 14A", "ENGL 3"] },
      { n: 2,  courses: ["LS 2", "CHEM 14B", "MATH 3A"] },
      { n: 3,  courses: ["LS 3", "CHEM 14C", "MATH 3B"] },
      { n: 4,  courses: ["LS 4", "CHEM 14D", "STATS 13"] },
      { n: 5,  courses: ["MCD BIO 144", "PHYSICS 6A"] },
      { n: 6,  courses: ["MCD BIO 165A", "MCD BIO 172"] },
      { n: 7,  courses: ["ELEC1", "ELEC2"] },
      { n: 8,  courses: ["ELEC3", "ELEC4"] },
      { n: 9,  courses: ["GEN-ELEC"] },
    ]
  },
  psychology: {
    termsTotal: 12,
    terms: [
      { n: 1,  courses: ["PSYCH 10", "STATS 13", "ENGL 3"] },
      { n: 2,  courses: ["PSYCH 20A", "PSYCH 100A", "SOCIOL 1"] },
      { n: 3,  courses: ["PSYCH 100B", "PSYCH 110", "PSYCH 115"] },
      { n: 4,  courses: ["PSYCH 120A", "PSYCH 130", "PSYCH 135"] },
      { n: 5,  courses: ["PSYCH 195", "ELEC1", "ELEC2"] },
      { n: 6,  courses: ["ELEC3", "ELEC4", "GEN-ELEC"] },
    ]
  },
  business: {
    termsTotal: 12,
    terms: [
      { n: 1,  courses: ["ECON 1", "MATH 31A", "ENGL 3"] },
      { n: 2,  courses: ["ECON 2", "MATH 31B", "STATS 10"] },
      { n: 3,  courses: ["ECON 11", "MGMT 1A", "HIST 1C"] },
      { n: 4,  courses: ["ECON 101", "MGMT 120A"] },
      { n: 5,  courses: ["ECON 102", "ECON 103"] },
      { n: 6,  courses: ["MGMT 127A", "ELEC1"] },
      { n: 7,  courses: ["MGMT 180", "ELEC2", "ELEC3"] },
      { n: 8,  courses: ["MGMT 195", "ELEC4", "GEN-ELEC"] },
    ]
  },
  nursing: {
    termsTotal: 12,
    terms: [
      { n: 1,  courses: ["LS 1", "CHEM 14A", "ENGL 3"] },
      { n: 2,  courses: ["CHEM 14B", "PSYCH 10", "STATS 13"] },
      { n: 3,  courses: ["PHYSIO 111A", "MCD BIO M175C", "SOCIOL 1"] },
      { n: 4,  courses: ["PHYSIO 111B", "NURSING 50"] },
      { n: 5,  courses: ["NURSING 101"] },
      { n: 6,  courses: ["NURSING 110", "NURSING 120"] },
      { n: 7,  courses: ["NURSING 130", "NURSING 140", "ELEC1"] },
      { n: 8,  courses: ["NURSING 195", "ELEC2", "ELEC3"] },
      { n: 9,  courses: ["GEN-ELEC"] },
    ]
  },
  mechanical_eng: {
    termsTotal: 12,
    terms: [
      { n: 1,  courses: ["MATH 31A", "PHYSICS 1A", "ENGL 3"] },
      { n: 2,  courses: ["MATH 31B", "PHYSICS 1B", "MECH&AE 82"] },
      { n: 3,  courses: ["MATH 32A", "MATH 33A", "CHEM 20A"] },
      { n: 4,  courses: ["MATH 32B", "MATH 33B", "MECH&AE 101"] },
      { n: 5,  courses: ["MECH&AE 102", "MECH&AE 103", "ENGR 183EW"] },
      { n: 6,  courses: ["MECH&AE 105A", "MECH&AE 157A", "ECON 1"] },
      { n: 7,  courses: ["MECH&AE 150A", "ELEC1", "ELEC2"] },
      { n: 8,  courses: ["MECH&AE 195", "ELEC3"] },
      { n: 9,  courses: ["GEN-ELEC"] },
    ]
  },
};

