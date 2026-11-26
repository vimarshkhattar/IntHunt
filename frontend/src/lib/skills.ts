/**
 * Local skill vocabulary used for Quick Match.
 *
 * Running the LLM against every search result would mean 50 calls per search,
 * so cards use this instant keyword-overlap estimate and the detail panel
 * upgrades to the real Groq analysis on demand.
 */

export type SkillGroup =
  | "Languages"
  | "Frontend"
  | "Backend"
  | "Data & ML"
  | "Cloud & DevOps"
  | "Tools"
  | "Business"
  | "Design";

type SkillDef = {
  /** Canonical display name. */
  name: string;
  group: SkillGroup;
  /** Lower-case strings that count as a mention. */
  aliases: string[];
  /** Relative importance when scoring. */
  weight: number;
};

const S = (name: string, group: SkillGroup, aliases: string[] = [], weight = 1): SkillDef => ({
  name,
  group,
  aliases: [name.toLowerCase(), ...aliases],
  weight,
});

export const SKILLS: SkillDef[] = [
  // Languages
  S("Python", "Languages", [], 1.3),
  S("JavaScript", "Languages", ["js"], 1.2),
  S("TypeScript", "Languages", ["ts"], 1.2),
  S("Java", "Languages", [], 1.2),
  S("C++", "Languages", ["cpp", "c/c++"], 1.2),
  S("C#", "Languages", ["csharp", ".net"], 1.1),
  S("C", "Languages", [], 0.8),
  S("Go", "Languages", ["golang"], 1.1),
  S("Rust", "Languages", [], 1.1),
  S("SQL", "Languages", [], 1.3),
  S("R", "Languages", [], 0.9),
  S("Swift", "Languages", [], 1),
  S("Kotlin", "Languages", [], 1),
  S("Scala", "Languages", [], 1),
  S("MATLAB", "Languages", [], 0.8),
  S("Ruby", "Languages", [], 0.9),
  S("PHP", "Languages", [], 0.8),

  // Frontend
  S("React", "Frontend", ["react.js", "reactjs"], 1.3),
  S("Next.js", "Frontend", ["nextjs"], 1.1),
  S("Vue", "Frontend", ["vue.js", "vuejs"], 1),
  S("Angular", "Frontend", [], 1),
  S("HTML", "Frontend", ["html5"], 0.7),
  S("CSS", "Frontend", ["css3"], 0.7),
  S("Tailwind", "Frontend", ["tailwindcss"], 0.8),
  S("Redux", "Frontend", [], 0.8),
  S("React Native", "Frontend", [], 1),

  // Backend
  S("Node.js", "Backend", ["nodejs", "node"], 1.2),
  S("Express", "Backend", ["express.js"], 0.9),
  S("Django", "Backend", [], 1),
  S("Flask", "Backend", [], 1),
  S("FastAPI", "Backend", [], 1),
  S("Spring", "Backend", ["spring boot"], 1.1),
  S("GraphQL", "Backend", [], 0.9),
  S("REST APIs", "Backend", ["rest api", "restful", "rest"], 1),
  S("Microservices", "Backend", [], 1),
  S("PostgreSQL", "Backend", ["postgres"], 1.1),
  S("MySQL", "Backend", [], 1),
  S("MongoDB", "Backend", ["mongo"], 1),
  S("Redis", "Backend", [], 0.9),

  // Data & ML
  S("Machine Learning", "Data & ML", ["ml", "machine-learning"], 1.3),
  S("Deep Learning", "Data & ML", [], 1.1),
  S("PyTorch", "Data & ML", [], 1.1),
  S("TensorFlow", "Data & ML", [], 1.1),
  S("scikit-learn", "Data & ML", ["sklearn", "scikit learn"], 1),
  S("Pandas", "Data & ML", [], 1.1),
  S("NumPy", "Data & ML", [], 1),
  S("NLP", "Data & ML", ["natural language processing"], 1),
  S("Computer Vision", "Data & ML", [], 1),
  S("Data Analysis", "Data & ML", ["data analytics"], 1.2),
  S("Data Visualization", "Data & ML", ["data viz", "dataviz"], 1),
  S("Tableau", "Data & ML", [], 1),
  S("Power BI", "Data & ML", ["powerbi"], 1),
  S("Spark", "Data & ML", ["apache spark", "pyspark"], 1),
  S("ETL", "Data & ML", ["data pipeline", "data pipelines"], 1),
  S("Statistics", "Data & ML", ["statistical"], 1),
  S("LLMs", "Data & ML", ["large language model", "generative ai", "genai"], 1.1),

  // Cloud & DevOps
  S("AWS", "Cloud & DevOps", ["amazon web services"], 1.2),
  S("Azure", "Cloud & DevOps", [], 1.1),
  S("GCP", "Cloud & DevOps", ["google cloud"], 1.1),
  S("Docker", "Cloud & DevOps", [], 1.1),
  S("Kubernetes", "Cloud & DevOps", ["k8s"], 1),
  S("CI/CD", "Cloud & DevOps", ["continuous integration", "cicd"], 1),
  S("Terraform", "Cloud & DevOps", [], 0.9),
  S("Linux", "Cloud & DevOps", ["unix"], 0.9),

  // Tools
  S("Git", "Tools", ["github", "version control"], 1),
  S("Jira", "Tools", [], 0.7),
  S("Agile", "Tools", ["scrum"], 0.9),
  S("Testing", "Tools", ["unit test", "unit testing", "pytest", "jest"], 0.9),
  S("Excel", "Tools", ["spreadsheet"], 0.8),

  // Business
  S("Product Management", "Business", ["product manager"], 1.1),
  S("Market Research", "Business", [], 0.9),
  S("Financial Modeling", "Business", ["financial model"], 1),
  S("Project Management", "Business", [], 0.9),
  S("Communication", "Business", ["communication skills"], 0.8),
  S("Stakeholder Management", "Business", ["stakeholder"], 0.8),
  S("Marketing", "Business", ["digital marketing"], 0.9),
  S("SEO", "Business", [], 0.8),
  S("CRM", "Business", ["salesforce", "hubspot"], 0.8),

  // Design
  S("Figma", "Design", [], 1),
  S("UI/UX", "Design", ["ux design", "ui design", "user experience"], 1.1),
  S("Prototyping", "Design", ["wireframe", "wireframing"], 0.9),
  S("User Research", "Design", ["usability testing"], 1),
  S("Adobe", "Design", ["photoshop", "illustrator", "after effects"], 0.8),
];

/** Word-boundary match so "intel" never matches "intelligent". */
function mentions(haystack: string, needle: string) {
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^a-z0-9+#.])${escaped}([^a-z0-9+#]|$)`, "i").test(haystack);
}

export function extractSkills(text: string): string[] {
  if (!text) return [];
  const haystack = ` ${text.toLowerCase()} `;
  return SKILLS.filter((skill) => skill.aliases.some((alias) => mentions(haystack, alias))).map(
    (skill) => skill.name,
  );
}

export function skillGroup(name: string): SkillGroup | undefined {
  return SKILLS.find((skill) => skill.name === name)?.group;
}

export function skillWeight(name: string) {
  return SKILLS.find((skill) => skill.name === name)?.weight ?? 1;
}

export type QuickMatch = {
  score: number;
  matched: string[];
  missing: string[];
  /** Skills the posting asks for, in posting order. */
  required: string[];
};

/**
 * Weighted overlap between the resume's skills and the posting's skills.
 *
 * Returns null when the posting names fewer than two recognised skills —
 * Adzuna truncates descriptions at 500 characters, so some listings simply
 * do not carry enough signal. Showing a fabricated number would be worse
 * than showing none.
 */
export function quickMatch(resumeSkills: string[], jobText: string): QuickMatch | null {
  if (!resumeSkills.length) return null;

  const required = extractSkills(jobText);
  if (required.length < 2) return null;

  const resumeSet = new Set(resumeSkills);
  const matched = required.filter((skill) => resumeSet.has(skill));
  const missing = required.filter((skill) => !resumeSet.has(skill));

  const totalWeight = required.reduce((sum, skill) => sum + skillWeight(skill), 0);
  const matchedWeight = matched.reduce((sum, skill) => sum + skillWeight(skill), 0);
  const coverage = totalWeight ? matchedWeight / totalWeight : 0;

  // A small bonus for breadth stops two-skill postings from reading as 100%.
  const breadth = Math.min(required.length / 10, 1);
  const score = Math.round(Math.min(coverage * 88 + breadth * 12, 99));

  return { score, matched, missing, required };
}
