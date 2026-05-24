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
