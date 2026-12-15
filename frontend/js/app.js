import {
  getPublicAuthSettings,
  getSupabaseInitializationError,
  handleSupabaseAuthCallbackUrl,
  initSupabase,
  isSupabaseConfigured,
  retrySupabaseInit
} from "./supabase.js?v=20261214-12";
import {
  API_BASE_URL,
  API_CONFIGURATION_ERROR,
  BRAND_LOGO_ALT,
  BRAND_LOGO_URL,
  IS_ANDROID_APP
} from "./config.js?v=20261214-12";
import {
  listenToAuth,
  registerAccount,
  sendPasswordReset,
  signIn,
  signInWithGoogle,
  signOut,
  updateAccountPassword,
  updateAccountProfile
} from "./services/auth-service.js?v=20261214-12";
import {
  createUserSkill,
  deleteUserSkill,
  getProfileBundle,
  getStudentProfile,
  listOwnResumes,
  listUserSkills,
  saveStudentProfile,
  updateUserSkill
} from "./services/profile-service.js?v=20261214-12";
import {
  deletePrivateFile,
  downloadPrivateFile,
  downloadPrivateResume,
  listPrivateFiles,
  uploadPrivateFile
} from "./services/storage-service.js?v=20261214-12";
import {
  closeDocumentViewer,
  openDocumentViewer
} from "./document-viewer.js?v=20261214-12";
import {
  clearApiCache,
  deleteAccountFromApi,
  deleteResumeFromApi,
  provisionAuthenticatedUser,
  uploadResumeToApi
} from "./services/api-service.js?v=20261214-12";
import {
  analyzeJobDescription,
  analyzeResume,
  deleteJobDescription,
  listJobDescriptions
} from "./services/document-analysis-service.js?v=20261214-12";
import {
  createCareerRecommendation,
  listCareerRecommendations
} from "./services/career-recommendation-service.js?v=20261214-12";
import {
  acceptInterviewFollowup,
  completeInterview,
  createInterview,
  deleteInterview,
  getInterview,
  listInterviews,
  submitInterviewAnswer
} from "./services/interview-service.js?v=20261214-12";
import {
  analyzeSkillGap,
  archiveRoadmap,
  createRoadmap,
  deleteRoadmap,
  listRoadmapCatalog,
  listRoadmaps,
  regenerateRoadmap,
  updateRoadmapProgress,
  updateRoadmapStatus
} from "./services/roadmap-service.js?v=20261214-12";
import {
  getCourse,
  getMyLearning,
  listCourses,
  saveCourse,
  unsaveCourse,
  updateCourseProgress
} from "./services/course-service.js?v=20261214-12";

const careerDomains = [
  "Software Development",
  "Full Stack Development",
  "Python Development",
  "Java Development",
  "Data Analytics",
  "Data Science",
  "Artificial Intelligence",
  "Machine Learning",
  "Cloud Computing",
  "DevOps",
  "Cybersecurity",
  "Networking",
  "Database Administration",
  "UI/UX Design",
  "Mobile App Development",
  "Testing and QA"
];

const roadmapDurations = [
  ["30_days", "30 days"],
  ["60_days", "60 days"],
  ["90_days", "90 days"],
  ["3_months", "3 months"],
  ["6_months", "6 months"],
  ["12_months", "12 months"],
  ["custom", "Custom duration"]
];
const skillCategories = [
  "Programming Languages",
  "Frontend Development",
  "Backend Development",
  "Databases",
  "Cloud Computing",
  "DevOps",
  "Frameworks & Libraries",
  "Tools & Technologies",
  "Soft Skills",
  "Other Skills"
];

const skillProficiencyLevels = [
  "Beginner",
  "Intermediate",
  "Advanced",
  "Expert"
];

const interviewCategories = [
  ["mixed", "Mixed Interview (Resume, Technical, Project & HR)"],
  ["technical", "Technical Interview"],
  ["hr", "HR Interview"],
  ["project_based", "Project-Based Interview"],
  ["python", "Python Interview"],
  ["java", "Java Interview"],
  ["web_development", "Web Development"],
  ["database", "Database Interview"],
  ["cloud_computing", "Cloud Computing"],
  ["devops", "DevOps"],
  ["networking", "Networking"],
  ["cybersecurity", "Cybersecurity"]
];

const interviewQuestionCounts = [5, 10, 15, 20];
const interviewDurations = [
  [15, "15 minutes"],
  [30, "30 minutes"],
  [45, "45 minutes"],
  [60, "60 minutes"]
];

const icon = (name, className = "icon") =>
  `<svg class="${className}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;

const appNavigation = {
  groups: [
    { title: "OVERVIEW", items: [["dashboard", "Dashboard", "grid"]] },
    {
      title: "CAREER JOURNEY",
      items: [
        ["career-advisor", "Career Advisor", "spark"],
        ["skills", "Skills", "chart"],
        ["roadmap", "Roadmap", "route"],
        ["courses", "Courses", "book"],
        ["projects", "Projects", "code"]
      ]
    },
    {
      title: "PREPARATION",
      items: [
        ["interviews", "Interviews", "mic"],
        ["job-matching", "Job Matching", "brief"]
      ]
    },
    { title: "PERSONAL", items: [["progress", "Progress", "chart"], ["profile", "Profile & settings", "user"]] }
  ],
  mobile: [
    ["dashboard", "Home", "grid"],
    ["roadmap", "Roadmap", "route"],
    ["courses", "Courses", "book"],
    ["interviews", "Practice", "mic"],
    ["profile", "Profile", "user"]
  ]
};

const pages = {
  dashboard: { title: "Dashboard", description: "Your career journey, all in one place.", icon: "grid" },
  "career-advisor": { title: "Career advisor", description: "Explore a direction that fits your interests, strengths and goals.", icon: "spark" },
  skills: { title: "Skill gap analysis", description: "Understand the skills required for the roles you want to pursue.", icon: "chart" },
  roadmap: { title: "Learning roadmaps", description: "Explore 16 curated learning paths or generate a personalized AI roadmap.", icon: "route" },
  courses: { title: "Courses", description: "Discover verified courses, tutorials, and official docs connected to your roadmaps.", icon: "book" },
  projects: { title: "Project recommendations", description: "Build practical experience with projects relevant to your goals.", icon: "code" },
  resume: { title: "My Resume", description: "Manage and analyze your private resumes inside Profile.", icon: "file" },
  interviews: { title: "AI Mock Interviews", description: "Practice personalized, resume-grounded interviews with real-time AI feedback and performance reports.", icon: "mic" },
  "job-matching": { title: "Job description analyzer", description: "Compare a job description with your skills and experience.", icon: "brief" },
  progress: { title: "Progress tracker", description: "Track milestones across your learning and preparation.", icon: "chart" },
  profile: { title: "Profile & settings", description: "Manage your personal details, education, professional background, skills, resume, and career preferences.", icon: "user" },
  onboarding: { title: "Your profile", description: "Share a little context so your CareerGo profile is ready.", icon: "user" },
  assessment: { title: "Career assessment", description: "Reflect on your interests and career preferences.", icon: "spark" },
  login: { title: "Welcome back", description: "Sign in to continue to your CareerGo account.", icon: "user" },
  register: { title: "Create your account", description: "Start building a more intentional career journey.", icon: "user" }
};

const authenticatedRoutes = new Set([
  "dashboard", "career-advisor", "skills", "roadmap", "courses", "projects",
  "resume", "interviews", "job-matching", "progress", "onboarding", "assessment",
  "profile"
]);

const copy = {
  dashboard: {
    eyebrow: "YOUR CAREER JOURNEY",
    heading: "Your next step starts here.",
    body: "Set up your profile to prepare for career guidance and placement. Your dashboard will fill with real information as you add details.",
    icon: "spark"
  },
  skills: {
    eyebrow: "CAREER JOURNEY",
    heading: "Know what to build next.",
    body: "Compare your current proficiency with the curated requirements for a career path and get a prioritized learning order."
  },
  roadmap: {
    eyebrow: "YOUR PLAN",
    heading: "Your learning path starts here.",
    body: "Generate a week-by-week learning plan from your selected career, current skills, study time, and verified learning resources."
  },
  courses: {
    eyebrow: "LEARNING LIBRARY",
    heading: "The right resource, at the right time.",
    body: "Learning resources will appear here when the recommendation service is connected. No course catalogue is available yet."
  },
  projects: {
    eyebrow: "BUILD YOUR EXPERIENCE",
    heading: "Learn by making something real.",
    body: "Project suggestions will be matched to your interests and target skills after recommendations are available."
  },
  resume: {
    eyebrow: "RESUME REVIEW",
    heading: "Make your experience easy to understand.",
    body: "Upload a PDF, DOCX, or TXT resume privately, review its extracted details, compare it with selected career roles, and prepare an improved draft."
  },
  "job-matching": {
    eyebrow: "JOB DESCRIPTION REVIEW",
    heading: "Understand what a role is asking for.",
    body: "Extract job requirements, compare them with your profile and analyzed resume, and plan focused preparation."
  },
  interviews: {
    eyebrow: "PRACTICE SPACE",
    heading: "Prepare for the conversation.",
    body: "Practice one question at a time, receive constructive feedback, and build an improvement plan from your answers."
  },
  progress: {
    eyebrow: "YOUR GROWTH",
    heading: "Small steps add up.",
    body: "Progress appears once milestones and completed learning activities are available from your account."
  },
  assessment: {
    eyebrow: "CAREER ASSESSMENT",
    heading: "Start with what matters to you.",
    body: "Your answers can help shape a career profile. The assessment service is not connected yet, so this form does not submit or store responses."
  }
};

const state = {
  accountVerified: false,
  route: "dashboard",
  user: null,
  profile: null,
  careerRecommendations: [],
  careerRecommendationsError: null,
  careerRecommendationsLoading: false,
  careerRecommendationsLoadedFor: null,
  careerRecommendationSubmitting: false,
  skillGapResult: null,
  skillGapCareer: "Software Development",
  currentSkillsText: "",
  skillGapError: null,
  skillGapLoading: false,
  roadmaps: [],
  roadmapsError: null,
  roadmapsLoading: false,
  roadmapsLoadedFor: null,
  selectedRoadmapId: null,
  roadmapTab: "explore",
  roadmapStatusFilter: "all",
  roadmapCatalog: [],
  roadmapCatalogLoading: false,
  roadmapCatalogError: null,
  roadmapCatalogLoadedFor: null,
  roadmapCatalogFilters: { q: "", category: "all", difficulty: "all", technology: "all" },
  roadmapCatalogMeta: { categories: [], difficulties: ["beginner", "intermediate", "advanced"], technologies: [] },
  previewCatalogPathId: null,
  roadmapStartingPathId: null,
  roadmapCareer: "Python Development",
  roadmapTargetJob: "",
  roadmapEducation: "",
  roadmapExperience: "",
  roadmapInterests: "",
  roadmapDuration: "90_days",
  customDurationDays: 90,
  weeklyStudyHours: 8,
  roadmapFocusNotes: "",
  roadmapCreating: false,
  roadmapUpdatingItem: null,
  roadmapRegenerating: false,
  pendingRoadmapDelete: null,
  courses: [],
  coursesLoading: false,
  coursesError: null,
  coursesLoadedFor: null,
  coursesFilters: { q: "", category: "all", difficulty: "all", pricing: "all", provider: "all", state: "all" },
  coursesMeta: { categories: [], difficulties: ["beginner", "intermediate", "advanced"], pricing: ["free", "paid"], providers: [] },
  selectedCourseId: null,
  selectedCourseDetail: null,
  selectedCourseLoading: false,
  courseActionBusyId: null,
  courseReturnRoute: null,
  myLearning: null,
  myLearningLoading: false,
  myLearningError: null,
  myLearningLoadedFor: null,
  resumes: [],
  resumesError: null,
  resumesLoading: false,
  resumesLoadedFor: null,
  resumeCareerDomains: ["Software Development"],
  resumeAnalysis: null,
  resumeAnalysisLoadingId: null,
  resumeAnalysisError: null,
  pendingResumeDelete: null,
  selectedResumeFile: null,
  resumeUploading: false,
  resumeUploadProgress: 0,
  resumeUploadError: null,
  resumeUploadSuccessName: null,
  privateFiles: [],
  privateFilesCategory: "all",
  privateFilesLoading: false,
  privateFilesError: null,
  privateFilesLoadedFor: null,
  privateFileUploading: false,
  selectedPrivateFile: null,
  privateFileUploadProgress: 0,
  privateFileUploadError: null,
  privateFileUploadSuccessName: null,
  pendingPrivateFileDelete: null,
  jobDescriptions: [],
  jobDescriptionsError: null,
  jobDescriptionsLoading: false,
  jobDescriptionsLoadedFor: null,
  selectedJobDescriptionId: null,
  jobAnalysis: null,
  jobAnalysisError: null,
  jobAnalysisLoading: false,
  pendingJobDescriptionDelete: null,
  interviews: [],
  interviewsError: null,
  interviewsLoading: false,
  interviewsLoadedFor: null,
  interviewSession: null,
  interviewSessionError: null,
  interviewSessionLoading: false,
  interviewStarting: false,
  interviewAnswerSubmitting: false,
  interviewFollowupLoading: false,
  interviewReportLoading: false,
  interviewActionError: null,
  interviewAnswerText: "",
  interviewShowFeedback: false,
  interviewCategory: "mixed",
  interviewDifficulty: "intermediate",
  interviewQuestionCount: 5,
  interviewDurationMinutes: 30,
  interviewUseResume: true,
  interviewSelectedResumeId: "",
  interviewResumeConsent: false,
  interviewTimerRemainingSec: null,
  interviewTimerExpired: false,
  interviewSpeechListening: false,
  interviewSpeechError: null,
  pendingInterviewDelete: null,
  interviewViewEpoch: 0,
  interviewHistoryEpoch: 0,
  profileSection: "personal",
  profileEditingSection: null,
  profileSavingSection: null,
  profileSectionFeedback: {},
  userSkills: [],
  userSkillsSummary: { total: 0, technical: 0, soft: 0, primary: 0 },
  userSkillsLoading: false,
  userSkillsError: null,
  userSkillsLoadedFor: null,
  skillFormOpen: false,
  editingSkillId: null,
  skillSubmitting: false,
  skillFormError: null,
  skillFilters: { q: "", category: "all", primaryOnly: false },
  pendingSkillDelete: null,
  authReady: false,
  authError: null,
  authEpoch: 0,
  deleteAccountOpen: false,
  deleteAccountConfirmText: "",
  deleteAccountSubmitting: false,
  deleteAccountError: null,
  menuOpen: false,
  coursesVisibleCount: 12,
  skillsVisibleCount: 12,
  interviewsVisibleCount: 10,
  roadmapsVisibleCount: 10
};

const content = document.querySelector("#page-content");
const sidebar = document.querySelector("#sidebar");
const toastRegion = document.querySelector("#toast-region");
const dialog = document.querySelector("#app-dialog");
let toastTimer;
let interviewRecognition = null;
let interviewTimerId = null;
const sessionTasks = new Map();
let lastNavAuthMode = null;
let lastRenderedRoute = null;
let pendingRenderFrame = null;
const searchDebounceTimers = new Map();

function scheduleRender() {
  if (pendingRenderFrame !== null) return;
  pendingRenderFrame = window.requestAnimationFrame(() => {
    pendingRenderFrame = null;
    render();
  });
}

function renderSkeletonCards(count = 3) {
  return `
    <div class="skeleton-grid" aria-busy="true" aria-label="Loading">
      ${Array.from({ length: count }).map(() => `
        <div class="skeleton-card">
          <div class="skeleton-line is-short"></div>
          <div class="skeleton-line is-title"></div>
          <div class="skeleton-line is-wide"></div>
          <div class="skeleton-line is-short"></div>
        </div>
      `).join("")}
    </div>
  `;
}

function renderSkeletonList(count = 3) {
  return `
    <div class="skeleton-list" aria-busy="true" aria-label="Loading">
      ${Array.from({ length: count }).map(() => `
        <div class="skeleton-row">
          <div class="skeleton-line is-title"></div>
          <div class="skeleton-line is-wide"></div>
        </div>
      `).join("")}
    </div>
  `;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function isPublicRoute(route) {
  return route === "dashboard" || route === "login" || route === "register";
}

function authorizedRoute(route) {
  if (!state.authReady) return route;
  if (!state.user || !state.accountVerified) {
    return isPublicRoute(route) ? route : "login";
  }
  if (route === "login" || route === "register") return route;
  if (route === "resume") {
    state.profileSection = "resume";
    return "profile";
  }
  if (!authenticatedRoutes.has(route)) return "dashboard";
  return route;
}

function routeHashForState(route = state.route) {
  if (route === "profile" && state.profileSection && state.profileSection !== "personal") {
    return `#profile/${state.profileSection}`;
  }
  return `#${route}`;
}

function parseRouteFromHash(rawHash = location.hash) {
  const clean = String(rawHash || "").replace(/^#/, "").trim();
  if (!clean) return { route: "dashboard", profileSection: null };
  const [base, sub] = clean.split("/");
  if (base === "resume") {
    return { route: "profile", profileSection: "resume" };
  }
  if (base === "profile" && sub) {
    const validSections = new Set(["personal", "education", "professional", "skills", "resume", "preferences"]);
    return { route: "profile", profileSection: validSections.has(sub) ? sub : "personal" };
  }
  return { route: pages[base] ? base : "dashboard", profileSection: null };
}

function syncNavigationDrawerState(restoreFocus = false) {
  const showAuthShell = isAuthenticatedShellVisible();
  const menuOpen = showAuthShell && Boolean(state.menuOpen);
  if (!showAuthShell && state.menuOpen) {
    state.menuOpen = false;
  }
  const menuToggle = document.querySelector("#menu-toggle");
  const scrim = document.querySelector("#sidebar-scrim");
  if (menuToggle) {
    menuToggle.setAttribute("aria-expanded", String(menuOpen));
    menuToggle.setAttribute("aria-label", menuOpen ? "Close navigation" : "Open navigation");
  }
  if (sidebar) {
    sidebar.classList.toggle("sidebar-open", menuOpen);
    sidebar.setAttribute("aria-hidden", String(!menuOpen));
    if ("inert" in sidebar) {
      sidebar.inert = !menuOpen;
    }
  }
  if (scrim) {
    scrim.hidden = !showAuthShell;
    scrim.classList.toggle("is-visible", menuOpen);
    scrim.setAttribute("aria-hidden", String(!menuOpen));
  }
  document.body.classList.toggle("menu-open", menuOpen);
  if (!menuOpen && restoreFocus && menuToggle && showAuthShell) {
    menuToggle.focus({ preventScroll: true });
  }
}

function setMenuOpen(nextOpen, { restoreFocus = false } = {}) {
  const showAuthShell = isAuthenticatedShellVisible();
  const targetOpen = showAuthShell ? Boolean(nextOpen) : false;
  const wasOpen = state.menuOpen;
  state.menuOpen = targetOpen;
  syncNavigationDrawerState(!targetOpen && wasOpen && restoreFocus);
}

function navigate(route, options = {}) {
  const previousRoute = state.route;
  const previousProfileSection = state.profileSection;
  if (route === "resume") {
    state.profileSection = "resume";
    route = "profile";
  }
  if (options.profileSection) {
    state.profileSection = options.profileSection;
  }
  if (!pages[route]) return;
  const nextRoute = authorizedRoute(route);
  setMenuOpen(false);
  // Prevent unnecessary DOM teardown or form resets when clicking the active tab
  if (
    !options.force
    && nextRoute === previousRoute
    && (nextRoute !== "profile" || state.profileSection === previousProfileSection)
  ) {
    return;
  }
  state.route = nextRoute;
  const hash = routeHashForState(state.route);
  if (location.hash !== hash) {
    if (options.replaceUrl) history.replaceState({ route: state.route, profileSection: state.profileSection }, "", hash);
    else if (options.updateUrl !== false) history.pushState({ route: state.route, profileSection: state.profileSection }, "", hash);
  }
  render();
}

function isAuthenticatedShellVisible() {
  return Boolean(
    state.user
    && state.accountVerified
    && state.authReady
    && state.route !== "login"
    && state.route !== "register"
    && !state.passwordRecoveryMode
  );
}

function renderNavigation() {
  const appShell = document.querySelector("#app");
  const topbar = document.querySelector("#app-topbar");
  const nav = document.querySelector("#side-nav");
  const mobileNav = document.querySelector("#mobile-nav");
  const showAuthShell = isAuthenticatedShellVisible();
  const authMode = showAuthShell ? "authorized" : "public";

  if (appShell) {
    appShell.classList.toggle("is-public-layout", !showAuthShell);
    appShell.classList.toggle("is-authenticated-layout", showAuthShell);
  }
  if (sidebar) sidebar.hidden = !showAuthShell;
  if (topbar) topbar.hidden = !showAuthShell;
  if (mobileNav) {
    mobileNav.innerHTML = "";
    mobileNav.hidden = true;
  }

  // Build navigation DOM only when auth shell mode changes; otherwise preserve shell & toggle active classes
  if (lastNavAuthMode !== authMode) {
    lastNavAuthMode = authMode;
    if (!showAuthShell) {
      nav.innerHTML = "";
      state.menuOpen = false;
      syncNavigationDrawerState();
    } else {
      nav.innerHTML = appNavigation.groups.map((group) => `
        <div class="nav-group">
          <div class="nav-heading">${group.title}</div>
          ${group.items.map(([route, label, glyph]) => `
            <button type="button" class="nav-item" data-route="${route}">
              ${icon(glyph)}<span>${label}</span>
            </button>
          `).join("")}
        </div>
      `).join("");
    }
  }

  if (!showAuthShell) return;

  // Update active indicator in-place without rebuilding sidebar DOM
  for (const btn of nav.querySelectorAll(".nav-item[data-route]")) {
    const active = btn.dataset.route === state.route;
    btn.classList.toggle("is-active", active);
    if (active) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  }
}

function headerActions() {
  return `<button type="button" class="button button-secondary button-small" data-route="profile">${icon("user")} Account</button>`;
}

function pageHeader(route, action = "") {
  const page = pages[route];
  return `
    <div class="page-heading">
      <div>
        <div class="page-eyebrow">${state.user && state.accountVerified ? "CareerGo" : "Account"}</div>
        <h1>${page.title}</h1>
        <p>${page.description}</p>
      </div>
      ${action}
    </div>
  `;
}

function notice({ title = "Service not connected", body = "This feature needs a backend service that isn't available yet.", action = "No data has been sent or generated." } = {}) {
  return `
    <section class="service-notice" aria-label="Feature availability">
      <span class="notice-symbol">${icon("lock")}</span>
      <div>
        <strong>${title}</strong>
        <p>${body}</p>
        <span class="notice-footnote">${action}</span>
      </div>
    </section>
  `;
}

function emptyPanel({ iconName = "spark", title = "Nothing here yet", body = "Connect the required service to see real information here." } = {}) {
  return `
    <div class="empty-state">
      <span class="empty-icon">${icon(iconName)}</span>
      <h3>${title}</h3>
      <p>${body}</p>
    </div>
  `;
}

function statCard(label, glyph) {
  const signedIn = Boolean(state.user && state.accountVerified);
  const roadmapsLoaded = signedIn && !state.roadmapsLoading && !state.roadmapsError
    && state.roadmapsLoadedFor === state.user.uid;
  const interviewsLoaded = signedIn && !state.interviewsLoading && !state.interviewsError
    && state.interviewsLoadedFor === state.user.uid;
  const profileReady = Boolean(
    state.profile?.degree
    && state.profile?.department
    && state.profile?.graduationYear
  );
  const completedRoadmapItems = state.roadmaps.reduce(
    (total, roadmap) => total + (roadmap.progress?.completed_items || 0),
    0
  );
  const interviewCount = state.interviews.filter((interview) => interview.status === "completed").length;
  const values = {
    "Career profile": {
      value: !signedIn ? "—" : profileReady ? "Ready" : "Incomplete",
      caption: !signedIn ? "Sign in to load your profile" : profileReady ? "Saved to your account" : "Complete your profile"
    },
    "Learning milestones": {
      value: !signedIn ? "—" : state.roadmapsLoading ? "…" : state.roadmapsError ? "Unavailable" : roadmapsLoaded ? completedRoadmapItems : "—",
      caption: !signedIn ? "Sign in to load learning progress" : state.roadmapsLoading ? "Loading saved roadmaps" : state.roadmapsError ? "Could not load saved roadmaps" : roadmapsLoaded ? "Completed items in saved roadmaps" : "Roadmap progress not loaded"
    },
    "Preparation activity": {
      value: !signedIn ? "—" : state.interviewsLoading ? "…" : state.interviewsError ? "Unavailable" : interviewsLoaded ? interviewCount : "—",
      caption: !signedIn ? "Sign in to load practice history" : state.interviewsLoading ? "Loading interview history" : state.interviewsError ? "Could not load interview history" : interviewsLoaded ? "Completed mock interviews" : "Interview history not loaded"
    }
  };
  const metric = values[label];
  return `
    <article class="stat-card">
      <div class="stat-label"><span>${escapeHTML(label)}</span>${icon(glyph)}</div>
      <strong class="${metric.value === "—" ? "stat-unavailable" : ""}">${escapeHTML(String(metric.value))}</strong>
      <span class="stat-caption">${escapeHTML(metric.caption)}</span>
    </article>
  `;
}

function myLearningDashboardSection() {
  if (!state.user || !state.accountVerified) return "";
  if (state.myLearningLoading && !state.myLearning) {
    return `<section class="panel my-learning-panel"><div class="loading-state"><span class="loading-spinner" aria-hidden="true"></span><span>Loading your My Learning overview…</span></div></section>`;
  }
  if (state.myLearningError && !state.myLearning) {
    return `<section class="panel my-learning-panel"><div class="empty-state"><h3>My Learning could not be loaded</h3><p>${escapeHTML(state.myLearningError)}</p><button type="button" class="button button-secondary button-small" data-action="retry-my-learning">Try again</button></div></section>`;
  }
  const ml = state.myLearning;
  if (!ml) return "";
  const s = ml.summary || {};
  const cont = ml.continue_learning;
  const activeRoadmaps = ml.active_roadmaps || [];
  const completedRoadmaps = ml.completed_roadmaps || [];
  const savedCourses = ml.saved_courses || [];
  const completedCourses = ml.completed_courses || [];
  const recentlyViewed = ml.recently_viewed_courses || [];

  return `
    <section class="panel my-learning-panel">
      <div class="panel-heading">
        <div>
          <h2>My Learning</h2>
          <p>Real progress across your roadmaps, saved courses, and completed milestones</p>
        </div>
        <div class="inline-actions">
          <button type="button" class="button button-secondary button-small" data-route="roadmap">${icon("route")} Roadmaps</button>
          <button type="button" class="button button-primary button-small" data-route="courses">${icon("book")} Explore courses</button>
        </div>
      </div>

      <div class="ml-metrics-grid">
        <article class="ml-metric-card"><span>Active roadmaps</span><strong>${s.active_roadmaps_count ?? 0}</strong></article>
        <article class="ml-metric-card"><span>Completed roadmaps</span><strong>${s.completed_roadmaps_count ?? 0}</strong></article>
        <article class="ml-metric-card"><span>Saved courses</span><strong>${s.saved_courses_count ?? 0}</strong></article>
        <article class="ml-metric-card"><span>Completed courses</span><strong>${s.completed_courses_count ?? 0}</strong></article>
        <article class="ml-metric-card"><span>Overall progress</span><strong>${s.overall_progress_percentage ?? 0}%</strong></article>
      </div>

      ${cont ? `
        <div class="ml-continue-card">
          <div class="ml-continue-copy">
            <span class="field-hint">CONTINUE LEARNING · ${escapeHTML(cont.stage_title || "Next step")}</span>
            <h3>${escapeHTML(cont.roadmap_title)}</h3>
            <p>Next up: <strong>${escapeHTML(cont.next_step_title)}</strong> (${cont.progress_percentage ?? 0}% complete)</p>
          </div>
          <button type="button" class="button button-primary" data-action="resume-roadmap" data-roadmap-id="${escapeHTML(cont.roadmap_id)}">Resume learning ${icon("arrow")}</button>
        </div>
      ` : `
        <div class="ml-continue-card ml-continue-empty">
          <div class="ml-continue-copy">
            <span class="field-hint">CONTINUE LEARNING</span>
            <h3>Start your first learning path</h3>
            <p>Choose one of 16 curated roadmaps or generate a personalized AI plan to track your daily progress.</p>
          </div>
          <button type="button" class="button button-primary" data-route="roadmap">Explore 16 roadmaps ${icon("arrow")}</button>
        </div>
      `}

      <div class="ml-columns">
        <div class="ml-col">
          <h3>Active &amp; completed roadmaps</h3>
          ${(activeRoadmaps.length || completedRoadmaps.length) ? `
            <div class="ml-list">
              ${[...activeRoadmaps, ...completedRoadmaps].slice(0, 5).map((rm) => `
                <article class="ml-item-row">
                  <div class="ml-item-main">
                    <div class="ml-item-top">
                      <strong>${escapeHTML(rm.career_path)}</strong>
                      <span class="status-chip">${escapeHTML(rm.status)}</span>
                    </div>
                    <div class="roadmap-progress-track ml-mini-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${rm.progress?.percentage ?? 0}"><span style="width:${rm.progress?.percentage ?? 0}%"></span></div>
                    <small class="helper-text">${rm.progress?.percentage ?? 0}% complete · ${rm.progress?.completed_items ?? 0}/${rm.progress?.total_items ?? 0} items</small>
                  </div>
                  <button type="button" class="button button-quiet button-small" data-action="resume-roadmap" data-roadmap-id="${escapeHTML(rm.roadmap_id)}">Open</button>
                </article>
              `).join("")}
            </div>
          ` : `<p class="helper-text">No roadmaps started yet. Browse the 16 curated learning paths to get started.</p>`}
        </div>

        <div class="ml-col">
          <h3>Saved &amp; completed courses</h3>
          ${(savedCourses.length || completedCourses.length) ? `
            <div class="ml-list">
              ${[...completedCourses, ...savedCourses.filter((sc) => !completedCourses.some((cc) => cc.course_id === sc.course_id))].slice(0, 5).map((course) => `
                <article class="ml-item-row">
                  <div class="ml-item-main">
                    <strong>${escapeHTML(course.title)}</strong>
                    <small class="helper-text">${escapeHTML(course.provider)} · ${course.user_state?.status === "completed" ? "Completed" : course.user_state?.status === "in_progress" ? "In progress" : "Saved"}</small>
                  </div>
                  <button type="button" class="button button-quiet button-small" data-action="open-course-detail" data-course-id="${escapeHTML(course.course_id)}" data-return-route="dashboard">Details</button>
                </article>
              `).join("")}
            </div>
          ` : `<p class="helper-text">No saved or completed courses yet. Bookmark verified courses from the Courses directory.</p>`}
        </div>
      </div>

      ${recentlyViewed.length ? `
        <div class="ml-recent-section">
          <h3>Recently viewed courses</h3>
          <div class="ml-recent-grid">
            ${recentlyViewed.slice(0, 4).map((course) => `
              <button type="button" class="ml-recent-card" data-action="open-course-detail" data-course-id="${escapeHTML(course.course_id)}" data-return-route="dashboard">
                <span class="field-hint">${escapeHTML(course.category)}</span>
                <strong>${escapeHTML(course.title)}</strong>
                <small>${escapeHTML(course.provider)} · ${course.is_free ? "Free" : "Paid"}</small>
              </button>
            `).join("")}
          </div>
        </div>
      ` : ""}
    </section>
  `;
}

function studentDashboardActivityMarkup() {
  if (!state.user || !state.accountVerified) {
    return emptyPanel({
      iconName: "lock",
      title: "Sign in to load your private activity",
      body: "The dashboard does not display sample or unauthenticated records."
    });
  }
  if (state.careerRecommendationsLoading || state.roadmapsLoading || state.interviewsLoading) {
    return `<div class="loading-state"><span class="loading-spinner" aria-hidden="true"></span><span>Loading your saved career and preparation activity…</span></div>`;
  }
  const errors = [
    ["careerRecommendationsError", "retry-career-recommendations"],
    ["roadmapsError", "retry-roadmaps"],
    ["interviewsError", "retry-interviews"]
  ].filter(([key]) => state[key]);
  if (errors.length) {
    return `<div class="service-notice" role="alert"><div><strong>Some dashboard data could not be loaded</strong><p>${errors.map(([key]) => escapeHTML(state[key])).join("<br>")}</p>${errors.map(([, action]) => `<button type="button" class="button button-secondary button-small" data-action="${action}">Retry</button>`).join(" ")}</div></div>`;
  }
  const latestRecommendation = state.careerRecommendations[0]?.recommendations?.[0];
  const latestRoadmap = state.roadmaps[0];
  const latestInterview = state.interviews[0];
  if (!state.profile && !latestRecommendation && !latestRoadmap && !latestInterview) {
    return emptyPanel({
      iconName: "chart",
      title: "No saved activity yet",
      body: "Save your profile, generate a career recommendation, or create a roadmap to see real account data here."
    });
  }
  return `
    <div class="dashboard-activity-list">
      ${state.profile ? `<article><span class="field-hint">STUDENT PROFILE</span><strong>${escapeHTML(state.profile.degree || "Degree not set")} · ${escapeHTML(state.profile.department || "Department not set")}</strong><p class="helper-text">Graduation year: ${escapeHTML(String(state.profile.graduationYear || "Not set"))}</p></article>` : ""}
      ${latestRecommendation ? `<article><span class="field-hint">TOP CAREER MATCH</span><strong>${escapeHTML(latestRecommendation.career_path)}</strong><p class="helper-text">${escapeHTML(String(latestRecommendation.compatibility_score))}/100 compatibility · ${escapeHTML(latestRecommendation.career_domain)}</p><button type="button" class="button button-quiet button-small" data-route="career-advisor">View recommendation</button></article>` : ""}
      ${latestRoadmap ? `<article><span class="field-hint">LATEST ROADMAP</span><strong>${escapeHTML(latestRoadmap.career_path)}</strong><p class="helper-text">${escapeHTML(String(latestRoadmap.progress?.percentage ?? 0))}% complete · ${escapeHTML(latestRoadmap.duration_label)}</p><button type="button" class="button button-quiet button-small" data-action="resume-roadmap" data-roadmap-id="${escapeHTML(latestRoadmap.roadmap_id)}">Continue roadmap</button></article>` : ""}
      ${latestInterview ? `<article><span class="field-hint">LATEST MOCK INTERVIEW</span><strong>${escapeHTML(latestInterview.category.replaceAll("_", " "))} · ${escapeHTML(latestInterview.status)}</strong><p class="helper-text">${escapeHTML(String(latestInterview.answered_count))} of ${escapeHTML(String(latestInterview.question_count))} questions answered${typeof latestInterview.overall_score === "number" ? ` · ${escapeHTML(String(latestInterview.overall_score))}/100` : ""}</p><button type="button" class="button button-quiet button-small" data-route="interviews">Open practice history</button></article>` : ""}
    </div>
  `;
}

function publicHomeScreen() {
  return `
    <div class="public-home">
      <header class="public-topbar">
        <a class="public-topbar-brand" href="#dashboard" data-route="dashboard" aria-label="CareerGo Home">
          <img src="${BRAND_LOGO_URL}" decoding="async" alt="${BRAND_LOGO_ALT}">
        </a>
        <div class="public-topbar-actions">
          <button type="button" class="button button-quiet button-small" data-route="login">Sign in</button>
          <button type="button" class="button button-primary button-small" data-route="register">Create account</button>
        </div>
      </header>
      <section class="welcome-banner public-home-hero">
        <div class="welcome-copy">
          <span class="welcome-kicker">CAREERGO &middot; AI CAREER ROADMAP &amp; INTERVIEW PREPARATION</span>
          <h1>Build your career roadmap, master in-demand skills, and get job-ready.</h1>
          <p>CareerGo helps learners and job seekers organize career planning with structured learning roadmaps, verified courses, AI-assisted skill-gap analysis, resume review, job matching, and personalized mock interview practice.</p>
          <div class="public-home-cta">
            <button type="button" class="button button-light" data-route="login">Sign in to CareerGo ${icon("arrow")}</button>
            <button type="button" class="button button-secondary public-home-secondary-btn" data-route="register">Create free account</button>
          </div>
        </div>
        <div class="welcome-art" aria-hidden="true">
          <div class="art-orbit orbit-one"></div><div class="art-orbit orbit-two"></div>
          <span class="art-star star-one">✦</span><span class="art-star star-two">✳</span>
          <div class="art-center art-center-logo"><img class="welcome-logo" src="${BRAND_LOGO_URL}" decoding="async" alt="${BRAND_LOGO_ALT}"></div>
        </div>
      </section>

      <section class="panel public-home-features" aria-labelledby="public-features-heading">
        <div class="panel-heading">
          <div>
            <h2 id="public-features-heading">Everything you need to plan and grow your career</h2>
            <p>Explore CareerGo's core capabilities before signing in</p>
          </div>
        </div>
        <div class="public-feature-grid">
          <article class="public-feature-card">
            <span class="quick-link-icon">${icon("route")}</span>
            <h3>Personalized Learning Roadmaps</h3>
            <p>Choose from 16 structured career tracks or generate an AI-personalized 30, 60, or 90-day study plan with milestone progress tracking.</p>
          </article>
          <article class="public-feature-card">
            <span class="quick-link-icon">${icon("book")}</span>
            <h3>Verified Courses &amp; Skill Paths</h3>
            <p>Browse curated free and paid courses mapped directly to career domains, save favorites, and track your learning completions.</p>
          </article>
          <article class="public-feature-card">
            <span class="quick-link-icon">${icon("spark")}</span>
            <h3>Career Advisor &amp; Skill-Gap Analysis</h3>
            <p>Match your background and interests to high-growth roles and pinpoint the exact technical skills to build next.</p>
          </article>
          <article class="public-feature-card">
            <span class="quick-link-icon">${icon("file")}</span>
            <h3>Resume Review &amp; Job Matching</h3>
            <p>Upload private resumes securely in your profile and evaluate how well your experience aligns with real job descriptions.</p>
          </article>
          <article class="public-feature-card">
            <span class="quick-link-icon">${icon("mic")}</span>
            <h3>Resume-Based Mock Interviews</h3>
            <p>Practice technical, project, and HR interview questions grounded in your uploaded resume with structured scoring and actionable feedback.</p>
          </article>
          <article class="public-feature-card">
            <span class="quick-link-icon">${icon("lock")}</span>
            <h3>Private &amp; Secure Accounts</h3>
            <p>Sign in with Email/Password or Continue with Google. Your records stay private with Row Level Security and self-service account deletion.</p>
          </article>
        </div>
      </section>

      <footer class="panel public-home-footer">
        <div class="public-home-footer-copy">
          <strong>CareerGo Privacy &amp; Transparency</strong>
          <p>CareerGo uses Google Sign-In strictly for account authentication (name, email, and profile picture) and never accesses your Gmail, Drive, or Calendar.</p>
        </div>
        <div class="public-home-footer-links">
          <a class="button button-quiet button-small" href="/privacy">Privacy Policy</a>
          <a class="button button-quiet button-small" href="/terms">Terms of Service</a>
        </div>
      </footer>
    </div>
  `;
}

function homeScreen(route) {
  if (!state.user || !state.accountVerified) {
    return publicHomeScreen();
  }
  const body = copy[route] || copy.dashboard;
  const welcome = state.user
    ? `Welcome back, ${escapeHTML(state.user.displayName || state.user.email || "there")}.`
    : "Your next step starts here.";
  return `
    ${pageHeader("dashboard", headerActions())}
    <section class="welcome-banner">
      <div class="welcome-copy">
        <span class="welcome-kicker">${body.eyebrow}</span>
        <h2>${welcome}</h2>
        <p>${body.body}</p>
        <button type="button" class="button button-light" data-route="onboarding">Set up your profile ${icon("arrow")}</button>
      </div>
      <div class="welcome-art" aria-hidden="true">
        <div class="art-orbit orbit-one"></div><div class="art-orbit orbit-two"></div>
        <span class="art-star star-one">✦</span><span class="art-star star-two">✳</span>
        <div class="art-center art-center-logo"><img class="welcome-logo" src="${BRAND_LOGO_URL}" decoding="async" alt=""></div>
      </div>
    </section>
    <div class="stats-grid">
      ${statCard("Career profile", "user") + statCard("Learning milestones", "route") + statCard("Preparation activity", "chart")}
    </div>
    ${myLearningDashboardSection()}
    <div class="section-grid">
      <section class="panel panel-large">
        <div class="panel-heading">
          <div><h2>Your learning journey</h2><p>Saved profile and activity from your authenticated account</p></div>
          <span class="label-pill">Account data</span>
        </div>
        ${studentDashboardActivityMarkup()}
      </section>
      <section class="panel action-panel">
        <div class="panel-heading"><div><h2>A good place to begin</h2><p>Choose your next step</p></div></div>
        <button type="button" class="quick-link" data-route="roadmap">
          <span class="quick-link-icon">${icon("route")}</span>
          <span><strong>Explore 16 roadmaps</strong><small>Curated paths and AI-personalized plans</small></span>
          ${icon("arrow")}
        </button>
        <button type="button" class="quick-link" data-route="courses">
          <span class="quick-link-icon">${icon("book")}</span>
          <span><strong>Browse verified courses</strong><small>Free tutorials, docs, and certifications</small></span>
          ${icon("arrow")}
        </button>
        <button type="button" class="quick-link" data-route="career-advisor">
          <span class="quick-link-icon">${icon("spark")}</span>
          <span><strong>Explore career guidance</strong><small>Assessment and career direction</small></span>
          ${icon("arrow")}
        </button>
      </section>
    </div>
  `;
}

function verifiedResourceList(resources) {
  if (!resources.length) return `<p class="helper-text">No verified resources are available for this career yet.</p>`;
  return `<ul class="career-result-list">${resources.map((resource) => {
    let url = "";
    try {
      const parsed = new URL(resource.url);
      if (parsed.protocol === "https:") url = parsed.href;
    } catch {
      return "";
    }
    if (!url) return "";
    return `<li><a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(resource.title)}</a>${resource.provider ? ` <span class="field-hint">· ${escapeHTML(resource.provider)}</span>` : ""}</li>`;
  }).join("")}</ul>`;
}

function careerRecommendationResultsMarkup() {
  if (state.careerRecommendationsLoading) {
    return `<div class="loading-state"><span class="loading-spinner" aria-hidden="true"></span><span>Loading your saved recommendations…</span></div>`;
  }
  if (state.careerRecommendationsError && !state.careerRecommendations.length) {
    return `<div class="empty-state"><p class="form-feedback feedback-error" role="alert">${escapeHTML(state.careerRecommendationsError)}</p><button type="button" class="button button-secondary" data-action="retry-career-recommendations">Try again</button></div>`;
  }
  const recommendation = state.careerRecommendations[0];
  if (!recommendation) {
    return emptyPanel({
      iconName: "brief",
      title: "No saved recommendations yet",
      body: "Submit your profile details to request a personalized analysis from the configured backend."
    });
  }
  const recommendations = recommendation.recommendations || [];
  return `
    ${state.careerRecommendationsError ? `<p class="form-feedback feedback-error" role="alert">${escapeHTML(state.careerRecommendationsError)}</p>` : ""}
    <p class="helper-text">${escapeHTML(recommendation.scoring_note)} Scores indicate compatibility, not a probability of employment or a hiring guarantee.</p>
    <div class="career-recommendation-list">
      ${recommendations.map((item, index) => {
        const score = Math.max(0, Math.min(100, Number(item.compatibility_score) || 0));
        const resources = [...(item.verified_certifications || []), ...(item.verified_learning_resources || [])];
        return `
          <article class="career-recommendation-card">
            <div class="career-recommendation-heading">
              <div><span class="field-hint">MATCH ${index + 1}</span><h3>${escapeHTML(item.career_path)}</h3><span class="helper-text">${escapeHTML(item.career_domain)}</span></div>
              <strong class="career-score">${score.toFixed(1)}<small>/100</small></strong>
            </div>
            <div class="career-score-track" role="img" aria-label="Compatibility score ${score.toFixed(1)} out of 100"><span style="width:${score}%"></span></div>
            <p>${escapeHTML(item.fit_explanation)}</p>
            <div class="career-result-columns">
              <div><strong>Matching skills</strong><p>${escapeHTML((item.matching_skills || []).join(", ") || "None listed")}</p></div>
              <div><strong>Skills to develop</strong><p>${escapeHTML((item.missing_skills || []).join(", ") || "None listed")}</p></div>
            </div>
            <p><strong>Technologies:</strong> ${escapeHTML((item.required_technologies || []).join(", ") || "Not specified")}</p>
            <p><strong>Learning difficulty:</strong> ${escapeHTML(item.learning_difficulty)}. ${escapeHTML(item.difficulty_explanation)}</p>
            <div class="career-result-columns">
              <div><strong>Relevant roles</strong><p>${escapeHTML((item.relevant_job_roles || []).join(", ") || "Not specified")}</p></div>
              <div><strong>Preparation estimate</strong><p>${escapeHTML(String(item.preparation_timeline_weeks))} weeks</p></div>
            </div>
            <details><summary>Projects, timeline and verified resources</summary>
              ${(item.beginner_projects || []).map((project) => `<div class="career-project"><strong>${escapeHTML(project.title)}</strong><p>${escapeHTML(project.description)}</p><span class="helper-text">${escapeHTML((project.skills_practiced || []).join(", "))}</span></div>`).join("")}
              <ol class="career-result-list">${(item.preparation_timeline || []).map((phase) => `<li><strong>${escapeHTML(phase.focus)}</strong> · ${escapeHTML(String(phase.duration_weeks))} weeks <span class="helper-text">${escapeHTML((phase.milestones || []).join("; "))}</span></li>`).join("")}</ol>
              ${verifiedResourceList(resources)}
            </details>
          </article>
        `;
      }).join("")}
    </div>
  `;
}

function careerRecommendationFormMarkup() {
  const profile = state.profile || {};
  return `
    <form class="feature-form" data-career-recommendation-form>
      <div class="form-grid">
        <div><label for="recommendation-degree">Degree / program</label><input id="recommendation-degree" name="degree" minlength="2" maxlength="120" value="${escapeHTML(profile.degree || "")}" required></div>
        <div><label for="recommendation-department">Department</label><input id="recommendation-department" name="department" minlength="2" maxlength="120" value="${escapeHTML(profile.department || "")}" required></div>
        <div><label for="recommendation-graduation-year">Graduation year</label><input id="recommendation-graduation-year" name="graduation_year" type="number" min="1970" max="${new Date().getFullYear() + 10}" value="${escapeHTML(profile.graduationYear || "")}" required></div>
        <div><label for="recommendation-goals">Career goals <span class="field-hint">Required; separate entries with commas</span></label><input id="recommendation-goals" name="career_goals" maxlength="5000" placeholder="e.g. Build software products, work in cloud engineering" required></div>
        <div><label for="recommendation-skills">Technical skills <span class="field-hint">Optional</span></label><input id="recommendation-skills" name="technical_skills" maxlength="5000" placeholder="e.g. SQL, data analysis"></div>
        <div><label for="recommendation-languages">Programming languages <span class="field-hint">Optional</span></label><input id="recommendation-languages" name="programming_languages" maxlength="3000" placeholder="e.g. Python, Java"></div>
        <div class="field-span"><label for="recommendation-interests">Interests <span class="field-hint">Optional</span></label><input id="recommendation-interests" name="interests" maxlength="3000" value="${escapeHTML(profile.interests || "")}" placeholder="Separate entries with commas"></div>
        <div class="field-span"><label for="recommendation-domains">Preferred domains <span class="field-hint">Optional; use exact career domain names</span></label><input id="recommendation-domains" name="preferred_domains" maxlength="3000" placeholder="e.g. Data Analytics, Cloud Computing"></div>
        <div class="field-span"><label for="recommendation-experience">Experience <span class="field-hint">Optional</span></label><textarea id="recommendation-experience" name="experience" maxlength="4000" placeholder="Relevant work, volunteering, or practical experience"></textarea></div>
        <div><label for="recommendation-projects">Projects <span class="field-hint">Optional; separate entries with commas</span></label><textarea id="recommendation-projects" name="projects" maxlength="5000" placeholder="Project names or concise descriptions"></textarea></div>
        <div><label for="recommendation-certifications">Certifications <span class="field-hint">Optional; separate entries with commas</span></label><textarea id="recommendation-certifications" name="certifications" maxlength="5000" placeholder="Completed certifications"></textarea></div>
      </div>
      <div class="form-actions"><span class="helper-text">Compatibility scores are indicators, not employment probabilities. Your details are sent to the authenticated FastAPI service.</span><button class="button button-primary" type="submit"${state.careerRecommendationSubmitting ? " disabled" : ""}>${state.careerRecommendationSubmitting ? "Generating…" : "Generate recommendations"} ${icon("spark")}</button></div>
      <p class="form-feedback" role="status" data-career-recommendation-feedback></p>
    </form>
  `;
}

function advisorScreen() {
  const hasAccess = Boolean(state.user && state.accountVerified);
  return `
    ${pageHeader("career-advisor", `<button type="button" class="button button-primary" data-route="assessment">${icon("spark")} Start assessment</button>`)}
    ${!hasAccess ? notice({ title: "Sign in to request recommendations", body: "Recommendations are generated using your submitted profile and server-side Gemini configuration. No sample results are shown.", action: "Sign in to load saved recommendations or submit a profile." }) : ""}
    <div class="section-grid advisor-grid">
      <section class="panel">
        <div class="panel-heading"><div><h2>Career assessment</h2><p>Reflect on interests, strengths and priorities</p></div><span class="feature-index">01</span></div>
        ${emptyPanel({ iconName: "spark", title: "Assessment is not connected", body: "The assessment service is not implemented yet; no answers are submitted or stored." })}
        <button type="button" class="button button-secondary" data-route="assessment">Open assessment ${icon("arrow")}</button>
      </section>
      <section class="panel form-panel career-recommendation-form-panel">
        <div class="panel-heading"><div><h2>Career recommendations</h2><p>Submit verified profile details to the recommendation API</p></div><span class="feature-index">02</span></div>
        ${hasAccess ? careerRecommendationFormMarkup() : `<p class="helper-text">The recommendation form is available after account verification.</p>`}
      </section>
    </div>
    <section class="panel career-results-panel">
      <div class="panel-heading"><div><h2>Your saved recommendations</h2><p>Results are persisted to your private CareerGo Account.</p></div><button type="button" class="button button-quiet button-small" data-action="retry-career-recommendations"${!hasAccess || state.careerRecommendationsLoading ? " disabled" : ""}>Refresh</button></div>
      ${hasAccess ? careerRecommendationResultsMarkup() : emptyPanel({ iconName: "brief", title: "Sign in to view private results", body: "Recommendation history is scoped to your private account." })}
    </section>
  `;
}

function formatFileSize(bytes) {
  const n = Number(bytes) || 0;
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.ceil(n / 1024))} KB`;
}

function getFileExtension(filename) {
  const name = String(filename || "").trim().toLowerCase();
  const idx = name.lastIndexOf(".");
  return idx >= 0 ? name.slice(idx) : "";
}

function validateClientFile(file, { allowedExtensions, maxBytes, label = "File" }) {
  if (!file) return `Select a ${label.toLowerCase()} to upload.`;
  if (!file.size || file.size <= 0) return "The selected file appears to be empty.";
  if (file.size > maxBytes) {
    return `${label} must be no larger than ${Math.round(maxBytes / (1024 * 1024))} MB.`;
  }
  const ext = getFileExtension(file.name);
  if (ext && !allowedExtensions.includes(ext)) {
    return `Unsupported file type (${ext}). Supported formats: ${allowedExtensions.map((e) => e.replace(".", "").toUpperCase()).join(", ")}.`;
  }
  return null;
}

function resumeUploadFormMarkup() {
  const selected = state.selectedResumeFile;
  const uploading = Boolean(state.resumeUploading);
  const progress = Math.min(100, Math.max(0, Number(state.resumeUploadProgress) || 0));
  const hasExisting = state.resumes.length > 0;
  return `
    <form class="feature-form" data-resume-form novalidate>
      <label class="file-picker-label" for="resume-file">${hasExisting ? "Upload or replace resume" : "Upload a resume"} <span class="field-hint">PDF, DOCX, or TXT, up to 10 MB</span></label>
      <label class="file-picker-box${selected ? " has-file" : ""}${uploading ? " is-disabled" : ""}" id="resume-upload-box" for="resume-file">
        <input
          id="resume-file"
          class="file-picker-native-input"
          name="resume"
          type="file"
          accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
          aria-describedby="resume-help"
          ${uploading ? "disabled" : ""}
        >
        <div class="file-picker-visual">
          <span class="file-picker-icon">${icon("file")}</span>
          <span class="file-picker-copy">
            <strong class="file-picker-title" data-resume-file-title>${selected ? escapeHTML(selected.name) : "Tap to choose resume from your device"}</strong>
            <span class="file-picker-meta" data-resume-file-meta>${selected ? `${formatFileSize(selected.size)} · Ready to upload` : "Supports PDF, DOCX, and TXT from Downloads or Documents (max 10 MB)"}</span>
          </span>
          <span class="file-picker-action-badge" data-resume-file-badge>${selected ? "Change file" : "Choose file"}</span>
        </div>
      </label>
      <small id="resume-help" class="helper-text">Stored privately in your verified account bucket. Contact details are redacted locally before resume text is sent to Gemini.</small>
      <div class="upload-progress" id="resume-upload-progress"${uploading ? "" : " hidden"}>
        <div class="upload-progress-head">
          <span data-resume-progress-label>${progress >= 100 ? "Finalizing upload…" : "Uploading resume privately…"}</span>
          <span data-resume-progress-pct>${progress}%</span>
        </div>
        <div class="upload-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}">
          <div class="upload-progress-fill" data-resume-progress-fill style="width:${progress}%"></div>
        </div>
      </div>
      <button class="button button-primary" type="submit"${uploading ? " disabled" : ""}>${uploading ? "Uploading…" : (hasExisting ? "Upload resume privately" : "Upload resume privately")} ${icon("arrow")}</button>
      <p class="form-feedback${state.resumeUploadError ? " feedback-error" : state.resumeUploadSuccessName ? " feedback-success" : ""}" role="status" data-feedback>${state.resumeUploadError ? escapeHTML(state.resumeUploadError) : state.resumeUploadSuccessName ? `Uploaded "${escapeHTML(state.resumeUploadSuccessName)}" privately. Select Analyze to review it.` : ""}</p>
    </form>
  `;
}

function getDocumentTypeMeta(record) {
  const name = String(record?.originalName || record?.original_name || "").toLowerCase();
  const mime = String(record?.contentType || record?.content_type || "").toLowerCase();
  if (mime === "application/pdf" || name.endsWith(".pdf")) {
    return { label: "PDF", badgeClass: "doc-type-pdf", previewable: true };
  }
  if (
    mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    name.endsWith(".docx")
  ) {
    return { label: "DOCX", badgeClass: "doc-type-docx", previewable: true };
  }
  if (mime.startsWith("text/plain") || name.endsWith(".txt")) {
    return { label: "TXT", badgeClass: "doc-type-txt", previewable: true };
  }
  if (mime.startsWith("image/") || /\.(png|jpe?g|webp|gif)$/.test(name)) {
    return { label: "IMG", badgeClass: "doc-type-image", previewable: true };
  }
  const extMatch = name.match(/\.([a-z0-9]{2,5})$/);
  return {
    label: extMatch ? extMatch[1].toUpperCase() : "FILE",
    badgeClass: "doc-type-other",
    previewable: false
  };
}

function formatDocumentDate(value) {
  if (!value) return "Uploaded recently";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "Uploaded recently";
  return parsed.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

function resumeListMarkup() {
  if (state.resumesLoading) {
    return renderSkeletonList(2);
  }
  if (state.resumesError) {
    return `<div class="empty-state"><p class="form-feedback feedback-error" role="alert">${escapeHTML(state.resumesError)}</p><button type="button" class="button button-secondary" data-action="retry-resumes">Try again</button></div>`;
  }
  if (!state.user || !state.resumes.length) {
    return `<div class="empty-state"><span class="empty-icon">${icon("file")}</span><h3>No uploaded documents yet</h3><p>Upload a PDF, DOCX, or TXT resume above to preview it inside CareerGo, run AI analysis, or launch resume-based mock interviews.</p></div>`;
  }
  return `
    <div class="document-library-grid">
      ${state.resumes.map((resume) => {
        const docType = getDocumentTypeMeta(resume);
        const fileName = resume.originalName || resume.original_name || "Untitled document";
        const uploadDate = formatDocumentDate(resume.createdAt || resume.created_at || resume.updatedAt || resume.updated_at);
        const isAnalyzed = Boolean(resume.analysis);
        const statusLabel = isAnalyzed ? "Analyzed" : "Uploaded";
        const statusClass = isAnalyzed ? "is-analyzed" : "is-uploaded";
        return `
          <article class="document-card">
            <div class="document-card-head">
              <span class="doc-type-badge ${docType.badgeClass}">${escapeHTML(docType.label)}</span>
              <div class="document-card-title-wrap">
                <strong class="document-card-name" title="${escapeHTML(fileName)}">${escapeHTML(fileName)}</strong>
                <div class="document-card-meta">
                  <span>${escapeHTML(docType.label)}</span>
                  <span aria-hidden="true">&middot;</span>
                  <span>${formatFileSize(resume.size ?? resume.size_bytes)}</span>
                  <span aria-hidden="true">&middot;</span>
                  <span>Uploaded ${escapeHTML(uploadDate)}</span>
                </div>
              </div>
              <span class="doc-status-badge ${statusClass}">${escapeHTML(statusLabel)}</span>
            </div>
            <div class="document-card-actions">
              <div class="document-card-actions-primary">
                <button type="button" class="button button-primary button-small" data-action="preview-resume" data-resume-id="${escapeHTML(resume.id)}">Preview</button>
                <button type="button" class="button button-secondary button-small" data-action="download-resume" data-resume-id="${escapeHTML(resume.id)}">Download</button>
                <button type="button" class="button button-secondary button-small" data-action="analyze-resume" data-resume-id="${escapeHTML(resume.id)}"${state.resumeAnalysisLoadingId === resume.id ? " disabled" : ""}>${state.resumeAnalysisLoadingId === resume.id ? "Analyzing…" : "Analyze"}</button>
                ${isAnalyzed ? `<button type="button" class="button button-quiet button-small" data-action="view-resume-analysis" data-resume-id="${escapeHTML(resume.id)}">View results</button>` : ""}
              </div>
              <div class="document-card-actions-secondary">
                <button type="button" class="button button-quiet button-small" data-action="replace-resume" data-resume-id="${escapeHTML(resume.id)}">Replace</button>
                <button type="button" class="button button-quiet button-small button-danger-text" aria-label="Delete ${escapeHTML(fileName)}" data-action="delete-resume" data-resume-id="${escapeHTML(resume.id)}">Delete</button>
              </div>
            </div>
          </article>
        `;
      }).join("")}
    </div>
  `;
}

function privateFilesVaultMarkup() {
  const categoryLabels = {
    all: "All files",
    resumes: "Resumes",
    certificates: "Certificates",
    "learning-materials": "Learning materials",
    "course-thumbnails": "Course thumbnails"
  };
  const visible = state.privateFilesCategory === "all"
    ? state.privateFiles
    : state.privateFiles.filter((file) => file.category === state.privateFilesCategory);

  let bodyMarkup = "";
  if (state.privateFilesLoading) {
    bodyMarkup = `<div class="loading-state"><span class="loading-spinner" aria-hidden="true"></span><span>Loading your private files…</span></div>`;
  } else if (state.privateFilesError) {
    bodyMarkup = `<div class="empty-state"><p class="form-feedback feedback-error" role="alert">${escapeHTML(state.privateFilesError)}</p><button type="button" class="button button-secondary" data-action="retry-private-files">Try again</button></div>`;
  } else if (!visible.length) {
    bodyMarkup = `<div class="empty-state"><span class="empty-icon">${icon("file")}</span><h3>No files in this category</h3><p>Upload certificates, learning PDFs, resumes, or course thumbnails to keep them stored privately under your account.</p></div>`;
  } else {
    bodyMarkup = visible.map((file) => {
      const docType = getDocumentTypeMeta(file);
      const fileId = file.file_id || file.id;
      const uploadDate = formatDocumentDate(file.createdAt || file.created_at || file.updatedAt || file.updated_at);
      return `
        <div class="resume-record">
          <span class="doc-type-badge ${docType.badgeClass}">${escapeHTML(docType.label)}</span>
          <span class="resume-record-copy">
            <strong>${escapeHTML(file.title || file.originalName)}</strong>
            <small>${escapeHTML(categoryLabels[file.category] || file.category)} · ${formatFileSize(file.size ?? file.size_bytes)} · ${escapeHTML(uploadDate)}</small>
          </span>
          ${docType.previewable ? `<button type="button" class="button button-primary button-small" data-action="preview-private-file" data-file-id="${escapeHTML(fileId)}">Preview</button>` : ""}
          <button type="button" class="button button-secondary button-small" data-action="download-private-file" data-file-id="${escapeHTML(fileId)}">Download</button>
          <button type="button" class="icon-button" aria-label="Delete ${escapeHTML(file.originalName)}" data-action="delete-private-file" data-file-id="${escapeHTML(fileId)}">${icon("close")}</button>
        </div>
      `;
    }).join("");
  }

  const selectedPrivate = state.selectedPrivateFile;
  const uploadingPrivate = Boolean(state.privateFileUploading);
  const privateProgress = Math.min(100, Math.max(0, Number(state.privateFileUploadProgress) || 0));

  return `
    <section class="panel private-files-panel">
      <div class="panel-heading">
        <div>
          <h2>Certificates &amp; Learning Materials</h2>
          <p>Store resumes, certificates, learning PDFs, and thumbnails privately with temporary signed download links.</p>
        </div>
        <button type="button" class="button button-quiet button-small" data-action="retry-private-files"${state.privateFilesLoading ? " disabled" : ""}>Refresh</button>
      </div>
      <form class="feature-form" data-private-file-form novalidate>
        <div class="form-grid">
          <div>
            <label for="private-file-category">Category</label>
            <select id="private-file-category" name="category">
              <option value="certificates">Certificate (PDF, PNG, JPG, WebP — max 10 MB)</option>
              <option value="learning-materials">Learning material / PDF (PDF, DOCX, TXT, image — max 15 MB)</option>
              <option value="resumes">Resume (PDF, DOCX, TXT — max 10 MB)</option>
              <option value="course-thumbnails">Course thumbnail (PNG, JPG, WebP — max 5 MB)</option>
            </select>
          </div>
          <div>
            <label for="private-file-title">Label <span class="field-hint">Optional</span></label>
            <input id="private-file-title" name="title" type="text" maxlength="140" placeholder="e.g., AWS Cloud Practitioner Certificate">
          </div>
        </div>
        <label class="file-picker-label" for="private-file-input">File</label>
        <label class="file-picker-box${selectedPrivate ? " has-file" : ""}${uploadingPrivate ? " is-disabled" : ""}" id="private-file-upload-box" for="private-file-input">
          <input
            id="private-file-input"
            class="file-picker-native-input"
            name="file"
            type="file"
            accept=".pdf,.docx,.txt,.png,.jpg,.jpeg,.webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,image/png,image/jpeg,image/webp"
            ${uploadingPrivate ? "disabled" : ""}
          >
          <div class="file-picker-visual">
            <span class="file-picker-icon">${icon("file")}</span>
            <span class="file-picker-copy">
              <strong class="file-picker-title" data-private-file-title>${selectedPrivate ? escapeHTML(selectedPrivate.name) : "Tap to choose a file from your device"}</strong>
              <span class="file-picker-meta" data-private-file-meta>${selectedPrivate ? `${formatFileSize(selectedPrivate.size)} · Ready to upload` : "Supports PDF, DOCX, TXT, PNG, JPG, and WebP"}</span>
            </span>
            <span class="file-picker-action-badge" data-private-file-badge>${selectedPrivate ? "Change file" : "Choose file"}</span>
          </div>
        </label>
        <small class="helper-text">Files are validated on the server and organized strictly under your verified account folder. Downloads use short-lived signed URLs.</small>
        <div class="upload-progress" id="private-file-upload-progress"${uploadingPrivate ? "" : " hidden"}>
          <div class="upload-progress-head">
            <span data-private-progress-label>${privateProgress >= 100 ? "Finalizing upload…" : "Uploading file privately…"}</span>
            <span data-private-progress-pct>${privateProgress}%</span>
          </div>
          <div class="upload-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${privateProgress}">
            <div class="upload-progress-fill" data-private-progress-fill style="width:${privateProgress}%"></div>
          </div>
        </div>
        <button class="button button-primary" type="submit"${uploadingPrivate ? " disabled" : ""}>${uploadingPrivate ? "Uploading…" : "Upload privately"} ${icon("arrow")}</button>
        <p class="form-feedback${state.privateFileUploadError ? " feedback-error" : state.privateFileUploadSuccessName ? " feedback-success" : ""}" role="status" data-private-file-feedback>${state.privateFileUploadError ? escapeHTML(state.privateFileUploadError) : state.privateFileUploadSuccessName ? `Uploaded "${escapeHTML(state.privateFileUploadSuccessName)}" privately.` : ""}</p>
      </form>
      <div class="filter-pills" role="tablist" aria-label="Filter files by category">
        ${Object.entries(categoryLabels).map(([key, label]) => `
          <button type="button" class="filter-pill${state.privateFilesCategory === key ? " active" : ""}" data-action="filter-private-files" data-file-category="${escapeHTML(key)}">${escapeHTML(label)}</button>
        `).join("")}
      </div>
      <div class="resume-list private-files-list" id="private-files-list" aria-live="polite">${bodyMarkup}</div>
    </section>
  `;
}

function resumeCareerSelectors() {
  return `
    <fieldset class="career-role-fieldset">
      <legend>Compare with target career roles <span class="field-hint">Choose 1–5</span></legend>
      <div class="career-role-checkboxes">
        ${careerDomains.map((domain) => `
          <label class="career-role-checkbox">
            <input type="checkbox" name="resume-career-domain" value="${escapeHTML(domain)}"${state.resumeCareerDomains.includes(domain) ? " checked" : ""}>
            <span>${escapeHTML(domain)}</span>
          </label>
        `).join("")}
      </div>
      <small class="helper-text">Skill matches are based on text found in your resume. No hiring or ATS score is produced.</small>
    </fieldset>
  `;
}

function resumeAnalysisMarkup(analysis) {
  if (state.resumeAnalysisError) {
    return `<div class="service-notice" role="alert"><div><strong>Resume analysis unavailable</strong><p>${escapeHTML(state.resumeAnalysisError)}</p></div></div>`;
  }
  if (!analysis) {
    return `<div class="empty-state"><h3>Analysis will appear here</h3><p>Choose an uploaded resume and select one or more career roles to get structured feedback.</p></div>`;
  }
  const personalDetails = [
    ["Name", analysis.personal_details.full_name],
    ["Email", analysis.personal_details.email],
    ["Phone", analysis.personal_details.phone],
    ["Location", analysis.personal_details.location]
  ].filter(([, value]) => value);
  const renderSimpleList = (items, emptyText) => (
    items.length
      ? `<ul class="document-list">${items.map((item) => `<li>${escapeHTML(item)}</li>`).join("")}</ul>`
      : `<p class="helper-text">${escapeHTML(emptyText)}</p>`
  );
  const roleMatches = analysis.career_role_matches.map((role) => `
    <article class="document-role-match">
      <h3>${escapeHTML(role.career_path)}</h3>
      <div class="document-skill-groups">
        <div><strong>Found in resume</strong>${renderSimpleList(role.matching_skills, "No core skills matched in the extracted text.")}</div>
        <div><strong>Skills to develop</strong>${renderSimpleList(role.missing_skills, "All catalogued core skills were found in the extracted text.")}</div>
      </div>
    </article>
  `).join("");
  return `
    <article class="document-analysis-result">
      <div class="document-result-header">
        <div><span class="page-eyebrow">RESUME ANALYSIS</span><h2>${escapeHTML(analysis.original_name)}</h2><p>${analysis.extracted_word_count} extracted words · ${analysis.extracted_page_count} page(s)</p></div>
        <span class="document-state-chip">${escapeHTML(analysis.readability_assessment)} readability</span>
      </div>
      ${analysis.text_was_truncated ? `<p class="analysis-caution" role="status">The resume exceeded the text-processing limit; only the extracted portion shown above was analyzed.</p>` : ""}
      <p class="analysis-limitations">${escapeHTML(analysis.limitations)}</p>
      <div class="document-analysis-grid">
        <section class="panel"><div class="panel-heading"><div><h2>Personal details</h2><p>Detected locally; contact fields are redacted before Gemini analysis.</p></div></div>
          ${personalDetails.length ? `<dl class="personal-detail-list">${personalDetails.map(([label, value]) => `<div><dt>${escapeHTML(label)}</dt><dd>${escapeHTML(value)}</dd></div>`).join("")}</dl>` : `<p class="helper-text">No name, email, phone, or location was detected.</p>`}
          ${analysis.personal_details.links.length ? `<h3>Links</h3><ul>${analysis.personal_details.links.map((link) => `<li>${escapeHTML(link)}</li>`).join("")}</ul>` : ""}
        </section>
        <section class="panel"><div class="panel-heading"><div><h2>Missing sections</h2><p>Sections the analyzer could not find</p></div></div>
          ${analysis.missing_sections.length ? renderSimpleList(analysis.missing_sections.map((section) => section.replaceAll("_", " ")), "No common resume sections were flagged as missing.") : `<p class="helper-text">No common resume sections were flagged as missing.</p>`}
        </section>
      </div>
      <section class="panel"><div class="panel-heading"><div><h2>Career-role comparison</h2><p>Textual core-skill evidence only; not a job eligibility or hiring score</p></div></div><div class="document-role-grid">${roleMatches}</div></section>
      <div class="document-analysis-grid">
        <section class="panel"><div class="panel-heading"><div><h2>Education</h2></div></div>
          ${analysis.education.length ? `<ul class="document-entity-list">${analysis.education.map((item) => `<li><strong>${escapeHTML(item.qualification)}</strong><span>${escapeHTML([item.institution, item.dates].filter(Boolean).join(" · "))}</span>${item.details.length ? renderSimpleList(item.details, "") : ""}</li>`).join("")}</ul>` : `<p class="helper-text">No education details were extracted.</p>`}
        </section>
        <section class="panel"><div class="panel-heading"><div><h2>Skills and certifications</h2></div></div>
          <h3>Skills</h3>${analysis.skills.length ? `<div class="document-tag-list">${analysis.skills.map((skill) => `<span>${escapeHTML(skill)}</span>`).join("")}</div>` : `<p class="helper-text">No skills were extracted.</p>`}
          <h3>Certifications</h3>${renderSimpleList(analysis.certifications, "No certifications were extracted.")}
        </section>
        <section class="panel"><div class="panel-heading"><div><h2>Experience</h2></div></div>
          ${analysis.experience.length ? `<ul class="document-entity-list">${analysis.experience.map((item) => `<li><strong>${escapeHTML(item.role)}</strong><span>${escapeHTML([item.organization, item.dates].filter(Boolean).join(" · "))}</span>${renderSimpleList(item.achievements, "")}</li>`).join("")}</ul>` : `<p class="helper-text">No experience details were extracted.</p>`}
        </section>
        <section class="panel"><div class="panel-heading"><div><h2>Projects</h2></div></div>
          ${analysis.projects.length ? `<ul class="document-entity-list">${analysis.projects.map((project) => `<li><strong>${escapeHTML(project.name)}</strong><span>${escapeHTML(project.description)}</span>${project.technologies.length ? `<div class="document-tag-list">${project.technologies.map((technology) => `<span>${escapeHTML(technology)}</span>`).join("")}</div>` : ""}</li>`).join("")}</ul>` : `<p class="helper-text">No projects were extracted.</p>`}
        </section>
      </div>
      <section class="panel"><div class="panel-heading"><div><h2>Readability and formatting</h2><p>${escapeHTML(analysis.readability_notes)}</p></div></div>
        ${analysis.formatting_issues.length ? renderSimpleList(analysis.formatting_issues, "No text-visible formatting issues were flagged.") : `<p class="helper-text">No text-visible formatting issues were flagged. Visual layout is not evaluated.</p>`}
      </section>
      <section class="panel"><div class="panel-heading"><div><h2>Spelling and grammar</h2><p>Only issues whose original wording appears in the extracted text are shown.</p></div></div>
        ${analysis.language_issues.length ? `<ul class="language-issue-list">${analysis.language_issues.map((issue) => `<li><span class="issue-type">${escapeHTML(issue.issue_type)}</span><div><strong>${escapeHTML(issue.original_text)}</strong><span>${escapeHTML(issue.suggested_text)}</span><p>${escapeHTML(issue.explanation)}</p></div></li>`).join("")}</ul>` : `<p class="helper-text">No specific spelling or grammar issues were identified.</p>`}
      </section>
      <section class="panel"><div class="panel-heading"><div><h2>Recommended improvements</h2></div></div>${renderSimpleList(analysis.improvement_recommendations, "No improvements suggested.")}</section>
      <details class="panel improved-resume-panel"><summary>Review improved resume draft</summary><p class="analysis-limitations">Check every statement for accuracy and edit the draft before using it.</p><pre>${escapeHTML(analysis.improved_resume_draft)}</pre></details>
    </article>
  `;
}

function jobResumeOptions() {
  return `<option value="">Use my saved profile &amp; skills only</option>${state.resumes.map((resume) => `
    <option value="${escapeHTML(resume.id)}"${state.jobAnalysis?.resume_id === resume.id ? " selected" : ""}>${escapeHTML(resume.originalName)}${resume.analysis ? " (Analyzed)" : ""}</option>
  `).join("")}`;
}

function jobDescriptionHistoryMarkup() {
  if (state.jobDescriptionsLoading) {
    return `<div class="loading-state"><span class="loading-spinner" aria-hidden="true"></span><span>Loading saved job descriptions…</span></div>`;
  }
  if (state.jobDescriptionsError) {
    return `<div class="empty-state"><p class="form-feedback feedback-error" role="alert">${escapeHTML(state.jobDescriptionsError)}</p><button type="button" class="button button-secondary" data-action="retry-job-descriptions">Try again</button></div>`;
  }
  if (!state.jobDescriptions.length) {
    return `<div class="empty-state"><h3>No saved analyses</h3><p>Your private job-description analyses will appear here.</p></div>`;
  }
  return `<div class="job-description-history">${state.jobDescriptions.map((item) => `
    <article class="job-description-history-item${state.selectedJobDescriptionId === item.analysis_id ? " is-selected" : ""}">
      <button type="button" data-action="select-job-analysis" data-analysis-id="${escapeHTML(item.analysis_id)}"><strong>${escapeHTML(item.job_title)}</strong><small>${new Date(item.analyzed_at).toLocaleDateString()}</small></button>
      <button type="button" class="icon-button" aria-label="Delete ${escapeHTML(item.job_title)} analysis" data-action="delete-job-description" data-analysis-id="${escapeHTML(item.analysis_id)}">${icon("close")}</button>
    </article>
  `).join("")}</div>`;
}

function jobAnalysisMarkup(analysis) {
  if (state.jobAnalysisError) {
    return `<div class="service-notice" role="alert"><div><strong>Job description analysis unavailable</strong><p>${escapeHTML(state.jobAnalysisError)}</p></div></div>`;
  }
  if (!analysis) {
    return `<div class="empty-state"><h3>Your job analysis will appear here</h3><p>Paste a complete job description to extract requirements and compare them with your profile.</p></div>`;
  }
  const renderList = (items, emptyText = "No items were extracted.") => (
    items.length ? `<ul class="document-list">${items.map((item) => `<li>${escapeHTML(item)}</li>`).join("")}</ul>` : `<p class="helper-text">${escapeHTML(emptyText)}</p>`
  );
  const requirementPanel = (title, matching, missing) => `
    <section class="panel"><div class="panel-heading"><div><h2>${escapeHTML(title)}</h2></div></div>
      <div class="job-requirement-columns"><div><h3>Evidence found (${matching.length})</h3>${renderList(matching, "No matching evidence found.")}</div><div><h3>Gaps to address (${missing.length})</h3>${renderList(missing, "No gaps identified in this category.")}</div></div>
    </section>
  `;
  return `
    <article class="document-analysis-result">
      <div class="document-result-header"><div><span class="page-eyebrow">JOB DESCRIPTION ANALYSIS</span><h2>${escapeHTML(analysis.job_title)}</h2></div><span class="document-state-chip">Private analysis</span></div>
      <p class="analysis-limitations">${escapeHTML(analysis.limitations)}</p>
      <div class="document-analysis-grid">
        <section class="panel"><div class="panel-heading"><div><h2>Required skills</h2></div></div>${renderList(analysis.required_skills)}</section>
        <section class="panel"><div class="panel-heading"><div><h2>Keywords</h2></div></div>${analysis.keywords.length ? `<div class="document-tag-list">${analysis.keywords.map((keyword) => `<span>${escapeHTML(keyword)}</span>`).join("")}</div>` : `<p class="helper-text">No keywords were extracted.</p>`}</section>
      </div>
      ${requirementPanel("Skill match", analysis.matching_skills, analysis.missing_skills)}
      ${requirementPanel("Qualifications", analysis.matching_qualifications, analysis.missing_qualifications)}
      ${requirementPanel("Experience requirements", analysis.matching_experience_requirements, analysis.missing_experience_requirements)}
      <section class="panel"><div class="panel-heading"><div><h2>Responsibilities</h2></div></div>${renderList(analysis.responsibilities)}</section>
      <section class="panel"><div class="panel-heading"><div><h2>Preparation plan</h2><p>Based on extracted requirements and evidence gaps</p></div></div>
        <ol class="preparation-step-list">${analysis.preparation_plan.map((step) => `<li><strong>${escapeHTML(step.title)}</strong><p>${escapeHTML(step.action)}</p><small>${escapeHTML(step.rationale)}</small></li>`).join("")}</ol>
      </section>
      <details class="panel job-description-source"><summary>View saved job description</summary><pre>${escapeHTML(analysis.description)}</pre></details>
    </article>
  `;
}

function analysisTool(route) {
  const details = copy[route];
  let form = "";
  if (route === "resume") {
    form = `
      ${resumeCareerSelectors()}
      ${resumeUploadFormMarkup()}
      <div class="resume-list" id="resume-list" aria-live="polite">${resumeListMarkup()}</div>
      <div id="resume-analysis-results" aria-live="polite">${resumeAnalysisMarkup(state.resumeAnalysis)}</div>
      ${state.user ? privateFilesVaultMarkup() : ""}
    `;
  } else if (route === "job-matching") {
    form = `
      <form class="feature-form job-description-form" data-job-description-form>
        <label for="job-description">Job description</label>
        <textarea id="job-description" name="description" rows="7" minlength="50" maxlength="12000" placeholder="Paste the role description you'd like to review…" required></textarea>
        <span class="helper-text">50–12,000 characters. The description is sent to Gemini and stored privately in your account for later review or deletion.</span>
        <label for="job-resume">Compare with an analyzed resume <span class="field-hint">Optional</span></label>
        <select id="job-resume" name="resume_id">${jobResumeOptions()}</select>
        <small class="helper-text">Your degree, study year, interests, and selected resume analysis may be used for comparison. Name, email, college, and contact details are excluded.</small>
        <button class="button button-primary" type="submit"${state.jobAnalysisLoading ? " disabled" : ""}>${state.jobAnalysisLoading ? "Analyzing…" : "Analyze job description"} ${icon("arrow")}</button>
        <p class="form-feedback" role="status" data-job-feedback></p>
      </form>
      <section class="job-description-workspace">
        <aside class="panel job-description-history-panel"><div class="panel-heading"><div><h2>Saved analyses</h2><p>Private to your account</p></div></div>${jobDescriptionHistoryMarkup()}</aside>
        <div id="job-description-results">${jobAnalysisMarkup(state.jobAnalysis)}</div>
      </section>
    `;
  } else if (route === "assessment") {
    form = `
      <form class="feature-form" data-offline-form>
        <label for="interest-area">What kind of work interests you?</label>
        <select id="interest-area" required><option value="">Choose an area</option><option>Building software and systems</option><option>Working with data and insights</option><option>Designing products and experiences</option><option>Researching and solving complex problems</option><option>Leading teams and initiatives</option></select>
        <label for="career-priority">What matters most in your next role?</label>
        <select id="career-priority" required><option value="">Choose a priority</option><option>Learning and growth</option><option>Meaningful impact</option><option>Creative problem-solving</option><option>Stability and structure</option><option>Collaboration and community</option></select>
        <label for="assessment-context">Anything else you'd like to consider? <span class="field-hint">Optional</span></label>
        <textarea id="assessment-context" rows="3" maxlength="1000" placeholder="Add context that may help shape your direction…"></textarea>
        <button class="button button-primary" type="submit">Check assessment availability ${icon("arrow")}</button>
        <p class="form-feedback" role="status" data-feedback></p>
      </form>
    `;
  }

  return `
    ${pageHeader(route)}
    ${notice({
      title: route === "resume" ? "Private storage and analysis are available" : route === "job-matching" ? "Job description analysis is available" : "Analysis service unavailable",
      body: details.body,
      action: route === "resume"
        ? "Files and saved analyses are owner-scoped. The original document is never sent to Gemini."
        : "Form inputs are validated locally; no information is sent until an endpoint is available."
    })}
    <section class="panel form-panel">
      <div class="panel-heading"><div><h2>${route === "assessment" ? "A few questions to get started" : route === "resume" ? "Choose a resume to review" : "Analyze a job description"}</h2><p>Required fields are marked in your browser</p></div></div>
      ${form}
    </section>
  `;
}

function interviewCategoryLabel(value) {
  return interviewCategories.find(([category]) => category === value)?.[1] || value;
}

function interviewQuestionTypeLabel(value) {
  const labels = {
    resume_based: "Resume-Based",
    technical: "Technical",
    project_based: "Project-Based",
    hr: "HR & Behavioral"
  };
  return labels[value] || "Interview";
}

function formatTimerClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function interviewHistoryMarkup() {
  if (state.interviewsLoading && !state.interviews.length) {
    return renderSkeletonList(3);
  }
  if (state.interviewsError) {
    return `<div class="empty-state"><p class="form-feedback feedback-error" role="alert">${escapeHTML(state.interviewsError)}</p><button class="button button-secondary" type="button" data-action="retry-interviews">Try again</button></div>`;
  }
  if (!state.interviews.length) {
    return `<div class="empty-state"><h3>No practice sessions yet</h3><p>Your completed and in-progress interviews will appear here.</p></div>`;
  }
  const visibleCount = Math.max(10, state.interviewsVisibleCount || 10);
  const visibleItems = state.interviews.slice(0, visibleCount);
  const remaining = state.interviews.length - visibleItems.length;
  return `
    <div class="interview-history-list">
      ${visibleItems.map((item) => {
        const typeKey = item.interview_type || item.category || "mixed";
        const isResumeBased = Boolean(item.resume_based ?? item.resume_grounded);
        return `
        <article class="interview-history-item${state.interviewSession?.interview_id === item.interview_id ? " is-selected" : ""}">
          <button type="button" data-action="open-interview" data-interview-id="${escapeHTML(item.interview_id)}">
            <strong>${escapeHTML(interviewCategoryLabel(typeKey))}</strong>
            <small>${escapeHTML(item.difficulty)} · ${item.answered_count}/${item.question_count} answered${item.duration_minutes ? ` · ${item.duration_minutes}m` : ""}</small>
            <small>${isResumeBased ? "Resume-based · " : ""}${new Date(item.updated_at || item.created_at).toLocaleDateString()}${item.overall_score === null || item.overall_score === undefined ? "" : ` · ${item.overall_score}/100`}</small>
          </button>
          <button type="button" class="icon-button" aria-label="Delete ${escapeHTML(interviewCategoryLabel(typeKey))} interview" data-action="delete-interview" data-interview-id="${escapeHTML(item.interview_id)}">${icon("close")}</button>
        </article>
      `;
      }).join("")}
    </div>
    ${remaining > 0 ? `
      <div class="list-pagination">
        <span class="list-pagination-summary">Showing ${visibleItems.length} of ${state.interviews.length} interviews</span>
        <button type="button" class="button button-quiet button-small" data-action="load-more-interviews">Show more (${remaining} left)</button>
      </div>
    ` : ""}
  `;
}

function interviewScoreMarkup(scores, overallScore, scale = 5) {
  const safeScores = scores || {};
  const dimensions = scale === 100
    ? [
        ["technical_knowledge", "Technical Knowledge", safeScores.technical_knowledge ?? safeScores.technical_accuracy ?? 0],
        ["communication", "Communication", safeScores.communication ?? safeScores.communication_quality ?? 0],
        ["problem_solving", "Problem-Solving", safeScores.problem_solving ?? 0],
        ["confidence_clarity", "Confidence & Clarity", safeScores.confidence_clarity ?? safeScores.clarity ?? 0]
      ]
    : [
        ["technical_accuracy", "Technical Knowledge", safeScores.technical_accuracy ?? 0],
        ["communication_quality", "Communication", safeScores.communication_quality ?? 0],
        ["problem_solving", "Problem-Solving", safeScores.problem_solving ?? 0],
        ["confidence_and_clarity", "Confidence & Clarity", safeScores.confidence_and_clarity ?? safeScores.clarity ?? 0],
        ["relevance", "Relevance", safeScores.relevance ?? 0]
      ];
  return `
    <div class="interview-score-grid">
      ${dimensions.map(([, label, score]) => {
        const percentage = Math.max(0, Math.min(100, Math.round((score / scale) * 100)));
        return `
          <div class="interview-score-card">
            <span>${escapeHTML(label)}</span>
            <strong>${score}${scale === 5 ? "/5" : "/100"}</strong>
            <span class="interview-score-track" role="progressbar" aria-label="${escapeHTML(label)}" aria-valuemin="0" aria-valuemax="${scale}" aria-valuenow="${score}"><span style="width:${percentage}%"></span></span>
          </div>
        `;
      }).join("")}
      <div class="interview-score-card interview-overall-score">
        <span>Overall score</span><strong>${overallScore}/100</strong>
        <span class="interview-score-track" role="progressbar" aria-label="Overall score" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${overallScore}"><span style="width:${overallScore}%"></span></span>
      </div>
    </div>
  `;
}

function interviewSessionProgressBarMarkup(session) {
  const total = Math.max(1, Number(session.question_count) || session.questions.length || 1);
  const answered = Math.min(total, Number(session.answered_count) || 0);
  const pct = Math.round((answered / total) * 100);
  const remaining = state.interviewTimerRemainingSec;
  const isLowTime = typeof remaining === "number" && remaining <= 180 && remaining > 0;
  return `
    <div class="interview-session-bar">
      <div class="interview-session-meta">
        <span class="status-chip">${escapeHTML(interviewCategoryLabel(session.interview_type || session.category))}</span>
        <span class="status-chip status-chip-muted">${escapeHTML(session.difficulty[0].toUpperCase() + session.difficulty.slice(1))}</span>
        ${(session.resume_based || session.resume_grounded) ? `<span class="status-chip status-chip-accent">${icon("file")} Resume-based${session.resume_name ? `: ${escapeHTML(session.resume_name)}` : ""}</span>` : ""}
      </div>
      <div class="interview-session-controls">
        ${session.status !== "completed" && typeof remaining === "number" ? `
          <span class="interview-timer${isLowTime ? " is-warning" : ""}${state.interviewTimerExpired ? " is-expired" : ""}" id="interview-timer-readout" aria-live="off">
            ${state.interviewTimerExpired ? "Time elapsed" : formatTimerClock(remaining)}
          </span>
        ` : ""}
        ${session.status !== "completed" ? `
          <button type="button" class="button button-quiet button-small" data-action="end-interview-early"${state.interviewReportLoading ? " disabled" : ""}>End interview</button>
        ` : ""}
      </div>
      <div class="interview-progress-wrap">
        <div class="interview-progress-labels">
          <span>Progress: <strong>${answered} of ${total}</strong> answered</span>
          <span>${pct}%</span>
        </div>
        <div class="interview-progress-track" role="progressbar" aria-label="Interview progress" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${answered}">
          <span style="width:${pct}%"></span>
        </div>
      </div>
    </div>
  `;
}

function interviewEvaluationMarkup(question, questionNumber) {
  const session = state.interviewSession;
  const evaluation = question.evaluation;
  const improvements = evaluation.improvement_suggestions || evaluation.improvements || [];
  const followup = evaluation.follow_up_question;
  const hasMoreQuestions = session.questions.some((q) => !q.answer);
  const renderItems = (items, emptyText) => items && items.length
    ? `<ul class="interview-feedback-list">${items.map((item) => `<li>${escapeHTML(item)}</li>`).join("")}</ul>`
    : `<p class="helper-text">${escapeHTML(emptyText)}</p>`;

  return `
    <section class="panel interview-feedback-panel" aria-live="polite">
      ${interviewSessionProgressBarMarkup(session)}
      <div class="panel-heading">
        <div>
          <span class="page-eyebrow">QUESTION ${questionNumber} FEEDBACK · ${escapeHTML(interviewQuestionTypeLabel(question.question_type))}</span>
          <h2>${escapeHTML(question.topic)}</h2>
          ${question.grounding_reference ? `<p class="interview-grounding-note">Grounded in: ${escapeHTML(question.grounding_reference)}</p>` : ""}
        </div>
        <strong class="interview-question-score">${evaluation.overall_score}/100</strong>
      </div>
      <p class="interview-question-text">${escapeHTML(question.prompt)}</p>
      <details class="interview-answer-review"><summary>Review your answer</summary><p>${escapeHTML(question.answer || "")}</p></details>
      ${interviewScoreMarkup(evaluation.scores, evaluation.overall_score)}
      <p class="interview-evaluation-copy">${escapeHTML(evaluation.feedback)}</p>
      ${evaluation.suggested_answer ? `
        <div class="interview-suggested-answer">
          <strong>Suggested strong answer</strong>
          <p>${escapeHTML(evaluation.suggested_answer)}</p>
        </div>
      ` : ""}
      <div class="interview-feedback-columns">
        <div><h3>What worked</h3>${renderItems(evaluation.strengths, "Keep practicing to build on your strengths.")}</div>
        <div><h3>Areas to strengthen</h3>${renderItems(improvements, "No specific suggestions were returned.")}</div>
      </div>
      ${evaluation.weak_topics?.length ? `<p class="interview-weak-topics"><strong>Topics to review:</strong> ${evaluation.weak_topics.map(escapeHTML).join(", ")}</p>` : ""}
      ${followup && followup.prompt && !question.followup_accepted && session.questions.length < 25 ? `
        <div class="interview-followup-card">
          <div class="interview-followup-copy">
            <span class="page-eyebrow">ADAPTIVE AI FOLLOW-UP</span>
            <p>${escapeHTML(followup.prompt)}</p>
          </div>
          <button type="button" class="button button-secondary button-small" data-action="accept-interview-followup" data-question-id="${escapeHTML(question.question_id)}"${state.interviewFollowupLoading ? " disabled" : ""}>${state.interviewFollowupLoading ? "Adding follow-up…" : "Answer AI follow-up"} ${icon("spark")}</button>
        </div>
      ` : ""}
      ${state.interviewActionError ? `<p class="form-feedback feedback-error" role="alert">${escapeHTML(state.interviewActionError)}</p>` : ""}
      <div class="interview-action-row">
        ${hasMoreQuestions
          ? `<button type="button" class="button button-primary" data-action="continue-interview">Next question ${icon("arrow")}</button>
             <button type="button" class="button button-secondary" data-action="complete-interview"${state.interviewReportLoading ? " disabled" : ""}>${state.interviewReportLoading ? "Preparing report…" : "Finish & generate report"}</button>`
          : `<button type="button" class="button button-primary" data-action="complete-interview"${state.interviewReportLoading ? " disabled" : ""}>${state.interviewReportLoading ? "Preparing AI report…" : "Generate final performance report"} ${icon("arrow")}</button>`}
      </div>
    </section>
  `;
}

function interviewReportMarkup(report, session) {
  const overall = Number(report.overall_score) || 0;
  const tier = overall >= 82 ? "Strong readiness" : overall >= 65 ? "Solid progress" : "Needs focused practice";
  const areasForImprovement = report.areas_for_improvement || [];
  const recommendedSkills = report.recommended_skills || [];
  const questionFeedback = Array.isArray(report.question_feedback) && report.question_feedback.length
    ? report.question_feedback
    : (session?.questions || []).filter((q) => q.evaluation).map((q) => ({
        question_id: q.question_id,
        topic: q.topic,
        question_type: q.question_type || "technical",
        grounding_reference: q.grounding_reference || "",
        question_prompt: q.prompt,
        answer: q.answer,
        score: q.evaluation.overall_score,
        feedback: q.evaluation.feedback,
        suggested_answer: q.evaluation.suggested_answer || ""
      }));

  return `
    <article class="panel interview-report-panel" aria-live="polite">
      <div class="interview-report-hero">
        <div>
          <span class="page-eyebrow">AI INTERVIEW PERFORMANCE REPORT</span>
          <h2>${escapeHTML(interviewCategoryLabel(session?.category || "mixed"))}</h2>
          <p>${escapeHTML(session?.difficulty || "intermediate")} difficulty · Completed ${new Date(report.completed_at).toLocaleDateString()}${session?.resume_name ? ` · Resume: ${escapeHTML(session.resume_name)}` : ""}</p>
        </div>
        <div class="interview-report-score-badge">
          <strong>${overall}<span>/100</span></strong>
          <small>${escapeHTML(tier)}</small>
        </div>
      </div>

      ${interviewScoreMarkup(report.dimension_scores, overall, 100)}

      <section class="interview-report-section">
        <h3>Executive summary</h3>
        <p>${escapeHTML(report.performance_summary)}</p>
      </section>

      <section class="interview-feedback-columns">
        <div class="interview-report-box">
          <h3>Identified strengths</h3>
          <ul class="interview-feedback-list">${(report.strengths || []).map((item) => `<li>${escapeHTML(item)}</li>`).join("")}</ul>
        </div>
        <div class="interview-report-box">
          <h3>Areas requiring improvement</h3>
          ${areasForImprovement.length
            ? `<ul class="interview-feedback-list">${areasForImprovement.map((item) => `<li>${escapeHTML(item)}</li>`).join("")}</ul>`
            : `<p class="helper-text">Continue refining concise trade-off explanations and concrete project metrics.</p>`}
        </div>
      </section>

      ${recommendedSkills.length ? `
        <section class="interview-report-section">
          <div class="panel-heading">
            <div>
              <h3>Recommended skills to learn</h3>
              <p>Suggested focus areas based on your interview answers and profile</p>
            </div>
            <button type="button" class="button button-quiet button-small" data-action="open-profile-section" data-profile-section="skills">Manage My Skills</button>
          </div>
          <div class="document-tag-list">
            ${recommendedSkills.map((sk) => `<span>${escapeHTML(sk)}</span>`).join("")}
          </div>
        </section>
      ` : ""}

      ${questionFeedback.length ? `
        <section class="interview-report-section">
          <h3>Question-by-question feedback &amp; suggested answers</h3>
          <div class="interview-qfb-list">
            ${questionFeedback.map((item, idx) => `
              <details class="interview-qfb-card"${idx === 0 ? " open" : ""}>
                <summary>
                  <span class="interview-qfb-title">
                    <span class="interview-qtype-badge">${escapeHTML(interviewQuestionTypeLabel(item.question_type))}</span>
                    <strong>Q${idx + 1}: ${escapeHTML(item.topic)}</strong>
                  </span>
                  <strong class="interview-qfb-score">${item.score}/100</strong>
                </summary>
                <div class="interview-qfb-body">
                  <p class="interview-qfb-prompt">${escapeHTML(item.question_prompt)}</p>
                  ${item.grounding_reference ? `<p class="interview-grounding-note">Grounded in: ${escapeHTML(item.grounding_reference)}</p>` : ""}
                  ${item.answer ? `<div class="interview-qfb-block"><strong>Your answer</strong><p>${escapeHTML(item.answer)}</p></div>` : ""}
                  <div class="interview-qfb-block"><strong>AI feedback</strong><p>${escapeHTML(item.feedback)}</p></div>
                  ${item.suggested_answer ? `<div class="interview-qfb-block interview-qfb-suggested"><strong>Suggested strong answer</strong><p>${escapeHTML(item.suggested_answer)}</p></div>` : ""}
                </div>
              </details>
            `).join("")}
          </div>
        </section>
      ` : ""}

      <section class="interview-report-section">
        <h3>Personalized preparation roadmap</h3>
        <ol class="interview-roadmap-list">${(report.improvement_roadmap || []).map((step) => `
          <li>
            <div class="interview-roadmap-step-head">
              <strong>${escapeHTML(step.title)}</strong>
              ${step.timeframe ? `<span class="status-chip status-chip-muted">${escapeHTML(step.timeframe)}</span>` : ""}
            </div>
            <p>${escapeHTML(step.action)}</p>
            ${step.success_signal ? `<small>Success signal: ${escapeHTML(step.success_signal)}</small>` : ""}
          </li>
        `).join("")}</ol>
      </section>

      <div class="interview-action-row">
        <button type="button" class="button button-primary" data-action="new-interview">${icon("plus")} Start another mock interview</button>
        <button type="button" class="button button-secondary" data-route="roadmap">Open Learning Roadmaps</button>
      </div>
      <p class="analysis-limitations">${escapeHTML(report.interpretation_note || "")}</p>
    </article>
  `;
}

function speechRecognitionAvailable() {
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

function getNextUnansweredQuestion(session) {
  if (!session || !Array.isArray(session.questions)) return null;
  const idx = session.questions.findIndex((q) => !q.answer);
  if (idx === -1) return null;
  return { question: session.questions[idx], number: idx + 1 };
}

function interviewQuestionMarkup(session) {
  const next = getNextUnansweredQuestion(session);
  if (!next) {
    return `
      <section class="panel">
        ${interviewSessionProgressBarMarkup(session)}
        <div class="empty-state">
          <h3>All questions answered</h3>
          <p>Generate your AI performance report to review dimension scores, question-by-question feedback, suggested strong answers, and a personalized preparation roadmap.</p>
          ${state.interviewActionError ? `<p class="form-feedback feedback-error" role="alert">${escapeHTML(state.interviewActionError)}</p>` : ""}
          <button type="button" class="button button-primary" data-action="complete-interview"${state.interviewReportLoading ? " disabled" : ""}>${state.interviewReportLoading ? "Preparing AI report…" : "Generate final performance report"} ${icon("arrow")}</button>
        </div>
      </section>
    `;
  }
  const { question, number } = next;
  return `
    <section class="panel interview-question-panel">
      ${interviewSessionProgressBarMarkup(session)}
      ${session.resume_context_summary ? `<p class="interview-context-banner">${icon("spark")} <span>${escapeHTML(session.resume_context_summary)}</span></p>` : ""}
      ${state.interviewTimerExpired ? `<p class="form-feedback feedback-error" role="status">Your scheduled interview timer has elapsed. Take a moment to finish your current answer or click End interview to generate your report.</p>` : ""}
      <div class="panel-heading">
        <div>
          <span class="page-eyebrow">QUESTION ${number} OF ${session.question_count} · ${escapeHTML(question.is_followup ? "ADAPTIVE FOLLOW-UP" : interviewQuestionTypeLabel(question.question_type))}</span>
          <h2>${escapeHTML(question.topic)}</h2>
          ${question.grounding_reference ? `<p class="interview-grounding-note">Grounded in: ${escapeHTML(question.grounding_reference)}</p>` : ""}
        </div>
        <span class="status-chip">${session.answered_count}/${session.question_count} answered</span>
      </div>
      <p class="interview-question-text">${escapeHTML(question.prompt)}</p>
      <form class="feature-form interview-answer-form" data-interview-answer-form data-question-id="${escapeHTML(question.question_id)}">
        <label for="interview-answer">Your answer</label>
        <textarea id="interview-answer" name="answer" rows="7" maxlength="6000" required placeholder="Walk through your reasoning, technical trade-offs, and a concrete example from your experience…" ${state.interviewAnswerSubmitting ? "disabled" : ""}>${escapeHTML(state.interviewAnswerText)}</textarea>
        <div class="interview-answer-toolbar">
          <small class="helper-text">Drafts auto-save in this browser tab while you type.${speechRecognitionAvailable() ? " Optional voice dictation runs locally in your browser." : ""}</small>
          <button type="button" class="button button-secondary button-small" data-action="toggle-interview-speech"${speechRecognitionAvailable() && !state.interviewAnswerSubmitting ? "" : " disabled"} aria-pressed="${state.interviewSpeechListening}">${state.interviewSpeechListening ? "Stop dictation" : "Voice answer"} ${icon("mic")}</button>
        </div>
        ${state.interviewSpeechError ? `<p class="form-feedback feedback-error" role="alert">${escapeHTML(state.interviewSpeechError)}</p>` : `<p class="form-feedback" role="status" aria-live="polite">${state.interviewSpeechListening ? "Listening for your answer…" : ""}</p>`}
        <div class="interview-action-row">
          <button class="button button-primary" type="submit"${state.interviewAnswerSubmitting ? " disabled" : ""}>${state.interviewAnswerSubmitting ? "Evaluating your answer…" : "Submit answer"} ${icon("arrow")}</button>
        </div>
        ${state.interviewActionError ? `<p class="form-feedback feedback-error" role="alert">${escapeHTML(state.interviewActionError)}</p>` : ""}
      </form>
    </section>
  `;
}

function interviewSessionMarkup() {
  const session = state.interviewSession;
  if (state.interviewSessionLoading) {
    return `<div class="loading-state"><span class="loading-spinner" aria-hidden="true"></span><span>Opening your private interview…</span></div>`;
  }
  if (!session) {
    const hasResumes = state.resumes.length > 0;
    const effectiveUseResume = hasResumes ? state.interviewUseResume : false;
    const selectedResumeId = state.interviewSelectedResumeId && state.resumes.some((r) => r.id === state.interviewSelectedResumeId)
      ? state.interviewSelectedResumeId
      : (state.resumes[0]?.id || "");
    const activeResume = state.resumes.find((r) => r.id === selectedResumeId) || state.resumes[0] || null;
    const skillCount = state.userSkills.length;

    return `
      <section class="panel interview-start-panel">
        <div class="panel-heading">
          <div>
            <h2>Configure your AI mock interview</h2>
            <p>Personalize questions from your uploaded resume, saved skills, and target interview format.</p>
          </div>
          <span class="feature-index">01</span>
        </div>

        <div class="interview-readiness-box">
          <div class="interview-readiness-item">
            <span class="quick-link-icon">${icon("file")}</span>
            <div>
              <strong>${hasResumes ? escapeHTML(activeResume.originalName) : "No resume uploaded yet"}</strong>
              <small>${hasResumes
                ? `Loaded automatically from Profile > My Resume (${Math.max(1, Math.ceil((activeResume.size || 0) / 1024))} KB) — no need to upload again.`
                : "Upload a PDF or DOCX once in Profile > My Resume to enable resume-grounded questions."}</small>
            </div>
            <button type="button" class="button button-quiet button-small" data-action="open-profile-section" data-profile-section="resume">${hasResumes ? "Manage resume" : "Upload resume"}</button>
          </div>
          <div class="interview-readiness-item">
            <span class="quick-link-icon">${icon("spark")}</span>
            <div>
              <strong>${skillCount} saved ${skillCount === 1 ? "skill" : "skills"} in your profile</strong>
              <small>${skillCount > 0
                ? `${state.userSkillsSummary.primary || 0} primary · Combined with your resume and profile for targeted technical depth.`
                : "Add your skills in Profile > My Skills for sharper technical follow-ups."}</small>
            </div>
            <button type="button" class="button button-quiet button-small" data-action="open-profile-section" data-profile-section="skills">My Skills</button>
          </div>
        </div>

        <form class="feature-form" data-interview-start-form>
          <div class="form-grid">
            <div>
              <label for="interview-category">Interview type</label>
              <select id="interview-category" name="category" required>
                ${interviewCategories.map(([value, label]) => `<option value="${value}"${state.interviewCategory === value ? " selected" : ""}>${escapeHTML(label)}</option>`).join("")}
              </select>
            </div>
            <div>
              <label for="interview-difficulty">Difficulty level</label>
              <select id="interview-difficulty" name="difficulty" required>
                ${["beginner", "intermediate", "advanced"].map((item) => `<option value="${item}"${state.interviewDifficulty === item ? " selected" : ""}>${escapeHTML(item[0].toUpperCase() + item.slice(1))}</option>`).join("")}
              </select>
            </div>
            <div>
              <label for="interview-question-count">Number of questions</label>
              <select id="interview-question-count" name="question_count" required>
                ${interviewQuestionCounts.map((count) => `<option value="${count}"${Number(state.interviewQuestionCount) === count ? " selected" : ""}>${count} questions</option>`).join("")}
              </select>
            </div>
            <div>
              <label for="interview-duration">Interview duration</label>
              <select id="interview-duration" name="duration_minutes" required>
                ${interviewDurations.map(([mins, label]) => `<option value="${mins}"${Number(state.interviewDurationMinutes) === mins ? " selected" : ""}>${escapeHTML(label)}</option>`).join("")}
              </select>
            </div>
          </div>

          <div class="interview-resume-toggle-box">
            <label class="checkbox-toggle-row">
              <input type="checkbox" id="interview-use-resume" name="use_resume"${effectiveUseResume ? " checked" : ""}${!hasResumes ? " disabled" : ""}>
              <span>
                <strong>Generate questions from my uploaded resume</strong>
                <small>${hasResumes
                  ? "Tailors Resume-Based, Technical, Project-Based, and HR questions strictly to your actual resume and saved skills."
                  : "Upload a resume in Profile > My Resume to enable this option."}</small>
              </span>
            </label>

            ${effectiveUseResume && state.resumes.length > 1 ? `
              <div class="interview-resume-picker">
                <label for="interview-resume-select">Select resume to use</label>
                <select id="interview-resume-select" name="resume_id">
                  ${state.resumes.map((r) => `<option value="${escapeHTML(r.id)}"${r.id === selectedResumeId ? " selected" : ""}>${escapeHTML(r.originalName)} (${Math.max(1, Math.ceil((r.size || 0) / 1024))} KB)</option>`).join("")}
                </select>
              </div>
            ` : (effectiveUseResume && activeResume ? `<input type="hidden" name="resume_id" value="${escapeHTML(activeResume.id)}">` : "")}

            ${effectiveUseResume ? `
              <label class="checkbox-toggle-row interview-consent-row">
                <input type="checkbox" id="interview-resume-consent" name="resume_consent"${state.interviewResumeConsent ? " checked" : ""} required>
                <span>
                  <strong>AI Resume Processing Consent</strong>
                  <small>I allow CareerGo to read my selected resume (with email/phone redacted) and saved skills to generate personalized interview questions via Gemini AI.</small>
                </span>
              </label>
            ` : ""}
          </div>

          <small class="helper-text">Questions stay strictly grounded in your real resume and skills — CareerGo never fabricates experience or projects. All answers and reports remain private to your account.</small>
          <button class="button button-primary" type="submit"${state.interviewStarting ? " disabled" : ""}>${state.interviewStarting ? (effectiveUseResume ? "Reading resume & generating personalized questions…" : "Generating personalized questions…") : "Start mock interview"} ${icon("arrow")}</button>
          ${state.interviewActionError ? `<p class="form-feedback feedback-error" role="alert">${escapeHTML(state.interviewActionError)}</p>` : ""}
        </form>
      </section>
    `;
  }
  if (state.interviewShowFeedback && session.answered_count > 0) {
    // Show feedback for the most recently answered question
    let lastAnsweredIdx = -1;
    for (let i = session.questions.length - 1; i >= 0; i -= 1) {
      if (session.questions[i].evaluation) {
        lastAnsweredIdx = i;
        break;
      }
    }
    if (lastAnsweredIdx !== -1) {
      return interviewEvaluationMarkup(session.questions[lastAnsweredIdx], lastAnsweredIdx + 1);
    }
  }
  if (session.status === "completed" && session.report) {
    return interviewReportMarkup(session.report, session);
  }
  return interviewQuestionMarkup(session);
}

function interviewScreen() {
  return `
    ${pageHeader("interviews", state.interviewSession ? `<button type="button" class="button button-secondary" data-action="new-interview">${icon("plus")} New session</button>` : "")}
    <div class="interview-workspace">
      <section class="interview-session-column">
        ${state.interviewSessionError ? `<div class="service-notice" role="alert"><div><strong>Interview session unavailable</strong><p>${escapeHTML(state.interviewSessionError)}</p></div></div>` : ""}
        ${interviewSessionMarkup()}
      </section>
      <aside class="panel interview-history-panel">
        <div class="panel-heading"><div><h2>Interview history</h2><p>Saved privately to your account</p></div><span class="label-pill">${state.interviews.length}</span></div>
        ${interviewHistoryMarkup()}
      </aside>
    </div>
  `;
}

function genericFeatureScreen(route) {
  const details = copy[route];
  const action = route === "skills" ? `<button type="button" class="button button-secondary" data-route="career-advisor">${icon("spark")} Career advisor</button>`
    : route === "roadmap" ? `<button type="button" class="button button-secondary" data-route="courses">${icon("book")} Browse learning resources</button>`
      : "";
  return `
    ${pageHeader(route, action)}
    ${notice({ title: "No connected data yet", body: details.body, action: "No placeholder data or results are shown." })}
    <div class="section-grid">
      <section class="panel panel-large">
        <div class="panel-heading"><div><h2>${route === "progress" ? "Progress overview" : route === "skills" ? "Skills overview" : route === "roadmap" ? "Your roadmap" : route === "courses" ? "Recommended resources" : route === "projects" ? "Recommended projects" : "Progress overview"}</h2><p>This area will update from your account</p></div><span class="label-pill">Awaiting data</span></div>
        ${emptyPanel({ iconName: details.icon, title: route === "progress" ? "Your milestones will appear here" : route === "skills" ? "Your skill profile is ready to build" : route === "roadmap" ? "Your plan will appear here" : route === "courses" ? "No resources are connected yet" : route === "projects" ? "No project matches are available yet" : "Nothing to track just yet", body: details.body })}
      </section>
      <section class="panel">
        <div class="panel-heading"><div><h2>${route === "progress" ? "Milestones" : "What you'll need"}</h2><p>Setup requirements</p></div></div>
        <ul class="check-list">
          <li><span class="check-indicator">${icon("user")}</span><span><strong>Student profile</strong><small>Authenticated account and saved profile</small></span></li>
          <li><span class="check-indicator">${icon("brief")}</span><span><strong>Career direction</strong><small>Assessment results or a selected target role</small></span></li>
          <li><span class="check-indicator">${icon("lock")}</span><span><strong>Connected service</strong><small>Authorized API for this feature</small></span></li>
        </ul>
      </section>
    </div>
  `;
}

function careerDomainOptions(selected) {
  return careerDomains.map((domain) => `
    <option value="${escapeHTML(domain)}"${domain === selected ? " selected" : ""}>${escapeHTML(domain)}</option>
  `).join("");
}

function skillGapResultsMarkup(result) {
  const rows = result.required_skills.map((item) => `
    <tr>
      <th scope="row">${escapeHTML(item.skill)}</th>
      <td><span class="proficiency-chip proficiency-${escapeHTML(item.current_proficiency)}">${escapeHTML(item.current_proficiency.replace("_", " "))}</span></td>
      <td>${escapeHTML(item.required_proficiency)}</td>
      <td><span class="priority-chip priority-${escapeHTML(item.priority)}">${escapeHTML(item.priority)}</span></td>
      <td>${item.estimated_learning_hours}h</td>
    </tr>
  `).join("");
  const skillList = (items) => items.length
    ? `<ul class="skill-chip-list">${items.map((item) => `<li>${escapeHTML(item.skill)}</li>`).join("")}</ul>`
    : `<p class="helper-text">No skills in this group yet.</p>`;
  return `
    <section class="skill-gap-results" aria-live="polite">
      <div class="stats-grid skill-gap-stats">
        <article class="stat-card">
          <span class="stat-label">Skill match</span>
          <strong class="stat-unavailable">${result.skill_match_percentage}%</strong>
          <span class="stat-caption">Compatibility with ${escapeHTML(result.career_path)} requirements</span>
        </article>
        <article class="stat-card">
          <span class="stat-label">Skills ready</span>
          <strong class="stat-unavailable">${result.strong_skills.length}</strong>
          <span class="stat-caption">At or above required proficiency</span>
        </article>
        <article class="stat-card">
          <span class="stat-label">Estimated learning</span>
          <strong class="stat-unavailable">${result.total_estimated_learning_hours}h</strong>
          <span class="stat-caption">Guidance estimate for remaining skill gaps</span>
        </article>
      </div>
      <section class="panel">
        <div class="panel-heading"><div><h2>Recommended learning order</h2><p>Prioritized by the career skill catalogue and your current proficiency</p></div></div>
        ${result.recommended_learning_order.length
          ? `<ol class="learning-order-list">${result.recommended_learning_order.map((skill) => `<li>${escapeHTML(skill)}</li>`).join("")}</ol>`
          : `<div class="empty-state"><h3>All required skills meet the target level</h3><p>Keep practicing to maintain and deepen your strengths.</p></div>`}
      </section>
      <div class="section-grid skill-groups">
        <section class="panel"><div class="panel-heading"><div><h2>Strong skills</h2><p>At or above the required proficiency</p></div><span class="label-pill">${result.strong_skills.length}</span></div>${skillList(result.strong_skills)}</section>
        <section class="panel"><div class="panel-heading"><div><h2>Missing skills</h2><p>Not yet listed in your current skills</p></div><span class="label-pill">${result.missing_skills.length}</span></div>${skillList(result.missing_skills)}</section>
        <section class="panel"><div class="panel-heading"><div><h2>Beginner</h2><p>Skills currently at beginner level</p></div></div>${skillList(result.beginner_skills)}</section>
        <section class="panel"><div class="panel-heading"><div><h2>Intermediate</h2><p>Skills currently at intermediate level</p></div></div>${skillList(result.intermediate_skills)}</section>
        <section class="panel"><div class="panel-heading"><div><h2>Advanced</h2><p>Skills currently at advanced level</p></div></div>${skillList(result.advanced_skills)}</section>
      </div>
      ${result.unmatched_skills.length ? `<p class="helper-text">Not in this career's core catalogue: ${result.unmatched_skills.map(escapeHTML).join(", ")}</p>` : ""}
      <section class="panel skill-table-panel">
        <div class="panel-heading"><div><h2>Required skill comparison</h2><p>Learning hours are estimates, not guarantees</p></div></div>
        <div class="table-scroll"><table><thead><tr><th scope="col">SKILL</th><th scope="col">CURRENT</th><th scope="col">TARGET</th><th scope="col">PRIORITY</th><th scope="col">TIME</th></tr></thead><tbody>${rows}</tbody></table></div>
      </section>
      <button type="button" class="button button-primary" data-route="roadmap">Build a roadmap from these gaps ${icon("arrow")}</button>
    </section>
  `;
}

function skillGapScreen() {
  const result = state.skillGapResult;
  return `
    ${pageHeader("skills", `<button type="button" class="button button-secondary" data-route="roadmap">${icon("route")} Build a roadmap</button>`)}
    <section class="panel form-panel skill-gap-form-panel">
      <div class="panel-heading"><div><h2>Compare your skills with a career path</h2><p>Enter one current skill per line with its proficiency.</p></div><span class="feature-index">01</span></div>
      <form class="feature-form" data-skill-gap-form>
        <label for="skill-gap-career">Career path</label>
        <select id="skill-gap-career" name="career_domain" required>${careerDomainOptions(state.skillGapCareer)}</select>
        <label for="skill-gap-current">Your current skills <span class="field-hint">Optional</span></label>
        <textarea id="skill-gap-current" name="current_skills" rows="6" maxlength="6000" placeholder="Python: intermediate&#10;Git: beginner&#10;SQL: advanced" aria-describedby="skill-gap-help">${escapeHTML(state.currentSkillsText)}</textarea>
        <small id="skill-gap-help" class="helper-text">Use “Skill name: beginner”, “intermediate”, or “advanced”. Your entries are sent securely to the API for this analysis.</small>
        <button class="button button-primary" type="submit"${state.skillGapLoading ? " disabled" : ""}>${state.skillGapLoading ? "Analyzing…" : "Analyze skill gaps"} ${icon("arrow")}</button>
        <p class="form-feedback${state.skillGapError ? " feedback-error" : ""}" role="${state.skillGapError ? "alert" : "status"}" data-skill-gap-feedback>${escapeHTML(state.skillGapError || "")}</p>
      </form>
    </section>
    ${result ? skillGapResultsMarkup(result) : `
      <section class="panel skill-gap-intro">
        <div class="panel-heading"><div><h2>What this analysis compares</h2><p>Results are computed from the server-side career catalogue.</p></div></div>
        <div class="skill-intro-grid">
          <div><strong>Proficiency</strong><span>Beginner, intermediate, or advanced current level against a required target.</span></div>
          <div><strong>Priority</strong><span>Core career skills are ordered into high, medium, and low priority.</span></div>
          <div><strong>Learning time</strong><span>Estimated hours scale with proficiency gaps and are guidance only.</span></div>
        </div>
      </section>
    `}
  `;
}

function safeResourceUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function inlineRecommendedCoursesMarkup(courses, returnRoute = "roadmap", completedCourseIds = []) {
  if (!Array.isArray(courses) || !courses.length) return "";
  return `
    <div class="topic-course-links">
      <span class="field-hint">RECOMMENDED COURSES</span>
      <div class="topic-course-grid">
        ${courses.map((course) => {
          const isCompleted = completedCourseIds.includes(course.course_id);
          return `
            <button type="button" class="topic-course-card${isCompleted ? " is-completed" : ""}" data-action="open-course-detail" data-course-id="${escapeHTML(course.course_id)}" data-return-route="${escapeHTML(returnRoute)}">
              <span class="topic-course-meta">${escapeHTML(course.provider)} · ${course.is_free ? "Free" : "Paid"} · ${escapeHTML(course.format || "course")}</span>
              <strong>${escapeHTML(course.title)}</strong>
              <span class="topic-course-cta">${isCompleted ? "Completed ✓" : "View course details"} ${icon("arrow")}</span>
            </button>
          `;
        }).join("")}
      </div>
    </div>
  `;
}

function resourceListMarkup(resources, completedIds = [], readOnly = false) {
  if (!resources.length) {
    return `<p class="helper-text">No verified resources are available for this section yet.</p>`;
  }
  return `
    <ul class="roadmap-resource-list">
      ${resources.map((resource) => {
        const href = safeResourceUrl(resource.url);
        const completed = completedIds.includes(resource.resource_id);
        return `
          <li>
            <span class="resource-type-label">${escapeHTML((resource.resource_type || "resource").replace("_", " "))}</span>
            <span class="roadmap-resource-copy"><strong>${escapeHTML(resource.title)}</strong><small>${escapeHTML(resource.provider || "Verified resource")}</small></span>
            ${resource.course_id ? `<button type="button" class="button button-quiet button-small" data-action="open-course-detail" data-course-id="${escapeHTML(resource.course_id)}" data-return-route="roadmap">Details</button>` : ""}
            ${href ? `<a href="${escapeHTML(href)}" target="_blank" rel="noopener noreferrer">Open external</a>` : `<span class="helper-text">Link unavailable</span>`}
            ${resource.resource_type === "certification" ? progressToggle("certification", resource, "Track certification", completed, readOnly) : ""}
          </li>
        `;
      }).join("")}
    </ul>
  `;
}

function progressToggle(itemType, item, label, completed, readOnly) {
  const itemId = item.id || item.topic_id || item.resource_id;
  const isUpdating = state.roadmapUpdatingItem === itemId;
  const disabled = readOnly || Boolean(state.roadmapUpdatingItem);
  return `
    <button type="button" class="progress-toggle${completed ? " is-complete" : ""}" data-action="toggle-roadmap-item" data-item-type="${escapeHTML(itemType)}" data-item-id="${escapeHTML(itemId)}" data-completed="${completed}" aria-pressed="${completed}"${disabled ? " disabled" : ""}>
      <span class="progress-toggle-mark" aria-hidden="true">${completed ? "✓" : ""}</span>
      <span>${isUpdating ? "Saving…" : completed ? "Completed" : label}</span>
    </button>
  `;
}

function roadmapStagesMarkup(stages, readOnly, completedCourseIds = []) {
  if (!Array.isArray(stages) || !stages.length) return "";
  return `
    <section class="panel roadmap-stages-panel">
      <div class="panel-heading">
        <div>
          <h2>Learning stages &amp; topic courses</h2>
          <p>Work through each stage, complete exercises, and open matching verified courses for every topic</p>
        </div>
      </div>
      <div class="roadmap-stage-list">
        ${stages.map((stage, idx) => `
          <details class="roadmap-stage-card"${idx === 0 ? " open" : ""}>
            <summary>
              <span class="roadmap-week-number">STAGE ${idx + 1}</span>
              <strong>${escapeHTML(stage.title)}</strong>
              <span class="helper-text">${(stage.topics || []).filter((t) => t.completed).length}/${(stage.topics || []).length} topics</span>
            </summary>
            <div class="roadmap-stage-body">
              ${stage.description ? `<p class="helper-text">${escapeHTML(stage.description)}</p>` : ""}
              ${(stage.topics || []).map((topic) => `
                <article class="roadmap-topic-card">
                  <div class="roadmap-topic-header">
                    <div>
                      <h4>${escapeHTML(topic.title)}</h4>
                      ${(topic.subtopics || []).length ? `<div class="tag-row">${topic.subtopics.map((sub) => `<span class="meta-tag">${escapeHTML(sub)}</span>`).join("")}</div>` : ""}
                    </div>
                    ${progressToggle("topic", topic, "Mark topic complete", Boolean(topic.completed), readOnly)}
                  </div>
                  ${(topic.exercises || []).length ? `
                    <div class="roadmap-topic-detail">
                      <strong>Practical exercises</strong>
                      <ul>${topic.exercises.map((ex) => `<li>${escapeHTML(ex)}</li>`).join("")}</ul>
                    </div>
                  ` : ""}
                  ${topic.assignment ? `<p class="roadmap-topic-assignment"><strong>Assignment:</strong> ${escapeHTML(topic.assignment)}</p>` : ""}
                  ${inlineRecommendedCoursesMarkup(topic.recommended_courses || [], "roadmap", completedCourseIds)}
                </article>
              `).join("")}
            </div>
          </details>
        `).join("")}
      </div>
    </section>
  `;
}

function roadmapWeekMarkup(week, readOnly, completedCourseIds = []) {
  const tasks = (week.daily_tasks || []).map((task) => `
    <div class="roadmap-task-row">
      <div><span class="roadmap-day-label">Day ${task.day_in_week}</span><strong>${escapeHTML(task.title)}</strong><p>${escapeHTML(task.description)}</p><small>${task.estimated_minutes} min</small></div>
      ${progressToggle("task", task, "Mark complete", task.completed, readOnly)}
    </div>
  `).join("");
  return `
    <details class="roadmap-week">
      <summary><span class="roadmap-week-number">WEEK ${week.week_number}</span><strong>${escapeHTML(week.weekly_goal)}</strong><span class="roadmap-week-chevron" aria-hidden="true">⌄</span></summary>
      <div class="roadmap-week-content">
        <div class="roadmap-topic-list"><strong>Learning topics</strong><div>${(week.learning_topics || []).map((topic) => `<span>${escapeHTML(topic)}</span>`).join("")}</div></div>
        <div class="roadmap-topic-list"><strong>Technologies</strong><div>${(week.technologies || []).map((technology) => `<span>${escapeHTML(technology)}</span>`).join("")}</div></div>
        <section class="roadmap-subsection"><h4>Daily tasks</h4>${tasks}</section>
        ${week.practical_assignment ? `<section class="roadmap-subsection"><div class="roadmap-track-row"><div><h4>Practical assignment</h4><strong>${escapeHTML(week.practical_assignment.title)}</strong><p>${escapeHTML(week.practical_assignment.instructions)}</p><small>Deliverable: ${escapeHTML(week.practical_assignment.deliverable)}</small></div>${progressToggle("assignment", week.practical_assignment, "Mark assignment complete", week.practical_assignment.completed, readOnly)}</div></section>` : ""}
        <div class="roadmap-check-grid">
          ${week.milestone ? `<section class="roadmap-mini-card"><h4>Milestone</h4><strong>${escapeHTML(week.milestone.title)}</strong><p>${escapeHTML(week.milestone.evidence)}</p>${progressToggle("milestone", week.milestone, "Mark milestone complete", week.milestone.completed, readOnly)}</section>` : ""}
          ${week.assessment ? `<section class="roadmap-mini-card"><h4>Assessment</h4><strong>${escapeHTML(week.assessment.title)}</strong><p>${escapeHTML(week.assessment.instructions)}</p><ul>${(week.assessment.success_criteria || []).map((criterion) => `<li>${escapeHTML(criterion)}</li>`).join("")}</ul>${progressToggle("assessment", week.assessment, "Mark assessment complete", week.assessment.completed, readOnly)}</section>` : ""}
        </div>
        ${(week.recommended_courses || []).length
          ? inlineRecommendedCoursesMarkup(week.recommended_courses, "roadmap", completedCourseIds)
          : `<section class="roadmap-subsection"><h4>Verified learning resources</h4>${resourceListMarkup(week.learning_resources || [], [], readOnly)}</section>`}
      </div>
    </details>
  `;
}

function roadmapDetailsMarkup(roadmap) {
  if (!roadmap) {
    return `<div class="empty-state"><span class="empty-icon">${icon("route")}</span><h3>No roadmap selected</h3><p>Start one of the 16 curated learning paths, generate a personalized roadmap, or select one from your saved history.</p><div class="inline-actions"><button type="button" class="button button-primary button-small" data-action="switch-roadmap-tab" data-tab="explore">Explore 16 paths</button><button type="button" class="button button-secondary button-small" data-action="switch-roadmap-tab" data-tab="ai-generator">AI roadmap generator</button></div></div>`;
  }
  const readOnly = roadmap.status === "superseded" || roadmap.status === "archived";
  const completedCertifications = roadmap.progress?.completed_certification_ids || [];
  const completedCourseIds = roadmap.progress?.completed_course_ids || [];
  const sourceLabel = roadmap.generation_source === "gemini"
    ? `Gemini AI (${roadmap.generation_model || "gemini"})`
    : roadmap.generation_source === "predefined"
      ? "Curated CareerGo Path"
      : "Deterministic Structured Planner";
  const projectMarkup = (roadmap.projects || []).map((project) => `
    <article class="roadmap-project-card">
      <div><span class="roadmap-day-label">WEEKS ${project.week_start}–${project.week_end}</span><h3>${escapeHTML(project.title)}</h3><p>${escapeHTML(project.description)}</p><small>Skills: ${(project.skills_practiced || []).map(escapeHTML).join(", ")}</small></div>
      ${progressToggle("project", project, "Mark project complete", project.completed, readOnly)}
    </article>
  `).join("");
  const gap = roadmap.skill_gap_analysis;
  return `
    <section class="panel roadmap-summary-panel">
      <div class="roadmap-summary-top">
        <div>
          <span class="page-eyebrow">${escapeHTML(roadmap.duration_label)} · ${escapeHTML(roadmap.status)} · ${escapeHTML(sourceLabel)}</span>
          <h2>${escapeHTML(roadmap.career_path)}</h2>
          <p>${escapeHTML(roadmap.overview)}</p>
        </div>
        <strong class="roadmap-progress-percent">${roadmap.progress?.percentage ?? 0}%</strong>
      </div>
      ${roadmap.generation_notice ? `<div class="service-notice" role="status"><div><strong>Deterministic fallback notice</strong><p>${escapeHTML(roadmap.generation_notice)}</p></div></div>` : ""}
      <div class="roadmap-progress-track" role="progressbar" aria-label="Roadmap progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${roadmap.progress?.percentage ?? 0}"><span style="width:${roadmap.progress?.percentage ?? 0}%"></span></div>
      <div class="roadmap-meta-footer">
        <p class="helper-text">${roadmap.progress?.completed_items ?? 0} of ${roadmap.progress?.total_items ?? 0} learning activities complete · ${roadmap.weekly_study_hours} study hours/week${roadmap.difficulty ? ` · ${escapeHTML(roadmap.difficulty)}` : ""}</p>
        <div class="inline-actions">
          ${roadmap.status === "archived"
            ? `<button type="button" class="button button-secondary button-small" data-action="reactivate-roadmap" data-roadmap-id="${escapeHTML(roadmap.roadmap_id)}">Restore active</button>`
            : roadmap.status !== "superseded"
              ? `<button type="button" class="button button-quiet button-small" data-action="archive-roadmap" data-roadmap-id="${escapeHTML(roadmap.roadmap_id)}">Archive</button>`
              : ""}
          <button type="button" class="button button-quiet button-small button-danger-text" data-action="confirm-delete-roadmap" data-roadmap-id="${escapeHTML(roadmap.roadmap_id)}">Delete</button>
        </div>
      </div>
      ${(roadmap.prerequisites || []).length ? `<p class="helper-text"><strong>Prerequisites:</strong> ${roadmap.prerequisites.map(escapeHTML).join(" · ")}</p>` : ""}
      ${gap ? `
        <div class="roadmap-gap-box">
          <strong>Skill gap analysis</strong>
          <p>${escapeHTML(gap.summary || "")}</p>
          <div class="career-result-columns">
            <div><small class="field-hint">CURRENT STRENGTHS</small><p>${escapeHTML((gap.current_strengths || []).join(", ") || "Starting from fundamentals")}</p></div>
            <div><small class="field-hint">PRIORITY GAPS</small><p>${escapeHTML((gap.priority_gaps || []).join(", ") || "All core skills covered")}</p></div>
          </div>
        </div>
      ` : ""}
      ${readOnly ? `<p class="helper-text">This roadmap is ${escapeHTML(roadmap.status)}. Restore it to active to update progress.</p>` : `
        <details class="roadmap-regenerate">
          <summary>Regenerate based on my progress</summary>
          <form class="feature-form" data-roadmap-regenerate-form data-roadmap-id="${escapeHTML(roadmap.roadmap_id)}">
            <label for="roadmap-focus-notes">What should the next version focus on? <span class="field-hint">Optional</span></label>
            <textarea id="roadmap-focus-notes" name="focus_notes" rows="3" maxlength="1000" placeholder="Add updated goals or areas you want to emphasize…">${escapeHTML(state.roadmapFocusNotes)}</textarea>
            <small class="helper-text">Completed tasks, projects, and milestones are preserved in your history.</small>
            <button type="submit" class="button button-secondary"${state.roadmapRegenerating ? " disabled" : ""}>${state.roadmapRegenerating ? "Regenerating…" : "Create revised roadmap"}</button>
            <p class="form-feedback" role="status" data-regenerate-feedback></p>
          </form>
        </details>
      `}
    </section>
    ${roadmapStagesMarkup(roadmap.stages || [], readOnly, completedCourseIds)}
    <section class="panel roadmap-projects-panel"><div class="panel-heading"><div><h2>Practical projects</h2><p>Build and document real portfolio work</p></div></div><div class="roadmap-project-grid">${projectMarkup}</div></section>
    ${(roadmap.recommended_courses || []).length ? `<section class="panel"><div class="panel-heading"><div><h2>Recommended courses for this path</h2><p>Verified tutorials, structured courses, and official docs</p></div><button type="button" class="button button-quiet button-small" data-route="courses">All courses</button></div>${inlineRecommendedCoursesMarkup(roadmap.recommended_courses, "roadmap", completedCourseIds)}</section>` : ""}
    ${(roadmap.certifications || []).length ? `<section class="panel roadmap-certifications"><div class="panel-heading"><div><h2>Verified certifications</h2><p>Only curated resources are shown here</p></div></div>${resourceListMarkup(roadmap.certifications, completedCertifications, readOnly)}</section>` : ""}
    <section class="roadmap-weeks-section">
      <div class="panel-heading"><div><h2>Weekly roadmap</h2><p>${(roadmap.weekly_plans || []).length} weekly goals · ${roadmap.duration_days} days</p></div></div>
      ${(roadmap.weekly_plans || []).map((week) => roadmapWeekMarkup(week, readOnly, completedCourseIds)).join("")}
    </section>
  `;
}

function roadmapHistoryMarkup() {
  if (state.roadmapsLoading && !state.roadmaps.length) {
    return renderSkeletonList(3);
  }
  if (state.roadmapsError) {
    return `<div class="empty-state"><h3>Roadmaps could not be loaded</h3><p>${escapeHTML(state.roadmapsError)}</p><button class="button button-secondary" type="button" data-action="retry-roadmaps">Try again</button></div>`;
  }
  const filter = state.roadmapStatusFilter || "all";
  const visible = filter === "all"
    ? state.roadmaps
    : state.roadmaps.filter((rm) => rm.status === filter);
  const filterControls = `
    <div class="filter-pills">
      ${[["all", "All"], ["active", "Active"], ["completed", "Completed"], ["archived", "Archived"]].map(([val, label]) => `
        <button type="button" class="filter-pill${filter === val ? " is-active" : ""}" data-action="filter-roadmap-status" data-status="${val}">${label}</button>
      `).join("")}
    </div>
  `;
  if (!visible.length) {
    return `${filterControls}<div class="empty-state"><span class="empty-icon">${icon("route")}</span><h3>No ${filter === "all" ? "saved" : escapeHTML(filter)} roadmaps</h3><p>Start a curated path or create an AI-personalized roadmap.</p></div>`;
  }
  const visibleCount = Math.max(10, state.roadmapsVisibleCount || 10);
  const sliced = visible.slice(0, visibleCount);
  const remaining = visible.length - sliced.length;
  return `
    ${filterControls}
    <div class="roadmap-history-list">
      ${sliced.map((roadmap) => `
        <button type="button" class="roadmap-history-item${state.selectedRoadmapId === roadmap.roadmap_id ? " is-selected" : ""}" data-action="select-roadmap" data-roadmap-id="${escapeHTML(roadmap.roadmap_id)}">
          <span class="roadmap-history-icon">${icon("route")}</span>
          <span class="roadmap-history-copy"><strong>${escapeHTML(roadmap.career_path)}</strong><small>${escapeHTML(roadmap.duration_label)} · ${roadmap.progress?.percentage ?? 0}% complete</small></span>
          <span class="status-chip">${escapeHTML(roadmap.status)}</span>
        </button>
      `).join("")}
    </div>
    ${remaining > 0 ? `
      <div class="list-pagination">
        <span class="list-pagination-summary">Showing ${sliced.length} of ${visible.length} roadmaps</span>
        <button type="button" class="button button-quiet button-small" data-action="load-more-roadmaps">Show more (${remaining} left)</button>
      </div>
    ` : ""}
  `;
}

function roadmapCatalogPreviewMarkup(pathDef) {
  if (!pathDef) return "";
  const isStarting = state.roadmapStartingPathId === pathDef.path_id;
  return `
    <section class="panel catalog-preview-panel">
      <div class="panel-heading">
        <div>
          <span class="page-eyebrow">${escapeHTML(pathDef.category)} · ${escapeHTML(pathDef.difficulty)} · ${escapeHTML(pathDef.estimated_duration)}</span>
          <h2>${escapeHTML(pathDef.title)}</h2>
          <p>${escapeHTML(pathDef.overview)}</p>
        </div>
        <div class="inline-actions">
          <button type="button" class="button button-primary" data-action="start-catalog-roadmap" data-path-id="${escapeHTML(pathDef.path_id)}"${isStarting ? " disabled" : ""}>${isStarting ? "Starting…" : "Start this roadmap"} ${icon("arrow")}</button>
          <button type="button" class="button button-quiet button-small" data-action="close-catalog-preview">Close</button>
        </div>
      </div>
      <div class="catalog-preview-meta">
        <div><strong>Prerequisites</strong><p>${(pathDef.prerequisites || []).map(escapeHTML).join(" · ")}</p></div>
        <div><strong>Technologies</strong><div class="tag-row">${(pathDef.technologies || []).map((t) => `<span class="meta-tag">${escapeHTML(t)}</span>`).join("")}</div></div>
      </div>
      <div class="roadmap-stage-list">
        ${(pathDef.stages || []).map((stage, idx) => `
          <details class="roadmap-stage-card"${idx === 0 ? " open" : ""}>
            <summary><span class="roadmap-week-number">STAGE ${idx + 1}</span><strong>${escapeHTML(stage.title)}</strong><span class="helper-text">${(stage.topics || []).length} topics</span></summary>
            <div class="roadmap-stage-body">
              <p class="helper-text">${escapeHTML(stage.description)}</p>
              ${(stage.topics || []).map((topic) => `
                <article class="roadmap-topic-card">
                  <h4>${escapeHTML(topic.title)}</h4>
                  <div class="tag-row">${(topic.subtopics || []).map((sub) => `<span class="meta-tag">${escapeHTML(sub)}</span>`).join("")}</div>
                  ${(topic.exercises || []).length ? `<div class="roadmap-topic-detail"><strong>Practical exercises</strong><ul>${topic.exercises.map((ex) => `<li>${escapeHTML(ex)}</li>`).join("")}</ul></div>` : ""}
                  <p class="roadmap-topic-assignment"><strong>Assignment:</strong> ${escapeHTML(topic.assignment)}</p>
                  ${inlineRecommendedCoursesMarkup(topic.recommended_courses || [], "roadmap")}
                </article>
              `).join("")}
            </div>
          </details>
        `).join("")}
      </div>
      <div class="career-result-columns catalog-bottom-grid">
        <div>
          <h3>Projects</h3>
          <ul class="career-result-list">${(pathDef.projects || []).map((p) => `<li><strong>${escapeHTML(p.title)}</strong> — ${escapeHTML(p.description)}</li>`).join("")}</ul>
        </div>
        <div>
          <h3>Milestones</h3>
          <ul class="career-result-list">${(pathDef.milestones || []).map((m) => `<li><strong>${escapeHTML(m.title)}</strong> — ${escapeHTML(m.evidence)}</li>`).join("")}</ul>
        </div>
      </div>
    </section>
  `;
}

function roadmapExploreMarkup() {
  if (state.roadmapCatalogLoading && !state.roadmapCatalog.length) {
    return `<div class="loading-state"><span class="loading-spinner" aria-hidden="true"></span><span>Loading curated learning roadmaps…</span></div>`;
  }
  if (state.roadmapCatalogError) {
    return `<div class="empty-state"><h3>Could not load learning paths</h3><p>${escapeHTML(state.roadmapCatalogError)}</p><button type="button" class="button button-secondary" data-action="retry-roadmap-catalog">Try again</button></div>`;
  }
  const f = state.roadmapCatalogFilters;
  const meta = state.roadmapCatalogMeta;
  const filtered = state.roadmapCatalog.filter((item) => {
    if (f.q) {
      const q = f.q.toLowerCase();
      const hay = [item.title, item.category, item.overview, ...(item.technologies || []), ...(item.core_skills || [])].join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (f.category !== "all" && item.category !== f.category) return false;
    if (f.difficulty !== "all" && item.difficulty !== f.difficulty) return false;
    if (f.technology !== "all" && !(item.technologies || []).includes(f.technology)) return false;
    return true;
  });
  const previewPath = state.previewCatalogPathId
    ? state.roadmapCatalog.find((p) => p.path_id === state.previewCatalogPathId)
    : null;

  return `
    ${previewPath ? roadmapCatalogPreviewMarkup(previewPath) : ""}
    <section class="panel filter-panel">
      <div class="catalog-filter-bar">
        <label class="search-control">${icon("search")}<input type="search" id="roadmap-catalog-search" value="${escapeHTML(f.q)}" placeholder="Search 16 career paths, skills, or tools…"></label>
        <select id="roadmap-catalog-category" aria-label="Filter by category">
          <option value="all">All categories</option>
          ${(meta.categories || []).map((cat) => `<option value="${escapeHTML(cat)}"${f.category === cat ? " selected" : ""}>${escapeHTML(cat)}</option>`).join("")}
        </select>
        <select id="roadmap-catalog-difficulty" aria-label="Filter by difficulty">
          <option value="all">All difficulties</option>
          ${(meta.difficulties || []).map((diff) => `<option value="${escapeHTML(diff)}"${f.difficulty === diff ? " selected" : ""}>${escapeHTML(diff)}</option>`).join("")}
        </select>
        <select id="roadmap-catalog-technology" aria-label="Filter by technology">
          <option value="all">All technologies</option>
          ${(meta.technologies || []).map((tech) => `<option value="${escapeHTML(tech)}"${f.technology === tech ? " selected" : ""}>${escapeHTML(tech)}</option>`).join("")}
        </select>
        ${(f.q || f.category !== "all" || f.difficulty !== "all" || f.technology !== "all")
          ? `<button type="button" class="button button-quiet button-small" data-action="reset-roadmap-filters">Reset</button>`
          : ""}
      </div>
      <p class="helper-text" id="roadmap-catalog-count">Showing ${filtered.length} of ${state.roadmapCatalog.length} curated learning roadmaps.</p>
    </section>
    <div id="roadmap-catalog-results">
      ${roadmapCatalogCardsMarkup(filtered)}
    </div>
  `;
}

function roadmapCatalogCardsMarkup(filtered) {
  if (!filtered.length) {
    return `<div class="empty-state"><h3>No roadmaps match your filters</h3><p>Try clearing one or more filters to browse all 16 paths.</p><button type="button" class="button button-secondary" data-action="reset-roadmap-filters">Clear filters</button></div>`;
  }
  return `
    <div class="catalog-card-grid">
      ${filtered.map((pathItem) => {
        const isStarting = state.roadmapStartingPathId === pathItem.path_id;
        const topicCount = (pathItem.stages || []).reduce((sum, s) => sum + (s.topics || []).length, 0);
        return `
          <article class="panel catalog-card">
            <div class="catalog-card-top">
              <span class="meta-tag meta-tag-accent">${escapeHTML(pathItem.category)}</span>
              <span class="status-chip">${escapeHTML(pathItem.difficulty)}</span>
            </div>
            <h3>${escapeHTML(pathItem.title)}</h3>
            <p class="catalog-card-overview">${escapeHTML(pathItem.overview)}</p>
            <div class="tag-row">${(pathItem.technologies || []).slice(0, 5).map((tech) => `<span class="meta-tag">${escapeHTML(tech)}</span>`).join("")}</div>
            <small class="helper-text">${escapeHTML(pathItem.estimated_duration)} · ${(pathItem.stages || []).length} stages · ${topicCount} topics · ${(pathItem.recommended_courses || []).length} courses</small>
            <div class="catalog-card-actions">
              <button type="button" class="button button-secondary button-small" data-action="preview-catalog-path" data-path-id="${escapeHTML(pathItem.path_id)}">Inspect path</button>
              <button type="button" class="button button-primary button-small" data-action="start-catalog-roadmap" data-path-id="${escapeHTML(pathItem.path_id)}"${isStarting ? " disabled" : ""}>${isStarting ? "Starting…" : "Start roadmap"}</button>
            </div>
          </article>
        `;
      }).join("")}
    </div>
  `;
}

function roadmapScreen() {
  const selectedRoadmap = state.roadmaps.find(
    (roadmap) => roadmap.roadmap_id === state.selectedRoadmapId
  );
  const customDuration = state.roadmapDuration === "custom";
  const tab = state.roadmapTab || "explore";
  const profile = state.profile || {};
  const defaultEdu = state.roadmapEducation || (profile.degree ? `${profile.degree} in ${profile.department || ""}`.trim() : "");
  const defaultInterests = state.roadmapInterests || profile.interests || "";
  const pathOptions = state.roadmapCatalog.length
    ? state.roadmapCatalog.map((p) => `<option value="${escapeHTML(p.title)}"${state.roadmapTargetJob === p.title ? " selected" : ""}>${escapeHTML(p.title)}</option>`).join("")
    : careerDomainOptions(state.roadmapCareer);

  return `
    ${pageHeader("roadmap", `<div class="inline-actions"><button type="button" class="button button-secondary button-small" data-route="courses">${icon("book")} Courses</button><button type="button" class="button button-secondary button-small" data-route="skills">${icon("chart")} Skill gaps</button></div>`)}
    <div class="module-tabs" role="tablist" aria-label="Roadmap views">
      <button type="button" role="tab" aria-selected="${tab === "explore"}" class="module-tab${tab === "explore" ? " is-active" : ""}" data-action="switch-roadmap-tab" data-tab="explore">Explore 16 paths (${state.roadmapCatalog.length || 16})</button>
      <button type="button" role="tab" aria-selected="${tab === "ai-generator"}" class="module-tab${tab === "ai-generator" ? " is-active" : ""}" data-action="switch-roadmap-tab" data-tab="ai-generator">AI roadmap generator</button>
      <button type="button" role="tab" aria-selected="${tab === "my-roadmaps"}" class="module-tab${tab === "my-roadmaps" ? " is-active" : ""}" data-action="switch-roadmap-tab" data-tab="my-roadmaps">My saved roadmaps (${state.roadmaps.length})</button>
    </div>

    ${tab === "explore" ? roadmapExploreMarkup() : ""}

    ${tab === "ai-generator" ? `
      <section class="panel roadmap-form-panel">
        <div class="panel-heading"><div><h2>Generate a personalized AI roadmap</h2><p>Powered by Gemini when configured, with verified course recommendations and transparent deterministic fallback if AI is offline.</p></div><span class="feature-index">AI</span></div>
        <form class="feature-form" data-roadmap-form>
          <div class="form-grid">
            <div><label for="roadmap-target-job">Target role / path</label><select id="roadmap-target-job" name="target_job" required>${pathOptions}</select></div>
            <div><label for="roadmap-career">Career domain</label><select id="roadmap-career" name="career_domain" required>${careerDomainOptions(state.roadmapCareer)}</select></div>
            <div><label for="roadmap-duration">Plan duration</label><select id="roadmap-duration" name="duration" required>${roadmapDurations.map(([value, label]) => `<option value="${value}"${state.roadmapDuration === value ? " selected" : ""}>${label}</option>`).join("")}</select></div>
            <div id="custom-duration-field"${customDuration ? "" : " hidden"}><label for="roadmap-custom-days">Custom duration in days</label><input id="roadmap-custom-days" name="custom_duration_days" type="number" min="7" max="365" value="${state.customDurationDays}"${customDuration ? " required" : ""}></div>
            <div><label for="roadmap-study-hours">Weekly learning hours</label><input id="roadmap-study-hours" name="study_hours_per_week" type="number" min="2" max="40" value="${state.weeklyStudyHours}" required></div>
            <div><label for="roadmap-education">Education <span class="field-hint">Optional</span></label><input id="roadmap-education" name="education" maxlength="200" value="${escapeHTML(defaultEdu)}" placeholder="e.g. B.Tech Computer Science, 3rd Year"></div>
            <div><label for="roadmap-experience">Experience <span class="field-hint">Optional</span></label><input id="roadmap-experience" name="experience" maxlength="300" value="${escapeHTML(state.roadmapExperience)}" placeholder="e.g. Academic projects, 1 summer internship"></div>
            <div class="field-span"><label for="roadmap-interests">Career interests <span class="field-hint">Optional; comma separated</span></label><input id="roadmap-interests" name="career_interests" maxlength="400" value="${escapeHTML(defaultInterests)}" placeholder="e.g. Backend APIs, Cloud security, Applied AI"></div>
            <div class="field-span"><label for="roadmap-current-skills">Current technical skills &amp; proficiency</label><textarea id="roadmap-current-skills" name="current_skills" rows="4" maxlength="6000" placeholder="Python: beginner&#10;SQL: intermediate&#10;Git: beginner">${escapeHTML(state.currentSkillsText)}</textarea><small class="helper-text">Use one skill per line: Name: beginner, intermediate, or advanced.</small></div>
            <div class="field-span"><label for="roadmap-focus">Goals or schedule constraints <span class="field-hint">Optional</span></label><textarea id="roadmap-focus" name="focus_notes" rows="3" maxlength="1000" placeholder="e.g. Preparing for campus placements in 3 months, prefer hands-on projects…">${escapeHTML(state.roadmapFocusNotes)}</textarea></div>
          </div>
          <div class="form-actions"><span class="helper-text">Saved privately to your account with verified course recommendations.</span><button class="button button-primary" type="submit"${state.roadmapCreating ? " disabled" : ""}>${state.roadmapCreating ? "Generating roadmap…" : "Generate personalized roadmap"} ${icon("spark")}</button></div>
          <p class="form-feedback" role="status" data-roadmap-feedback></p>
        </form>
      </section>
    ` : ""}

    ${tab === "my-roadmaps" ? `
      <div class="roadmap-workspace">
        <aside class="panel roadmap-history-panel"><div class="panel-heading"><div><h2>Saved roadmaps</h2><p>Your active, completed, and archived plans</p></div></div>${roadmapHistoryMarkup()}</aside>
        <div class="roadmap-detail-column">${roadmapDetailsMarkup(selectedRoadmap)}</div>
      </div>
    ` : ""}
  `;
}

function courseDetailPanelMarkup(course) {
  if (state.selectedCourseLoading) {
    return `<section class="panel course-detail-panel"><div class="loading-state"><span class="loading-spinner" aria-hidden="true"></span><span>Loading course details…</span></div></section>`;
  }
  if (!course) return "";
  const userState = course.user_state || {};
  const href = safeResourceUrl(course.url);
  const busy = state.courseActionBusyId === course.course_id;
  return `
    <section class="panel course-detail-panel">
      <div class="course-detail-header">
        <div>
          <div class="tag-row">
            <span class="meta-tag meta-tag-accent">${escapeHTML(course.category)}</span>
            <span class="meta-tag">${course.is_free ? "Free" : "Paid"}</span>
            <span class="meta-tag">${escapeHTML(course.difficulty)}</span>
            <span class="meta-tag">${escapeHTML(course.format || "course")}</span>
          </div>
          <h2>${escapeHTML(course.title)}</h2>
          <p class="helper-text">Provider: <strong>${escapeHTML(course.provider)}</strong> · Duration: <strong>${escapeHTML(course.duration)}</strong></p>
        </div>
        <div class="inline-actions">
          ${state.courseReturnRoute === "roadmap"
            ? `<button type="button" class="button button-secondary button-small" data-action="back-to-roadmap-from-course">← Back to roadmap</button>`
            : state.courseReturnRoute === "dashboard"
              ? `<button type="button" class="button button-secondary button-small" data-route="dashboard">← Back to dashboard</button>`
              : ""}
          <button type="button" class="button button-quiet button-small" data-action="close-course-detail">Close</button>
        </div>
      </div>
      <p class="course-detail-desc">${escapeHTML(course.description)}</p>
      <div class="course-detail-actions">
        <button type="button" class="button ${userState.saved ? "button-secondary" : "button-quiet"}" data-action="toggle-save-course" data-course-id="${escapeHTML(course.course_id)}" data-saved="${Boolean(userState.saved)}"${busy ? " disabled" : ""}>${userState.saved ? "Saved ✓" : "Save course"}</button>
        <button type="button" class="button ${userState.status === "in_progress" ? "button-primary" : "button-secondary"}" data-action="set-course-progress" data-course-id="${escapeHTML(course.course_id)}" data-status="in_progress"${busy ? " disabled" : ""}>${userState.status === "in_progress" ? "In progress ✓" : "Start learning"}</button>
        <button type="button" class="button ${userState.status === "completed" ? "button-primary" : "button-secondary"}" data-action="set-course-progress" data-course-id="${escapeHTML(course.course_id)}" data-status="completed"${busy ? " disabled" : ""}>${userState.status === "completed" ? "Completed ✓" : "Mark completed"}</button>
        ${href ? `<a class="button button-primary" href="${escapeHTML(href)}" target="_blank" rel="noopener noreferrer">Open on ${escapeHTML(course.provider)} ${icon("arrow")}</a>` : ""}
      </div>
      <div class="career-result-columns course-detail-meta">
        <div>
          <strong>Skills covered</strong>
          <div class="tag-row">${(course.skills_covered || []).map((skill) => `<span class="meta-tag">${escapeHTML(skill)}</span>`).join("")}</div>
        </div>
        <div>
          <strong>Prerequisites</strong>
          <ul class="career-result-list">${(course.prerequisites || []).map((pre) => `<li>${escapeHTML(pre)}</li>`).join("")}</ul>
        </div>
      </div>
      ${(course.related_roadmaps || []).length ? `
        <div class="course-related-roadmaps">
          <strong>Connected learning roadmaps</strong>
          <div class="course-related-grid">
            ${course.related_roadmaps.map((rm) => `
              <button type="button" class="topic-course-card" data-action="open-roadmap-path-from-course" data-path-id="${escapeHTML(rm.path_id)}">
                <span class="topic-course-meta">${escapeHTML(rm.category)} · ${escapeHTML(rm.difficulty)}</span>
                <strong>${escapeHTML(rm.title)}</strong>
                <span class="topic-course-cta">Inspect roadmap ${icon("arrow")}</span>
              </button>
            `).join("")}
          </div>
        </div>
      ` : ""}
    </section>
  `;
}

function coursesScreen() {
  const f = state.coursesFilters;
  const meta = state.coursesMeta;
  const filtered = state.courses.filter((course) => {
    if (f.state === "saved" && !course.user_state?.saved) return false;
    if (f.state === "in_progress" && course.user_state?.status !== "in_progress") return false;
    if (f.state === "completed" && course.user_state?.status !== "completed") return false;
    if (f.q) {
      const q = f.q.toLowerCase();
      const hay = [course.title, course.provider, course.description, course.category, ...(course.skills_covered || [])].join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (f.category !== "all" && course.category !== f.category) return false;
    if (f.difficulty !== "all" && course.difficulty !== f.difficulty) return false;
    if (f.pricing === "free" && !course.is_free) return false;
    if (f.pricing === "paid" && course.is_free) return false;
    if (f.provider !== "all" && course.provider !== f.provider) return false;
    return true;
  });

  const savedCount = state.courses.filter((c) => c.user_state?.saved).length;
  const inProgressCount = state.courses.filter((c) => c.user_state?.status === "in_progress").length;
  const completedCount = state.courses.filter((c) => c.user_state?.status === "completed").length;

  return `
    ${pageHeader("courses", `<button type="button" class="button button-secondary button-small" data-route="roadmap">${icon("route")} Open roadmaps</button>`)}

    ${courseDetailPanelMarkup(state.selectedCourseDetail)}

    <div class="module-tabs" role="tablist" aria-label="Course state filter">
      <button type="button" class="module-tab${f.state === "all" ? " is-active" : ""}" data-action="filter-courses-state" data-state="all">All courses (${state.courses.length})</button>
      <button type="button" class="module-tab${f.state === "saved" ? " is-active" : ""}" data-action="filter-courses-state" data-state="saved">Saved (${savedCount})</button>
      <button type="button" class="module-tab${f.state === "in_progress" ? " is-active" : ""}" data-action="filter-courses-state" data-state="in_progress">In progress (${inProgressCount})</button>
      <button type="button" class="module-tab${f.state === "completed" ? " is-active" : ""}" data-action="filter-courses-state" data-state="completed">Completed (${completedCount})</button>
    </div>

    <section class="panel filter-panel">
      <div class="catalog-filter-bar courses-filter-bar">
        <label class="search-control">${icon("search")}<input type="search" id="courses-search-input" value="${escapeHTML(f.q)}" placeholder="Search verified courses, skills, or providers…"></label>
        <select id="courses-category-filter" aria-label="Filter by category">
          <option value="all">All 11 categories</option>
          ${(meta.categories || []).map((cat) => `<option value="${escapeHTML(cat)}"${f.category === cat ? " selected" : ""}>${escapeHTML(cat)}</option>`).join("")}
        </select>
        <select id="courses-difficulty-filter" aria-label="Filter by difficulty">
          <option value="all">All difficulties</option>
          ${(meta.difficulties || []).map((diff) => `<option value="${escapeHTML(diff)}"${f.difficulty === diff ? " selected" : ""}>${escapeHTML(diff)}</option>`).join("")}
        </select>
        <select id="courses-pricing-filter" aria-label="Filter by pricing">
          <option value="all">Free &amp; paid</option>
          <option value="free"${f.pricing === "free" ? " selected" : ""}>Free only</option>
          <option value="paid"${f.pricing === "paid" ? " selected" : ""}>Paid / Cert</option>
        </select>
        <select id="courses-provider-filter" aria-label="Filter by provider">
          <option value="all">All providers</option>
          ${(meta.providers || []).map((prov) => `<option value="${escapeHTML(prov)}"${f.provider === prov ? " selected" : ""}>${escapeHTML(prov)}</option>`).join("")}
        </select>
        ${(f.q || f.category !== "all" || f.difficulty !== "all" || f.pricing !== "all" || f.provider !== "all" || f.state !== "all")
          ? `<button type="button" class="button button-quiet button-small" data-action="reset-course-filters">Reset</button>`
          : ""}
      </div>
      <p class="helper-text" id="courses-count-label">Showing ${filtered.length} verified courses. External links open directly on the original provider's website.</p>
    </section>

    <div id="courses-results-container">
      ${coursesResultsMarkup(filtered)}
    </div>
  `;
}

function getFilteredCourses() {
  const f = state.coursesFilters;
  return state.courses.filter((course) => {
    if (f.state === "saved" && !course.user_state?.saved) return false;
    if (f.state === "in_progress" && course.user_state?.status !== "in_progress") return false;
    if (f.state === "completed" && course.user_state?.status !== "completed") return false;
    if (f.q) {
      const q = f.q.toLowerCase();
      const hay = [course.title, course.provider, course.description, course.category, ...(course.skills_covered || [])].join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (f.category !== "all" && course.category !== f.category) return false;
    if (f.difficulty !== "all" && course.difficulty !== f.difficulty) return false;
    if (f.pricing === "free" && !course.is_free) return false;
    if (f.pricing === "paid" && course.is_free) return false;
    if (f.provider !== "all" && course.provider !== f.provider) return false;
    return true;
  });
}

function coursesResultsMarkup(filtered) {
  if (state.coursesLoading && !state.courses.length) {
    return renderSkeletonCards(6);
  }
  if (state.coursesError) {
    return `<div class="empty-state"><h3>Courses could not be loaded</h3><p>${escapeHTML(state.coursesError)}</p><button type="button" class="button button-secondary" data-action="retry-courses">Try again</button></div>`;
  }
  if (!filtered.length) {
    return `<div class="empty-state"><h3>No matching courses found</h3><p>Try adjusting your search or filter selections.</p><button type="button" class="button button-secondary" data-action="reset-course-filters">Show all courses</button></div>`;
  }
  const visibleCount = Math.max(12, state.coursesVisibleCount || 12);
  const sliced = filtered.slice(0, visibleCount);
  const remaining = filtered.length - sliced.length;
  return `
    <div class="catalog-card-grid">
      ${sliced.map((course) => {
        const us = course.user_state || {};
        const href = safeResourceUrl(course.url);
        const busy = state.courseActionBusyId === course.course_id;
        return `
          <article class="panel catalog-card course-card">
            <div class="catalog-card-top">
              <span class="meta-tag meta-tag-accent">${escapeHTML(course.category)}</span>
              <div class="inline-actions">
                <span class="meta-tag ${course.is_free ? "meta-tag-free" : ""}">${course.is_free ? "Free" : "Paid"}</span>
                <span class="status-chip">${escapeHTML(course.difficulty)}</span>
              </div>
            </div>
            <h3>${escapeHTML(course.title)}</h3>
            <small class="course-provider-line">${escapeHTML(course.provider)} · ${escapeHTML(course.duration)} · ${escapeHTML(course.format || "course")}</small>
            <p class="catalog-card-overview">${escapeHTML(course.description)}</p>
            <div class="tag-row">${(course.skills_covered || []).slice(0, 4).map((skill) => `<span class="meta-tag">${escapeHTML(skill)}</span>`).join("")}</div>
            <div class="course-card-actions">
              <button type="button" class="button button-secondary button-small" data-action="open-course-detail" data-course-id="${escapeHTML(course.course_id)}">Details</button>
              <button type="button" class="button button-quiet button-small" data-action="toggle-save-course" data-course-id="${escapeHTML(course.course_id)}" data-saved="${Boolean(us.saved)}"${busy ? " disabled" : ""}>${us.saved ? "Saved ✓" : "Save"}</button>
              ${us.status === "completed"
                ? `<span class="status-chip status-chip-complete">Completed ✓</span>`
                : `<button type="button" class="button button-primary button-small" data-action="set-course-progress" data-course-id="${escapeHTML(course.course_id)}" data-status="${us.status === "in_progress" ? "completed" : "in_progress"}"${busy ? " disabled" : ""}>${us.status === "in_progress" ? "Mark completed" : "Start"}</button>`}
              ${href ? `<a class="button button-quiet button-small" href="${escapeHTML(href)}" target="_blank" rel="noopener noreferrer">Provider ↗</a>` : ""}
            </div>
          </article>
        `;
      }).join("")}
    </div>
    ${remaining > 0 ? `
      <div class="list-pagination">
        <span class="list-pagination-summary">Showing ${sliced.length} of ${filtered.length} courses</span>
        <button type="button" class="button button-secondary button-small" data-action="load-more-courses">Load more courses (${remaining} left)</button>
      </div>
    ` : ""}
  `;
}

function progressScreen() {
  const selectedRoadmap = state.roadmaps.find(
    (roadmap) => roadmap.roadmap_id === state.selectedRoadmapId
  );
  return `
    ${pageHeader("progress", `<button type="button" class="button button-primary" data-route="roadmap">${icon("route")} Open roadmaps</button>`)}
    <section class="panel progress-intro"><div class="panel-heading"><div><h2>Learning progress</h2><p>Mark tasks, projects, assessments, milestones, and certifications as you complete them.</p></div></div></section>
    <div class="roadmap-workspace progress-workspace">
      <aside class="panel roadmap-history-panel"><div class="panel-heading"><div><h2>Your plans</h2><p>Choose a roadmap to track</p></div></div>${roadmapHistoryMarkup()}</aside>
      <div class="roadmap-detail-column">${roadmapDetailsMarkup(selectedRoadmap)}</div>
    </div>
  `;
}


function safeHttpsUrl(value) {
  if (typeof value !== "string") return "";
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" ? parsed.href : "";
  } catch {
    return "";
  }
}

function userAvatarMarkup(className = "avatar", fallbackText = "?") {
  const photoUrl = safeHttpsUrl(state.user?.photoURL || "");
  if (photoUrl) {
    return `<span class="${className} avatar-has-photo"><img src="${escapeHTML(photoUrl)}" alt="" referrerpolicy="no-referrer"></span>`;
  }
  return `<span class="${className}">${escapeHTML(fallbackText)}</span>`;
}

function googleGIconMarkup() {
  return `<svg class="google-g-svg" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`;
}

function authScreen(route) {
  const register = route === "register";
  const action = register ? "Create account" : "Sign in";
  const supabaseReady = isSupabaseConfigured();
  return `
    <div class="auth-wrap">
      ${pageHeader(route)}
      <section class="panel auth-panel">
        <div class="auth-mark auth-mark-logo"><img src="${BRAND_LOGO_URL}" decoding="async" alt="${BRAND_LOGO_ALT}"></div>
        <h2>${state.passwordRecoveryMode ? "Set a new password" : (register ? "Your next chapter starts here." : "Good to see you again.")}</h2>
        <p class="auth-subtitle">${state.passwordRecoveryMode ? "Enter a new password for your CareerGo account." : (register ? "Create an account to begin your career journey." : "Sign in to continue to CareerGo.")}</p>
        ${!supabaseReady && !state.authError ? notice({ title: "Supabase setup needed", body: "Authentication is secure only when Supabase is configured. Set SUPABASE_URL and SUPABASE_ANON_KEY in your server environment.", action: "This form never stores credentials in the browser or a demo account." }) : ""}
        ${state.authError ? `<div class="service-notice" role="alert"><span class="notice-symbol">${icon("lock")}</span><div><strong>Could not verify your account</strong><p>${escapeHTML(state.authError)}</p><button class="text-button" type="button" data-action="retry-auth">Retry verification</button></div></div>` : ""}
        ${state.passwordRecoveryMode
          ? `<form class="feature-form auth-form" id="password-recovery-form">
               <label for="recovery-password">New password</label>
               <input id="recovery-password" name="password" type="password" autocomplete="new-password" minlength="8" placeholder="At least 8 characters" required>
               <label for="recovery-confirm">Confirm new password</label>
               <input id="recovery-confirm" name="confirm" type="password" autocomplete="new-password" minlength="8" placeholder="Enter your new password again" required>
               <button class="button button-primary button-full" type="submit">Update password ${icon("arrow")}</button>
               <p class="form-feedback" role="status" data-feedback></p>
             </form>`
          : `<div class="auth-quick-actions">
               <button type="button" class="button button-google button-full" data-action="google-signin"${!supabaseReady ? " disabled" : ""}>${googleGIconMarkup()}<span>Continue with Google</span></button>
             </div>
             <div class="auth-divider">or use email</div>
             <form class="feature-form auth-form" id="auth-form">
               ${register ? `<label for="auth-name">Full name</label><input id="auth-name" name="name" type="text" autocomplete="name" minlength="2" maxlength="80" placeholder="Your name" required>` : ""}
               <label for="auth-email">Email address</label>
               <input id="auth-email" name="email" type="email" autocomplete="email" placeholder="you@college.edu" required>
               <label for="auth-password">Password</label>
               <input id="auth-password" name="password" type="password" autocomplete="${register ? "new-password" : "current-password"}" minlength="${register ? "8" : "1"}" placeholder="${register ? "At least 8 characters" : "Your password"}" required>
               ${register ? `<label for="auth-confirm">Confirm password</label><input id="auth-confirm" name="confirm" type="password" autocomplete="new-password" minlength="8" placeholder="Enter your password again" required>` : `<button class="inline-link forgot-link" type="button" data-action="reset-password">Forgot password?</button>`}
               <button class="button button-primary button-full" type="submit"${!supabaseReady ? " disabled" : ""}>${action} ${icon("arrow")}</button>
               <p class="form-feedback" role="status" data-feedback></p>
             </form>`}
        <p class="auth-switch">${register ? "Already have an account?" : "New to CareerGo?"} <button type="button" class="inline-link" data-route="${register ? "login" : "register"}">${register ? "Sign in" : "Create an account"}</button></p>
        <button type="button" class="text-button auth-back" data-route="dashboard">Back to home</button>
        <p class="auth-legal"><a href="/privacy">Privacy Policy</a> &middot; <a href="/terms">Terms of Service</a></p>
      </section>
    </div>
  `;
}

function onboardingScreen() {
  const resolvedName = state.profile?.fullName || state.user?.displayName || "";
  return `
    ${pageHeader("onboarding")}
    ${!state.user ? notice({ title: "Sign in to save your profile", body: "Profile information is saved to your authenticated CareerGo Account. Sign in or create an account to continue.", action: "Your form data is not stored locally." }) : ""}
    <section class="panel form-panel">
      <div class="panel-heading"><div><h2>Tell us about your studies</h2><p>Fields marked required are needed to save your profile</p></div><span class="feature-index">01</span></div>
      <form class="feature-form profile-form" data-profile-form>
        <div class="form-grid">
          <div><label for="profile-name">Full name</label><input id="profile-name" name="fullName" type="text" value="${escapeHTML(resolvedName)}" minlength="2" maxlength="80" autocomplete="name" required></div>
          <div><label for="profile-college">College / university</label><input id="profile-college" name="college" type="text" value="${escapeHTML(state.profile?.college || "")}" maxlength="150" placeholder="Your institution" required></div>
          <div><label for="profile-degree">Degree / program</label><input id="profile-degree" name="degree" type="text" value="${escapeHTML(state.profile?.degree || "")}" maxlength="100" placeholder="e.g. B.Tech Computer Science" required></div>
          <div><label for="profile-department">Department</label><input id="profile-department" name="department" type="text" value="${escapeHTML(state.profile?.department || "")}" minlength="2" maxlength="120" placeholder="e.g. Computer Science" required></div>
          <div><label for="profile-graduation-year">Graduation year</label><input id="profile-graduation-year" name="graduationYear" type="number" min="1970" max="${new Date().getFullYear() + 10}" value="${escapeHTML(state.profile?.graduationYear || "")}" required></div>
          <div><label for="profile-year">Current study year</label><select id="profile-year" name="studyYear" required><option value="">Select your year</option><option value="1"${state.profile?.studyYear === "1" ? " selected" : ""}>First year</option><option value="2"${state.profile?.studyYear === "2" ? " selected" : ""}>Second year</option><option value="3"${state.profile?.studyYear === "3" ? " selected" : ""}>Third year</option><option value="4"${state.profile?.studyYear === "4" ? " selected" : ""}>Fourth year</option><option value="5"${state.profile?.studyYear === "5" ? " selected" : ""}>Postgraduate</option></select></div>
          <div class="field-span"><label for="profile-interests">Career interests <span class="field-hint">Optional</span></label><input id="profile-interests" name="interests" type="text" value="${escapeHTML(state.profile?.interests || "")}" maxlength="250" placeholder="e.g. Software engineering, product design"></div>
        </div>
        <div class="form-actions"><span class="helper-text">Your profile is stored in the private student_profiles table protected by Row Level Security.</span><button class="button button-primary" type="submit">Save profile ${icon("arrow")}</button></div>
        <p class="form-feedback" role="status" data-feedback></p>
      </form>
    </section>
  `;
}

function profileSectionFeedbackMarkup(sectionKey) {
  const fb = state.profileSectionFeedback?.[sectionKey];
  if (!fb || !fb.message) return "";
  return `<p class="form-feedback${fb.isError ? " feedback-error" : ""}" role="status">${escapeHTML(fb.message)}</p>`;
}

function profileSkillsSectionMarkup() {
  const summary = state.userSkillsSummary || { total: 0, technical: 0, soft: 0, primary: 0 };
  const filters = state.skillFilters || { q: "", category: "all", primaryOnly: false };
  const q = String(filters.q || "").trim().toLowerCase();
  const filteredSkills = state.userSkills.filter((skill) => {
    if (filters.category !== "all" && skill.category !== filters.category) return false;
    if (filters.primaryOnly && !skill.is_primary) return false;
    if (q) {
      const hay = `${skill.skill_name} ${skill.category} ${skill.proficiency_level}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const editingSkill = state.editingSkillId
    ? state.userSkills.find((s) => s.id === state.editingSkillId)
    : null;

  const formOpen = state.skillFormOpen || Boolean(editingSkill);

  const skillsGridMarkup = renderFilteredSkillsGridMarkup();

  return `
    <div class="profile-section-stack">
      <div class="stats-grid skills-summary-grid">
        <article class="stat-card">
          <span class="stat-label">Total skills</span>
          <strong>${summary.total}</strong>
          <span class="stat-caption">Saved to your profile</span>
        </article>
        <article class="stat-card">
          <span class="stat-label">Technical skills</span>
          <strong>${summary.technical}</strong>
          <span class="stat-caption">Languages, stacks, cloud &amp; tools</span>
        </article>
        <article class="stat-card">
          <span class="stat-label">Soft skills</span>
          <strong>${summary.soft}</strong>
          <span class="stat-caption">Communication &amp; collaboration</span>
        </article>
        <article class="stat-card">
          <span class="stat-label">Primary skills</span>
          <strong>${summary.primary}</strong>
          <span class="stat-caption">Prioritized in AI mock interviews</span>
        </article>
      </div>

      <section class="panel">
        <div class="panel-heading">
          <div>
            <h2>My Skills</h2>
            <p>Organize your technical and soft skills permanently in your profile</p>
          </div>
          ${!formOpen ? `<button type="button" class="button button-primary button-small" data-action="open-add-skill">${icon("plus")} Add skill</button>` : ""}
        </div>

        ${formOpen ? `
          <form class="feature-form skill-editor-form" data-user-skill-form${editingSkill ? ` data-skill-id="${escapeHTML(editingSkill.id)}"` : ""}>
            <div class="panel-heading">
              <div>
                <h3>${editingSkill ? `Edit skill: ${escapeHTML(editingSkill.skill_name)}` : "Add a new skill"}</h3>
                <p>Skills are saved privately to your account and synced with mock interviews.</p>
              </div>
            </div>
            <div class="form-grid">
              <div>
                <label for="skill-name-input">Skill name</label>
                <input id="skill-name-input" name="skill_name" type="text" maxlength="80" placeholder="e.g., TypeScript, PostgreSQL, Docker" value="${escapeHTML(editingSkill?.skill_name || "")}" required>
              </div>
              <div>
                <label for="skill-category-input">Category</label>
                <select id="skill-category-input" name="category" required>
                  ${skillCategories.map((cat) => `<option value="${escapeHTML(cat)}"${(editingSkill?.category || "Programming Languages") === cat ? " selected" : ""}>${escapeHTML(cat)}</option>`).join("")}
                </select>
              </div>
              <div>
                <label for="skill-proficiency-input">Proficiency level</label>
                <select id="skill-proficiency-input" name="proficiency_level" required>
                  ${skillProficiencyLevels.map((lvl) => `<option value="${escapeHTML(lvl)}"${(editingSkill?.proficiency_level || "Intermediate") === lvl ? " selected" : ""}>${escapeHTML(lvl)}</option>`).join("")}
                </select>
              </div>
              <div>
                <label for="skill-experience-input">Years of experience <span class="field-hint">Optional</span></label>
                <input id="skill-experience-input" name="experience_years" type="number" min="0" max="50" step="0.5" placeholder="e.g., 1.5" value="${editingSkill?.experience_years !== null && editingSkill?.experience_years !== undefined ? escapeHTML(String(editingSkill.experience_years)) : ""}">
              </div>
            </div>
            <label class="checkbox-toggle-row">
              <input type="checkbox" name="is_primary"${editingSkill?.is_primary ? " checked" : ""}>
              <span><strong>Mark as a primary skill</strong><small>Highlights this skill on your profile and prioritizes it during mock interviews.</small></span>
            </label>
            ${state.skillFormError ? `<p class="form-feedback feedback-error" role="alert">${escapeHTML(state.skillFormError)}</p>` : ""}
            <div class="form-actions">
              <button type="button" class="button button-quiet" data-action="cancel-skill-form"${state.skillSubmitting ? " disabled" : ""}>Cancel</button>
              <button type="submit" class="button button-primary"${state.skillSubmitting ? " disabled" : ""}>${state.skillSubmitting ? "Saving…" : (editingSkill ? "Save changes" : "Add skill")}</button>
            </div>
          </form>
        ` : ""}

        <div class="skills-toolbar">
          <input id="skills-search-input" type="search" placeholder="Search skills…" value="${escapeHTML(filters.q || "")}" aria-label="Search skills">
          <select id="skills-category-filter" aria-label="Filter skills by category">
            <option value="all"${filters.category === "all" ? " selected" : ""}>All categories</option>
            ${skillCategories.map((cat) => `<option value="${escapeHTML(cat)}"${filters.category === cat ? " selected" : ""}>${escapeHTML(cat)}</option>`).join("")}
          </select>
          <label class="skills-primary-filter">
            <input type="checkbox" id="skills-primary-filter"${filters.primaryOnly ? " checked" : ""}>
            <span>Primary only</span>
          </label>
        </div>

        <div id="skills-results-container" aria-live="polite">${skillsGridMarkup}</div>
      </section>
    </div>
  `;
}

function renderFilteredSkillsGridMarkup() {
  const filters = state.skillFilters || { q: "", category: "all", primaryOnly: false };
  const q = String(filters.q || "").trim().toLowerCase();
  const filteredSkills = state.userSkills.filter((skill) => {
    if (filters.category !== "all" && skill.category !== filters.category) return false;
    if (filters.primaryOnly && !skill.is_primary) return false;
    if (q) {
      const hay = `${skill.skill_name} ${skill.category} ${skill.proficiency_level}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (state.userSkillsLoading && !state.userSkills.length) {
    return renderSkeletonCards(3);
  }
  if (state.userSkillsError) {
    return `<div class="empty-state"><p class="form-feedback feedback-error" role="alert">${escapeHTML(state.userSkillsError)}</p><button type="button" class="button button-secondary" data-action="retry-user-skills">Try again</button></div>`;
  }
  if (!state.userSkills.length) {
    return `<div class="empty-state"><span class="empty-icon">${icon("spark")}</span><h3>No skills added yet</h3><p>Add your programming languages, frameworks, cloud platforms, tools, and soft skills so CareerGo can personalize your roadmaps and mock interviews.</p><button type="button" class="button button-primary" data-action="open-add-skill">${icon("plus")} Add your first skill</button></div>`;
  }
  if (!filteredSkills.length) {
    return `<div class="empty-state"><h3>No skills match these filters</h3><p>Try clearing your search query or switching categories.</p><button type="button" class="button button-secondary" data-action="reset-skill-filters">Clear filters</button></div>`;
  }
  const visibleCount = Math.max(12, state.skillsVisibleCount || 12);
  const sliced = filteredSkills.slice(0, visibleCount);
  const remaining = filteredSkills.length - sliced.length;
  return `
    <div class="skills-card-grid">
      ${sliced.map((skill) => {
        const profSlug = String(skill.proficiency_level || "Intermediate").toLowerCase();
        return `
          <article class="user-skill-card${skill.is_primary ? " is-primary" : ""}">
            <div class="user-skill-card-top">
              <div>
                <h3>${escapeHTML(skill.skill_name)}</h3>
                <span class="user-skill-category">${escapeHTML(skill.category)}</span>
              </div>
              ${skill.is_primary ? `<span class="skill-primary-badge">Primary</span>` : ""}
            </div>
            <div class="user-skill-card-meta">
              <span class="proficiency-chip proficiency-${escapeHTML(profSlug)}">${escapeHTML(skill.proficiency_level)}</span>
              ${skill.experience_years !== null && skill.experience_years !== undefined
                ? `<span class="skill-exp-tag">${escapeHTML(String(skill.experience_years))} ${Number(skill.experience_years) === 1 ? "yr" : "yrs"} exp</span>`
                : `<span class="skill-exp-tag is-muted">Experience not set</span>`}
            </div>
            <div class="user-skill-card-actions">
              <button type="button" class="button button-quiet button-small" data-action="edit-user-skill" data-skill-id="${escapeHTML(skill.id)}">Edit</button>
              <button type="button" class="button button-quiet button-small button-danger-text" data-action="delete-user-skill" data-skill-id="${escapeHTML(skill.id)}">Delete</button>
            </div>
          </article>
        `;
      }).join("")}
    </div>
    ${remaining > 0 ? `
      <div class="list-pagination">
        <span class="list-pagination-summary">Showing ${sliced.length} of ${filteredSkills.length} skills</span>
        <button type="button" class="button button-quiet button-small" data-action="load-more-skills">Show more (${remaining} left)</button>
      </div>
    ` : ""}
  `;
}

function profileResumeSectionMarkup() {
  const hasResume = state.resumes.length > 0;
  const docCount = state.resumes.length;
  return `
    <div class="profile-section-stack">
      <section class="panel form-panel">
        <div class="panel-heading">
          <div>
            <h2>My Resume</h2>
            <p>Upload, manage, and analyze your private resumes. Uploaded resumes are automatically available for Resume-Based AI Mock Interviews.</p>
          </div>
          ${hasResume ? `<button type="button" class="button button-primary button-small" data-action="start-resume-mock-interview">${icon("mic")} Start Resume Mock Interview</button>` : ""}
        </div>
        ${resumeCareerSelectors()}
        ${resumeUploadFormMarkup()}
      </section>

      <section class="panel my-documents-section" id="my-documents-section" aria-labelledby="my-documents-heading">
        <div class="panel-heading">
          <div>
            <h2 id="my-documents-heading">My Documents${docCount ? ` <span class="doc-count-badge">${docCount}</span>` : ""}</h2>
            <p>Preview, download, analyze, or manage your uploaded PDF, DOCX, and TXT documents directly inside CareerGo.</p>
          </div>
          <button type="button" class="button button-quiet button-small" data-action="retry-resumes"${state.resumesLoading ? " disabled" : ""}>Refresh</button>
        </div>
        <div class="resume-list" id="resume-list" aria-live="polite">${resumeListMarkup()}</div>
        <div id="resume-analysis-results" aria-live="polite">${resumeAnalysisMarkup(state.resumeAnalysis)}</div>
      </section>

      ${state.user ? privateFilesVaultMarkup() : ""}
    </div>
  `;
}

function profileScreen() {
  const displayName = state.profile?.fullName || state.user?.displayName || "Account holder";
  const displayEmail = state.user?.email || "";
  const initial = (displayName || displayEmail || "?").slice(0, 1).toUpperCase();
  const p = state.profile || {};
  const activeSection = state.profileSection || "personal";

  const canSubmitDelete = state.deleteAccountConfirmText.trim() === "DELETE" && !state.deleteAccountSubmitting;
  const deleteAccountPanel = state.user
    ? `
      <section class="panel danger-panel" aria-labelledby="delete-account-heading">
        <div class="panel-heading">
          <div>
            <h2 id="delete-account-heading">Delete account</h2>
            <p>Permanently remove your CareerGo Account and all associated data</p>
          </div>
        </div>
        <p class="danger-description">Deleting your CareerGo Account permanently erases your profile, saved skills, roadmaps, saved courses, mock interviews, job analyses, and uploaded private files. This action cannot be undone.</p>
        ${!state.deleteAccountOpen
          ? `<div class="profile-actions">
               <button type="button" class="button button-secondary button-danger-text" data-action="open-delete-account">Delete CareerGo Account</button>
             </div>`
          : `<form class="danger-confirm-box" id="delete-account-form">
               <label for="delete-account-confirm">Type <strong>DELETE</strong> to permanently delete your CareerGo Account (${escapeHTML(displayEmail || displayName)})</label>
               <input id="delete-account-confirm" name="confirmation" type="text" autocomplete="off" spellcheck="false" placeholder="Type DELETE to confirm" value="${escapeHTML(state.deleteAccountConfirmText)}"${state.deleteAccountSubmitting ? " disabled" : ""} required>
               ${state.deleteAccountError ? `<p class="form-feedback feedback-error" role="alert">${escapeHTML(state.deleteAccountError)}</p>` : ""}
               <div class="danger-confirm-actions">
                 <button type="submit" id="delete-account-submit" class="button button-danger"${canSubmitDelete ? "" : " disabled"}>${state.deleteAccountSubmitting ? "Deleting account…" : "Permanently delete account"}</button>
                 <button type="button" class="button button-quiet" data-action="cancel-delete-account"${state.deleteAccountSubmitting ? " disabled" : ""}>Cancel</button>
               </div>
             </form>`}
      </section>
    `
    : "";

  if (!state.user || !state.accountVerified) {
    const accountDetails = state.user
      ? `<div class="account-row">${userAvatarMarkup("avatar avatar-large", initial)}<span><strong>Account verification required</strong><small>${escapeHTML(displayEmail)}</small></span><span class="status-chip status-chip-muted">Pending</span></div><div class="profile-actions"><button type="button" class="button button-primary" data-action="retry-auth">Retry verification</button><button type="button" class="button button-quiet" data-action="sign-out">Sign out</button></div>`
      : `<div class="account-row"><span class="avatar avatar-large">?</span><span><strong>Not signed in</strong><small>Sign in to access your profile and account settings.</small></span><span class="status-chip status-chip-muted">Guest</span></div>
         <div class="profile-actions"><button type="button" class="button button-primary" data-route="login">Sign in</button><button type="button" class="button button-secondary" data-route="register">Create account</button></div>`;
    return `
      ${pageHeader("profile")}
      <div class="section-grid profile-grid">
        <section class="panel"><div class="panel-heading"><div><h2>Your account</h2><p>CareerGo Account status</p></div></div>${accountDetails}</section>
        <section class="panel"><div class="panel-heading"><div><h2>Preferences</h2><p>Account settings</p></div></div>
          <div class="setting-row"><span class="setting-icon">${icon("bell")}</span><span><strong>Notifications</strong><small>Notification preferences are not connected</small></span><span class="label-pill">Unavailable</span></div>
        </section>
      </div>
      ${deleteAccountPanel}
      ${!state.user ? notice({ title: "Your profile is private", body: "Profile details are saved to your authenticated CareerGo Account, not to this browser.", action: "No personal profile information is read or written while signed out." }) : ""}
    `;
  }

  const profileTabs = [
    ["personal", "Personal Information", "user"],
    ["education", "Education Details", "book"],
    ["professional", "Professional Information", "brief"],
    ["skills", `My Skills (${state.userSkills.length})`, "spark"],
    ["resume", `My Resume (${state.resumes.length})`, "file"],
    ["preferences", "Career Preferences", "route"]
  ];

  const profileReadyBanner = !state.profile
    ? notice({
        title: "Complete your profile",
        body: "Add your education details to unlock full profile saving, personalized roadmaps, and resume-based mock interviews.",
        action: "You can save your core details in Education Details or via quick onboarding."
      })
    : "";

  let activeSectionMarkup = "";

  if (activeSection === "personal") {
    const saving = state.profileSavingSection === "personal";
    activeSectionMarkup = `
      <section class="panel">
        <div class="panel-heading">
          <div>
            <h2>Personal Information</h2>
            <p>Your account identity, contact details, and short bio</p>
          </div>
          <button type="button" class="button button-quiet button-small" data-action="sign-out">Sign out</button>
        </div>
        <div class="account-row profile-hero-row">
          ${userAvatarMarkup("avatar avatar-large", initial)}
          <span>
            <strong>${escapeHTML(displayName)}</strong>
            <small>${escapeHTML(displayEmail)}${p.location ? ` · ${escapeHTML(p.location)}` : ""}</small>
          </span>
          <span class="status-chip">Active account</span>
        </div>
        <form class="feature-form" data-profile-section-form="personal">
          <div class="form-grid">
            <div>
              <label for="prof-full-name">Full name</label>
              <input id="prof-full-name" name="fullName" type="text" minlength="2" maxlength="80" value="${escapeHTML(p.fullName || state.user?.displayName || "")}" required>
            </div>
            <div>
              <label for="prof-email">Email address</label>
              <input id="prof-email" type="email" value="${escapeHTML(displayEmail)}" disabled>
            </div>
            <div>
              <label for="prof-phone">Phone number <span class="field-hint">Optional</span></label>
              <input id="prof-phone" name="phone" type="tel" maxlength="32" placeholder="e.g., +91 98765 43210" value="${escapeHTML(p.phone || "")}">
            </div>
            <div>
              <label for="prof-location">Location <span class="field-hint">Optional</span></label>
              <input id="prof-location" name="location" type="text" maxlength="120" placeholder="City, Country" value="${escapeHTML(p.location || "")}">
            </div>
            <div class="field-span">
              <label for="prof-bio">Short bio <span class="field-hint">Optional</span></label>
              <textarea id="prof-bio" name="bio" rows="3" maxlength="600" placeholder="Introduce your background, strengths, and what you enjoy building…">${escapeHTML(p.bio || "")}</textarea>
            </div>
          </div>
          <div class="form-actions">
            <span class="helper-text">Saved privately to your Supabase account.</span>
            <button type="submit" class="button button-primary"${saving ? " disabled" : ""}>${saving ? "Saving…" : "Save personal info"}</button>
          </div>
          ${profileSectionFeedbackMarkup("personal")}
        </form>
      </section>
    `;
  } else if (activeSection === "education") {
    const saving = state.profileSavingSection === "education";
    activeSectionMarkup = `
      <section class="panel">
        <div class="panel-heading">
          <div>
            <h2>Education Details</h2>
            <p>Your institution, degree program, department, and graduation timeline</p>
          </div>
        </div>
        <form class="feature-form" data-profile-section-form="education">
          <div class="form-grid">
            <div>
              <label for="edu-college">College / university</label>
              <input id="edu-college" name="college" type="text" maxlength="150" placeholder="Your institution" value="${escapeHTML(p.college || "")}" required>
            </div>
            <div>
              <label for="edu-degree">Degree / program</label>
              <input id="edu-degree" name="degree" type="text" maxlength="100" placeholder="e.g., B.Tech Computer Science" value="${escapeHTML(p.degree || "")}" required>
            </div>
            <div>
              <label for="edu-department">Department</label>
              <input id="edu-department" name="department" type="text" minlength="2" maxlength="120" placeholder="e.g., Computer Science" value="${escapeHTML(p.department || "")}" required>
            </div>
            <div>
              <label for="edu-study-year">Current study year</label>
              <select id="edu-study-year" name="studyYear" required>
                <option value="">Select your year</option>
                <option value="1"${p.studyYear === "1" ? " selected" : ""}>First year</option>
                <option value="2"${p.studyYear === "2" ? " selected" : ""}>Second year</option>
                <option value="3"${p.studyYear === "3" ? " selected" : ""}>Third year</option>
                <option value="4"${p.studyYear === "4" ? " selected" : ""}>Fourth year</option>
                <option value="5"${p.studyYear === "5" ? " selected" : ""}>Postgraduate</option>
              </select>
            </div>
            <div>
              <label for="edu-grad-year">Graduation year</label>
              <input id="edu-grad-year" name="graduationYear" type="number" min="1970" max="${new Date().getFullYear() + 10}" value="${escapeHTML(p.graduationYear || "")}" required>
            </div>
          </div>
          <div class="form-actions">
            <span class="helper-text">Used to tailor career recommendations, roadmaps, and mock interview questions.</span>
            <button type="submit" class="button button-primary"${saving ? " disabled" : ""}>${saving ? "Saving…" : "Save education details"}</button>
          </div>
          ${profileSectionFeedbackMarkup("education")}
        </form>
      </section>
    `;
  } else if (activeSection === "professional") {
    const saving = state.profileSavingSection === "professional";
    activeSectionMarkup = `
      <section class="panel">
        <div class="panel-heading">
          <div>
            <h2>Professional Information</h2>
            <p>Highlight your headline, internships, projects, experience summary, and portfolio links</p>
          </div>
        </div>
        <form class="feature-form" data-profile-section-form="professional">
          <div class="form-grid">
            <div>
              <label for="pro-headline">Professional headline <span class="field-hint">Optional</span></label>
              <input id="pro-headline" name="headline" type="text" maxlength="140" placeholder="e.g., Final-Year CS Student | Full-Stack & Cloud" value="${escapeHTML(p.headline || "")}">
            </div>
            <div>
              <label for="pro-role">Current role / status <span class="field-hint">Optional</span></label>
              <input id="pro-role" name="currentRole" type="text" maxlength="120" placeholder="e.g., Software Engineering Intern" value="${escapeHTML(p.currentRole || "")}">
            </div>
            <div>
              <label for="pro-exp-years">Years of experience <span class="field-hint">Optional</span></label>
              <input id="pro-exp-years" name="experienceYears" type="number" min="0" max="50" step="0.5" placeholder="e.g., 1" value="${p.experienceYears !== null && p.experienceYears !== undefined ? escapeHTML(String(p.experienceYears)) : ""}">
            </div>
            <div>
              <label for="pro-portfolio">Portfolio URL <span class="field-hint">Optional</span></label>
              <input id="pro-portfolio" name="portfolioUrl" type="url" maxlength="300" placeholder="https://yourportfolio.dev" value="${escapeHTML(p.portfolioUrl || "")}">
            </div>
            <div>
              <label for="pro-linkedin">LinkedIn URL <span class="field-hint">Optional</span></label>
              <input id="pro-linkedin" name="linkedinUrl" type="url" maxlength="300" placeholder="https://linkedin.com/in/username" value="${escapeHTML(p.linkedinUrl || "")}">
            </div>
            <div>
              <label for="pro-github">GitHub URL <span class="field-hint">Optional</span></label>
              <input id="pro-github" name="githubUrl" type="url" maxlength="300" placeholder="https://github.com/username" value="${escapeHTML(p.githubUrl || "")}">
            </div>
            <div class="field-span">
              <label for="pro-summary">Experience &amp; key projects summary <span class="field-hint">Optional</span></label>
              <textarea id="pro-summary" name="experienceSummary" rows="4" maxlength="2000" placeholder="Summarize internships, freelance work, or key projects you have built…">${escapeHTML(p.experienceSummary || "")}</textarea>
            </div>
          </div>
          <div class="form-actions">
            <span class="helper-text">Links must use https:// or http://.</span>
            <button type="submit" class="button button-primary"${saving ? " disabled" : ""}>${saving ? "Saving…" : "Save professional info"}</button>
          </div>
          ${profileSectionFeedbackMarkup("professional")}
        </form>
      </section>
    `;
  } else if (activeSection === "skills") {
    activeSectionMarkup = profileSkillsSectionMarkup();
  } else if (activeSection === "resume") {
    activeSectionMarkup = profileResumeSectionMarkup();
  } else if (activeSection === "preferences") {
    const saving = state.profileSavingSection === "preferences";
    const selectedTargetRoles = Array.isArray(p.targetRoles) ? p.targetRoles : [];
    activeSectionMarkup = `
      <section class="panel">
        <div class="panel-heading">
          <div>
            <h2>Career Preferences</h2>
            <p>Choose your target career domains, work style, and career goals</p>
          </div>
        </div>
        <form class="feature-form" data-profile-section-form="preferences">
          <fieldset class="career-role-fieldset">
            <legend>Target career domains <span class="field-hint">Choose up to 10</span></legend>
            <div class="career-role-checkboxes">
              ${careerDomains.map((domain) => `
                <label class="career-role-checkbox">
                  <input type="checkbox" name="targetRoles" value="${escapeHTML(domain)}"${selectedTargetRoles.includes(domain) ? " checked" : ""}>
                  <span>${escapeHTML(domain)}</span>
                </label>
              `).join("")}
            </div>
          </fieldset>
          <div class="form-grid">
            <div>
              <label for="pref-work-mode">Preferred work mode <span class="field-hint">Optional</span></label>
              <select id="pref-work-mode" name="preferredWorkMode">
                <option value="">No preference</option>
                ${["Remote", "Hybrid", "On-site", "Flexible"].map((mode) => `<option value="${mode}"${p.preferredWorkMode === mode ? " selected" : ""}>${mode}</option>`).join("")}
              </select>
            </div>
            <div>
              <label for="pref-interests">Career interests <span class="field-hint">Optional</span></label>
              <input id="pref-interests" name="interests" type="text" maxlength="400" placeholder="e.g., Backend systems, distributed databases, AI tooling" value="${escapeHTML(p.interests || "")}">
            </div>
            <div class="field-span">
              <label for="pref-goal">Primary career goal <span class="field-hint">Optional</span></label>
              <textarea id="pref-goal" name="careerGoal" rows="3" maxlength="500" placeholder="e.g., Land a full-stack or backend software engineering role after graduation…">${escapeHTML(p.careerGoal || "")}</textarea>
            </div>
          </div>
          <div class="form-actions">
            <span class="helper-text">Used to personalize your HR and mixed mock interview questions.</span>
            <button type="submit" class="button button-primary"${saving ? " disabled" : ""}>${saving ? "Saving…" : "Save career preferences"}</button>
          </div>
          ${profileSectionFeedbackMarkup("preferences")}
        </form>
      </section>
    `;
  }

  return `
    ${pageHeader("profile")}
    ${profileReadyBanner}
    <nav class="profile-section-tabs" role="tablist" aria-label="Profile sections">
      ${profileTabs.map(([key, label, glyph]) => `
        <button type="button" role="tab" aria-selected="${activeSection === key}" class="profile-tab-btn${activeSection === key ? " is-active" : ""}" data-action="switch-profile-section" data-profile-section="${escapeHTML(key)}">
          ${icon(glyph)}<span>${escapeHTML(label)}</span>
        </button>
      `).join("")}
    </nav>
    <div class="profile-workspace-body">
      ${activeSectionMarkup}
    </div>
    ${deleteAccountPanel}
  `;
}

function renderScreen() {
  if (state.route === "dashboard" && (!state.user || !state.accountVerified)) {
    return publicHomeScreen();
  }
  if (!state.authReady && !isPublicRoute(state.route)) {
    return `
      <div class="auth-checking-shell">
        <div class="auth-mark auth-mark-logo"><img src="${BRAND_LOGO_URL}" decoding="async" alt="${BRAND_LOGO_ALT}"></div>
        ${renderSkeletonList(3)}
      </div>
    `;
  }
  if (state.user && !state.accountVerified && !isPublicRoute(state.route)) {
    return `<div class="auth-wrap"><section class="panel auth-panel"><div class="auth-mark auth-mark-logo"><img src="${BRAND_LOGO_URL}" decoding="async" alt="${BRAND_LOGO_ALT}"></div><h2>Account verification required</h2><p class="auth-subtitle">${escapeHTML(state.authError || "Your account could not be verified yet. Please retry or sign in again.")}</p><div class="auth-panel-actions"><button class="button button-primary button-full" data-action="retry-auth">Retry verification</button><button class="button button-secondary button-full" data-action="sign-out">Sign out</button></div></section></div>`;
  }
  if (state.route === "dashboard") return homeScreen(state.route);
  if (state.route === "career-advisor") return advisorScreen();
  if (state.route === "interviews") return interviewScreen();
  if (state.route === "resume") {
    state.profileSection = "resume";
    return profileScreen();
  }
  if (state.route === "assessment" || state.route === "job-matching") return analysisTool(state.route);
  if (state.route === "skills") return skillGapScreen();
  if (state.route === "roadmap") return roadmapScreen();
  if (state.route === "courses") return coursesScreen();
  if (state.route === "progress") return progressScreen();
  if (state.route === "projects") return genericFeatureScreen(state.route);
  if (state.route === "profile") return profileScreen();
  if (state.route === "onboarding") return onboardingScreen();
  if (state.route === "login" || state.route === "register") return authScreen(state.route);
  return genericFeatureScreen(state.route);
}

function render() {
  const resolvedRoute = authorizedRoute(state.route);
  if (resolvedRoute !== state.route) {
    state.route = resolvedRoute;
    history.replaceState({ route: resolvedRoute, profileSection: state.profileSection }, "", routeHashForState(resolvedRoute));
  }
  const routeChanged = lastRenderedRoute !== state.route;
  lastRenderedRoute = state.route;

  // Trigger only route-specific data loads BEFORE painting so skeletons render cleanly in a single pass
  if (state.user && state.accountVerified) {
    const uid = state.user.uid;
    const isProfileResumeSection = state.route === "profile" && state.profileSection === "resume";
    const isProfileSkillsSection = state.route === "profile" && state.profileSection === "skills";

    if ((isProfileResumeSection || ["resume", "interviews", "job-matching"].includes(state.route)) && !state.resumesLoading && state.resumesLoadedFor !== uid) {
      void loadResumeRecords(state.user);
    }
    if ((isProfileResumeSection || state.route === "resume") && !state.privateFilesLoading && state.privateFilesLoadedFor !== uid) {
      void loadPrivateFiles(state.user);
    }
    if ((isProfileSkillsSection || ["interviews", "skills"].includes(state.route)) && !state.userSkillsLoading && state.userSkillsLoadedFor !== uid) {
      void loadUserSkills(state.user);
    }
    if (state.route === "job-matching" && !state.jobDescriptionsLoading && state.jobDescriptionsLoadedFor !== uid) {
      void loadJobDescriptionHistory(state.user);
    }
    if (["career-advisor", "dashboard"].includes(state.route) && !state.careerRecommendationsLoading && state.careerRecommendationsLoadedFor !== uid) {
      void loadCareerRecommendations(state.user);
    }
    if (["dashboard", "roadmap", "progress"].includes(state.route) && !state.roadmapsLoading && state.roadmapsLoadedFor !== uid) {
      void loadRoadmaps(state.user);
    }
    if (state.route === "roadmap" && !state.roadmapCatalogLoading && state.roadmapCatalogLoadedFor !== uid) {
      void loadRoadmapCatalog(state.user);
    }
    if (state.route === "courses" && !state.coursesLoading && state.coursesLoadedFor !== uid) {
      void loadCourses(state.user);
    }
    if (state.route === "dashboard" && !state.myLearningLoading && state.myLearningLoadedFor !== uid) {
      void loadMyLearning(state.user);
    }
    if (["dashboard", "interviews"].includes(state.route) && !state.interviewsLoading && state.interviewsLoadedFor !== uid) {
      void loadInterviewHistory(state.user);
    }
  }

  renderNavigation();
  document.querySelector("#breadcrumb-current").textContent = pages[state.route]?.title || "Dashboard";
  content.innerHTML = renderScreen();
  if (routeChanged) {
    content.scrollTop = 0;
  }
  const setupCard = document.querySelector("#setup-card");
  if (setupCard) setupCard.hidden = true;
  syncNavigationDrawerState();
  updateAccountUI();
}

function setAvatarElement(element, photoUrl, initial) {
  if (!element) return;
  const nextKey = photoUrl ? `img:${photoUrl}` : `txt:${initial}`;
  if (element.dataset.avatarKey === nextKey) return;
  element.dataset.avatarKey = nextKey;
  if (photoUrl) {
    element.classList.add("avatar-has-photo");
    element.innerHTML = `<img src="${escapeHTML(photoUrl)}" alt="" decoding="async" referrerpolicy="no-referrer">`;
  } else {
    element.classList.remove("avatar-has-photo");
    element.textContent = initial;
  }
}

function updateAccountUI() {
  const displayName = state.user?.displayName || state.user?.email || "Your account";
  const initial = displayName.slice(0, 1).toUpperCase();
  const photoUrl = safeHttpsUrl(state.user?.photoURL || "");
  document.querySelector("#user-name").textContent = displayName;
  const emailEl = document.querySelector("#user-email");
  if (emailEl) {
    emailEl.textContent = state.user && state.accountVerified
      ? (state.user.email || "Signed in")
      : state.user
        ? "Verifying account…"
        : "Not signed in";
  }
  setAvatarElement(document.querySelector("#user-avatar"), photoUrl, initial);
  setAvatarElement(document.querySelector(".top-avatar"), photoUrl, initial);
}

function toast(message, type = "info") {
  toastRegion.innerHTML = `<div class="toast toast-${type}" role="status"><span class="toast-mark">${type === "error" ? "!" : "✓"}</span><span>${escapeHTML(message)}</span></div>`;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { toastRegion.innerHTML = ""; }, 4200);
}

function showDialog(title, message, actions = [{ label: "Got it", action: "close", primary: true }]) {
  document.querySelector("#dialog-title").textContent = title;
  document.querySelector("#dialog-message").textContent = message;
  const actionsElement = document.querySelector("#dialog-actions");
  actionsElement.innerHTML = actions.map((item) => `
    <button type="${item.type || "button"}" class="button ${item.primary ? "button-primary" : "button-secondary"}" data-dialog-action="${escapeHTML(item.action)}">${escapeHTML(item.label)}</button>
  `).join("");
  if (!dialog.open) dialog.showModal();
}

function authErrorMessage(error) {
  const msg = String(error?.message || "");
  if (/invalid login credentials/i.test(msg)) return "The email or password was not accepted.";
  if (/email not confirmed/i.test(msg)) return "Check your inbox and confirm your email address before signing in.";
  if (/user already registered/i.test(msg)) return "An account already exists for this email.";
  if (/password should be at least/i.test(msg)) return "Choose a stronger password with at least 8 characters.";
  if (/rate limit|too many requests/i.test(msg)) return "Too many attempts. Wait a little and try again.";
  if (/provider is not enabled/i.test(msg)) return "Google sign-in is not enabled yet in Supabase Authentication → Providers → Google.";
  if (/failed to fetch|network/i.test(msg)) return "Network unavailable. Check your connection and try again.";
  return msg || "The request could not be completed.";
}

function computeUserSkillsSummary(skills = []) {
  const list = Array.isArray(skills) ? skills : [];
  let technical = 0;
  let soft = 0;
  let primary = 0;
  for (const item of list) {
    if (item.category === "Soft Skills") soft += 1;
    else technical += 1;
    if (item.is_primary) primary += 1;
  }
  return { total: list.length, technical, soft, primary };
}

function stopInterviewTimer() {
  if (interviewTimerId !== null) {
    clearInterval(interviewTimerId);
    interviewTimerId = null;
  }
  state.interviewTimerRemainingSec = null;
  state.interviewTimerExpired = false;
}

function startInterviewTimer(durationMinutes = 30) {
  stopInterviewTimer();
  const mins = Number(durationMinutes) || 30;
  state.interviewTimerRemainingSec = Math.max(60, Math.round(mins * 60));
  state.interviewTimerExpired = false;
  interviewTimerId = setInterval(() => {
    if (!state.interviewSession || state.interviewSession.status === "completed") {
      stopInterviewTimer();
      return;
    }
    if (typeof state.interviewTimerRemainingSec !== "number") return;
    if (state.interviewTimerRemainingSec <= 1) {
      state.interviewTimerRemainingSec = 0;
      state.interviewTimerExpired = true;
      clearInterval(interviewTimerId);
      interviewTimerId = null;
      const readout = document.querySelector("#interview-timer-readout");
      if (readout) {
        readout.textContent = "Time elapsed";
        readout.classList.remove("is-warning");
        readout.classList.add("is-expired");
      }
      if (state.route === "interviews") render();
      return;
    }
    state.interviewTimerRemainingSec -= 1;
    const readout = document.querySelector("#interview-timer-readout");
    if (readout) {
      readout.textContent = formatTimerClock(state.interviewTimerRemainingSec);
      readout.classList.toggle("is-warning", state.interviewTimerRemainingSec <= 180);
    }
  }, 1000);
}

function interviewDraftKey(interviewId, questionId) {
  if (!interviewId || !questionId) return null;
  return `careergo:interview-draft:${interviewId}:${questionId}`;
}

function saveInterviewDraft(interviewId, questionId, text) {
  const key = interviewDraftKey(interviewId, questionId);
  if (!key) return;
  try {
    if (text) sessionStorage.setItem(key, text);
    else sessionStorage.removeItem(key);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function loadInterviewDraft(interviewId, questionId) {
  const key = interviewDraftKey(interviewId, questionId);
  if (!key) return "";
  try {
    return sessionStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

function clearInterviewDraft(interviewId, questionId) {
  const key = interviewDraftKey(interviewId, questionId);
  if (!key) return;
  try {
    sessionStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

function resetInterviewState() {
  state.interviewViewEpoch += 1;
  state.interviewHistoryEpoch += 1;
  stopInterviewTimer();
  interviewRecognition?.abort();
  interviewRecognition = null;
  state.interviews = [];
  state.interviewsError = null;
  state.interviewsLoading = false;
  state.interviewsLoadedFor = null;
  state.interviewSession = null;
  state.interviewSessionError = null;
  state.interviewSessionLoading = false;
  state.interviewStarting = false;
  state.interviewAnswerSubmitting = false;
  state.interviewFollowupLoading = false;
  state.interviewReportLoading = false;
  state.interviewActionError = null;
  state.interviewAnswerText = "";
  state.interviewShowFeedback = false;
  state.interviewCategory = "mixed";
  state.interviewDifficulty = "intermediate";
  state.interviewQuestionCount = 5;
  state.interviewDurationMinutes = 30;
  state.interviewUseResume = true;
  state.interviewSelectedResumeId = "";
  state.interviewResumeConsent = false;
  state.interviewSpeechListening = false;
  state.interviewSpeechError = null;
  state.pendingInterviewDelete = null;
}

function initializeAuthenticatedSession(user) {
  if (state.user?.uid !== user.uid) {
    state.authEpoch += 1;
    if (dialog.open) dialog.close();
    resetInterviewState();
    state.user = user;
    state.careerRecommendations = [];
    state.careerRecommendationsError = null;
    state.careerRecommendationsLoading = false;
    state.careerRecommendationsLoadedFor = null;
    state.careerRecommendationSubmitting = false;
    state.resumeCareerDomains = ["Software Development"];
    state.skillGapResult = null;
    state.skillGapError = null;
    state.skillGapLoading = false;
    state.currentSkillsText = "";
    state.roadmapFocusNotes = "";
    state.roadmaps = [];
    state.roadmapsError = null;
    state.roadmapsLoading = false;
    state.roadmapsLoadedFor = null;
    state.selectedRoadmapId = null;
    state.roadmapCatalog = [];
    state.roadmapCatalogError = null;
    state.roadmapCatalogLoading = false;
    state.roadmapCatalogLoadedFor = null;
    state.previewCatalogPathId = null;
    state.roadmapStartingPathId = null;
    state.pendingRoadmapDelete = null;
    state.roadmapCreating = false;
    state.roadmapUpdatingItem = null;
    state.roadmapRegenerating = false;
    state.courses = [];
    state.coursesError = null;
    state.coursesLoading = false;
    state.coursesLoadedFor = null;
    state.selectedCourseId = null;
    state.selectedCourseDetail = null;
    state.selectedCourseLoading = false;
    state.courseActionBusyId = null;
    state.courseReturnRoute = null;
    state.myLearning = null;
    state.myLearningError = null;
    state.myLearningLoading = false;
    state.myLearningLoadedFor = null;
    state.resumes = [];
    state.resumesError = null;
    state.resumesLoading = false;
    state.resumesLoadedFor = null;
    state.resumeAnalysis = null;
    state.resumeAnalysisLoadingId = null;
    state.resumeAnalysisError = null;
    state.pendingResumeDelete = null;
    state.selectedResumeFile = null;
    state.resumeUploading = false;
    state.resumeUploadProgress = 0;
    state.resumeUploadError = null;
    state.resumeUploadSuccessName = null;
    state.privateFiles = [];
    state.privateFilesCategory = "all";
    state.privateFilesLoading = false;
    state.privateFilesError = null;
    state.privateFilesLoadedFor = null;
    state.privateFileUploading = false;
    state.selectedPrivateFile = null;
    state.privateFileUploadProgress = 0;
    state.privateFileUploadError = null;
    state.privateFileUploadSuccessName = null;
    state.pendingPrivateFileDelete = null;
    state.jobDescriptions = [];
    state.jobDescriptionsError = null;
    state.jobDescriptionsLoading = false;
    state.jobDescriptionsLoadedFor = null;
    state.selectedJobDescriptionId = null;
    state.jobAnalysis = null;
    state.jobAnalysisError = null;
    state.jobAnalysisLoading = false;
    state.pendingJobDescriptionDelete = null;
    state.profileSection = "personal";
    state.profileSavingSection = null;
    state.profileSectionFeedback = {};
    state.userSkills = [];
    state.userSkillsSummary = { total: 0, technical: 0, soft: 0, primary: 0 };
    state.userSkillsLoading = false;
    state.userSkillsError = null;
    state.userSkillsLoadedFor = null;
    state.skillFormOpen = false;
    state.editingSkillId = null;
    state.skillSubmitting = false;
    state.skillFormError = null;
    state.skillFilters = { q: "", category: "all", primaryOnly: false };
    state.pendingSkillDelete = null;
  }
  const epoch = state.authEpoch;
  const existingTask = sessionTasks.get(user.uid);
  if (existingTask?.epoch === epoch) return existingTask.promise;

  const task = (async () => {
    const alreadyVerifiedSameUser = Boolean(state.user?.uid === user.uid && state.accountVerified);
    state.user = user;
    if (!alreadyVerifiedSameUser) {
      state.accountVerified = false;
      state.authReady = false;
      state.authError = null;
      scheduleRender();
    }
    try {
      // Single combined request provisions account AND returns profile + skills together
      const provisioned = await provisionAuthenticatedUser(user);
      if (state.authEpoch !== epoch || state.user?.uid !== user.uid) return;
      state.accountVerified = true;
      state.authReady = true;
      state.authError = null;
      if (provisioned && Object.prototype.hasOwnProperty.call(provisioned, "profile")) {
        state.profile = provisioned.profile || null;
        if (Array.isArray(provisioned.skills)) {
          state.userSkills = provisioned.skills;
          state.userSkillsSummary = provisioned.skills_summary || computeUserSkillsSummary(provisioned.skills);
          state.userSkillsLoadedFor = user.uid;
        }
      } else {
        try {
          const bundle = await getProfileBundle(user);
          if (state.authEpoch !== epoch || state.user?.uid !== user.uid) return;
          state.profile = bundle?.profile || null;
          if (Array.isArray(bundle?.skills)) {
            state.userSkills = bundle.skills;
            state.userSkillsSummary = bundle.skills_summary || computeUserSkillsSummary(bundle.skills);
            state.userSkillsLoadedFor = user.uid;
          }
        } catch (error) {
          if (state.authEpoch !== epoch || state.user?.uid !== user.uid) return;
          state.profile = null;
          console.error("Could not load user profile:", error);
        }
      }
      if (state.route === "login" || state.route === "register") {
        state.route = "dashboard";
      } else if (!isPublicRoute(state.route) && !authenticatedRoutes.has(state.route)) {
        state.route = "dashboard";
      }
    } catch (error) {
      if (state.authEpoch !== epoch || state.user?.uid !== user.uid) return;
      state.accountVerified = false;
      state.authReady = true;
      state.authError = authErrorMessage(error);
      if (!isPublicRoute(state.route)) state.route = "login";
      console.error("Could not verify the authenticated Supabase account:", error);
    }
    if (state.authEpoch === epoch && state.user?.uid === user.uid) render();
  })();
  const trackedTask = task.finally(() => {
    if (sessionTasks.get(user.uid)?.promise === trackedTask) {
      sessionTasks.delete(user.uid);
    }
  });
  sessionTasks.set(user.uid, { epoch, promise: trackedTask });
  return trackedTask;
}

function handleAuthStateChange(user, event = "") {
  if (user) {
    // Keep active session & cached data intact on token refresh, tab-focus SIGNED_IN, or duplicate events
    if (state.user?.uid === user.uid && state.accountVerified) {
      state.user = user;
      if (event === "USER_UPDATED") {
        updateAccountUI();
      }
      return;
    }
    void initializeAuthenticatedSession(user);
    return;
  }
  clearApiCache();
  if (state.user) state.authEpoch += 1;
  closeDocumentViewer();
  if (dialog.open) dialog.close();
  resetInterviewState();
  state.user = null;
  state.accountVerified = false;
  state.profile = null;
  state.deleteAccountOpen = false;
  state.deleteAccountConfirmText = "";
  state.deleteAccountSubmitting = false;
  state.deleteAccountError = null;
  state.careerRecommendations = [];
  state.careerRecommendationsError = null;
  state.careerRecommendationsLoading = false;
  state.careerRecommendationsLoadedFor = null;
  state.careerRecommendationSubmitting = false;
  state.resumes = [];
  state.resumesError = null;
  state.resumesLoading = false;
  state.resumesLoadedFor = null;
  state.resumeAnalysis = null;
  state.resumeAnalysisLoadingId = null;
  state.resumeAnalysisError = null;
  state.pendingResumeDelete = null;
  state.selectedResumeFile = null;
  state.resumeUploading = false;
  state.resumeUploadProgress = 0;
  state.resumeUploadError = null;
  state.resumeUploadSuccessName = null;
  state.resumeCareerDomains = ["Software Development"];
  state.privateFiles = [];
  state.privateFilesCategory = "all";
  state.privateFilesLoading = false;
  state.privateFilesError = null;
  state.privateFilesLoadedFor = null;
  state.privateFileUploading = false;
  state.selectedPrivateFile = null;
  state.privateFileUploadProgress = 0;
  state.privateFileUploadError = null;
  state.privateFileUploadSuccessName = null;
  state.pendingPrivateFileDelete = null;
  state.jobDescriptions = [];
  state.jobDescriptionsError = null;
  state.jobDescriptionsLoading = false;
  state.jobDescriptionsLoadedFor = null;
  state.selectedJobDescriptionId = null;
  state.jobAnalysis = null;
  state.jobAnalysisError = null;
  state.jobAnalysisLoading = false;
  state.pendingJobDescriptionDelete = null;
  state.skillGapResult = null;
  state.skillGapError = null;
  state.skillGapLoading = false;
  state.currentSkillsText = "";
  state.roadmapFocusNotes = "";
  state.roadmaps = [];
  state.roadmapsError = null;
  state.roadmapsLoading = false;
  state.roadmapsLoadedFor = null;
  state.selectedRoadmapId = null;
  state.roadmapCatalog = [];
  state.roadmapCatalogError = null;
  state.roadmapCatalogLoading = false;
  state.roadmapCatalogLoadedFor = null;
  state.previewCatalogPathId = null;
  state.roadmapStartingPathId = null;
  state.pendingRoadmapDelete = null;
  state.roadmapCreating = false;
  state.roadmapUpdatingItem = null;
  state.roadmapRegenerating = false;
  state.courses = [];
  state.coursesError = null;
  state.coursesLoading = false;
  state.coursesLoadedFor = null;
  state.selectedCourseId = null;
  state.selectedCourseDetail = null;
  state.selectedCourseLoading = false;
  state.courseActionBusyId = null;
  state.courseReturnRoute = null;
  state.myLearning = null;
  state.myLearningError = null;
  state.myLearningLoading = false;
  state.myLearningLoadedFor = null;
  state.profileSection = "personal";
  state.profileSavingSection = null;
  state.profileSectionFeedback = {};
  state.userSkills = [];
  state.userSkillsSummary = { total: 0, technical: 0, soft: 0, primary: 0 };
  state.userSkillsLoading = false;
  state.userSkillsError = null;
  state.userSkillsLoadedFor = null;
  state.skillFormOpen = false;
  state.editingSkillId = null;
  state.skillSubmitting = false;
  state.skillFormError = null;
  state.skillFilters = { q: "", category: "all", primaryOnly: false };
  state.pendingSkillDelete = null;
  state.authReady = true;
  state.authError = null;
  if (!isPublicRoute(state.route)) state.route = "login";
  render();
}

async function loadResumeRecords(user) {
  const authEpoch = state.authEpoch;
  state.resumesLoading = true;
  state.resumesError = null;
  state.resumesLoadedFor = user.uid;
  try {
    const resumes = await listOwnResumes(user);
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.resumes = resumes;
    if (resumes.length > 0 && (!state.interviewSelectedResumeId || !resumes.some((r) => r.id === state.interviewSelectedResumeId))) {
      state.interviewSelectedResumeId = resumes[0].id;
    }
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.resumesError = error.message || "Could not load your private resumes.";
    console.error("Could not load private resume metadata:", error);
  } finally {
    if (state.user?.uid === user.uid && state.authEpoch === authEpoch) {
      state.resumesLoading = false;
      if (["profile", "resume", "interviews", "job-matching"].includes(state.route)) scheduleRender();
    }
  }
}

async function loadPrivateFiles(user) {
  const authEpoch = state.authEpoch;
  state.privateFilesLoading = true;
  state.privateFilesError = null;
  state.privateFilesLoadedFor = user.uid;
  try {
    const response = await listPrivateFiles(user, { limit: 50 });
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.privateFiles = Array.isArray(response?.items) ? response.items : [];
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.privateFilesError = error.message || "Could not load your private files.";
  } finally {
    if (state.user?.uid === user.uid && state.authEpoch === authEpoch) {
      state.privateFilesLoading = false;
      if (["profile", "resume"].includes(state.route)) scheduleRender();
    }
  }
}

async function loadUserSkills(user) {
  const authEpoch = state.authEpoch;
  state.userSkillsLoading = true;
  state.userSkillsError = null;
  state.userSkillsLoadedFor = user.uid;
  try {
    const response = await listUserSkills(user);
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    const skills = Array.isArray(response?.skills) ? response.skills : [];
    state.userSkills = skills;
    state.userSkillsSummary = response?.summary || computeUserSkillsSummary(skills);
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.userSkillsError = error.message || "Could not load your saved skills.";
    console.error("Could not load user skills:", error);
  } finally {
    if (state.user?.uid === user.uid && state.authEpoch === authEpoch) {
      state.userSkillsLoading = false;
      if (["profile", "interviews", "skills"].includes(state.route)) scheduleRender();
    }
  }
}

async function loadJobDescriptionHistory(user) {
  const authEpoch = state.authEpoch;
  state.jobDescriptionsLoading = true;
  state.jobDescriptionsError = null;
  state.jobDescriptionsLoadedFor = user.uid;
  try {
    const response = await listJobDescriptions(user);
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.jobDescriptions = response.items;
    if (!state.jobDescriptions.some((item) => item.analysis_id === state.selectedJobDescriptionId)) {
      state.selectedJobDescriptionId = state.jobDescriptions[0]?.analysis_id || null;
    }
    if (!state.jobAnalysis && state.selectedJobDescriptionId) {
      state.jobAnalysis = state.jobDescriptions.find(
        (item) => item.analysis_id === state.selectedJobDescriptionId
      ) || null;
    }
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.jobDescriptionsError = error.message || "Could not load saved job descriptions.";
    console.error("Could not load private job-description history:", error);
  } finally {
    if (state.user?.uid === user.uid && state.authEpoch === authEpoch) {
      state.jobDescriptionsLoading = false;
      if (state.route === "job-matching") scheduleRender();
    }
  }
}

async function loadInterviewHistory(user) {
  const authEpoch = state.authEpoch;
  const historyEpoch = state.interviewHistoryEpoch;
  state.interviewsLoading = true;
  state.interviewsError = null;
  state.interviewsLoadedFor = user.uid;
  try {
    const response = await listInterviews(user);
    if (
      state.user?.uid !== user.uid
      || state.authEpoch !== authEpoch
      || state.interviewHistoryEpoch !== historyEpoch
    ) return;
    state.interviews = response.items;
  } catch (error) {
    if (
      state.user?.uid !== user.uid
      || state.authEpoch !== authEpoch
      || state.interviewHistoryEpoch !== historyEpoch
    ) return;
    state.interviewsError = error.message || "Could not load interview history.";
    console.error("Could not load private interview history:", error);
  } finally {
    if (
      state.user?.uid === user.uid
      && state.authEpoch === authEpoch
      && state.interviewHistoryEpoch === historyEpoch
    ) {
      state.interviewsLoading = false;
      if (["dashboard", "interviews"].includes(state.route)) scheduleRender();
    }
  }
}

function updateInterviewHistory(session) {
  state.interviewHistoryEpoch += 1;
  state.interviewsLoading = false;
  if (state.user) state.interviewsLoadedFor = state.user.uid;
  const typeKey = session.interview_type || session.category || "mixed";
  const isResumeBased = Boolean(session.resume_based ?? session.resume_grounded ?? session.use_resume);
  const historyItem = {
    interview_id: session.interview_id,
    interview_type: typeKey,
    category: typeKey,
    difficulty: session.difficulty,
    question_count: session.question_count,
    duration_minutes: session.duration_minutes || 30,
    resume_id: session.resume_id || null,
    resume_based: isResumeBased,
    use_resume: isResumeBased,
    resume_grounded: isResumeBased,
    resume_name: session.resume_name || null,
    answered_count: session.answered_count,
    status: session.status,
    overall_score: session.overall_score ?? session.report?.overall_score ?? null,
    created_at: session.created_at,
    updated_at: session.updated_at
  };
  state.interviews = [
    historyItem,
    ...state.interviews.filter((item) => item.interview_id !== session.interview_id)
  ];
}

async function handleInterviewStart(form) {
  if (!form.reportValidity()) return;
  const user = state.user;
  if (!user || !state.accountVerified) {
    toast("Sign in before starting an interview.", "error");
    return;
  }
  const formData = new FormData(form);
  const questionCount = Number(formData.get("question_count"));
  const durationMinutes = Number(formData.get("duration_minutes")) || 30;
  const useResume = Boolean(form.querySelector("#interview-use-resume")?.checked) && state.resumes.length > 0;
  const resumeConsent = Boolean(form.querySelector("#interview-resume-consent")?.checked);
  const selectedResumeId = String(formData.get("resume_id") || state.interviewSelectedResumeId || state.resumes[0]?.id || "").trim();

  if (!Number.isInteger(questionCount) || questionCount < 3 || questionCount > 20) {
    toast("Choose between 3 and 20 questions.", "error");
    return;
  }
  if (useResume && !resumeConsent) {
    state.interviewActionError = "Please confirm AI Resume Processing Consent to generate questions from your uploaded resume.";
    render();
    return;
  }

  const request = {
    category: String(formData.get("category") || "mixed"),
    difficulty: String(formData.get("difficulty") || "intermediate"),
    question_count: questionCount,
    duration_minutes: durationMinutes,
    use_resume: useResume,
    resume_consent: useResume ? resumeConsent : false,
    resume_id: useResume && selectedResumeId ? selectedResumeId : undefined
  };

  const authEpoch = state.authEpoch;
  const viewEpoch = ++state.interviewViewEpoch;
  state.interviewCategory = request.category;
  state.interviewDifficulty = request.difficulty;
  state.interviewQuestionCount = questionCount;
  state.interviewDurationMinutes = durationMinutes;
  state.interviewUseResume = useResume;
  state.interviewResumeConsent = resumeConsent;
  if (selectedResumeId) state.interviewSelectedResumeId = selectedResumeId;
  state.interviewStarting = true;
  state.interviewActionError = null;
  state.interviewSessionError = null;
  render();
  try {
    const session = await createInterview(user, request);
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch || state.interviewViewEpoch !== viewEpoch) return;
    state.interviewSession = session;
    state.interviewShowFeedback = false;
    state.interviewAnswerText = "";
    startInterviewTimer(session.duration_minutes || durationMinutes);
    updateInterviewHistory(session);
    toast(
      session.resume_grounded
        ? "Your resume-based mock interview is ready."
        : "Your personalized mock interview is ready.",
      "success"
    );
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch || state.interviewViewEpoch !== viewEpoch) return;
    state.interviewActionError = error.message || "Could not start the interview.";
  } finally {
    if (state.user?.uid === user.uid && state.authEpoch === authEpoch && state.interviewViewEpoch === viewEpoch) {
      state.interviewStarting = false;
      render();
    }
  }
}

async function handleInterviewAnswer(form) {
  if (!form.reportValidity()) return;
  const user = state.user;
  const session = state.interviewSession;
  if (!user || !state.accountVerified || !session) {
    toast("Open a valid interview session before submitting an answer.", "error");
    return;
  }
  const next = getNextUnansweredQuestion(session);
  const question = next?.question;
  if (!question) {
    toast("There is no unanswered question in this session.", "error");
    return;
  }
  const answer = String(new FormData(form).get("answer") || "").trim();
  if (!answer) {
    toast("Enter an answer before submitting.", "error");
    return;
  }
  const authEpoch = state.authEpoch;
  const viewEpoch = state.interviewViewEpoch;
  state.interviewAnswerText = answer;
  state.interviewAnswerSubmitting = true;
  state.interviewActionError = null;
  state.interviewSpeechError = null;
  interviewRecognition?.abort();
  interviewRecognition = null;
  state.interviewSpeechListening = false;
  render();
  try {
    const updatedSession = await submitInterviewAnswer(user, session.interview_id, {
      question_id: question.question_id,
      answer
    });
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch || state.interviewViewEpoch !== viewEpoch) return;
    clearInterviewDraft(session.interview_id, question.question_id);
    state.interviewSession = updatedSession;
    state.interviewShowFeedback = true;
    state.interviewAnswerText = "";
    updateInterviewHistory(updatedSession);
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch || state.interviewViewEpoch !== viewEpoch) return;
    state.interviewActionError = error.message || "Could not submit your answer.";
  } finally {
    if (state.user?.uid === user.uid && state.authEpoch === authEpoch && state.interviewViewEpoch === viewEpoch) {
      state.interviewAnswerSubmitting = false;
      render();
    }
  }
}

async function handleAcceptInterviewFollowup(questionId) {
  const user = state.user;
  const session = state.interviewSession;
  if (!user || !state.accountVerified || !session || !questionId) return;
  const authEpoch = state.authEpoch;
  const viewEpoch = state.interviewViewEpoch;
  state.interviewFollowupLoading = true;
  state.interviewActionError = null;
  render();
  try {
    const updatedSession = await acceptInterviewFollowup(user, session.interview_id, questionId);
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch || state.interviewViewEpoch !== viewEpoch) return;
    state.interviewSession = updatedSession;
    state.interviewShowFeedback = false;
    state.interviewAnswerText = "";
    updateInterviewHistory(updatedSession);
    toast("Adaptive AI follow-up added to your interview.", "success");
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch || state.interviewViewEpoch !== viewEpoch) return;
    state.interviewActionError = error.message || "Could not add the AI follow-up question.";
  } finally {
    if (state.user?.uid === user.uid && state.authEpoch === authEpoch && state.interviewViewEpoch === viewEpoch) {
      state.interviewFollowupLoading = false;
      render();
    }
  }
}

function handleEndInterviewEarly() {
  const session = state.interviewSession;
  if (!session) return;
  const answered = Number(session.answered_count) || 0;
  if (answered > 0) {
    showDialog(
      "End interview early?",
      `You have answered ${answered} of ${session.question_count} questions. You can generate your AI performance report now based on your completed answers, or return to the interview setup.`,
      [
        { label: "Continue interview", action: "close" },
        { label: "Exit without report", action: "end-interview-early-discard" },
        { label: "Finish & generate report", action: "end-interview-early-complete", primary: true }
      ]
    );
  } else {
    showDialog(
      "Leave this mock interview?",
      "You have not submitted any answers yet. The session will remain saved in your history so you can resume later.",
      [
        { label: "Stay in interview", action: "close" },
        { label: "Exit session", action: "end-interview-early-discard", primary: true }
      ]
    );
  }
}

async function handleInterviewCompletion() {
  const user = state.user;
  const session = state.interviewSession;
  if (!user || !state.accountVerified || !session) {
    toast("Open a valid interview session before requesting its report.", "error");
    return;
  }
  const authEpoch = state.authEpoch;
  const viewEpoch = state.interviewViewEpoch;
  state.interviewReportLoading = true;
  state.interviewActionError = null;
  render();
  try {
    const completed = await completeInterview(user, session.interview_id);
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch || state.interviewViewEpoch !== viewEpoch) return;
    stopInterviewTimer();
    state.interviewSession = completed;
    state.interviewShowFeedback = false;
    state.interviewAnswerText = "";
    updateInterviewHistory(completed);
    toast("Your AI performance report is ready.", "success");
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch || state.interviewViewEpoch !== viewEpoch) return;
    state.interviewActionError = error.message || "Could not generate the final report.";
  } finally {
    if (state.user?.uid === user.uid && state.authEpoch === authEpoch && state.interviewViewEpoch === viewEpoch) {
      state.interviewReportLoading = false;
      render();
    }
  }
}

async function openInterviewSession(interviewId) {
  const user = state.user;
  if (!user || !state.accountVerified) return;
  const authEpoch = state.authEpoch;
  const viewEpoch = ++state.interviewViewEpoch;
  stopInterviewTimer();
  interviewRecognition?.abort();
  interviewRecognition = null;
  state.interviewSpeechListening = false;
  state.interviewSpeechError = null;
  state.interviewSessionLoading = true;
  state.interviewStarting = false;
  state.interviewAnswerSubmitting = false;
  state.interviewFollowupLoading = false;
  state.interviewReportLoading = false;
  state.interviewSessionError = null;
  state.interviewSession = null;
  state.interviewActionError = null;
  state.interviewAnswerText = "";
  render();
  try {
    const session = await getInterview(user, interviewId);
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch || state.interviewViewEpoch !== viewEpoch) return;
    state.interviewSession = session;
    const next = getNextUnansweredQuestion(session);
    if (session.status === "in_progress") {
      startInterviewTimer(session.duration_minutes || 30);
      state.interviewShowFeedback = false;
      if (next) {
        state.interviewAnswerText = loadInterviewDraft(session.interview_id, next.question.question_id);
      }
    } else {
      stopInterviewTimer();
      state.interviewShowFeedback = false;
    }
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch || state.interviewViewEpoch !== viewEpoch) return;
    state.interviewSessionError = error.message || "Could not open this interview session.";
  } finally {
    if (state.user?.uid === user.uid && state.authEpoch === authEpoch && state.interviewViewEpoch === viewEpoch) {
      state.interviewSessionLoading = false;
      render();
    }
  }
}

function toggleInterviewSpeechInput() {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    state.interviewSpeechError = "Speech-to-text is not supported in this browser.";
    render();
    return;
  }
  if (interviewRecognition && state.interviewSpeechListening) {
    interviewRecognition.stop();
    return;
  }
  const recognition = new Recognition();
  interviewRecognition = recognition;
  recognition.lang = navigator.language || "en-US";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.onresult = (event) => {
    if (interviewRecognition !== recognition) return;
    const transcript = event.results?.[0]?.[0]?.transcript?.trim();
    if (transcript) {
      state.interviewAnswerText = [state.interviewAnswerText, transcript]
        .filter(Boolean)
        .join(" ")
        .slice(0, 6000);
      const next = getNextUnansweredQuestion(state.interviewSession);
      if (state.interviewSession && next) {
        saveInterviewDraft(state.interviewSession.interview_id, next.question.question_id, state.interviewAnswerText);
      }
    }
  };
  recognition.onerror = (event) => {
    if (interviewRecognition !== recognition) return;
    state.interviewSpeechError = event.error === "not-allowed"
      ? "Microphone permission was denied. You can type your answer instead."
      : `Speech recognition failed (${event.error}). You can type your answer instead.`;
  };
  recognition.onend = () => {
    if (interviewRecognition !== recognition) return;
    interviewRecognition = null;
    state.interviewSpeechListening = false;
    render();
  };
  state.interviewSpeechError = null;
  state.interviewSpeechListening = true;
  render();
  try {
    recognition.start();
  } catch (error) {
    interviewRecognition = null;
    state.interviewSpeechListening = false;
    state.interviewSpeechError = error.message || "Speech recognition could not be started.";
    render();
  }
}

function parseCurrentSkills(text) {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length > 100) {
    throw new Error("Enter no more than 100 skills.");
  }
  const skills = lines.map((line) => {
    const separator = line.lastIndexOf(":");
    if (separator < 1) {
      throw new Error(`Add a proficiency after “${line}”, for example: Python: intermediate.`);
    }
    const skill = line.slice(0, separator).trim();
    const proficiency = line.slice(separator + 1).trim().toLowerCase();
    if (skill.length < 2 || skill.length > 100) {
      throw new Error("Skill names must be between 2 and 100 characters.");
    }
    if (!["beginner", "intermediate", "advanced"].includes(proficiency)) {
      throw new Error(`Use beginner, intermediate, or advanced proficiency for “${skill}”.`);
    }
    return { skill, proficiency };
  });
  const normalized = skills.map((item) => item.skill.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim());
  if (new Set(normalized).size !== normalized.length) {
    throw new Error("Remove duplicate skills before continuing.");
  }
  return skills;
}

function parseRecommendationList(value, fieldName, maximumItems) {
  const items = splitList(value);
  if (items.length > maximumItems) {
    throw new Error(`Enter no more than ${maximumItems} ${fieldName}.`);
  }
  if (items.some((item) => item.length > 500)) {
    throw new Error(`Each ${fieldName} entry must be no longer than 500 characters.`);
  }
  return items;
}

function careerRecommendationRequestFromForm(form) {
  const data = new FormData(form);
  const preferredDomains = parseRecommendationList(
    data.get("preferred_domains"),
    "preferred domains",
    careerDomains.length
  );
  const domainsByName = new Map(careerDomains.map((domain) => [domain.toLowerCase(), domain]));
  const normalizedDomains = preferredDomains.map((domain) => domainsByName.get(domain.toLowerCase()));
  if (normalizedDomains.some((domain) => !domain)) {
    throw new Error("Choose preferred domains using the career names shown in the domain catalogue.");
  }
  const graduationYear = Number(data.get("graduation_year"));
  if (!Number.isInteger(graduationYear)) {
    throw new Error("Enter a valid graduation year.");
  }
  return {
    degree: String(data.get("degree") || "").trim(),
    department: String(data.get("department") || "").trim(),
    graduation_year: graduationYear,
    technical_skills: parseRecommendationList(data.get("technical_skills"), "technical skills", 50),
    programming_languages: parseRecommendationList(data.get("programming_languages"), "programming languages", 30),
    interests: parseRecommendationList(data.get("interests"), "interests", 30),
    preferred_domains: normalizedDomains,
    experience: String(data.get("experience") || "").trim(),
    projects: parseRecommendationList(data.get("projects"), "projects", 20),
    certifications: parseRecommendationList(data.get("certifications"), "certifications", 30),
    career_goals: parseRecommendationList(data.get("career_goals"), "career goals", 10)
  };
}

async function loadCareerRecommendations(user) {
  const authEpoch = state.authEpoch;
  state.careerRecommendationsLoading = true;
  state.careerRecommendationsError = null;
  state.careerRecommendationsLoadedFor = user.uid;
  try {
    const response = await listCareerRecommendations(user);
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.careerRecommendations = response.items;
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.careerRecommendationsError = error.message || "Could not load saved career recommendations.";
    console.error("Could not load private career recommendations:", error);
  } finally {
    if (state.user?.uid === user.uid && state.authEpoch === authEpoch) {
      state.careerRecommendationsLoading = false;
      if (["career-advisor", "dashboard"].includes(state.route)) scheduleRender();
    }
  }
}

async function handleCareerRecommendationSubmit(form) {
  if (!form.reportValidity() || !state.user || !state.accountVerified) return;
  const user = state.user;
  const authEpoch = state.authEpoch;
  const feedback = form.querySelector("[data-career-recommendation-feedback]");
  const button = form.querySelector('[type="submit"]');
  const originalButtonMarkup = button.innerHTML;
  let request;
  try {
    request = careerRecommendationRequestFromForm(form);
  } catch (error) {
    feedback.textContent = error.message;
    feedback.classList.add("feedback-error");
    return;
  }
  state.careerRecommendationSubmitting = true;
  state.careerRecommendationsError = null;
  button.disabled = true;
  button.textContent = "Generating…";
  feedback.textContent = "";
  feedback.classList.remove("feedback-error");
  try {
    const result = await createCareerRecommendation(user, request);
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.careerRecommendations = [
      result,
      ...state.careerRecommendations.filter((item) => item.recommendation_id !== result.recommendation_id)
    ];
    state.careerRecommendationsLoadedFor = user.uid;
    state.careerRecommendationsError = null;
    state.careerRecommendationSubmitting = false;
    render();
    toast("Career recommendations were generated and saved.", "success");
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.careerRecommendationsError = error.message || "Could not generate career recommendations.";
    feedback.textContent = state.careerRecommendationsError;
    feedback.classList.add("feedback-error");
  } finally {
    if (state.user?.uid === user.uid && state.authEpoch === authEpoch) {
      state.careerRecommendationSubmitting = false;
    }
    if (form.isConnected) {
      button.disabled = false;
      button.innerHTML = originalButtonMarkup;
    }
  }
}

async function loadRoadmaps(user) {
  state.roadmapsLoading = true;
  state.roadmapsError = null;
  state.roadmapsLoadedFor = user.uid;
  try {
    const response = await listRoadmaps(user, 30, "all");
    if (state.user?.uid !== user.uid) return;
    state.roadmaps = response.items || [];
    if (!state.roadmaps.some((item) => item.roadmap_id === state.selectedRoadmapId)) {
      state.selectedRoadmapId = state.roadmaps[0]?.roadmap_id || null;
    }
  } catch (error) {
    if (state.user?.uid !== user.uid) return;
    state.roadmapsError = error.message || "Could not load your saved roadmaps.";
    console.error("Could not load private roadmaps:", error);
  } finally {
    if (state.user?.uid === user.uid) {
      state.roadmapsLoading = false;
      if (["dashboard", "roadmap", "progress"].includes(state.route)) scheduleRender();
    }
  }
}

async function loadRoadmapCatalog(user) {
  state.roadmapCatalogLoading = true;
  state.roadmapCatalogError = null;
  state.roadmapCatalogLoadedFor = user.uid;
  try {
    const response = await listRoadmapCatalog(user);
    if (state.user?.uid !== user.uid) return;
    state.roadmapCatalog = response.items || [];
    if (response.filters) state.roadmapCatalogMeta = response.filters;
  } catch (error) {
    if (state.user?.uid !== user.uid) return;
    state.roadmapCatalogError = error.message || "Could not load curated learning paths.";
  } finally {
    if (state.user?.uid === user.uid) {
      state.roadmapCatalogLoading = false;
      if (state.route === "roadmap") scheduleRender();
    }
  }
}

async function loadCourses(user) {
  state.coursesLoading = true;
  state.coursesError = null;
  state.coursesLoadedFor = user.uid;
  try {
    const response = await listCourses(user);
    if (state.user?.uid !== user.uid) return;
    state.courses = response.items || [];
    if (response.filters) state.coursesMeta = response.filters;
  } catch (error) {
    if (state.user?.uid !== user.uid) return;
    state.coursesError = error.message || "Could not load verified courses.";
  } finally {
    if (state.user?.uid === user.uid) {
      state.coursesLoading = false;
      if (state.route === "courses") scheduleRender();
    }
  }
}

async function loadMyLearning(user) {
  state.myLearningLoading = true;
  state.myLearningError = null;
  state.myLearningLoadedFor = user.uid;
  try {
    const response = await getMyLearning(user);
    if (state.user?.uid !== user.uid) return;
    state.myLearning = response;
  } catch (error) {
    if (state.user?.uid !== user.uid) return;
    state.myLearningError = error.message || "Could not load your My Learning summary.";
  } finally {
    if (state.user?.uid === user.uid) {
      state.myLearningLoading = false;
      if (state.route === "dashboard") scheduleRender();
    }
  }
}

async function openCourseDetail(courseId, returnRoute = null) {
  if (!state.user || !courseId) return;
  const user = state.user;
  const authEpoch = state.authEpoch;
  state.selectedCourseId = courseId;
  state.selectedCourseLoading = true;
  if (returnRoute) state.courseReturnRoute = returnRoute;
  if (state.route !== "courses") {
    navigate("courses");
  } else {
    render();
  }
  try {
    const detail = await getCourse(user, courseId);
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.selectedCourseDetail = detail;
    state.myLearningLoadedFor = null;
    if (state.courses.length) {
      state.courses = state.courses.map((item) => (
        item.course_id === detail.course_id ? { ...item, user_state: detail.user_state } : item
      ));
    }
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    toast(error.message || "Could not load course details.", "error");
  } finally {
    if (state.user?.uid === user.uid && state.authEpoch === authEpoch) {
      state.selectedCourseLoading = false;
      if (state.route === "courses") render();
    }
  }
}

async function handleStartPredefinedRoadmap(pathId) {
  if (!state.user || !pathId) return;
  const user = state.user;
  const authEpoch = state.authEpoch;
  state.roadmapStartingPathId = pathId;
  render();
  try {
    const roadmap = await createRoadmap(user, {
      mode: "predefined",
      path_id: pathId,
      duration: "90_days",
      study_hours_per_week: state.weeklyStudyHours || 8
    });
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.roadmaps = [roadmap, ...state.roadmaps.filter((item) => item.roadmap_id !== roadmap.roadmap_id)];
    state.selectedRoadmapId = roadmap.roadmap_id;
    state.roadmapTab = "my-roadmaps";
    state.previewCatalogPathId = null;
    state.roadmapsLoadedFor = user.uid;
    state.myLearningLoadedFor = null;
    toast(`Started the ${roadmap.career_path} roadmap.`, "success");
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    toast(error.message || "Could not start this learning path.", "error");
  } finally {
    if (state.user?.uid === user.uid && state.authEpoch === authEpoch) {
      state.roadmapStartingPathId = null;
      render();
    }
  }
}

async function handleCourseSaveToggle(courseId, currentlySaved) {
  if (!state.user || !courseId) return;
  const user = state.user;
  const authEpoch = state.authEpoch;
  state.courseActionBusyId = courseId;
  render();
  try {
    const res = currentlySaved ? await unsaveCourse(user, courseId) : await saveCourse(user, courseId);
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.courses = state.courses.map((c) => (
      c.course_id === courseId ? { ...c, user_state: { ...(c.user_state || {}), ...res.user_state } } : c
    ));
    if (state.selectedCourseDetail?.course_id === courseId) {
      state.selectedCourseDetail = {
        ...state.selectedCourseDetail,
        user_state: { ...(state.selectedCourseDetail.user_state || {}), ...res.user_state }
      };
    }
    state.myLearningLoadedFor = null;
    toast(currentlySaved ? "Removed from saved courses." : "Course saved to My Learning.", "success");
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    toast(error.message || "Could not update saved course.", "error");
  } finally {
    if (state.user?.uid === user.uid && state.authEpoch === authEpoch) {
      state.courseActionBusyId = null;
      render();
    }
  }
}

async function handleCourseProgressAction(courseId, status) {
  if (!state.user || !courseId) return;
  const user = state.user;
  const authEpoch = state.authEpoch;
  state.courseActionBusyId = courseId;
  render();
  try {
    const res = await updateCourseProgress(user, courseId, {
      status,
      linked_roadmap_id: state.selectedRoadmapId || undefined
    });
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.courses = state.courses.map((c) => (
      c.course_id === courseId ? { ...c, user_state: { ...(c.user_state || {}), ...res.user_state } } : c
    ));
    if (state.selectedCourseDetail?.course_id === courseId) {
      state.selectedCourseDetail = {
        ...state.selectedCourseDetail,
        user_state: { ...(state.selectedCourseDetail.user_state || {}), ...res.user_state }
      };
    }
    state.myLearningLoadedFor = null;
    if (res.synced_roadmap_ids?.length) {
      state.roadmapsLoadedFor = null;
    }
    toast(status === "completed" ? "Course marked completed and synced with your learning progress." : "Course started and added to your learning tracker.", "success");
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    toast(error.message || "Could not update course progress.", "error");
  } finally {
    if (state.user?.uid === user.uid && state.authEpoch === authEpoch) {
      state.courseActionBusyId = null;
      render();
    }
  }
}

async function handleRoadmapStatusChange(roadmapId, status) {
  if (!state.user || !roadmapId) return;
  const user = state.user;
  const authEpoch = state.authEpoch;
  try {
    const updated = status === "archived"
      ? await archiveRoadmap(user, roadmapId)
      : await updateRoadmapStatus(user, roadmapId, status);
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    replaceRoadmap(updated);
    state.myLearningLoadedFor = null;
    render();
    toast(status === "archived" ? "Roadmap archived." : "Roadmap restored to active.", "success");
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    toast(error.message || "Could not update roadmap status.", "error");
  }
}

async function handleSkillGapSubmit(form) {
  if (!form.reportValidity() || !state.user) return;
  const user = state.user;
  const authEpoch = state.authEpoch;
  const data = new FormData(form);
  const feedback = form.querySelector("[data-skill-gap-feedback]");
  const button = form.querySelector('[type="submit"]');
  const originalButtonMarkup = button.innerHTML;
  state.skillGapCareer = String(data.get("career_domain"));
  state.roadmapCareer = state.skillGapCareer;
  state.currentSkillsText = String(data.get("current_skills") || "");
  state.skillGapError = null;
  let currentSkills;
  try {
    currentSkills = parseCurrentSkills(state.currentSkillsText);
  } catch (error) {
    state.skillGapError = error.message;
    feedback.textContent = error.message;
    feedback.classList.add("feedback-error");
    return;
  }
  state.skillGapLoading = true;
  button.disabled = true;
  button.textContent = "Analyzing…";
  feedback.textContent = "";
  feedback.classList.remove("feedback-error");
  try {
    const result = await analyzeSkillGap(user, {
      career_domain: state.skillGapCareer,
      current_skills: currentSkills
    });
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.skillGapResult = result;
    state.skillGapLoading = false;
    render();
    toast("Skill gap analysis is ready.", "success");
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.skillGapError = error.message || "Could not analyze your skills.";
    feedback.textContent = state.skillGapError;
    feedback.classList.add("feedback-error");
  } finally {
    if (state.user?.uid === user.uid && state.authEpoch === authEpoch) {
      state.skillGapLoading = false;
    }
    if (form.isConnected) {
      button.disabled = false;
      button.innerHTML = originalButtonMarkup;
    }
  }
}

async function handleRoadmapSubmit(form) {
  if (!form.reportValidity() || !state.user) return;
  const user = state.user;
  const authEpoch = state.authEpoch;
  const data = new FormData(form);
  const feedback = form.querySelector("[data-roadmap-feedback]");
  const button = form.querySelector('[type="submit"]');
  const originalButtonMarkup = button.innerHTML;
  state.roadmapCareer = String(data.get("career_domain") || state.roadmapCareer);
  state.roadmapTargetJob = String(data.get("target_job") || "").trim();
  state.roadmapEducation = String(data.get("education") || "").trim();
  state.roadmapExperience = String(data.get("experience") || "").trim();
  state.roadmapInterests = String(data.get("career_interests") || "").trim();
  state.roadmapDuration = String(data.get("duration"));
  state.customDurationDays = Number(data.get("custom_duration_days") || state.customDurationDays);
  state.weeklyStudyHours = Number(data.get("study_hours_per_week"));
  state.currentSkillsText = String(data.get("current_skills") || "");
  state.roadmapFocusNotes = String(data.get("focus_notes") || "");
  let currentSkills;
  try {
    currentSkills = parseCurrentSkills(state.currentSkillsText);
  } catch (error) {
    feedback.textContent = error.message;
    feedback.classList.add("feedback-error");
    return;
  }
  const request = {
    mode: "ai",
    target_job: state.roadmapTargetJob || state.roadmapCareer,
    career_domain: state.roadmapCareer,
    education: state.roadmapEducation,
    experience: state.roadmapExperience,
    career_interests: state.roadmapInterests,
    duration: state.roadmapDuration,
    current_skills: currentSkills,
    study_hours_per_week: state.weeklyStudyHours,
    focus_notes: state.roadmapFocusNotes
  };
  if (state.roadmapDuration === "custom") {
    request.custom_duration_days = state.customDurationDays;
  }
  state.roadmapCreating = true;
  button.disabled = true;
  button.textContent = "Generating roadmap…";
  feedback.textContent = "";
  feedback.classList.remove("feedback-error");
  try {
    const roadmap = await createRoadmap(user, request);
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.roadmaps = [roadmap, ...state.roadmaps.filter(
      (item) => item.roadmap_id !== roadmap.roadmap_id
    )];
    state.selectedRoadmapId = roadmap.roadmap_id;
    state.roadmapTab = "my-roadmaps";
    state.roadmapsError = null;
    state.roadmapsLoadedFor = state.user.uid;
    state.myLearningLoadedFor = null;
    state.roadmapCreating = false;
    render();
    toast(
      roadmap.generation_source === "gemini"
        ? "AI roadmap generated with Gemini and saved."
        : "Structured fallback roadmap generated and saved.",
      "success"
    );
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    feedback.textContent = error.message || "Could not generate your roadmap.";
    feedback.classList.add("feedback-error");
  } finally {
    if (state.user?.uid === user.uid && state.authEpoch === authEpoch) {
      state.roadmapCreating = false;
    }
    if (form.isConnected) {
      button.disabled = false;
      button.innerHTML = originalButtonMarkup;
    }
  }
}

async function handleRoadmapRegenerate(form) {
  if (!form.reportValidity() || !state.user) return;
  const user = state.user;
  const authEpoch = state.authEpoch;
  const roadmapId = form.dataset.roadmapId;
  const feedback = form.querySelector("[data-regenerate-feedback]");
  const button = form.querySelector('[type="submit"]');
  const originalButtonMarkup = button.innerHTML;
  state.roadmapFocusNotes = String(new FormData(form).get("focus_notes") || "");
  state.roadmapRegenerating = true;
  button.disabled = true;
  button.textContent = "Regenerating…";
  feedback.textContent = "";
  feedback.classList.remove("feedback-error");
  try {
    const roadmap = await regenerateRoadmap(user, roadmapId, {
      focus_notes: state.roadmapFocusNotes
    });
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.roadmaps = [
      roadmap,
      ...state.roadmaps.filter((item) => item.roadmap_id !== roadmap.roadmap_id)
        .map((item) => item.roadmap_id === roadmapId
          ? { ...item, status: "superseded", updated_at: roadmap.generated_at }
          : item)
    ];
    state.selectedRoadmapId = roadmap.roadmap_id;
    state.roadmapRegenerating = false;
    render();
    toast("A revised roadmap was generated.", "success");
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    feedback.textContent = error.message || "Could not regenerate your roadmap.";
    feedback.classList.add("feedback-error");
  } finally {
    if (state.user?.uid === user.uid && state.authEpoch === authEpoch) {
      state.roadmapRegenerating = false;
    }
    if (form.isConnected) {
      button.disabled = false;
      button.innerHTML = originalButtonMarkup;
    }
  }
}

function replaceRoadmap(roadmap) {
  state.roadmaps = state.roadmaps.map((item) => (
    item.roadmap_id === roadmap.roadmap_id ? roadmap : item
  ));
}

async function handleRoadmapProgress(actionButton) {
  if (!state.user) return;
  const user = state.user;
  const authEpoch = state.authEpoch;
  const roadmap = state.roadmaps.find(
    (item) => item.roadmap_id === state.selectedRoadmapId
  );
  if (!roadmap) return;
  const itemId = actionButton.dataset.itemId;
  state.roadmapUpdatingItem = itemId;
  render();
  try {
    const updated = await updateRoadmapProgress(user, roadmap.roadmap_id, {
      item_type: actionButton.dataset.itemType,
      item_id: itemId,
      completed: actionButton.dataset.completed !== "true"
    });
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    replaceRoadmap(updated);
    state.myLearningLoadedFor = null;
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    toast(error.message || "Could not update roadmap progress.", "error");
  } finally {
    if (state.user?.uid === user.uid && state.authEpoch === authEpoch) {
      state.roadmapUpdatingItem = null;
      if (["roadmap", "progress"].includes(state.route)) render();
    }
    if (actionButton.isConnected) actionButton.disabled = false;
  }
}

async function handleAuthSubmit(form) {
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const feedback = form.querySelector("[data-feedback]");
  const submitButton = form.querySelector('[type="submit"]');
  submitButton.disabled = true;
  submitButton.classList.add("is-loading");
  feedback.textContent = "";
  try {
    if (state.route === "register") {
      if (data.get("password") !== data.get("confirm")) {
        form.querySelector("#auth-confirm").setCustomValidity("Passwords do not match.");
        form.querySelector("#auth-confirm").reportValidity();
        form.querySelector("#auth-confirm").setCustomValidity("");
        return;
      }
      const result = await registerAccount(
        String(data.get("email")).trim(),
        String(data.get("password")),
        String(data.get("name")).trim()
      );
      if (result.needsEmailVerification || !result.user) {
        feedback.textContent = "Account created. Check your inbox to verify your email, then sign in.";
        feedback.classList.remove("feedback-error");
        toast("Check your email to confirm your new account.", "success");
        form.reset();
        return;
      }
      await initializeAuthenticatedSession(result.user);
      toast("Your account was created.", "success");
    } else {
      const result = await signIn(String(data.get("email")).trim(), String(data.get("password")));
      await initializeAuthenticatedSession(result.user);
      toast("You are signed in.", "success");
    }
    if (state.accountVerified) navigate("dashboard");
    else feedback.textContent = state.authError || "Your account could not be verified.";
  } catch (error) {
    feedback.textContent = authErrorMessage(error);
    feedback.classList.add("feedback-error");
  } finally {
    submitButton.disabled = false;
    submitButton.classList.remove("is-loading");
  }
}

async function handlePasswordRecoverySubmit(form) {
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const password = String(data.get("password") || "");
  const confirm = String(data.get("confirm") || "");
  const feedback = form.querySelector("[data-feedback]");
  const submitButton = form.querySelector('[type="submit"]');
  if (password !== confirm) {
    form.querySelector("#recovery-confirm").setCustomValidity("Passwords do not match.");
    form.querySelector("#recovery-confirm").reportValidity();
    form.querySelector("#recovery-confirm").setCustomValidity("");
    return;
  }
  submitButton.disabled = true;
  feedback.textContent = "";
  try {
    await updateAccountPassword(password);
    state.passwordRecoveryMode = false;
    toast("Your password has been updated.", "success");
    navigate(state.accountVerified ? "dashboard" : "login");
  } catch (error) {
    feedback.textContent = authErrorMessage(error);
    feedback.classList.add("feedback-error");
  } finally {
    submitButton.disabled = false;
  }
}

async function handleProfileSave(form) {
  if (!form.reportValidity()) return;
  if (!state.user) {
    toast("Sign in before saving your profile.", "error");
    navigate("login");
    return;
  }
  const data = new FormData(form);
  const feedback = form.querySelector("[data-feedback]");
  const button = form.querySelector('[type="submit"]');
  button.disabled = true;
  try {
    const profile = {
      ...(state.profile || {}),
      fullName: String(data.get("fullName")).trim(),
      college: String(data.get("college")).trim(),
      degree: String(data.get("degree")).trim(),
      department: String(data.get("department")).trim(),
      graduationYear: Number(data.get("graduationYear")),
      studyYear: String(data.get("studyYear")),
      interests: String(data.get("interests") || "").trim()
    };
    await updateAccountProfile(state.user, profile.fullName);
    const saved = await saveStudentProfile(state.user, profile);
    state.profile = saved?.profile || profile;
    toast("Your profile was saved to your account.", "success");
    navigate("dashboard");
  } catch (error) {
    feedback.textContent = authErrorMessage(error);
    feedback.classList.add("feedback-error");
  } finally {
    button.disabled = false;
  }
}

async function handleProfileSectionSave(form, section) {
  if (!form.reportValidity()) return;
  const user = state.user;
  if (!user || !state.accountVerified) {
    toast("Sign in before saving your profile.", "error");
    return;
  }
  const existing = state.profile || {};
  const data = new FormData(form);
  const patch = {};

  if (section === "personal") {
    patch.fullName = String(data.get("fullName") || "").trim();
    patch.phone = String(data.get("phone") || "").trim();
    patch.location = String(data.get("location") || "").trim();
    patch.bio = String(data.get("bio") || "").trim();
  } else if (section === "education") {
    patch.college = String(data.get("college") || "").trim();
    patch.degree = String(data.get("degree") || "").trim();
    patch.department = String(data.get("department") || "").trim();
    patch.studyYear = String(data.get("studyYear") || "").trim();
    patch.graduationYear = Number(data.get("graduationYear"));
  } else if (section === "professional") {
    patch.headline = String(data.get("headline") || "").trim();
    patch.currentRole = String(data.get("currentRole") || "").trim();
    const rawExp = String(data.get("experienceYears") || "").trim();
    patch.experienceYears = rawExp === "" ? null : Number(rawExp);
    patch.portfolioUrl = String(data.get("portfolioUrl") || "").trim();
    patch.linkedinUrl = String(data.get("linkedinUrl") || "").trim();
    patch.githubUrl = String(data.get("githubUrl") || "").trim();
    patch.experienceSummary = String(data.get("experienceSummary") || "").trim();
  } else if (section === "preferences") {
    const roles = [...form.querySelectorAll('input[name="targetRoles"]:checked')].map((input) => input.value);
    if (roles.length > 10) {
      state.profileSectionFeedback[section] = {
        message: "Select no more than 10 target career domains.",
        isError: true
      };
      render();
      return;
    }
    patch.targetRoles = roles;
    patch.preferredWorkMode = String(data.get("preferredWorkMode") || "").trim();
    patch.interests = String(data.get("interests") || "").trim();
    patch.careerGoal = String(data.get("careerGoal") || "").trim();
  }

  const merged = { ...existing, ...patch };
  if (!merged.fullName) {
    merged.fullName = user.displayName || user.email?.split("@")[0] || "Student";
  }

  if (section !== "education" && (!merged.college || !merged.degree || !merged.department || !merged.graduationYear || !merged.studyYear)) {
    state.profileSectionFeedback[section] = {
      message: "Please complete your Education Details first (college, degree, department, study year, and graduation year) before saving other profile sections.",
      isError: true
    };
    render();
    return;
  }

  const authEpoch = state.authEpoch;
  state.profileSavingSection = section;
  state.profileSectionFeedback[section] = null;
  render();
  try {
    if (section === "personal" && patch.fullName && patch.fullName !== user.displayName) {
      await updateAccountProfile(user, patch.fullName);
    }
    const response = await saveStudentProfile(user, merged);
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.profile = response?.profile || merged;
    state.profileSectionFeedback[section] = {
      message: "Saved to your private CareerGo profile.",
      isError: false
    };
    toast("Profile section saved.", "success");
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.profileSectionFeedback[section] = {
      message: error.message || "Could not save profile changes.",
      isError: true
    };
  } finally {
    if (state.user?.uid === user.uid && state.authEpoch === authEpoch) {
      state.profileSavingSection = null;
      render();
    }
  }
}

async function handleUserSkillSubmit(form) {
  if (!form.reportValidity()) return;
  const user = state.user;
  if (!user || !state.accountVerified) {
    toast("Sign in before managing skills.", "error");
    return;
  }
  const formData = new FormData(form);
  const skillId = form.dataset.skillId || state.editingSkillId || null;
  const rawExp = String(formData.get("experience_years") || "").trim();
  const payload = {
    skill_name: String(formData.get("skill_name") || "").trim(),
    category: String(formData.get("category") || "Programming Languages"),
    proficiency_level: String(formData.get("proficiency_level") || "Intermediate"),
    experience_years: rawExp === "" ? null : Number(rawExp),
    is_primary: Boolean(form.querySelector('input[name="is_primary"]')?.checked)
  };
  if (!payload.skill_name) {
    state.skillFormError = "Enter a skill name.";
    render();
    return;
  }

  const authEpoch = state.authEpoch;
  state.skillSubmitting = true;
  state.skillFormError = null;
  render();
  try {
    const response = skillId
      ? await updateUserSkill(user, skillId, payload)
      : await createUserSkill(user, payload);
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    const skills = Array.isArray(response?.skills) ? response.skills : state.userSkills;
    state.userSkills = skills;
    state.userSkillsSummary = response?.summary || computeUserSkillsSummary(skills);
    state.userSkillsLoadedFor = user.uid;
    state.skillFormOpen = false;
    state.editingSkillId = null;
    state.skillFormError = null;
    toast(skillId ? `${payload.skill_name} updated.` : `${payload.skill_name} added to My Skills.`, "success");
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.skillFormError = error.message || "Could not save skill.";
  } finally {
    if (state.user?.uid === user.uid && state.authEpoch === authEpoch) {
      state.skillSubmitting = false;
      render();
    }
  }
}

function updateUploadProgressDom(prefix, percent, labelText = null) {
  const container = document.querySelector(`#${prefix}-upload-progress`);
  if (!container) return;
  container.hidden = false;
  const clamped = Math.min(100, Math.max(0, Math.round(Number(percent) || 0)));
  const pctEl = container.querySelector(`[data-${prefix === "resume" ? "resume" : "private"}-progress-pct]`);
  const fillEl = container.querySelector(`[data-${prefix === "resume" ? "resume" : "private"}-progress-fill]`);
  const labelEl = container.querySelector(`[data-${prefix === "resume" ? "resume" : "private"}-progress-label]`);
  const trackEl = container.querySelector('[role="progressbar"]');
  if (pctEl) pctEl.textContent = `${clamped}%`;
  if (fillEl) fillEl.style.width = `${clamped}%`;
  if (trackEl) trackEl.setAttribute("aria-valuenow", String(clamped));
  if (labelEl && labelText) labelEl.textContent = labelText;
}

async function handleResumeUpload(form) {
  const fileInput = form.querySelector("#resume-file");
  const file = fileInput?.files?.[0] || state.selectedResumeFile;
  const button = form.querySelector('[type="submit"]');
  const feedback = form.querySelector("[data-feedback]");
  const user = state.user;
  if (!user || !state.accountVerified) {
    toast("Sign in before uploading a resume.", "error");
    return;
  }
  const validationError = validateClientFile(file, {
    allowedExtensions: [".pdf", ".docx", ".txt"],
    maxBytes: 10 * 1024 * 1024,
    label: "Resume"
  });
  if (validationError) {
    state.resumeUploadError = validationError;
    state.resumeUploadSuccessName = null;
    if (feedback) {
      feedback.textContent = validationError;
      feedback.classList.add("feedback-error");
      feedback.classList.remove("feedback-success");
    }
    toast(validationError, "error");
    return;
  }

  const authEpoch = state.authEpoch;
  state.resumeUploading = true;
  state.resumeUploadProgress = 5;
  state.resumeUploadError = null;
  state.resumeUploadSuccessName = null;
  if (button) {
    button.disabled = true;
    button.classList.add("is-loading");
  }
  const uploadBox = form.querySelector("#resume-upload-box");
  if (uploadBox) uploadBox.classList.add("is-disabled");
  if (feedback) {
    feedback.textContent = `Uploading "${file.name}" privately…`;
    feedback.classList.remove("feedback-error", "feedback-success");
  }
  updateUploadProgressDom("resume", 5, `Uploading ${file.name}…`);

  try {
    const resume = await uploadResumeToApi(user, file, {
      onProgress: (pct) => {
        state.resumeUploadProgress = pct;
        updateUploadProgressDom(
          "resume",
          pct,
          pct >= 100 ? "Saving resume to your profile…" : `Uploading ${file.name}…`
        );
      }
    });
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    const uploadedName = resume?.original_name || resume?.originalName || file.name;
    state.resumes = await listOwnResumes(user);
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.resumesLoadedFor = user.uid;
    state.privateFilesLoadedFor = null;
    state.selectedResumeFile = null;
    state.resumeUploading = false;
    state.resumeUploadProgress = 100;
    state.resumeUploadError = null;
    state.resumeUploadSuccessName = uploadedName;
    if (state.resumes.length > 0 && !state.interviewSelectedResumeId) {
      state.interviewSelectedResumeId = state.resumes[0].id;
    }
    form.reset();
    render();
    toast(`${uploadedName} was uploaded to your private account.`, "success");
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    const errMsg = error?.message || "Resume upload failed. Please try again.";
    state.resumeUploading = false;
    state.resumeUploadProgress = 0;
    state.resumeUploadError = errMsg;
    state.resumeUploadSuccessName = null;
    const progressEl = form.querySelector("#resume-upload-progress");
    if (progressEl) progressEl.hidden = true;
    if (feedback) {
      feedback.textContent = errMsg;
      feedback.classList.add("feedback-error");
      feedback.classList.remove("feedback-success");
    }
    toast(errMsg, "error");
  } finally {
    if (state.user?.uid === user.uid && state.authEpoch === authEpoch) {
      state.resumeUploading = false;
      if (button) {
        button.disabled = false;
        button.classList.remove("is-loading");
      }
      if (uploadBox) uploadBox.classList.remove("is-disabled");
    }
  }
}

async function handleResumeAnalysis(resumeId) {
  const user = state.user;
  if (!user || !state.accountVerified) {
    toast("Sign in before analyzing a resume.", "error");
    return;
  }
  const resume = state.resumes.find((item) => item.id === resumeId);
  if (!resume) {
    toast("That resume is no longer in your account.", "error");
    return;
  }
  const careerDomains = [...document.querySelectorAll('input[name="resume-career-domain"]:checked')]
    .map((input) => input.value);
  if (careerDomains.length < 1 || careerDomains.length > 5) {
    toast("Choose between one and five career roles before analysis.", "error");
    return;
  }
  const authEpoch = state.authEpoch;
  state.resumeAnalysisLoadingId = resumeId;
  state.resumeAnalysisError = null;
  render();
  try {
    const analysis = await analyzeResume(user, resumeId, careerDomains);
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.resumeAnalysis = analysis;
    state.resumes = state.resumes.map((item) => (
      item.id === resumeId ? { ...item, analysis } : item
    ));
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.resumeAnalysisError = error.message || "Resume analysis failed.";
  } finally {
    if (state.user?.uid === user.uid && state.authEpoch === authEpoch) {
      state.resumeAnalysisLoadingId = null;
      render();
    }
  }
}

async function handleJobDescriptionSubmit(form) {
  if (!form.reportValidity()) return;
  const user = state.user;
  if (!user || !state.accountVerified) {
    toast("Sign in before analyzing a job description.", "error");
    return;
  }
  const formData = new FormData(form);
  const description = String(formData.get("description") || "").trim();
  const resumeId = String(formData.get("resume_id") || "").trim() || null;
  const button = form.querySelector('[type="submit"]');
  const feedback = form.querySelector("[data-job-feedback]");
  const authEpoch = state.authEpoch;
  state.jobAnalysisLoading = true;
  state.jobAnalysisError = null;
  feedback.textContent = "";
  feedback.classList.remove("feedback-error");
  button.disabled = true;
  button.textContent = "Analyzing…";
  try {
    const analysis = await analyzeJobDescription(user, { description, resume_id: resumeId });
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.jobAnalysis = analysis;
    state.selectedJobDescriptionId = analysis.analysis_id;
    state.jobDescriptions = [
      analysis,
      ...state.jobDescriptions.filter((item) => item.analysis_id !== analysis.analysis_id)
    ];
    state.jobDescriptionsLoadedFor = user.uid;
    form.reset();
    render();
    toast("Job description analyzed and saved privately.", "success");
  } catch (error) {
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    state.jobAnalysisError = error.message || "Job description analysis failed.";
    feedback.textContent = state.jobAnalysisError;
    feedback.classList.add("feedback-error");
    const results = document.querySelector("#job-description-results");
    if (results) results.innerHTML = jobAnalysisMarkup(null);
  } finally {
    if (state.user?.uid === user.uid && state.authEpoch === authEpoch) {
      state.jobAnalysisLoading = false;
      render();
    }
  }
}

async function handleGoogleSignIn(button) {
  button.disabled = true;
  button.classList.add("is-loading");
  try {
    const result = await signInWithGoogle();
    if (result?.redirected) {
      return;
    }
    if (result?.user) {
      await initializeAuthenticatedSession(result.user);
      if (state.accountVerified) navigate("dashboard");
      else toast(state.authError || "Your account could not be verified.", "error");
    }
  } catch (error) {
    toast(authErrorMessage(error), "error");
  } finally {
    button.disabled = false;
    button.classList.remove("is-loading");
  }
}

async function handleResumeAction(action, resumeId) {
  const resume = state.resumes.find((item) => item.id === resumeId);
  if (!resume) {
    toast("That resume is no longer in your account.", "error");
    return;
  }
  if (action === "preview-resume") {
    openDocumentViewer(state.user, resume, {
      isResume: true,
      onDownload: async (doc) => handleResumeAction("download-resume", doc.id),
      onToast: toast
    });
    return;
  }
  if (action === "download-resume") {
    try {
      const file = await downloadPrivateResume(resume);
      const objectUrl = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = resume.originalName;
      document.body.append(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (error) {
      toast(authErrorMessage(error), "error");
    }
    return;
  }
  if (action === "analyze-resume") {
    await handleResumeAnalysis(resumeId);
    return;
  }
  if (action === "view-resume-analysis") {
    state.resumeAnalysis = resume.analysis || null;
    state.resumeAnalysisError = state.resumeAnalysis ? null : "No saved analysis is available for this resume.";
    const results = document.querySelector("#resume-analysis-results");
    if (results) results.innerHTML = resumeAnalysisMarkup(state.resumeAnalysis);
    results?.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  state.pendingResumeDelete = resumeId;
  showDialog("Delete this private resume?", "The file and its metadata will be permanently removed from your account.", [
    { label: "Cancel", action: "close" },
    { label: "Delete resume", action: "delete-resume", primary: true }
  ]);
}

async function handlePrivateFileUpload(form) {
  const feedback = form.querySelector("[data-private-file-feedback]");
  const fileInput = form.querySelector('input[name="file"]');
  const categoryInput = form.querySelector('select[name="category"]');
  const titleInput = form.querySelector('input[name="title"]');
  const button = form.querySelector('[type="submit"]');
  const uploadBox = form.querySelector("#private-file-upload-box");
  const file = fileInput?.files?.[0] || state.selectedPrivateFile;
  if (!state.user) {
    toast("Sign in before uploading files.", "error");
    return;
  }
  const category = categoryInput?.value || "learning-materials";
  const categoryRules = {
    resumes: { allowedExtensions: [".pdf", ".docx", ".txt"], maxBytes: 10 * 1024 * 1024, label: "Resume" },
    certificates: { allowedExtensions: [".pdf", ".png", ".jpg", ".jpeg", ".webp"], maxBytes: 10 * 1024 * 1024, label: "Certificate" },
    "learning-materials": { allowedExtensions: [".pdf", ".docx", ".txt", ".png", ".jpg", ".jpeg", ".webp"], maxBytes: 15 * 1024 * 1024, label: "Learning material" },
    "course-thumbnails": { allowedExtensions: [".png", ".jpg", ".jpeg", ".webp"], maxBytes: 5 * 1024 * 1024, label: "Course thumbnail" }
  }[category] || { allowedExtensions: [".pdf", ".docx", ".txt", ".png", ".jpg", ".jpeg", ".webp"], maxBytes: 15 * 1024 * 1024, label: "File" };

  const validationError = validateClientFile(file, categoryRules);
  if (validationError) {
    state.privateFileUploadError = validationError;
    state.privateFileUploadSuccessName = null;
    if (feedback) {
      feedback.textContent = validationError;
      feedback.classList.add("feedback-error");
      feedback.classList.remove("feedback-success");
    }
    toast(validationError, "error");
    return;
  }

  const user = state.user;
  const authEpoch = state.authEpoch;
  state.privateFileUploading = true;
  state.privateFileUploadProgress = 5;
  state.privateFileUploadError = null;
  state.privateFileUploadSuccessName = null;
  if (button) button.disabled = true;
  if (uploadBox) uploadBox.classList.add("is-disabled");
  if (feedback) {
    feedback.textContent = `Uploading "${file.name}" privately…`;
    feedback.classList.remove("feedback-error", "feedback-success");
  }
  updateUploadProgressDom("private-file", 5, `Uploading ${file.name}…`);

  try {
    const uploaded = await uploadPrivateFile(user, {
      file,
      category,
      title: titleInput?.value?.trim() || "",
      onProgress: (pct) => {
        state.privateFileUploadProgress = pct;
        updateUploadProgressDom(
          "private-file",
          pct,
          pct >= 100 ? "Finalizing private upload…" : `Uploading ${file.name}…`
        );
      }
    });
    if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
    const uploadedName = uploaded?.original_name || uploaded?.originalName || file.name;
    state.privateFiles = [uploaded, ...state.privateFiles.filter((item) => (item.file_id || item.id) !== (uploaded.file_id || uploaded.id))];
    if (uploaded.category === "resumes") {
      state.resumes = [uploaded, ...state.resumes.filter((item) => item.id !== uploaded.id)];
    }
    state.selectedPrivateFile = null;
    state.privateFileUploading = false;
    state.privateFileUploadProgress = 100;
    state.privateFileUploadError = null;
    state.privateFileUploadSuccessName = uploadedName;
    form.reset();
    toast(`${uploadedName} uploaded privately.`, "success");
    render();
  } catch (error) {
    const errMsg = authErrorMessage(error);
    state.privateFileUploading = false;
    state.privateFileUploadProgress = 0;
    state.privateFileUploadError = errMsg;
    state.privateFileUploadSuccessName = null;
    const progressEl = form.querySelector("#private-file-upload-progress");
    if (progressEl) progressEl.hidden = true;
    if (feedback) {
      feedback.textContent = errMsg;
      feedback.classList.add("feedback-error");
      feedback.classList.remove("feedback-success");
    }
    toast(errMsg, "error");
  } finally {
    state.privateFileUploading = false;
    if (button) button.disabled = false;
    if (uploadBox) uploadBox.classList.remove("is-disabled");
  }
}

async function handlePrivateFileAction(action, fileId) {
  const record = state.privateFiles.find((item) => (item.file_id || item.id) === fileId);
  if (!record) {
    toast("That file is no longer in your account.", "error");
    return;
  }
  if (action === "preview-private-file") {
    openDocumentViewer(state.user, record, {
      isResume: record.category === "resumes",
      onDownload: async (doc) => handlePrivateFileAction("download-private-file", doc.file_id || doc.id),
      onToast: toast
    });
    return;
  }
  if (action === "download-private-file") {
    try {
      const blob = await downloadPrivateFile(state.user, record);
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = record.originalName || "file";
      document.body.append(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (error) {
      toast(authErrorMessage(error), "error");
    }
    return;
  }
  state.pendingPrivateFileDelete = fileId;
  showDialog("Delete this private file?", "The file object and its metadata will be permanently removed from your account.", [
    { label: "Cancel", action: "close" },
    { label: "Delete file", action: "delete-private-file", primary: true }
  ]);
}

function handleJobDescriptionAction(action, analysisId) {
  const analysis = state.jobDescriptions.find((item) => item.analysis_id === analysisId);
  if (!analysis) {
    toast("That analysis is no longer in your account.", "error");
    return;
  }
  if (action === "select-job-analysis") {
    state.selectedJobDescriptionId = analysisId;
    state.jobAnalysis = analysis;
    state.jobAnalysisError = null;
    render();
    return;
  }
  state.pendingJobDescriptionDelete = analysisId;
  showDialog("Delete this saved analysis?", "The job description and its analysis will be permanently removed from your account.", [
    { label: "Cancel", action: "close" },
    { label: "Delete analysis", action: "delete-job-description", primary: true }
  ]);
}

function splitList(value) {
  return String(value || "").split(/[,;\n]/).map((item) => item.trim()).filter(Boolean);
}

document.addEventListener("click", async (event) => {
  const routeButton = event.target.closest("[data-route]");
  if (routeButton) {
    event.preventDefault();
    if (routeButton.dataset.route === "roadmap" && state.route === "skills") {
      const careerInput = document.querySelector("#skill-gap-career");
      const currentSkillsInput = document.querySelector("#skill-gap-current");
      if (careerInput) {
        state.skillGapCareer = careerInput.value;
        state.roadmapCareer = careerInput.value;
      } else if (state.skillGapResult) {
        state.roadmapCareer = state.skillGapCareer;
      }
      if (currentSkillsInput) state.currentSkillsText = currentSkillsInput.value;
    }
    navigate(routeButton.dataset.route);
    return;
  }
  const actionButton = event.target.closest("[data-action]");
  if (!actionButton) return;
  switch (actionButton.dataset.action) {
    case "unavailable":
      showDialog("Service not connected", "This action needs an authenticated backend endpoint. Nothing was changed.");
      break;
    case "notifications":
      showDialog("Notifications unavailable", "Notifications will appear here when an authenticated notification service is connected.");
      break;
    case "google-signin":
      await handleGoogleSignIn(actionButton);
      break;
    case "retry-auth":
      if (!isSupabaseConfigured()) {
        await bootstrapSupabaseAuth(true);
      } else if (state.user) {
        await initializeAuthenticatedSession(state.user);
      } else {
        navigate("login");
      }
      break;
    case "replace-resume": {
      const box = document.querySelector("#resume-upload-box");
      if (box) {
        box.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      const input = document.querySelector("#resume-file");
      if (input) input.focus();
      toast("Choose a new PDF, DOCX, or TXT resume file above to upload your updated version.", "info");
      break;
    }
    case "preview-resume":
    case "download-resume":
    case "delete-resume":
    case "analyze-resume":
    case "view-resume-analysis":
      await handleResumeAction(actionButton.dataset.action, actionButton.dataset.resumeId);
      break;
    case "select-job-analysis":
    case "delete-job-description":
      handleJobDescriptionAction(actionButton.dataset.action, actionButton.dataset.analysisId);
      break;
    case "retry-job-descriptions":
      state.jobDescriptionsLoadedFor = null;
      state.jobDescriptionsError = null;
      render();
      break;
    case "retry-resumes":
      state.resumesLoadedFor = null;
      state.resumesError = null;
      render();
      break;
    case "retry-private-files":
      state.privateFilesLoadedFor = null;
      state.privateFilesError = null;
      render();
      break;
    case "filter-private-files":
      state.privateFilesCategory = actionButton.dataset.fileCategory || "all";
      render();
      break;
    case "preview-private-file":
    case "download-private-file":
    case "delete-private-file":
      await handlePrivateFileAction(actionButton.dataset.action, actionButton.dataset.fileId);
      break;
    case "switch-profile-section": {
      const nextSection = actionButton.dataset.profileSection || "personal";
      if (nextSection !== state.profileSection) {
        state.profileSection = nextSection;
        const hash = routeHashForState("profile");
        if (location.hash !== hash) {
          history.pushState({ route: "profile", profileSection: nextSection }, "", hash);
        }
        render();
      }
      break;
    }
    case "open-profile-section":
      navigate("profile", { profileSection: actionButton.dataset.profileSection || "personal" });
      break;
    case "load-more-courses":
      state.coursesVisibleCount = (state.coursesVisibleCount || 12) + 12;
      render();
      break;
    case "load-more-skills":
      state.skillsVisibleCount = (state.skillsVisibleCount || 12) + 12;
      render();
      break;
    case "load-more-interviews":
      state.interviewsVisibleCount = (state.interviewsVisibleCount || 10) + 10;
      render();
      break;
    case "load-more-roadmaps":
      state.roadmapsVisibleCount = (state.roadmapsVisibleCount || 10) + 10;
      render();
      break;
    case "start-resume-mock-interview":
      state.interviewUseResume = true;
      if (state.resumes[0]?.id) state.interviewSelectedResumeId = state.resumes[0].id;
      stopInterviewTimer();
      state.interviewSession = null;
      state.interviewShowFeedback = false;
      state.interviewActionError = null;
      navigate("interviews");
      break;
    case "open-add-skill":
      state.skillFormOpen = true;
      state.editingSkillId = null;
      state.skillFormError = null;
      render();
      document.querySelector("#skill-name-input")?.focus();
      break;
    case "edit-user-skill":
      state.editingSkillId = actionButton.dataset.skillId || null;
      state.skillFormOpen = true;
      state.skillFormError = null;
      render();
      document.querySelector("#skill-name-input")?.focus();
      break;
    case "cancel-skill-form":
      state.skillFormOpen = false;
      state.editingSkillId = null;
      state.skillFormError = null;
      render();
      break;
    case "delete-user-skill": {
      const skill = state.userSkills.find((item) => item.id === actionButton.dataset.skillId);
      if (!skill) {
        toast("That skill is no longer in your profile.", "error");
        break;
      }
      state.pendingSkillDelete = skill.id;
      showDialog(
        `Delete "${skill.skill_name}"?`,
        "This skill will be permanently removed from your CareerGo profile.",
        [
          { label: "Cancel", action: "close" },
          { label: "Delete skill", action: "delete-user-skill", primary: true }
        ]
      );
      break;
    }
    case "retry-user-skills":
      state.userSkillsLoadedFor = null;
      state.userSkillsError = null;
      render();
      break;
    case "reset-skill-filters":
      state.skillFilters = { q: "", category: "all", primaryOnly: false };
      render();
      break;
    case "retry-interviews":
      state.interviewsLoadedFor = null;
      state.interviewsError = null;
      render();
      break;
    case "new-interview":
      state.interviewViewEpoch += 1;
      stopInterviewTimer();
      interviewRecognition?.abort();
      interviewRecognition = null;
      state.interviewSpeechListening = false;
      state.interviewSession = null;
      state.interviewSessionLoading = false;
      state.interviewStarting = false;
      state.interviewAnswerSubmitting = false;
      state.interviewFollowupLoading = false;
      state.interviewReportLoading = false;
      state.interviewSessionError = null;
      state.interviewActionError = null;
      state.interviewAnswerText = "";
      state.interviewShowFeedback = false;
      render();
      break;
    case "open-interview":
      await openInterviewSession(actionButton.dataset.interviewId);
      break;
    case "continue-interview": {
      state.interviewShowFeedback = false;
      state.interviewActionError = null;
      const next = getNextUnansweredQuestion(state.interviewSession);
      state.interviewAnswerText = (state.interviewSession && next)
        ? loadInterviewDraft(state.interviewSession.interview_id, next.question.question_id)
        : "";
      render();
      break;
    }
    case "accept-interview-followup":
      await handleAcceptInterviewFollowup(actionButton.dataset.questionId);
      break;
    case "end-interview-early":
      handleEndInterviewEarly();
      break;
    case "complete-interview":
      await handleInterviewCompletion();
      break;
    case "toggle-interview-speech":
      toggleInterviewSpeechInput();
      break;
    case "delete-interview": {
      const interview = state.interviews.find(
        (item) => item.interview_id === actionButton.dataset.interviewId
      );
      if (!interview) {
        toast("That interview session is no longer in your history.", "error");
        break;
      }
      state.pendingInterviewDelete = interview.interview_id;
      showDialog(
        "Delete this interview session?",
        "The questions, your answers, feedback, and report will be permanently removed.",
        [
          { label: "Cancel", action: "close" },
          { label: "Delete session", action: "delete-interview", primary: true }
        ]
      );
      break;
    }
    case "select-roadmap":
      state.selectedRoadmapId = actionButton.dataset.roadmapId;
      state.roadmapTab = "my-roadmaps";
      render();
      break;
    case "resume-roadmap":
      state.selectedRoadmapId = actionButton.dataset.roadmapId;
      state.roadmapTab = "my-roadmaps";
      navigate("roadmap");
      break;
    case "switch-roadmap-tab":
      state.roadmapTab = actionButton.dataset.tab || "explore";
      render();
      break;
    case "filter-roadmap-status":
      state.roadmapStatusFilter = actionButton.dataset.status || "all";
      render();
      break;
    case "preview-catalog-path":
      state.previewCatalogPathId = actionButton.dataset.pathId;
      render();
      break;
    case "close-catalog-preview":
      state.previewCatalogPathId = null;
      render();
      break;
    case "start-catalog-roadmap":
      await handleStartPredefinedRoadmap(actionButton.dataset.pathId);
      break;
    case "archive-roadmap":
      await handleRoadmapStatusChange(actionButton.dataset.roadmapId, "archived");
      break;
    case "reactivate-roadmap":
      await handleRoadmapStatusChange(actionButton.dataset.roadmapId, "active");
      break;
    case "confirm-delete-roadmap":
      state.pendingRoadmapDelete = actionButton.dataset.roadmapId;
      showDialog(
        "Delete this roadmap?",
        "This roadmap and its tracked task progress will be permanently deleted from your account.",
        [
          { label: "Cancel", action: "close" },
          { label: "Delete roadmap", action: "delete-roadmap", primary: true }
        ]
      );
      break;
    case "open-course-detail":
      await openCourseDetail(actionButton.dataset.courseId, actionButton.dataset.returnRoute || null);
      break;
    case "close-course-detail":
      state.selectedCourseId = null;
      state.selectedCourseDetail = null;
      state.courseReturnRoute = null;
      render();
      break;
    case "back-to-roadmap-from-course":
      state.courseReturnRoute = null;
      state.roadmapTab = state.selectedRoadmapId ? "my-roadmaps" : "explore";
      navigate("roadmap");
      break;
    case "open-roadmap-path-from-course":
      state.roadmapTab = "explore";
      state.previewCatalogPathId = actionButton.dataset.pathId;
      navigate("roadmap");
      break;
    case "toggle-save-course":
      await handleCourseSaveToggle(actionButton.dataset.courseId, actionButton.dataset.saved === "true");
      break;
    case "set-course-progress":
      await handleCourseProgressAction(actionButton.dataset.courseId, actionButton.dataset.status);
      break;
    case "filter-courses-state":
      state.coursesFilters.state = actionButton.dataset.state || "all";
      render();
      break;
    case "reset-course-filters":
      state.coursesFilters = { q: "", category: "all", difficulty: "all", pricing: "all", provider: "all", state: "all" };
      render();
      break;
    case "reset-roadmap-filters":
      state.roadmapCatalogFilters = { q: "", category: "all", difficulty: "all", technology: "all" };
      render();
      break;
    case "retry-courses":
      state.coursesLoadedFor = null;
      state.coursesError = null;
      render();
      break;
    case "retry-roadmap-catalog":
      state.roadmapCatalogLoadedFor = null;
      state.roadmapCatalogError = null;
      render();
      break;
    case "retry-my-learning":
      state.myLearningLoadedFor = null;
      state.myLearningError = null;
      render();
      break;
    case "toggle-roadmap-item":
      await handleRoadmapProgress(actionButton);
      break;
    case "retry-roadmaps":
      state.roadmapsLoadedFor = null;
      state.roadmapsError = null;
      render();
      break;
    case "retry-career-recommendations":
      state.careerRecommendationsLoadedFor = null;
      state.careerRecommendationsError = null;
      render();
      break;
    case "reset-password": {
      const emailInput = document.querySelector("#auth-email");
      if (!emailInput.reportValidity()) return;
      try {
        await sendPasswordReset(emailInput.value.trim());
        toast("If the account exists, CareerGo will send password reset instructions.", "success");
      } catch (error) {
        toast(authErrorMessage(error), "error");
      }
      break;
    }
    case "sign-out":
      showDialog("Sign out?", "You can sign back in to access your account.", [
        { label: "Cancel", action: "close" },
        { label: "Sign out", action: "sign-out", primary: true }
      ]);
      break;
    case "open-delete-account":
      state.deleteAccountOpen = true;
      state.deleteAccountConfirmText = "";
      state.deleteAccountError = null;
      render();
      document.querySelector("#delete-account-confirm")?.focus();
      break;
    case "cancel-delete-account":
      state.deleteAccountOpen = false;
      state.deleteAccountConfirmText = "";
      state.deleteAccountError = null;
      render();
      break;
  }
});

document.addEventListener("change", (event) => {
  if (event.target.id === "resume-file") {
    const picked = event.target.files?.[0] || null;
    state.selectedResumeFile = picked;
    state.resumeUploadSuccessName = null;
    const validationErr = picked
      ? validateClientFile(picked, { allowedExtensions: [".pdf", ".docx", ".txt"], maxBytes: 10 * 1024 * 1024, label: "Resume" })
      : null;
    state.resumeUploadError = validationErr;
    const box = document.querySelector("#resume-upload-box");
    const titleEl = box?.querySelector("[data-resume-file-title]");
    const metaEl = box?.querySelector("[data-resume-file-meta]");
    const badgeEl = box?.querySelector("[data-resume-file-badge]");
    const feedback = event.target.closest("form")?.querySelector("[data-feedback]");
    if (box) box.classList.toggle("has-file", Boolean(picked && !validationErr));
    if (titleEl) titleEl.textContent = picked ? picked.name : "Tap to choose resume from your device";
    if (metaEl) metaEl.textContent = picked ? `${formatFileSize(picked.size)} · ${validationErr ? "Invalid file" : "Ready to upload"}` : "Supports PDF, DOCX, and TXT from Downloads or Documents (max 10 MB)";
    if (badgeEl) badgeEl.textContent = picked ? "Change file" : "Choose file";
    if (feedback) {
      feedback.textContent = validationErr || "";
      feedback.classList.toggle("feedback-error", Boolean(validationErr));
      feedback.classList.remove("feedback-success");
    }
    return;
  }
  if (event.target.id === "private-file-input") {
    const picked = event.target.files?.[0] || null;
    state.selectedPrivateFile = picked;
    state.privateFileUploadSuccessName = null;
    state.privateFileUploadError = null;
    const box = document.querySelector("#private-file-upload-box");
    const titleEl = box?.querySelector("[data-private-file-title]");
    const metaEl = box?.querySelector("[data-private-file-meta]");
    const badgeEl = box?.querySelector("[data-private-file-badge]");
    const feedback = event.target.closest("form")?.querySelector("[data-private-file-feedback]");
    if (box) box.classList.toggle("has-file", Boolean(picked));
    if (titleEl) titleEl.textContent = picked ? picked.name : "Tap to choose a file from your device";
    if (metaEl) metaEl.textContent = picked ? `${formatFileSize(picked.size)} · Ready to upload` : "Supports PDF, DOCX, TXT, PNG, JPG, and WebP";
    if (badgeEl) badgeEl.textContent = picked ? "Change file" : "Choose file";
    if (feedback) {
      feedback.textContent = "";
      feedback.classList.remove("feedback-error", "feedback-success");
    }
    return;
  }
  if (event.target.name === "resume-career-domain") {
    state.resumeCareerDomains = [...document.querySelectorAll('input[name="resume-career-domain"]:checked')]
      .map((input) => input.value);
    if (state.resumeCareerDomains.length > 5) {
      event.target.checked = false;
      state.resumeCareerDomains = [...document.querySelectorAll('input[name="resume-career-domain"]:checked')]
        .map((input) => input.value);
      toast("Choose no more than five career roles.", "error");
    }
    return;
  }
  if (event.target.id === "roadmap-career") {
    state.roadmapCareer = event.target.value;
    return;
  }
  if (event.target.id === "roadmap-target-job") {
    state.roadmapTargetJob = event.target.value;
    return;
  }
  if (event.target.id === "roadmap-catalog-category") {
    state.roadmapCatalogFilters.category = event.target.value;
    render();
    return;
  }
  if (event.target.id === "roadmap-catalog-difficulty") {
    state.roadmapCatalogFilters.difficulty = event.target.value;
    render();
    return;
  }
  if (event.target.id === "roadmap-catalog-technology") {
    state.roadmapCatalogFilters.technology = event.target.value;
    render();
    return;
  }
  if (event.target.id === "courses-category-filter") {
    state.coursesFilters.category = event.target.value;
    render();
    return;
  }
  if (event.target.id === "courses-difficulty-filter") {
    state.coursesFilters.difficulty = event.target.value;
    render();
    return;
  }
  if (event.target.id === "courses-pricing-filter") {
    state.coursesFilters.pricing = event.target.value;
    render();
    return;
  }
  if (event.target.id === "courses-provider-filter") {
    state.coursesFilters.provider = event.target.value;
    render();
    return;
  }
  if (event.target.id === "skill-gap-career") {
    state.skillGapCareer = event.target.value;
    state.roadmapCareer = event.target.value;
    state.skillGapResult = null;
    state.skillGapError = null;
    document.querySelector(".skill-gap-results")?.remove();
    const feedback = document.querySelector("[data-skill-gap-feedback]");
    if (feedback) {
      feedback.textContent = "";
      feedback.classList.remove("feedback-error");
    }
    return;
  }
  if (event.target.id === "skills-category-filter") {
    state.skillFilters.category = event.target.value;
    render();
    return;
  }
  if (event.target.id === "skills-primary-filter") {
    state.skillFilters.primaryOnly = Boolean(event.target.checked);
    render();
    return;
  }
  if (event.target.id !== "roadmap-duration") return;
  const customField = document.querySelector("#custom-duration-field");
  const customDays = document.querySelector("#roadmap-custom-days");
  const isCustom = event.target.value === "custom";
  customField.hidden = !isCustom;
  customDays.required = isCustom;
  state.roadmapDuration = event.target.value;
});

document.addEventListener("input", (event) => {
  if (event.target.id === "skills-search-input") {
    state.skillFilters.q = event.target.value;
    state.skillsVisibleCount = 12;
    window.clearTimeout(searchDebounceTimers.get("skills"));
    searchDebounceTimers.set("skills", window.setTimeout(() => {
      const container = document.querySelector("#skills-results-container");
      if (container) container.innerHTML = renderFilteredSkillsGridMarkup();
    }, 150));
    return;
  }
  if (event.target.id === "roadmap-catalog-search") {
    state.roadmapCatalogFilters.q = event.target.value;
    window.clearTimeout(searchDebounceTimers.get("roadmap-catalog"));
    searchDebounceTimers.set("roadmap-catalog", window.setTimeout(() => {
      const f = state.roadmapCatalogFilters;
      const filtered = state.roadmapCatalog.filter((item) => {
        if (f.q) {
          const q = f.q.toLowerCase();
          const hay = [item.title, item.overview, item.category, ...(item.technologies || []), ...(item.career_outcomes || [])].join(" ").toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (f.category !== "all" && item.category !== f.category) return false;
        if (f.difficulty !== "all" && item.difficulty !== f.difficulty) return false;
        if (f.technology !== "all" && !(item.technologies || []).includes(f.technology)) return false;
        return true;
      });
      const countEl = document.querySelector("#roadmap-catalog-count");
      if (countEl) countEl.textContent = `Showing ${filtered.length} of ${state.roadmapCatalog.length} curated learning roadmaps.`;
      const container = document.querySelector("#roadmap-catalog-results");
      if (container) container.innerHTML = roadmapCatalogCardsMarkup(filtered);
    }, 150));
    return;
  }
  if (event.target.id === "courses-search-input") {
    state.coursesFilters.q = event.target.value;
    state.coursesVisibleCount = 12;
    window.clearTimeout(searchDebounceTimers.get("courses"));
    searchDebounceTimers.set("courses", window.setTimeout(() => {
      const filtered = getFilteredCourses();
      const countEl = document.querySelector("#courses-count-label");
      if (countEl) countEl.textContent = `Showing ${filtered.length} verified courses. External links open directly on the original provider's website.`;
      const container = document.querySelector("#courses-results-container");
      if (container) container.innerHTML = coursesResultsMarkup(filtered);
    }, 150));
    return;
  }
  if (event.target.id === "skill-gap-current") {
    state.currentSkillsText = event.target.value;
    state.skillGapResult = null;
    state.skillGapError = null;
    document.querySelector(".skill-gap-results")?.remove();
    const feedback = document.querySelector("[data-skill-gap-feedback]");
    if (feedback) {
      feedback.textContent = "";
      feedback.classList.remove("feedback-error");
    }
    return;
  }
  if (event.target.id === "roadmap-current-skills") {
    state.currentSkillsText = event.target.value;
  } else if (event.target.id === "roadmap-education") {
    state.roadmapEducation = event.target.value;
  } else if (event.target.id === "roadmap-experience") {
    state.roadmapExperience = event.target.value;
  } else if (event.target.id === "roadmap-interests") {
    state.roadmapInterests = event.target.value;
  } else if (event.target.id === "roadmap-focus") {
    state.roadmapFocusNotes = event.target.value;
  } else if (event.target.id === "roadmap-study-hours") {
    state.weeklyStudyHours = Number(event.target.value);
  } else if (event.target.id === "roadmap-custom-days") {
    state.customDurationDays = Number(event.target.value);
  } else if (event.target.id === "roadmap-focus-notes") {
    state.roadmapFocusNotes = event.target.value;
  } else if (event.target.id === "interview-answer") {
    state.interviewAnswerText = event.target.value;
    const next = getNextUnansweredQuestion(state.interviewSession);
    if (state.interviewSession && next) {
      saveInterviewDraft(state.interviewSession.interview_id, next.question.question_id, state.interviewAnswerText);
    }
  } else if (event.target.id === "delete-account-confirm") {
    state.deleteAccountConfirmText = event.target.value;
    state.deleteAccountError = null;
    const submitBtn = document.querySelector("#delete-account-submit");
    if (submitBtn && !state.deleteAccountSubmitting) {
      submitBtn.disabled = state.deleteAccountConfirmText.trim() !== "DELETE";
    }
  }
});

document.addEventListener("submit", async (event) => {
  const form = event.target;
  if (form.matches("[data-career-recommendation-form]")) {
    event.preventDefault();
    await handleCareerRecommendationSubmit(form);
    return;
  }
  if (form.id === "auth-form") {
    event.preventDefault();
    await handleAuthSubmit(form);
    return;
  }
  if (form.id === "password-recovery-form") {
    event.preventDefault();
    await handlePasswordRecoverySubmit(form);
    return;
  }
  if (form.id === "delete-account-form") {
    event.preventDefault();
    if (state.deleteAccountSubmitting) return;
    const user = state.user;
    if (!user) {
      toast("Sign in before deleting your account.", "error");
      return;
    }
    const confirmation = String(state.deleteAccountConfirmText || "").trim();
    if (confirmation !== "DELETE") {
      state.deleteAccountError = 'Type "DELETE" to permanently delete your CareerGo Account.';
      render();
      return;
    }
    state.deleteAccountSubmitting = true;
    state.deleteAccountError = null;
    render();
    try {
      await deleteAccountFromApi(user, "DELETE");
      try {
        await signOut({ localOnly: true });
      } catch {
        // Server has already deleted the user; local session state is cleared below
      }
      handleAuthStateChange(null);
      navigate("login");
      toast("Your CareerGo Account has been permanently deleted.", "success");
    } catch (error) {
      state.deleteAccountSubmitting = false;
      state.deleteAccountError = authErrorMessage(error);
      render();
      toast(state.deleteAccountError, "error");
    }
    return;
  }
  if (form.matches("[data-profile-section-form]")) {
    event.preventDefault();
    await handleProfileSectionSave(form, form.dataset.profileSectionForm);
    return;
  }
  if (form.matches("[data-user-skill-form]")) {
    event.preventDefault();
    await handleUserSkillSubmit(form);
    return;
  }
  if (form.matches("[data-profile-form]")) {
    event.preventDefault();
    await handleProfileSave(form);
    return;
  }
  if (form.matches("[data-resume-form]")) {
    event.preventDefault();
    await handleResumeUpload(form);
    return;
  }
  if (form.matches("[data-private-file-form]")) {
    event.preventDefault();
    await handlePrivateFileUpload(form);
    return;
  }
  if (form.matches("[data-job-description-form]")) {
    event.preventDefault();
    await handleJobDescriptionSubmit(form);
    return;
  }
  if (form.matches("[data-interview-start-form]")) {
    event.preventDefault();
    await handleInterviewStart(form);
    return;
  }
  if (form.matches("[data-interview-answer-form]")) {
    event.preventDefault();
    await handleInterviewAnswer(form);
    return;
  }
  if (form.matches("[data-skill-gap-form]")) {
    event.preventDefault();
    await handleSkillGapSubmit(form);
    return;
  }
  if (form.matches("[data-roadmap-form]")) {
    event.preventDefault();
    await handleRoadmapSubmit(form);
    return;
  }
  if (form.matches("[data-roadmap-regenerate-form]")) {
    event.preventDefault();
    await handleRoadmapRegenerate(form);
    return;
  }
  if (form.matches("[data-offline-form]")) {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const feedback = form.querySelector("[data-feedback]");
    feedback.textContent = "This service is not connected. Your information was not submitted.";
    feedback.classList.remove("feedback-error");
  }
});

document.querySelector("#menu-toggle")?.addEventListener("click", () => {
  setMenuOpen(!state.menuOpen);
});

function closeMobileNavigation(restoreFocus = false) {
  setMenuOpen(false, { restoreFocus });
}

document.querySelector("#sidebar-scrim")?.addEventListener("click", () => {
  closeMobileNavigation(false);
});

document.querySelector("#sidebar-close")?.addEventListener("click", () => {
  closeMobileNavigation(true);
});

sidebar?.addEventListener("click", (event) => {
  if (event.target.closest(".sidebar-legal a")) {
    setMenuOpen(false);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && state.menuOpen) {
    closeMobileNavigation(true);
  }
});

dialog.addEventListener("click", async (event) => {
  if (event.target === dialog) dialog.close();
  const action = event.target.closest("[data-dialog-action]")?.dataset.dialogAction;
  if (action === "close") dialog.close();
  if (action === "sign-out") {
    try {
      await signOut();
      dialog.close();
      toast("You have signed out.", "success");
      navigate("login");
    } catch (error) {
      toast(authErrorMessage(error), "error");
    }
  }
  if (action === "delete-resume" && state.pendingResumeDelete) {
    try {
      const resumeId = state.pendingResumeDelete;
      const user = state.user;
      const authEpoch = state.authEpoch;
      if (!user || !state.accountVerified) throw new Error("Sign in before deleting a resume.");
      await deleteResumeFromApi(state.user, resumeId);
      if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
      state.resumes = state.resumes.filter((resume) => resume.id !== resumeId);
      state.privateFiles = state.privateFiles.filter((file) => (file.file_id || file.id) !== resumeId);
      if (state.resumeAnalysis?.resume_id === resumeId) state.resumeAnalysis = null;
      state.resumeAnalysisError = null;
      state.pendingResumeDelete = null;
      dialog.close();
      render();
      toast("The private resume was deleted.", "success");
    } catch (error) {
      toast(authErrorMessage(error), "error");
    }
  }
  if (action === "delete-private-file" && state.pendingPrivateFileDelete) {
    try {
      const fileId = state.pendingPrivateFileDelete;
      const user = state.user;
      const authEpoch = state.authEpoch;
      if (!user) throw new Error("Sign in before deleting a file.");
      await deletePrivateFile(user, fileId);
      if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
      state.privateFiles = state.privateFiles.filter((item) => (item.file_id || item.id) !== fileId);
      state.resumes = state.resumes.filter((resume) => resume.id !== fileId);
      if (state.resumeAnalysis?.resume_id === fileId) state.resumeAnalysis = null;
      state.pendingPrivateFileDelete = null;
      dialog.close();
      render();
      toast("The private file was deleted.", "success");
    } catch (error) {
      toast(authErrorMessage(error), "error");
    }
  }
  if (action === "delete-job-description" && state.pendingJobDescriptionDelete) {
    try {
      const analysisId = state.pendingJobDescriptionDelete;
      const user = state.user;
      const authEpoch = state.authEpoch;
      if (!user || !state.accountVerified) throw new Error("Sign in before deleting a saved analysis.");
      await deleteJobDescription(user, analysisId);
      if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
      state.jobDescriptions = state.jobDescriptions.filter((item) => item.analysis_id !== analysisId);
      if (state.selectedJobDescriptionId === analysisId) {
        state.jobAnalysis = state.jobDescriptions[0] || null;
        state.selectedJobDescriptionId = state.jobAnalysis?.analysis_id || null;
      }
      state.pendingJobDescriptionDelete = null;
      state.jobAnalysisError = null;
      dialog.close();
      render();
      toast("The saved job-description analysis was deleted.", "success");
    } catch (error) {
      toast(authErrorMessage(error), "error");
    }
  }
  if (action === "delete-interview" && state.pendingInterviewDelete) {
    try {
      const interviewId = state.pendingInterviewDelete;
      const user = state.user;
      const authEpoch = state.authEpoch;
      if (!user || !state.accountVerified) {
        throw new Error("Sign in before deleting an interview.");
      }
      await deleteInterview(user, interviewId);
      if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
      state.interviews = state.interviews.filter(
        (item) => item.interview_id !== interviewId
      );
      state.interviewHistoryEpoch += 1;
      state.interviewsLoading = false;
      state.interviewsLoadedFor = user.uid;
      if (state.interviewSession?.interview_id === interviewId) {
        state.interviewViewEpoch += 1;
        stopInterviewTimer();
        interviewRecognition?.abort();
        interviewRecognition = null;
        state.interviewSpeechListening = false;
        state.interviewSession = null;
        state.interviewShowFeedback = false;
        state.interviewAnswerText = "";
        state.interviewSessionLoading = false;
        state.interviewAnswerSubmitting = false;
        state.interviewFollowupLoading = false;
        state.interviewReportLoading = false;
      }
      state.pendingInterviewDelete = null;
      dialog.close();
      render();
      toast("The private interview session was deleted.", "success");
    } catch (error) {
      toast(authErrorMessage(error), "error");
    }
  }
  if (action === "delete-user-skill" && state.pendingSkillDelete) {
    try {
      const skillId = state.pendingSkillDelete;
      const user = state.user;
      const authEpoch = state.authEpoch;
      if (!user || !state.accountVerified) {
        throw new Error("Sign in before deleting a skill.");
      }
      const response = await deleteUserSkill(user, skillId);
      if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
      const skills = Array.isArray(response?.skills)
        ? response.skills
        : state.userSkills.filter((item) => item.id !== skillId);
      state.userSkills = skills;
      state.userSkillsSummary = response?.summary || computeUserSkillsSummary(skills);
      if (state.editingSkillId === skillId) {
        state.editingSkillId = null;
        state.skillFormOpen = false;
      }
      state.pendingSkillDelete = null;
      dialog.close();
      render();
      toast("Skill removed from your profile.", "success");
    } catch (error) {
      toast(authErrorMessage(error), "error");
    }
  }
  if (action === "end-interview-early-complete") {
    dialog.close();
    await handleInterviewCompletion();
  }
  if (action === "end-interview-early-discard") {
    dialog.close();
    state.interviewViewEpoch += 1;
    stopInterviewTimer();
    interviewRecognition?.abort();
    interviewRecognition = null;
    state.interviewSpeechListening = false;
    state.interviewSession = null;
    state.interviewShowFeedback = false;
    state.interviewAnswerText = "";
    state.interviewActionError = null;
    render();
  }
  if (action === "delete-roadmap" && state.pendingRoadmapDelete) {
    try {
      const roadmapId = state.pendingRoadmapDelete;
      const user = state.user;
      const authEpoch = state.authEpoch;
      if (!user || !state.accountVerified) {
        throw new Error("Sign in before deleting a roadmap.");
      }
      await deleteRoadmap(user, roadmapId);
      if (state.user?.uid !== user.uid || state.authEpoch !== authEpoch) return;
      state.roadmaps = state.roadmaps.filter((item) => item.roadmap_id !== roadmapId);
      if (state.selectedRoadmapId === roadmapId) {
        state.selectedRoadmapId = state.roadmaps[0]?.roadmap_id || null;
      }
      state.pendingRoadmapDelete = null;
      state.myLearningLoadedFor = null;
      dialog.close();
      render();
      toast("Roadmap deleted.", "success");
    } catch (error) {
      toast(authErrorMessage(error), "error");
    }
  }
});

document.addEventListener("change", (event) => {
  if (event.target.id === "interview-category") {
    state.interviewCategory = event.target.value;
  } else if (event.target.id === "interview-difficulty") {
    state.interviewDifficulty = event.target.value;
  } else if (event.target.id === "interview-question-count") {
    state.interviewQuestionCount = Number(event.target.value);
  } else if (event.target.id === "interview-duration") {
    state.interviewDurationMinutes = Number(event.target.value);
  } else if (event.target.id === "interview-use-resume") {
    state.interviewUseResume = Boolean(event.target.checked);
    state.interviewActionError = null;
    render();
  } else if (event.target.id === "interview-resume-select") {
    state.interviewSelectedResumeId = event.target.value;
    render();
  } else if (event.target.id === "interview-resume-consent") {
    state.interviewResumeConsent = Boolean(event.target.checked);
    state.interviewActionError = null;
  }
});

window.addEventListener("popstate", () => {
  const parsed = parseRouteFromHash(location.hash);
  state.menuOpen = false;
  state.route = authorizedRoute(parsed.route);
  if (parsed.profileSection) {
    state.profileSection = parsed.profileSection;
  }
  render();
});

async function registerAndroidIntegrations() {
  if (!IS_ANDROID_APP) return;
  try {
    const App = globalThis.Capacitor?.Plugins?.App;
    const Browser = globalThis.Capacitor?.Plugins?.Browser;
    if (!App || typeof App.addListener !== "function") return;
    await App.addListener("backButton", ({ canGoBack }) => {
      if (dialog.open) {
        dialog.close();
        return;
      }
      if (state.menuOpen) {
        closeMobileNavigation();
        return;
      }
      if (canGoBack) {
        history.back();
        return;
      }
      void App.exitApp?.().catch((error) => {
        console.error("Could not exit the Android app:", error);
      });
    });

    await App.addListener("appUrlOpen", async ({ url }) => {
      const configuredRedirect = getPublicAuthSettings()?.androidRedirectUrl || "";
      const isAuthCallback = Boolean(
        url && (
          url.startsWith("com.careeros.aicareerroadmap://auth") ||
          url.startsWith("com.careeros.aicareerroadmap://login-callback") ||
          (configuredRedirect && url.startsWith(configuredRedirect.split("?")[0]))
        )
      );
      if (!isAuthCallback) return;
      try {
        await Browser?.close?.().catch(() => {});
        const user = await handleSupabaseAuthCallbackUrl(url);
        if (user) {
          await initializeAuthenticatedSession(user);
          if (state.accountVerified) navigate("dashboard");
        }
      } catch (error) {
        toast(authErrorMessage(error), "error");
      }
    });
  } catch (error) {
    console.error("Could not register Android Capacitor handlers:", error);
  }
}

let authListenerAttached = false;

async function bootstrapSupabaseAuth(isRetry = false) {
  state.authReady = false;
  state.authError = null;
  if (!isPublicRoute(state.route)) {
    scheduleRender();
  }
  const client = isRetry ? await retrySupabaseInit() : await initSupabase();
  if (!client) {
    const initErr = getSupabaseInitializationError();
    state.authReady = true;
    state.authError = initErr
      ? `Supabase could not initialize (${initErr.message || "check server settings and network"}).`
      : null;
    render();
    return;
  }
  if (!authListenerAttached) {
    authListenerAttached = true;
    listenToAuth(handleAuthStateChange, () => {
      state.passwordRecoveryMode = true;
      state.menuOpen = false;
      state.route = "login";
      render();
    });
  } else {
    state.authReady = true;
    render();
  }
}

document.documentElement.dataset.theme = "light";
localStorage.removeItem("careeros-theme");
const parsedInitial = parseRouteFromHash(location.hash);
state.route = parsedInitial.route;
if (parsedInitial.profileSection) {
  state.profileSection = parsedInitial.profileSection;
}
render();
void bootstrapSupabaseAuth(false);
void registerAndroidIntegrations();
