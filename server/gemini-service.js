const { GoogleGenAI, Type } = require("@google/genai");
const { VERIFIED_COURSES, getCoursesByIds, matchCoursesForTopic } = require("./learning-catalog");

const DEFAULT_GEMINI_MODEL = "gemini-4-hydrogen";

function isGeminiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());
}

function getConfiguredGeminiModel() {
  const configured = (process.env.GEMINI_MODEL || "").trim();
  if (!configured || /^gemini-(1\.5|2\.0)/i.test(configured)) {
    return DEFAULT_GEMINI_MODEL;
  }
  return configured;
}

function getGeminiStatus() {
  return {
    configured: isGeminiConfigured(),
    model: getConfiguredGeminiModel()
  };
}

function buildVerifiedCourseReferenceList() {
  return VERIFIED_COURSES.map((course) => ({
    course_id: course.course_id,
    title: course.title,
    provider: course.provider,
    category: course.category,
    difficulty: course.difficulty,
    pricing: course.pricing,
    skills: course.skills_covered.slice(0, 5)
  }));
}

function buildResponseSchema() {
  return {
    type: Type.OBJECT,
    properties: {
      overview: { type: Type.STRING },
      estimated_duration: { type: Type.STRING },
      difficulty: { type: Type.STRING },
      prerequisites: {
        type: Type.ARRAY,
        items: { type: Type.STRING }
      },
      skill_gap_analysis: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          current_strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          priority_gaps: { type: Type.ARRAY, items: { type: Type.STRING } },
          recommended_order: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ["summary", "current_strengths", "priority_gaps", "recommended_order"]
      },
      stages: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            topics: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  subtopics: { type: Type.ARRAY, items: { type: Type.STRING } },
                  exercises: { type: Type.ARRAY, items: { type: Type.STRING } },
                  assignment: { type: Type.STRING },
                  recommended_course_ids: { type: Type.ARRAY, items: { type: Type.STRING } }
                },
                required: ["title", "subtopics", "exercises", "assignment", "recommended_course_ids"]
              }
            }
          },
          required: ["title", "description", "topics"]
        }
      },
      weekly_plans: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            week_number: { type: Type.INTEGER },
            weekly_goal: { type: Type.STRING },
            learning_topics: { type: Type.ARRAY, items: { type: Type.STRING } },
            technologies: { type: Type.ARRAY, items: { type: Type.STRING } },
            recommended_course_ids: { type: Type.ARRAY, items: { type: Type.STRING } },
            daily_tasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  day_in_week: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  estimated_minutes: { type: Type.INTEGER }
                },
                required: ["day_in_week", "title", "description", "estimated_minutes"]
              }
            },
            practical_assignment: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                instructions: { type: Type.STRING },
                deliverable: { type: Type.STRING }
              },
              required: ["title", "instructions", "deliverable"]
            },
            milestone: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                evidence: { type: Type.STRING }
              },
              required: ["title", "evidence"]
            },
            assessment: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                instructions: { type: Type.STRING },
                success_criteria: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["title", "instructions", "success_criteria"]
            }
          },
          required: [
            "week_number",
            "weekly_goal",
            "learning_topics",
            "technologies",
            "daily_tasks",
            "practical_assignment",
            "milestone",
            "assessment"
          ]
        }
      },
      projects: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            skills_practiced: { type: Type.ARRAY, items: { type: Type.STRING } },
            week_start: { type: Type.INTEGER },
            week_end: { type: Type.INTEGER }
          },
          required: ["title", "description", "skills_practiced", "week_start", "week_end"]
        }
      },
      recommended_course_ids: {
        type: Type.ARRAY,
        items: { type: Type.STRING }
      }
    },
    required: [
      "overview",
      "estimated_duration",
      "difficulty",
      "prerequisites",
      "skill_gap_analysis",
      "stages",
      "weekly_plans",
      "projects",
      "recommended_course_ids"
    ]
  };
}

function sanitizeStringArray(arr, maxItems = 12, maxLength = 240) {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((item) => String(item || "").trim().slice(0, maxLength))
    .filter(Boolean)
    .slice(0, maxItems);
}

function validateAndNormalizeAiRoadmap(raw, context) {
  if (!raw || typeof raw !== "object") {
    throw new Error("Gemini response was not a valid JSON object.");
  }
  const weekCount = context.weekCount;
  const validCourseIdSet = new Set(VERIFIED_COURSES.map((c) => c.course_id));
  const filterValidCourseIds = (ids) =>
    [...new Set((Array.isArray(ids) ? ids : []).filter((id) => validCourseIdSet.has(id)))];

  const overview = String(raw.overview || "").trim().slice(0, 1200);
  if (!overview || !Array.isArray(raw.weekly_plans) || raw.weekly_plans.length < 1) {
    throw new Error("Gemini roadmap response was missing overview or weekly_plans.");
  }

  const difficultyRaw = String(raw.difficulty || "intermediate").toLowerCase();
  const difficulty = ["beginner", "intermediate", "advanced"].includes(difficultyRaw)
    ? difficultyRaw
    : "intermediate";

  const skillGapRaw = raw.skill_gap_analysis || {};
  const skill_gap_analysis = {
    summary: String(skillGapRaw.summary || "").trim().slice(0, 600) || `Personalized gap analysis for ${context.targetJob}.`,
    current_strengths: sanitizeStringArray(skillGapRaw.current_strengths, 10, 120),
    priority_gaps: sanitizeStringArray(skillGapRaw.priority_gaps, 10, 120),
    recommended_order: sanitizeStringArray(skillGapRaw.recommended_order, 12, 120)
  };

  const stages = (Array.isArray(raw.stages) ? raw.stages : [])
    .slice(0, 6)
    .map((stage, sIdx) => ({
      stage_id: `ai-stage-${sIdx + 1}`,
      title: String(stage?.title || `Stage ${sIdx + 1}`).trim().slice(0, 140),
      description: String(stage?.description || "").trim().slice(0, 320),
      topics: (Array.isArray(stage?.topics) ? stage.topics : [])
        .slice(0, 6)
        .map((topic, tIdx) => {
          const title = String(topic?.title || `Topic ${tIdx + 1}`).trim().slice(0, 140);
          const subtopics = sanitizeStringArray(topic?.subtopics, 6, 120);
          const exercises = sanitizeStringArray(topic?.exercises, 4, 220);
          const validIds = filterValidCourseIds(topic?.recommended_course_ids);
          const courses = validIds.length
            ? getCoursesByIds(validIds).slice(0, 3)
            : matchCoursesForTopic(title, subtopics, context.pathId, 2);
          return {
            topic_id: `ai-s${sIdx + 1}-t${tIdx + 1}`,
            title,
            subtopics,
            exercises,
            assignment: String(topic?.assignment || `Complete a practical mini-lab applying ${title}.`).trim().slice(0, 260),
            completed: false,
            recommended_course_ids: courses.map((c) => c.course_id),
            recommended_courses: courses
          };
        })
    }))
    .filter((stage) => stage.topics.length > 0);

  const weekly_plans = raw.weekly_plans.slice(0, Math.max(weekCount, 12)).map((week, idx) => {
    const w = idx + 1;
    const topics = sanitizeStringArray(week?.learning_topics, 6, 120);
    const technologies = sanitizeStringArray(week?.technologies, 6, 80);
    const validIds = filterValidCourseIds(week?.recommended_course_ids);
    const matchedCourses = validIds.length
      ? getCoursesByIds(validIds).slice(0, 3)
      : matchCoursesForTopic(topics[0] || week?.weekly_goal || context.targetJob, [...topics, ...technologies], context.pathId, 2);

    const daily_tasks = (Array.isArray(week?.daily_tasks) ? week.daily_tasks : [])
      .slice(0, 5)
      .map((task, tIdx) => ({
        id: `w${w}-task-${tIdx + 1}`,
        day_in_week: Math.max(1, Math.min(7, Number(task?.day_in_week) || (tIdx * 2 + 1))),
        title: String(task?.title || `Week ${w} Task ${tIdx + 1}`).trim().slice(0, 160),
        description: String(task?.description || "").trim().slice(0, 400),
        estimated_minutes: Math.max(20, Math.min(240, Number(task?.estimated_minutes) || 60)),
        completed: false
      }));

    if (!daily_tasks.length) {
      daily_tasks.push({
        id: `w${w}-task-1`,
        day_in_week: 1,
        title: `Study ${topics[0] || context.targetJob} fundamentals`,
        description: `Complete structured exercises and notes covering ${topics.join(", ") || context.targetJob}.`,
        estimated_minutes: 60,
        completed: false
      });
    }

    return {
      week_number: w,
      weekly_goal: String(week?.weekly_goal || `Master ${topics[0] || context.targetJob}`).trim().slice(0, 280),
      learning_topics: topics.length ? topics : [context.targetJob],
      technologies: technologies.length ? technologies : context.defaultTechnologies.slice(0, 4),
      daily_tasks,
      recommended_course_ids: matchedCourses.map((c) => c.course_id),
      learning_resources: matchedCourses.map((c) => ({
        resource_id: c.course_id,
        course_id: c.course_id,
        title: c.title,
        resource_type: c.format,
        provider: c.provider,
        url: c.url,
        description: c.description
      })),
      practical_assignment: {
        id: `w${w}-assign`,
        title: String(week?.practical_assignment?.title || `Week ${w} Practical Lab`).trim().slice(0, 180),
        instructions: String(week?.practical_assignment?.instructions || `Build a hands-on deliverable demonstrating Week ${w} skills.`).trim().slice(0, 420),
        deliverable: String(week?.practical_assignment?.deliverable || "Working code repository and short README.").trim().slice(0, 260),
        completed: false
      },
      milestone: {
        id: `w${w}-milestone`,
        title: String(week?.milestone?.title || `Week ${w} Milestone`).trim().slice(0, 180),
        evidence: String(week?.milestone?.evidence || "Completed exercises and verified lab.").trim().slice(0, 260),
        completed: false
      },
      assessment: {
        id: `w${w}-assess`,
        title: String(week?.assessment?.title || `Week ${w} Self-Check`).trim().slice(0, 160),
        instructions: String(week?.assessment?.instructions || "Explain core concepts and verify edge cases.").trim().slice(0, 320),
        success_criteria: sanitizeStringArray(week?.assessment?.success_criteria, 5, 180),
        completed: false
      }
    };
  });

  const projects = (Array.isArray(raw.projects) ? raw.projects : [])
    .slice(0, 4)
    .map((proj, idx) => ({
      id: `proj-${idx + 1}`,
      title: String(proj?.title || `Portfolio Project ${idx + 1}`).trim().slice(0, 160),
      description: String(proj?.description || "").trim().slice(0, 450),
      skills_practiced: sanitizeStringArray(proj?.skills_practiced, 6, 80),
      week_start: Math.max(1, Math.min(weekly_plans.length, Number(proj?.week_start) || 1)),
      week_end: Math.max(1, Math.min(weekly_plans.length, Number(proj?.week_end) || weekly_plans.length)),
      completed: false
    }));

  const overallCourseIds = filterValidCourseIds(raw.recommended_course_ids);
  const topCourses = overallCourseIds.length
    ? getCoursesByIds(overallCourseIds).slice(0, 6)
    : matchCoursesForTopic(context.targetJob, context.defaultTechnologies, context.pathId, 4);

  return {
    overview,
    estimated_duration: String(raw.estimated_duration || context.durationLabel).trim().slice(0, 120),
    difficulty,
    prerequisites: sanitizeStringArray(raw.prerequisites, 6, 160),
    skill_gap_analysis,
    stages,
    weekly_plans,
    projects: projects.length
      ? projects
      : [
          {
            id: "proj-1",
            title: `${context.targetJob} Portfolio Capstone`,
            description: `Build and document a portfolio-ready project demonstrating core ${context.targetJob} skills.`,
            skills_practiced: context.defaultTechnologies.slice(0, 4),
            week_start: 1,
            week_end: weekly_plans.length,
            completed: false
          }
        ],
    recommended_course_ids: topCourses.map((c) => c.course_id),
    recommended_courses: topCourses
  };
}

async function generatePersonalizedRoadmapWithGemini(params) {
  if (!isGeminiConfigured()) {
    return {
      ok: false,
      configured: false,
      reason: "GEMINI_API_KEY is not configured in server environment secrets."
    };
  }

  const model = getConfiguredGeminiModel();
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY.trim(),
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });

  const courseCatalogReference = buildVerifiedCourseReferenceList();
  const weekCount = Math.max(2, Math.min(8, params.weekCount || 4));

  const prompt = [
    "You are an expert technical career mentor building a structured, realistic, personalized learning roadmap.",
    "Return ONLY valid JSON matching the requested schema.",
    "STRICT RULES:",
    "- Never invent external URLs, fake certifications, or unverified courses.",
    "- For every recommended_course_ids array, select ONLY course_id values that exist verbatim in the VERIFIED_COURSES list below.",
    `- Generate exactly ${weekCount} weekly_plans ordered from foundational to applied mastery, and 2-4 stages with concrete topics, subtopics, practical exercises, and assignments.`,
    "- Tailor the skill_gap_analysis and pacing directly to the student's current skills, proficiency, education, experience, interests, and weekly study hours.",
    "",
    "STUDENT INPUT:",
    JSON.stringify({
      target_job: params.targetJob,
      career_domain: params.careerDomain,
      education: params.education || "Not specified",
      experience: params.experience || "Student / Entry-level",
      career_interests: params.careerInterests || [],
      current_skills: params.currentSkills || [],
      weekly_study_hours: params.studyHoursPerWeek,
      duration_label: params.durationLabel,
      focus_notes: params.focusNotes || ""
    }),
    "",
    "VERIFIED_COURSES:",
    JSON.stringify(courseCatalogReference)
  ].join("\n");

  try {
    const config = {
      responseMimeType: "application/json",
      responseSchema: buildResponseSchema()
    };
    if (!/^gemini-4-/i.test(model)) {
      config.temperature = 0.35;
    }
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config
    });

    const rawText = typeof response?.text === "string" ? response.text.trim() : "";
    if (!rawText) {
      return {
        ok: false,
        configured: true,
        reason: "Gemini returned an empty response."
      };
    }

    const parsed = JSON.parse(rawText);
    const normalized = validateAndNormalizeAiRoadmap(parsed, {
      weekCount,
      targetJob: params.targetJob,
      durationLabel: params.durationLabel,
      pathId: params.pathId || null,
      defaultTechnologies: params.defaultTechnologies || []
    });

    return {
      ok: true,
      configured: true,
      model,
      data: normalized,
      usage: {
        model,
        prompt_tokens: response?.usageMetadata?.promptTokenCount || 0,
        output_tokens: response?.usageMetadata?.candidatesTokenCount || 0,
        total_tokens: response?.usageMetadata?.totalTokenCount || 0
      }
    };
  } catch (error) {
    return {
      ok: false,
      configured: true,
      reason: error instanceof Error ? error.message : "Gemini request failed."
    };
  }
}

function createGeminiClient() {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY.trim(),
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });
}

async function runStructuredGeminiJson({ prompt, contents, schema, temperature = 0.25 }) {
  if (!isGeminiConfigured()) {
    return {
      ok: false,
      configured: false,
      reason: "GEMINI_API_KEY is not configured in server environment secrets."
    };
  }
  const model = getConfiguredGeminiModel();
  const startedAt = Date.now();
  try {
    const ai = createGeminiClient();
    const config = {
      responseMimeType: "application/json",
      responseSchema: schema
    };
    if (!/^gemini-4-/i.test(model) && typeof temperature === "number") {
      config.temperature = temperature;
    }
    const response = await ai.models.generateContent({
      model,
      contents: contents || prompt,
      config
    });
    const rawText = typeof response?.text === "string" ? response.text.trim() : "";
    if (!rawText) {
      return { ok: false, configured: true, model, reason: "Gemini returned an empty response.", latencyMs: Date.now() - startedAt };
    }
    const parsed = JSON.parse(rawText);
    return {
      ok: true,
      configured: true,
      model,
      data: parsed,
      latencyMs: Date.now() - startedAt,
      usage: {
        model,
        prompt_tokens: response?.usageMetadata?.promptTokenCount || 0,
        output_tokens: response?.usageMetadata?.candidatesTokenCount || 0,
        total_tokens: response?.usageMetadata?.totalTokenCount || 0
      }
    };
  } catch (error) {
    return {
      ok: false,
      configured: true,
      model,
      latencyMs: Date.now() - startedAt,
      reason: error instanceof Error ? error.message : "Gemini request failed."
    };
  }
}

async function analyzeSkillGapWithGemini({ careerDomain, careerPath, currentSkills, requiredSkills }) {
  const validCourseIdSet = new Set(VERIFIED_COURSES.map((c) => c.course_id));
  const schema = {
    type: Type.OBJECT,
    properties: {
      summary: { type: Type.STRING },
      priority_actions: { type: Type.ARRAY, items: { type: Type.STRING } },
      recommended_course_ids: { type: Type.ARRAY, items: { type: Type.STRING } }
    },
    required: ["summary", "priority_actions", "recommended_course_ids"]
  };
  const prompt = [
    "You are a technical career advisor performing a skill gap review.",
    "Return ONLY valid JSON matching the schema. Never invent course IDs outside VERIFIED_COURSES.",
    `TARGET ROLE: ${careerPath} (${careerDomain})`,
    `CURRENT SKILLS: ${JSON.stringify(currentSkills || [])}`,
    `REQUIRED SKILLS MATRIX: ${JSON.stringify(requiredSkills || [])}`,
    `VERIFIED_COURSES: ${JSON.stringify(buildVerifiedCourseReferenceList())}`
  ].join("\n");

  const result = await runStructuredGeminiJson({ prompt, schema });
  if (!result.ok) return result;

  const validCourseIds = [...new Set(
    (Array.isArray(result.data?.recommended_course_ids) ? result.data.recommended_course_ids : [])
      .filter((id) => validCourseIdSet.has(id))
  )].slice(0, 4);

  return {
    ...result,
    data: {
      summary: String(result.data?.summary || "").trim().slice(0, 500),
      priority_actions: sanitizeStringArray(result.data?.priority_actions, 5, 220),
      recommended_courses: getCoursesByIds(validCourseIds)
    }
  };
}

async function analyzeResumeWithGemini({ resumeText, careerDomains, profileSummary }) {
  const schema = {
    type: Type.OBJECT,
    properties: {
      readability_notes: { type: Type.STRING },
      formatting_issues: { type: Type.ARRAY, items: { type: Type.STRING } },
      language_issues: { type: Type.ARRAY, items: { type: Type.STRING } },
      improvement_recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
      improved_resume_draft: { type: Type.STRING }
    },
    required: [
      "readability_notes",
      "formatting_issues",
      "language_issues",
      "improvement_recommendations",
      "improved_resume_draft"
    ]
  };
  const prompt = [
    "You are an ATS and technical recruiting reviewer analyzing a student resume.",
    "Return ONLY valid JSON matching the schema. Do not fabricate credentials or jobs the student does not have.",
    `TARGET DOMAINS: ${JSON.stringify(careerDomains || [])}`,
    `STUDENT PROFILE CONTEXT: ${profileSummary || "Not provided"}`,
    `RESUME TEXT (truncated): ${String(resumeText || "").slice(0, 6000)}`
  ].join("\n");

  const result = await runStructuredGeminiJson({ prompt, schema });
  if (!result.ok) return result;
  return {
    ...result,
    data: {
      readability_notes: String(result.data?.readability_notes || "").trim().slice(0, 500),
      formatting_issues: sanitizeStringArray(result.data?.formatting_issues, 6, 220),
      language_issues: sanitizeStringArray(result.data?.language_issues, 6, 220),
      improvement_recommendations: sanitizeStringArray(result.data?.improvement_recommendations, 6, 240),
      improved_resume_draft: String(result.data?.improved_resume_draft || "").trim().slice(0, 4000)
    }
  };
}

async function analyzeJobDescriptionWithGemini({ jobTitle, description, candidateContext, missingSkills }) {
  const schema = {
    type: Type.OBJECT,
    properties: {
      qualifications: { type: Type.ARRAY, items: { type: Type.STRING } },
      experience_requirements: { type: Type.ARRAY, items: { type: Type.STRING } },
      responsibilities: { type: Type.ARRAY, items: { type: Type.STRING } },
      preparation_plan: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            action: { type: Type.STRING },
            rationale: { type: Type.STRING }
          },
          required: ["title", "action", "rationale"]
        }
      }
    },
    required: ["qualifications", "experience_requirements", "responsibilities", "preparation_plan"]
  };
  const prompt = [
    "You are a career coach analyzing a job description against a student's background.",
    "Return ONLY valid JSON matching the schema.",
    `JOB TITLE: ${jobTitle}`,
    `MISSING SKILLS: ${JSON.stringify(missingSkills || [])}`,
    `CANDIDATE CONTEXT: ${String(candidateContext || "").slice(0, 2500)}`,
    `JOB DESCRIPTION: ${String(description || "").slice(0, 5000)}`
  ].join("\n");

  const result = await runStructuredGeminiJson({ prompt, schema });
  if (!result.ok) return result;
  const plan = (Array.isArray(result.data?.preparation_plan) ? result.data.preparation_plan : [])
    .slice(0, 4)
    .map((item) => ({
      title: String(item?.title || "Preparation Step").trim().slice(0, 140),
      action: String(item?.action || "").trim().slice(0, 320),
      rationale: String(item?.rationale || "").trim().slice(0, 260)
    }))
    .filter((item) => item.action);

  return {
    ...result,
    data: {
      qualifications: sanitizeStringArray(result.data?.qualifications, 6, 200),
      experience_requirements: sanitizeStringArray(result.data?.experience_requirements, 6, 200),
      responsibilities: sanitizeStringArray(result.data?.responsibilities, 6, 220),
      preparation_plan: plan
    }
  };
}

async function generatePersonalizedInterviewQuestionsWithGemini({
  interviewType,
  difficulty,
  questionCount,
  durationMinutes,
  resumeText,
  resumePdfBase64,
  resumeName,
  skills,
  profile
}) {
  const schema = {
    type: Type.OBJECT,
    properties: {
      resume_context_summary: { type: Type.STRING },
      questions: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            prompt: { type: Type.STRING },
            topic: { type: Type.STRING },
            question_type: { type: Type.STRING },
            grounding_reference: { type: Type.STRING },
            expected_focus: { type: Type.STRING }
          },
          required: ["prompt", "topic", "question_type", "grounding_reference", "expected_focus"]
        }
      }
    },
    required: ["resume_context_summary", "questions"]
  };

  const count = Math.max(3, Math.min(20, Number(questionCount) || 5));
  const safeSkills = (Array.isArray(skills) ? skills : []).slice(0, 30).map((s) => ({
    skill_name: s.skill_name || s.skill || String(s),
    category: s.category || "Other Skills",
    proficiency_level: s.proficiency_level || s.proficiency || "Intermediate",
    experience_years: s.experience_years ?? null,
    is_primary: Boolean(s.is_primary)
  }));

  const safeProfile = profile
    ? {
        education: [profile.degree, profile.department, profile.college].filter(Boolean).join(" — "),
        study_year: profile.studyYear || null,
        graduation_year: profile.graduationYear || null,
        headline: profile.headline || "",
        current_role: profile.currentRole || "",
        experience_years: profile.experienceYears ?? null,
        experience_summary: String(profile.experienceSummary || "").slice(0, 1200),
        interests: profile.interests || "",
        target_roles: Array.isArray(profile.targetRoles) ? profile.targetRoles : [],
        career_goal: profile.careerGoal || ""
      }
    : null;

  const typeInstructions = {
    mixed: "Balance across Resume-Based (education/experience/achievements), Technical (listed skills & stack depth), Project-Based (architecture, implementation, debugging, scalability of listed projects), and HR (career goals, teamwork, strengths/weaknesses, motivation).",
    technical: "Focus primarily on technical depth, architecture, problem-solving, debugging, and practical trade-offs directly grounded in the candidate's listed skills, tools, frameworks, and resume work.",
    hr: "Focus on HR, behavioral (STAR), career motivation, teamwork, conflict resolution, leadership, strengths/weaknesses, and career transition questions grounded in the candidate's actual background and career preferences.",
    project_based: "Focus heavily on projects, internships, capstone work, architecture decisions, technical challenges, testing, and measurable outcomes actually mentioned in the candidate's resume or experience summary."
  };

  const instruction = [
    "You are an experienced technical and HR hiring panel interviewer conducting a realistic, personalized mock interview.",
    "Return ONLY valid JSON matching the requested schema.",
    "",
    "CRITICAL GROUNDING & ANTI-HALLUCINATION RULES:",
    "1. NEVER invent, assume, or fabricate work experience, companies, job titles, projects, certifications, degrees, metrics, or technologies that are NOT explicitly present in the candidate's resume, saved skills, or profile below.",
    "2. If a resume has limited detail on experience or projects, ask honest, relevant questions about what IS present (e.g., coursework, listed skills, education, or career goals) rather than making up past employers or projects.",
    `3. Generate EXACTLY ${count} distinct, non-repeating interview questions calibrated to '${difficulty}' difficulty and a ${durationMinutes || 30}-minute interview.`,
    `4. INTERVIEW TYPE ('${interviewType}'): ${typeInstructions[interviewType] || `Focus on ${interviewType} interview questions grounded in the candidate's actual background.`}`,
    "5. For each question, set question_type to ONE of: 'resume_based', 'technical', 'project_based', or 'hr'.",
    "6. Set grounding_reference to a brief, factual phrase citing what from the resume or profile inspired the question (e.g., 'Resume project: E-Commerce API' or 'Primary skill: PostgreSQL (Advanced)' or 'Profile education: B.Tech CSE').",
    "7. Set expected_focus to 1 concise sentence describing what a strong candidate answer should cover.",
    "8. Set resume_context_summary to a factual 1-2 sentence summary of the candidate's actual verified resume/profile focus areas.",
    "",
    `CANDIDATE PROFILE: ${JSON.stringify(safeProfile || {})}`,
    `CANDIDATE SAVED SKILLS: ${JSON.stringify(safeSkills)}`,
    resumeName ? `UPLOADED RESUME FILE: ${resumeName}` : "UPLOADED RESUME FILE: None",
    resumeText
      ? `UPLOADED RESUME CONTENT (PII-redacted):\n${String(resumeText).slice(0, 9500)}`
      : (resumePdfBase64
          ? "UPLOADED RESUME CONTENT: Attached as a PDF document part. Read its actual text carefully and ground questions strictly in its content."
          : "UPLOADED RESUME CONTENT: Not provided; ground questions strictly in saved skills and profile data.")
  ].join("\n");

  const contents = resumePdfBase64
    ? [
        {
          role: "user",
          parts: [
            { text: instruction },
            {
              inlineData: {
                mimeType: "application/pdf",
                data: resumePdfBase64
              }
            }
          ]
        }
      ]
    : instruction;

  const result = await runStructuredGeminiJson({ contents, schema });
  if (!result.ok) return result;

  const allowedTypes = new Set(["resume_based", "technical", "project_based", "hr"]);
  const seenPrompts = new Set();
  const rawQuestions = Array.isArray(result.data?.questions) ? result.data.questions : [];
  const normalizedQuestions = [];

  for (const item of rawQuestions) {
    const prompt = String(item?.prompt || "").trim().slice(0, 500);
    if (!prompt || prompt.length < 12) continue;
    const dedupeKey = prompt.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    if (seenPrompts.has(dedupeKey)) continue;
    seenPrompts.add(dedupeKey);

    const rawType = String(item?.question_type || "technical").toLowerCase().replace(/[\s-]+/g, "_");
    const questionType = allowedTypes.has(rawType)
      ? rawType
      : (interviewType === "hr" ? "hr" : interviewType === "project_based" ? "project_based" : "technical");

    normalizedQuestions.push({
      question_id: `q-${normalizedQuestions.length + 1}`,
      prompt,
      topic: String(item?.topic || "General").trim().slice(0, 80),
      question_type: questionType,
      grounding_reference: String(item?.grounding_reference || "Candidate profile & resume").trim().slice(0, 140),
      expected_focus: String(item?.expected_focus || "").trim().slice(0, 260),
      is_followup: false,
      answer: null,
      evaluation: null
    });

    if (normalizedQuestions.length >= count) break;
  }

  if (normalizedQuestions.length < 1) {
    return {
      ok: false,
      configured: true,
      model: result.model,
      reason: "Gemini did not return valid interview questions."
    };
  }

  return {
    ...result,
    data: {
      resume_context_summary: String(result.data?.resume_context_summary || "").trim().slice(0, 420),
      questions: normalizedQuestions
    }
  };
}

async function evaluateInterviewAnswerWithGemini({
  questionPrompt,
  topic,
  questionType,
  groundingReference,
  difficulty,
  answer,
  resumeSummary,
  previousQuestions
}) {
  const schema = {
    type: Type.OBJECT,
    properties: {
      technical_accuracy: { type: Type.INTEGER },
      clarity: { type: Type.INTEGER },
      relevance: { type: Type.INTEGER },
      problem_solving: { type: Type.INTEGER },
      communication_quality: { type: Type.INTEGER },
      confidence_and_clarity: { type: Type.INTEGER },
      feedback: { type: Type.STRING },
      suggested_answer: { type: Type.STRING },
      strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
      improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
      weak_topics: { type: Type.ARRAY, items: { type: Type.STRING } },
      follow_up_question: {
        type: Type.OBJECT,
        properties: {
          prompt: { type: Type.STRING },
          topic: { type: Type.STRING },
          question_type: { type: Type.STRING },
          grounding_reference: { type: Type.STRING }
        },
        required: ["prompt", "topic", "question_type", "grounding_reference"]
      }
    },
    required: [
      "technical_accuracy",
      "clarity",
      "relevance",
      "problem_solving",
      "communication_quality",
      "confidence_and_clarity",
      "feedback",
      "suggested_answer",
      "strengths",
      "improvements",
      "weak_topics",
      "follow_up_question"
    ]
  };
  const prompt = [
    "You are an empathetic, rigorous technical & HR interviewer grading a candidate's mock interview response.",
    "Score each rubric dimension from 1 to 5 (integer). Return ONLY valid JSON matching the schema.",
    "RULES:",
    "- Evaluate honestly against the actual question and answer without fabricating experience the candidate does not have.",
    "- Provide a concise, actionable suggested_answer (3-5 sentences) showing how a strong candidate would structure an ideal response.",
    "- Provide ONE adaptive follow_up_question that probes deeper into what the candidate just said (or an important missed edge case/trade-off). Do NOT repeat any question in PREVIOUS_QUESTIONS. Keep follow_up_question.question_type in ['resume_based', 'technical', 'project_based', 'hr'].",
    `TOPIC: ${topic}`,
    `QUESTION TYPE: ${questionType || "technical"}`,
    groundingReference ? `GROUNDING REFERENCE: ${groundingReference}` : "",
    resumeSummary ? `CANDIDATE CONTEXT: ${String(resumeSummary).slice(0, 500)}` : "",
    `DIFFICULTY: ${difficulty}`,
    `QUESTION: ${questionPrompt}`,
    `PREVIOUS_QUESTIONS: ${JSON.stringify((previousQuestions || []).slice(0, 20))}`,
    `CANDIDATE ANSWER: ${String(answer || "").slice(0, 4500)}`
  ].filter(Boolean).join("\n");

  const result = await runStructuredGeminiJson({ prompt, schema });
  if (!result.ok) return result;
  const clamp = (val) => Math.max(1, Math.min(5, Math.round(Number(val) || 3)));
  const scores = {
    technical_accuracy: clamp(result.data?.technical_accuracy),
    clarity: clamp(result.data?.clarity),
    relevance: clamp(result.data?.relevance),
    problem_solving: clamp(result.data?.problem_solving),
    communication_quality: clamp(result.data?.communication_quality),
    confidence_and_clarity: clamp(result.data?.confidence_and_clarity ?? result.data?.clarity)
  };
  const avg = (
    scores.technical_accuracy +
    scores.clarity +
    scores.relevance +
    scores.problem_solving +
    scores.communication_quality +
    scores.confidence_and_clarity
  ) / 6;

  const rawFollowup = result.data?.follow_up_question || {};
  const followupPrompt = String(rawFollowup.prompt || "").trim().slice(0, 400);
  const allowedTypes = new Set(["resume_based", "technical", "project_based", "hr"]);
  const followupType = allowedTypes.has(String(rawFollowup.question_type || "").toLowerCase())
    ? String(rawFollowup.question_type).toLowerCase()
    : (questionType || "technical");

  return {
    ...result,
    data: {
      scores,
      overall_score: Math.round((avg / 5) * 100),
      feedback: String(result.data?.feedback || "Good structured attempt.").trim().slice(0, 600),
      suggested_answer: String(result.data?.suggested_answer || "").trim().slice(0, 1200),
      strengths: sanitizeStringArray(result.data?.strengths, 4, 200),
      improvement_suggestions: sanitizeStringArray(result.data?.improvements, 4, 200),
      improvements: sanitizeStringArray(result.data?.improvements, 4, 200),
      weak_topics: sanitizeStringArray(result.data?.weak_topics, 4, 80),
      follow_up_question: followupPrompt.length >= 12
        ? {
            prompt: followupPrompt,
            topic: String(rawFollowup.topic || topic || "Follow-Up").trim().slice(0, 80),
            question_type: followupType,
            grounding_reference: String(rawFollowup.grounding_reference || `Follow-up on ${topic}`).trim().slice(0, 140)
          }
        : null
    }
  };
}

async function generateInterviewReportWithGemini({ session, evaluatedQuestions, skills, profile }) {
  const schema = {
    type: Type.OBJECT,
    properties: {
      performance_summary: { type: Type.STRING },
      strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
      areas_for_improvement: { type: Type.ARRAY, items: { type: Type.STRING } },
      recommended_skills: { type: Type.ARRAY, items: { type: Type.STRING } },
      improvement_roadmap: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            action: { type: Type.STRING },
            timeframe: { type: Type.STRING },
            success_signal: { type: Type.STRING }
          },
          required: ["title", "action", "timeframe", "success_signal"]
        }
      }
    },
    required: [
      "performance_summary",
      "strengths",
      "areas_for_improvement",
      "recommended_skills",
      "improvement_roadmap"
    ]
  };

  const compactTranscript = (evaluatedQuestions || []).slice(0, 20).map((q) => ({
    question_id: q.question_id,
    topic: q.topic,
    question_type: q.question_type || "technical",
    prompt: String(q.prompt || "").slice(0, 220),
    answer_excerpt: String(q.answer || "").slice(0, 320),
    score: q.evaluation?.overall_score || 0,
    weak_topics: q.evaluation?.weak_topics || []
  }));

  const prompt = [
    "You are a senior career mentor compiling a comprehensive, encouraging, concrete post-interview performance report.",
    "Return ONLY valid JSON matching the schema. Ground every recommendation strictly in the candidate's actual answers, resume context, and skills.",
    `INTERVIEW TYPE: ${session.category} | DIFFICULTY: ${session.difficulty} | RESUME-GROUNDED: ${Boolean(session.resume_grounded)}`,
    session.resume_context_summary ? `RESUME CONTEXT: ${session.resume_context_summary}` : "",
    `CURRENT SKILLS: ${JSON.stringify((skills || []).slice(0, 20).map((s) => s.skill_name || s))}`,
    profile?.targetRoles?.length ? `TARGET ROLES: ${JSON.stringify(profile.targetRoles)}` : "",
    `EVALUATED ANSWERS: ${JSON.stringify(compactTranscript)}`
  ].filter(Boolean).join("\n");

  const result = await runStructuredGeminiJson({ prompt, schema });
  if (!result.ok) return result;

  const roadmap = (Array.isArray(result.data?.improvement_roadmap) ? result.data.improvement_roadmap : [])
    .slice(0, 5)
    .map((item) => ({
      title: String(item?.title || "Focused Practice").trim().slice(0, 140),
      action: String(item?.action || "").trim().slice(0, 340),
      timeframe: String(item?.timeframe || "1–2 weeks").trim().slice(0, 60),
      success_signal: String(item?.success_signal || "").trim().slice(0, 220)
    }))
    .filter((item) => item.action);

  return {
    ...result,
    data: {
      performance_summary: String(result.data?.performance_summary || "").trim().slice(0, 700),
      strengths: sanitizeStringArray(result.data?.strengths, 6, 200),
      areas_for_improvement: sanitizeStringArray(result.data?.areas_for_improvement, 6, 220),
      recommended_skills: sanitizeStringArray(result.data?.recommended_skills, 8, 80),
      improvement_roadmap: roadmap
    }
  };
}

module.exports = {
  isGeminiConfigured,
  getConfiguredGeminiModel,
  getGeminiStatus,
  generatePersonalizedRoadmapWithGemini,
  analyzeSkillGapWithGemini,
  analyzeResumeWithGemini,
  analyzeJobDescriptionWithGemini,
  generatePersonalizedInterviewQuestionsWithGemini,
  evaluateInterviewAnswerWithGemini,
  generateInterviewReportWithGemini
};
