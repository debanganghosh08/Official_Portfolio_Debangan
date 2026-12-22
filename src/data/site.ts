/**
 * Every fact the site shows, in one place. The arrays below were lifted
 * unchanged from the old tab components (About, Career, Portfolio, Education,
 * Achievements, Sidebar); only the image paths moved to optimised WebP.
 */

export const profile = {
  name: 'Debangan Ghosh',
  title: 'AI Engineer & Software Developer',
  email: 'debanganghoshcse@gmail.com',
  phone: '+91 9382829153',
  phoneHref: 'tel:+919382829153',
  birthday: 'May 8, 2004',
  location: 'Bengaluru, Karnataka, India',
  portrait: '/assets/img/portrait.webp',
};

export const socials = [
  { name: 'GitHub', icon: 'logo-github', handle: 'github.com/debanganghosh08', href: 'https://github.com/debanganghosh08' },
  { name: 'LinkedIn', icon: 'logo-linkedin', handle: 'linkedin.com/in/debanganghosh', href: 'https://linkedin.com/in/debanganghosh' },
  { name: 'Kaggle', icon: 'logo-kaggle', handle: 'kaggle.com/debanganghosh', href: 'https://kaggle.com/debanganghosh' },
  { name: 'LeetCode', icon: 'logo-leetcode', handle: 'leetcode.com/debanganghosh', href: 'https://leetcode.com/debanganghosh' },
];

export const servicesData = [
  {
    title: 'Backend & API Engineering',
    text: 'Building and running production services in Python and TypeScript — FastAPI with SQLAlchemy, Alembic and PostgreSQL deployed on Render, and class-based Node.js and Express services with DTOs. Multi-tenant scoping, rate limiting and background jobs included.',
    icon: '/assets/images/icon-dev.svg',
  },
  {
    title: 'Agent Harnesses & Tooling',
    text: 'Making AI coding agents behave like careful engineers inside a real codebase — harnesses with enforcement hooks, reusable skills and rules, Markdown memory that carries context between sessions, and evaluations that measure the difference rather than assert it.',
    icon: '/assets/images/icon-design.svg',
  },
  {
    title: 'Data Pipelines & Integrations',
    text: 'Making third-party data survive contact with production — bounded, resumable ingestion from CRM, ad, outbound-email and HR APIs, conservative deduplication on exact keys, chunked bulk upserts, and attribution maths that reconciles to the P&L.',
    icon: '/assets/images/icon-app.svg',
  },
  {
    title: 'Applied Machine Learning',
    text: 'Retrieval pipelines with FAISS and ChromaDB, semantic matching on embedding models, LoRA fine-tuning on open-weight models, and the evaluation harnesses needed to tell whether any of it actually worked.',
    icon: '/assets/images/icon-photo.svg',
  },
];

/** The marks alone, with the roles behind them living on the Career tab. */
export const affiliations = [
  { name: 'Vempower Ventures', image: '/assets/img/vempower.webp' },
  { name: 'Google DeepMind', image: '/assets/img/deepmind.webp' },
  { name: 'PlayTo', image: '/assets/img/playto.webp' },
];

export interface Role {
  title: string;
  company: string;
  date: string;
  type: string;
  current?: boolean;
  text: string;
}

/** Most recent first. */
export const experienceData: Role[] = [
  {
    title: 'Associate Software Developer',
    company: 'Vempower Ventures',
    date: 'July 2026 — Present',
    type: 'Full Time',
    current: true,
    text: 'Working on a credential evaluation platform built with TypeScript, Node.js and AWS. I contributed 61 commits to the backend, mostly across the authentication and feedback modules, helping migrate legacy procedural code to a class-based architecture using DTOs. Alongside the feature work I built the internal tooling that codifies our engineering conventions, so the team’s standards are written down and checkable rather than tribal knowledge.',
  },
  {
    title: 'Backend & AI Engineer',
    company: 'SPARQ Labs',
    date: 'May 2026 — Present',
    type: 'Internship',
    current: true,
    text: 'Engineering for SparqAI, a multi-tenant GTM ROI platform in Python, FastAPI and PostgreSQL with a Next.js frontend. I started in May on the attribution engine’s data flow and chunked bulk imports, and have owned the codebase end to end since late June. In September and October I took the product from a local prototype to a hosted deployment on Render and Vercel, grew the backend suite from 487 to 633 passing tests, built and debugged live CRM, outbound-email, Meta Ads and HR integrations, repaired 710 duplicate records, fixed ROI maths that was rewarding lost deals, and wrote the twelve-sprint roadmap before shipping CEO-approved redesigns of the Deals and Audit Log pages.',
  },
  {
    title: 'Core Research Engineering Contributor',
    company: 'Google DeepMind (Open Source)',
    date: 'January 2026 — May 2026',
    type: 'Open Source',
    text: 'Contributed to the JAX privacy repository, working on the mathematical primitives that keep training data from leaking out of models. Collaborated asynchronously with reviewers across time zones on a public codebase, and was acknowledged in a DeepMind research paper for the contribution.',
  },
  {
    title: 'Backend & AI Developer Intern',
    company: 'PlayTo',
    date: 'June 2025 — August 2025',
    type: 'Internship',
    text: 'Took machine learning models the team had trained and made them serviceable — packaged them behind scalable REST APIs, containerised the services with Docker and automated the deployment pipeline. This reduced overall system latency by around 30% for a base of roughly 1,000 active users.',
  },
];

/**
 * Grouped rather than scored. A self-assigned "Python 90%" is unfalsifiable, so
 * a reader discounts it; naming the tools and letting the roles and projects
 * carry the evidence is both more honest and more useful.
 */
export const skillGroups: { group: string; items: string[] }[] = [
  { group: 'Languages', items: ['Python', 'TypeScript', 'JavaScript', 'SQL', 'C++'] },
  {
    group: 'AI & Machine Learning',
    items: ['PyTorch', 'TensorFlow', 'LangChain', 'LangGraph', 'CrewAI', 'Hugging Face', 'scikit-learn'],
  },
  {
    /* Capabilities rather than product names: what gets built, not what it is built in. */
    group: 'Agentic AI Tooling',
    items: [
      'Agent Harnesses & Hooks',
      'Agent Skills & Rules',
      'Context Memory Systems',
      'Provider-Agnostic LLM Layers',
      'Prompt-Injection Defence',
      'LLM Evaluation Harnesses',
      'RAG Pipelines',
      'MCP',
    ],
  },
  {
    group: 'Backend & APIs',
    items: ['FastAPI', 'SQLAlchemy', 'Alembic', 'Pydantic', 'pytest', 'Node.js', 'Express', 'REST APIs', 'Celery', 'Redis'],
  },
  {
    /* The maths and data problems behind the SparqAI and LORD work. */
    group: 'Data & Algorithms',
    items: [
      'Multi-Touch Attribution',
      'Markov Chains & Shapley Values',
      'Identity Resolution',
      'Deduplication',
      'Bounded API Ingestion',
      'Static Analysis (AST)',
    ],
  },
  {
    group: 'Cloud & Infrastructure',
    items: ['AWS Cognito', 'DynamoDB', 'GCP Vertex AI', 'Cloud Functions', 'Docker', 'Render', 'Vercel'],
  },
  { group: 'Frontend', items: ['React', 'Next.js', 'Tailwind CSS', 'Recharts'] },
  {
    group: 'Data & Storage',
    items: ['PostgreSQL', 'SQLite', 'MySQL', 'MongoDB', 'FAISS', 'ChromaDB', 'Pinecone'],
  },
  {
    group: 'Product & Process',
    items: [
      'Product Roadmaps',
      'UX Mockups',
      'Architecture Decision Records',
      'Technical Documentation',
      'Privacy by Design',
    ],
  },
];

export interface Project {
  title: string;
  category: string;
  image: string;
  description: string;
  /** Only set where the deployment is genuinely live and reachable. */
  link?: string;
  /** Public source, where the repository is actually public. */
  repo?: string;
  /** Measured facts about the project, never adjectives. Kept to four or five. */
  highlights?: string[];
  /** A single line of honest status or process, shown under the description. */
  note?: string;
  /** The one project a visitor should read first. At most one card. */
  featured?: boolean;
}

/**
 * Pruned to the work that stands up to a stranger reading it. The tutorial
 * notebooks, forked repos and course-lab experiments were cut: a short
 * portfolio of strong work reads better than a long mixed one.
 *
 * Newest first. The three agentic systems at the top were built September to
 * October 2026; their counts (tests, commands, adapters) are measured, not
 * rounded up.
 */
export const projectsData: Project[] = [
  {
    title: 'LORD',
    category: 'Agentic Systems',
    image: '/assets/images/project-lord.svg',
    featured: true,
    description:
      'An open-source, model-agnostic harness that makes whichever AI coding model is in your IDE behave like a careful senior engineer: investigate before editing, reuse before creating, keep diffs small, trace root causes and verify before claiming done. The core is standard-library Python with no model API or key, exposed as 24 commands and shipped as a Google Antigravity plugin with rules, skills, specialist agents and enforcement hooks. I designed and directed it in gated phases and ran the live evaluations myself with Gemini 3.1 Pro, moving an eight-scenario acceptance series from 1 pass, 6 partial and 1 fail to 4 pass, 4 partial and 0 fail between baselines.',
    highlights: ['24 commands', '255 tests', 'No model API or key', 'Antigravity plugin', 'v0.2.0rc1'],
    note: 'Open source under MIT. Every capability in the release report is labelled proven, heuristic or unproven.',
    repo: 'https://github.com/debanganghosh08/LORD_CLAUDE',
  },
  {
    title: 'Debangan OS',
    category: 'Agentic Systems',
    image: '/assets/images/project-debangan-os.svg',
    description:
      'A provider-independent personal digital twin. It turns my work logs, projects, goals and past decisions into provenance-tracked memory and a knowledge graph, with a critical advisor on top whose recommendations are mechanically checked against the evidence it was actually given. It labels what it knows versus what it guesses, disagrees when the evidence says I am wrong, never makes a decision for me, and enforces privacy tiers in code rather than by convention. The model is a swappable component: Anthropic, OpenAI, Gemini or a local model all see exactly the same context. Python standard library only, with no database or AI SDK.',
    highlights: ['8 phases', '640 offline tests', '4 vendor adapters', '22-dimension evaluation', '50+ decision records'],
    note: 'Specified, reviewed and acceptance-tested by me; implemented with an AI coding agent under those constraints. Not yet run against a live commercial model.',
  },
  {
    title: 'ResumeAIOS',
    category: 'Agentic Systems',
    image: '/assets/images/project-resumeaios.svg',
    description:
      'An agent-operated job-search system built while working two engineering jobs. A sanitized career knowledge base is the source of truth and each resume is a projection of it onto one job: every bullet carries a pointer back to the knowledge base, a ten-rule validator blocks unverified numbers, senior-sounding verbs and confidential patterns, and the result is an ATS-safe PDF rendered through headless Chrome. A discovery layer polls 22 public job-board and ATS sources, deduplicates, scores entry-level eligibility and visa sponsorship, and writes a morning brief. It never applies on my behalf; two human gates stay in the loop.',
    highlights: ['22 source adapters', '289 offline tests', '693 postings on first run', 'Never auto-submits'],
    note: 'Directed an overnight agentic build with Claude Code and parallel subagents, then hardened it by hand over the following days.',
  },
  {
    title: 'Movie Review Sentiment Benchmarking',
    category: 'Machine Learning',
    image: '/assets/img/project-1.webp',
    description:
      'I built a local NLP pipeline to classify IMDb movie reviews as positive or negative. The difficult part was setting up a clean, modular evaluation framework to compare classical models against heavy neural networks, including error analysis on vocabulary overlap. It showed that TF-IDF with Logistic Regression and SVM matched a DistilBERT transformer (~0.90 test accuracy versus ~0.91) while being far faster and easier to interpret.',
  },
  {
    title: 'Symptom Triage Service',
    category: 'AI Engineering',
    image: '/assets/img/project-2.webp',
    description:
      'An asynchronous API service that reads patient symptom descriptions and evaluates their clinical urgency. To protect it from slow LLM responses and API rate limits, I built a regular-expression keyword parser and a three-tier Redis cache that resolves simple queries locally, dropping warm-run latency to about 1ms. Covered by 42 automated unit and integration tests.',
  },
  {
    title: 'SynEthica',
    category: 'AI Engineering',
    image: '/assets/img/project-3.webp',
    description:
      'An agentic data generator that creates realistic synthetic versions of sensitive customer databases. The challenge was protecting privacy while keeping the output demographically fair, which I handled by wiring IBM AIF360 fairness metrics into a cyclic LangGraph workflow that measures bias on each generated dataset and loops back to correct it before delivery.',
  },
  {
    title: 'Logical Reasoning Agent',
    category: 'Machine Learning',
    image: '/assets/img/project-4.webp',
    description:
      'An agentic system for multi-step maths and logic problems, submitted to the Saptang Labs Machine Learning Challenge. I fine-tuned Meta-Llama-3-8B-Instruct with LoRA adapters on a single Colab GPU so it writes out its reasoning step by step, then built a Thought-Action-Observation loop that lets it call a local calculator to check its own arithmetic.',
  },
  {
    title: 'Long-Form Document Auditor',
    category: 'Machine Learning',
    image: '/assets/img/project-5.webp',
    description:
      'Built with a team during the KDSH Hackathon at IIT Kharagpur: a system that audits 100k-word novels for plot and character consistency. Rather than chunking or summarising, we wrote a continuous synaptic model in PyTorch that reads the text sequentially to track character constraints, then judges whether a given backstory contradicts the novel.',
  },
  {
    title: 'PathShala AI',
    category: 'Full-Stack',
    image: '/assets/img/project-6.webp',
    description:
      'A career guidance app that generates structured, step-by-step learning roadmaps from a person’s background and goals, aimed at youth mentoring in India. Built with Next.js 14 and MongoDB Atlas, with Gemini on Vertex AI prompted to return clean structured JSON the frontend can render directly.',
    link: 'https://path-shala-ai.vercel.app/',
  },
  {
    title: 'Potato Vision AI',
    category: 'Computer Vision',
    image: '/assets/img/project-7.webp',
    description:
      'A tool that lets farmers upload a photo of a potato leaf and find out whether it has early blight, late blight, or is healthy. I trained the CNN in TensorFlow and deployed it on serverless GCP Cloud Functions behind a React frontend, so there is no server to keep running between requests.',
    link: 'https://potato-vision-ai-detect.vercel.app/',
  },
  {
    title: 'E-commerce Support Resolution Agent',
    category: 'AI Engineering',
    image: '/assets/img/project-8.webp',
    description:
      'A four-agent CrewAI pipeline that reads support tickets, retrieves the relevant brand policy from ChromaDB, drafts a reply and then checks that reply against the rules before it goes out. Includes a 20-case test set and a full-minute reset that backs off cleanly when the Groq API rate-limits it.',
  },
  {
    title: 'Air Draw Number Detection',
    category: 'Computer Vision',
    image: '/assets/img/project-9.webp',
    description:
      'Lets you draw a digit in the air with your index finger over a webcam, recognises it, and reads the number aloud. I trained the CNN on MNIST myself and used MediaPipe hand landmarks to turn fingertip movement into a canvas the model can actually read.',
  },
];

export const categories = ['All', 'Agentic Systems', 'AI Engineering', 'Machine Learning', 'Computer Vision', 'Full-Stack'];

export interface TimelineItem {
  title: string;
  subtitle?: string;
  date: string;
  text: string;
}

export const educationData: TimelineItem[] = [
  {
    title: 'SRM University, AP',
    subtitle: 'B.Tech in Computer Science and Engineering (Data Science)',
    date: '2022 — 2026',
    text: 'Secured an exceptional 9.8 SGPA in the final semester (Overall CGPA: 7.6). Actively led technical community events and participated in multiple national hackathons.',
  },
  {
    title: 'IIT Guwahati (Remote)',
    subtitle: 'Minor in Data Science',
    date: '2024 — 2026',
    text: 'Graduated with a GPA of 8.6/10. Supported by the highly competitive Masai IIT-G Scholarship (awarded to the top 99.5 percentile nationwide).',
  },
];

export interface Achievement {
  title: string;
  org: string;
  detail: string;
  /** Only where the claim can be checked by a stranger. */
  link?: string;
  linkLabel?: string;
}

export const achievements: Achievement[] = [
  {
    title: 'Acknowledged in a research paper',
    org: 'Google DeepMind',
    detail:
      'For contributions to the open-source JAX privacy repository, resolving silent data-leak paths in privacy-sensitive numerical code.',
    link: 'https://arxiv.org/pdf/2602.17861#search=%22Debangan%20Ghosh%22',
    linkLabel: 'Read the paper',
  },
  {
    title: 'Released LORD, an open-source engineering harness',
    org: 'Open Source',
    detail:
      'A model-agnostic Google Antigravity plugin that makes any IDE coding agent investigate, reuse, trace root causes and verify before claiming done, on standard-library Python with no model API. Live evaluation with Gemini 3.1 Pro moved an eight-scenario acceptance series from 1 pass, 6 partial and 1 fail to 4 pass, 4 partial and 0 fail between baselines.',
    link: 'https://github.com/debanganghosh08/LORD_CLAUDE',
    linkLabel: 'View the repository',
  },
  {
    title: 'Took SparqAI from prototype to production',
    org: 'SPARQ Labs',
    detail:
      'Deployed the platform on Render and Vercel, grew the backend suite from 487 to 633 passing tests, and cleared a pre-deploy sweep of 2,350 API requests and 21 page loads with zero errors before client onboarding.',
  },
  {
    title: 'Best global ranking of 962',
    org: 'Kaggle',
    detail:
      'Achieved through competition entries and published notebooks, alongside Code Expert status on the platform.',
    link: 'https://www.kaggle.com/debanganghosh',
    linkLabel: 'View profile',
  },
  {
    title: 'Masai IIT-G Scholarship',
    org: 'IIT Guwahati',
    detail:
      'Awarded to the top 99.5 percentile nationwide, supporting the Data Science minor completed alongside my degree.',
  },
  {
    title: 'KDSH Hackathon, Track B',
    org: 'IIT Kharagpur',
    detail:
      'Competed as part of Team Prime, building a narrative consistency checker that audits full-length novels for plot and character contradictions.',
  },
  {
    title: 'Machine Learning Challenge',
    org: 'Saptang Labs',
    detail:
      'Submitted an agentic reasoning system built on a LoRA fine-tuned Llama 3 8B model with a tool-use loop for verifying its own arithmetic.',
  },
];
