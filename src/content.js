// Every fact on the site lives here. Sources: Abhishek_Kumar_CV.pdf and the
// descriptions of the public repositories at github.com/iamsammy-ak.
// Nothing here is estimated or invented; change a number only if the source changes.

const github = 'https://github.com/iamsammy-ak'

export const person = {
  name: 'Abhishek Kumar',
  brand: ['Abhishek', 'kumar'],
  // The hero role cycles through these, in this order.
  roles: ['Software Engineer', 'AI Engineer', 'Management Engineer'],
  bio: 'I design and ship AI systems end to end: multi-agent orchestration, retrieval pipelines and machine learning models, each one measured against a baseline and a business case.',
  city: 'Turin, Italy',
  email: 'kumarabhishekk363@gmail.com',
  links: {
    github,
    linkedin: 'https://www.linkedin.com/in/sammy4bhishek/',
    cv: './Abhishek_Kumar_CV.pdf',
  },
}

// Words that drift through the animated background. Only letters, digits and & - + # . / are drawn.
export const flowWords = [
  'AI agents', 'Agentic AI', 'LLM', 'RAG', 'GraphRAG', 'MCP', 'Multi-agent', 'Tool calling', 'Agent memory',
  'Machine learning', 'Deep learning', 'Neural networks', 'Transformers', 'Embeddings', 'Vector search',
  'Fine-tuning', 'Inference', 'Multimodal', 'Computer vision', 'NLP', 'Classification', 'Reranking', 'BM25',
  'Knowledge graphs', 'Semantic cache', 'Guardrails', 'Evals', 'LLM-as-judge', 'Prompt design',
  'Context engineering', 'Orchestration', 'State machines', 'Benchmarks', 'Python', 'Pydantic', 'OpenRouter',
  'Ollama', 'Claude Code', 'ScrapeGraphAI', 'XGBoost', 'FastAPI', 'Streamlit', 'SQL', 'PostgreSQL', 'SQLite', 'Docker', 'Git',
  'GitHub Actions', 'TypeScript', 'React', 'REST APIs', 'AWS', 'Power BI', 'DAX', 'MATLAB', 'n8n', 'Zapier',
  'C++', 'C#', 'Automation', 'Data pipelines', 'Quant research', 'Backtesting', 'Copilot', 'Copilot Studio',
  'Power Apps', 'Power Automate', 'Figma', 'Canva', 'Blender',
]

export const heroStats = [
  { value: '3+ yrs', label: 'of experience shipping code and products with AI' },
  { value: '3+', label: 'hackathon podiums' },
  { value: '30+', label: 'products and projects built' },
]

export const workStats = [
  { value: '27.5% to 4.3%', label: 'wrong-answer rate, self-correcting RAG versus naive RAG on a synthetic benchmark' },
  { value: '200', label: 'process kills in chaos testing, with no lost runs and no duplicates' },
  { value: '1,551', label: 'welding samples classified across thermal video, audio and sensor data' },
]

export const agentSystems = [
  {
    slug: 'typed-multi-agent-swarm',
    name: 'Typed Multi-Agent Swarm',
    kind: 'Multi-agent orchestration',
    summary: 'A supervisor routes work between Researcher, Coder, Executor and Reviewer agents.',
    points: [
      'Typed Pydantic hand-offs between every agent',
      'Majority, weighted and quorum voting, with a security veto',
      'Bounded repair loops and per-run budgets',
      'Evidence-checked debate, sandboxed tests and a seeded benchmark',
    ],
    tech: ['Python', 'Pydantic', 'Multi-agent'],
  },
  {
    slug: 'self-correcting-agentic-rag',
    name: 'Self-Correcting Agentic RAG',
    kind: 'Agentic retrieval',
    summary: 'A retrieval pipeline that verifies its own claims and abstains when the evidence is insufficient.',
    points: [
      'Rewrites queries and retrieves in steps',
      'Verifies every claim against its citation',
      'Cuts wrong answers from 27.5% to 4.3% against naive RAG on a synthetic benchmark',
      'Explicit state machine with a typed trace; runs offline',
    ],
    tech: ['Python', 'RAG', 'Verification'],
  },
  {
    slug: 'ms-project-mcp',
    name: 'Microsoft Project MCP',
    kind: 'Model Context Protocol',
    summary: 'An MCP server that lets an AI agent drive desktop Microsoft Project.',
    points: [
      '51 tools exposed over the Model Context Protocol',
      'Drives the desktop app through COM automation',
      'Covers tasks, WBS, dependencies, resources and calendars',
      'Baselines, earned value and scheduling included',
    ],
    tech: ['Python', 'MCP', 'COM automation'],
  },
  {
    slug: 'durable-agent-state-machine',
    name: 'Durable Agent State Machine',
    kind: 'Agent runtime',
    summary: 'A durable-execution runtime that lets agent workflows survive a crash mid-run.',
    points: [
      'Typed state machine on a SQLite event journal, with checkpoints and replay',
      'Leases with fencing tokens and jittered retries',
      'Human approval gates and a transactional outbox',
      'Chaos-tested with 200 real process kills: zero lost runs, zero duplicates',
    ],
    tech: ['Python', 'SQLite', 'Durable execution'],
  },
  {
    slug: 'trajectory-eval-gate',
    name: 'Trajectory Eval Gate',
    kind: 'Agent evaluation',
    summary: 'Grades agent runs step by step and blocks regressions before they merge.',
    points: [
      'Step verdicts against golden DAGs',
      'A calibrated LLM-as-judge',
      'pass^k and bootstrap regression detection',
      'A GitHub Action that blocks pull requests that regress',
    ],
    tech: ['Python', 'Evals', 'GitHub Actions'],
  },
  {
    slug: 'three-tier-agent-memory',
    name: 'Three-Tier Agent Memory',
    kind: 'Agent memory',
    summary: 'Long-term memory for LLM agents that decides what to retain and what to discard.',
    points: [
      'Working scratchpad, TextRank-compressed episodes and versioned facts',
      'Supersession, importance scoring and TTL eviction',
      'SQLite persistence; offline-first with optional OpenRouter',
      'Benchmarked against recency and flat vector-store baselines',
    ],
    tech: ['Python', 'SQLite', 'OpenRouter'],
  },
].map(project => ({ ...project, href: `${github}/${project.slug}` }))

export const hackathonBuilds = [
  {
    name: 'Weld AI',
    place: '1st place',
    kind: 'Therness Hackathon, February 2026',
    summary: 'Multimodal machine learning that finds and classifies welding defects.',
    points: [
      'Analysed 1,551 welding samples of thermal video, audio and sensor data',
      'Thermal-first pipeline with calibrated XGBoost across six defect categories',
      'Grouped cross-validation by weld configuration to avoid data leakage',
      'Interactive analysis dashboard in Streamlit and Plotly',
    ],
    tech: ['XGBoost', 'Streamlit', 'Multimodal ML'],
  },
  {
    name: 'CityX',
    place: '1st place',
    kind: 'LOKI Urban Monitoring Hackathon, October 2026',
    summary: 'A civic intelligence platform that turns street reports into actionable incidents.',
    points: [
      'LLMs interpret and classify unstructured citizen reports',
      'Geospatial matching links reports to places and merges duplicates',
      'A rule-based risk engine ranks issues by severity, exposure and vulnerability',
      'Built on open city data, with privacy safeguards',
    ],
    tech: ['Python', 'FastAPI', 'OpenStreetMap'],
  },
  {
    name: 'Procure X',
    place: '2nd place',
    kind: 'Automation Hackathon, March 2026',
    summary: 'A supply-chain risk radar with supplier intelligence for 1,000+ vendors.',
    points: [
      'Built in five hours, covering supplier mapping and a live risk radar',
      'One n8n orchestrator controlling seven specialised sub-workflows',
      'ScrapeGraphAI for LLM-driven extraction of supplier data',
      'Flags geopolitical, weather and logistics risks on cargo routes',
    ],
    tech: ['n8n', 'ScrapeGraphAI', 'LLMs'],
  },
]

export const moreSystems = [
  ['semantic-cache-gateway', 'Semantic Cache Gateway', 'OpenAI-compatible LLM gateway: exact and semantic caching, logistic-regression routing, per-tenant budgets and circuit breakers.'],
  ['graphrag-knowledge-pipeline', 'GraphRAG Knowledge Pipeline', 'Documents into a knowledge graph with Louvain communities; multi-hop answers where every edge cites its source sentence.'],
  ['hybrid-rerank-retrieval', 'Hybrid Rerank Retrieval', 'BM25 from scratch, bge-small dense retrieval, fusion and cross-encoder reranking on CPU, with a BEIR benchmark harness.'],
  ['inter-agent-security-proxy', 'Inter-Agent Security Proxy', 'PII masking, prompt-injection detection, least-privilege tool policies and a hash-chained audit log for multi-agent systems.'],
  ['context-assembler-engine', 'Context Assembler Engine', 'Builds LLM prompts under a hard token budget, with priority allocation and an explain report for every cut.'],
  ['raw-mcp-tool-server', 'Raw MCP Tool Server', 'An MCP server on raw JSON-RPC 2.0 with no SDK: scoped permissions, a filesystem jail and sandboxed Python.'],
  ['ai-architecture-teardown', 'AI Architecture Teardown', 'All eleven systems in one reference architecture, with a cost-per-task model and 16 architecture decision records.'],
  ['mynotebooklm', 'MyNotebookLM', 'A local-first research notebook: chat with PDFs, web pages and YouTube transcripts, with clickable citations.'],
  ['recruitflow-ai', 'RecruitFlow AI', 'A multi-agent recruiting assistant with anonymised CV screening and a human in the loop.'],
  ['supplychainiq', 'SupplyChainIQ', 'Predicts late deliveries, finds bottlenecks and scores supplier risk, with AI-written mitigation briefs.'],
  ['omni-pilot', 'OmniPilot', 'An AI SOC copilot: threat analysis, Italian NIS2 and ACN compliance drafts, honeypot deception and plain-English security answers.'],
  ['opsmind-ai', 'OpsMind AI', 'Operations intelligence: KPI anomaly detection, control charts and process mining that pinpoint inefficiencies.'],
].map(([slug, name, text]) => ({ slug, name, text, href: `${github}/${slug}` }))

export const stackRows = [
  ['Python', 'LLM agents', 'RAG', 'Model Context Protocol', 'Pydantic', 'OpenRouter', 'Ollama', 'Claude Code', 'Microsoft 365 Copilot', 'Copilot Studio', 'ScrapeGraphAI', 'XGBoost', 'FastAPI', 'Streamlit', 'Machine learning', 'LLM evals', 'Prompt design'],
  ['SQL', 'PostgreSQL', 'SQL Server', 'SQLite', 'Docker', 'Git', 'TypeScript', 'React', 'Angular', 'REST APIs', 'C', 'C++', 'C#', 'ASP.NET Core', 'MATLAB', 'AWS', 'Power BI', 'Power Apps', 'Power Automate', 'DAX', 'Tableau', 'Excel', 'n8n', 'Zapier', 'JIRA', 'Notion', 'Figma', 'Canva', 'Blender'],
]

// The tools grid in the Stack section.
export const tools = [
  { title: 'AI assistants and agents', items: ['ChatGPT', 'Claude Code', 'Microsoft 365 Copilot', 'Copilot Studio', 'Ollama', 'OpenRouter'] },
  { title: 'Microsoft Power Platform', items: ['Power Apps', 'Power Automate', 'Power BI', 'DAX', 'Excel', 'Microsoft Project'] },
  { title: 'Automation and integration', items: ['n8n', 'Zapier', 'Model Context Protocol', 'ScrapeGraphAI', 'REST APIs'] },
  { title: 'Engineering', items: ['Python', 'TypeScript', 'React', 'FastAPI', 'Docker', 'Git', 'GitHub Actions'] },
  { title: 'Data and machine learning', items: ['SQL Server', 'PostgreSQL', 'SQLite', 'XGBoost', 'Streamlit', 'Tableau', 'MATLAB'] },
  { title: 'Design and collaboration', items: ['Figma', 'Canva', 'Blender', 'Notion', 'JIRA', 'Trello', 'Asana'] },
]

// Earlier portfolio sites. Each card opens the live site.
export const portfolios = [
  {
    name: 'A portfolio you ride through',
    text: 'A scroll-driven 3D street at golden hour.',
    tech: ['three.js', 'React Three Fiber', 'Blender'],
    image: './portfolios/street.webp',
    href: 'https://iamsammy-ak.github.io/ai-portfolio/',
  },
  {
    name: 'A portfolio you walk through',
    text: 'A hand-drawn 3D corridor, built without a build step.',
    tech: ['three.js', 'GSAP'],
    image: './portfolios/corridor.webp',
    href: 'https://iamsammy-ak.github.io/portfolio/',
  },
  {
    name: 'Part engineer, part machine',
    text: 'A portrait that shifts from human to machine as you move and scroll.',
    tech: ['HTML', 'JavaScript'],
    image: './portfolios/machine.webp',
    href: 'https://iamsammy-ak.github.io/portfolio2/',
  },
]

export const experience = [
  {
    date: 'Sep 2026 to now',
    title: 'Chief Technology Officer',
    org: 'Workbloom',
    text: 'Leading technology for Workbloom, an expertise-on-demand platform.',
  },
  {
    date: 'Apr to Sep 2026',
    tag: 'Internship',
    title: 'Quantitative Finance Trainee',
    org: 'D+A Strategies',
    text: 'Completed a student-led trainee programme on how quantitative research informs trading and investment decisions. It covered market research on financial and macroeconomic data, quantitative analysis with mathematical models, and strategy evaluation through historical backtesting.',
  },
  {
    date: 'Jan to Jun 2025',
    tag: 'Internship',
    title: 'Technical Management Trainee',
    org: 'OpenSky VR Italia',
    text: 'Built a property platform for a real-estate startup using React, Angular and RESTful APIs, supported by a SQL database spanning three integrated systems. Delivered the MVP in six months with a six-person cross-functional team and reduced property presentation time by approximately 30%.',
  },
  {
    date: 'Sep 2023 to Dec 2024',
    tag: 'Internship',
    title: 'Junior Data Analyst',
    org: 'Fibzio',
    text: 'Queried MS SQL and PostgreSQL datasets and built Power BI dashboards tracking more than ten service metrics. Reduced reporting turnaround by 40% and network incidents by 20%, and delivered client training that raised satisfaction by 25%.',
  },
]

export const hackathons = [
  {
    date: 'Oct 2026',
    place: '1st place',
    title: 'LOKI Urban Monitoring Hackathon',
    org: 'CityX',
    text: 'Built a civic intelligence platform in which LLMs classify street reports, geospatial matching merges duplicates and a rule-based risk engine prioritises repairs.',
  },
  {
    date: 'Jun 2026',
    tag: 'Solo, six hours',
    title: 'RedCarbon AI for Security Hackathon',
    org: 'OmniPilot',
    text: 'Built a multi-agent SOC copilot covering log investigation mapped to MITRE ATT&CK, NIS2 compliance drafting and a honeypot that traps prompt-injection attempts.',
  },
  {
    date: 'Apr 2026',
    title: 'Reply AI Agent Challenge 2026',
    org: 'External Edition',
    text: 'Designed AI agents to detect suspicious financial transactions in a six-hour online challenge.',
  },
  {
    date: 'Mar 2026',
    place: '2nd place',
    title: 'Automation Hackathon',
    org: 'Procure X',
    text: 'Built a supply-chain risk radar in five hours, with one n8n orchestrator, seven sub-workflows and supplier intelligence for more than 1,000 vendors.',
  },
  {
    date: 'Feb 2026',
    place: '1st place',
    title: 'Therness Hackathon',
    org: 'Weld AI',
    text: 'Classified welding defects across 1,551 samples of thermal video, audio and sensor data using calibrated XGBoost.',
  },
  {
    date: 'Feb 2026',
    title: 'AI4Purpose Hackathon',
    org: 'SNETIA',
    text: 'Built a multi-hazard early-warning platform for Italy at the Apple Developer Academy in Naples, combining earthquake detection from INGV seismic signals, heatwave and flood-risk outlooks, and a mobile SOS map.',
  },
]

export const universityProjects = [
  {
    name: 'SmartStop',
    kind: 'Challenge@PoliTO, February to June 2026',
    summary: 'Allows passengers in Turin to request boarding assistance before their bus reaches the stop.',
    points: [
      'A 7-inch touchscreen kiosk where a passenger picks a bus line and requests help',
      'The driver sees the request on an in-vehicle LCD and hears it in Italian and English',
      'Two Raspberry Pis exchange requests over MQTT, and a timer clears old alerts',
    ],
    tech: ['Python', 'MQTT', 'Raspberry Pi'],
    href: `${github}/smart-stop`,
  },
  {
    name: 'Automotive Business Simulation',
    kind: 'Strategy & Organization, February to June 2026',
    summary: 'Managed a simulated car manufacturer as a team, setting strategy each week across four vehicle segments.',
    points: [
      'Chose features, prices and marketing priorities for each segment',
      'Balanced production capacity, plant investment, R&D, quality and staffing against available funds',
      'Tracked revenue, return on capital employed, share price, CO₂ emissions and morale',
    ],
    tech: ['Competitive analysis', 'Scenario planning'],
  },
  {
    name: 'Supplier, Inventory & Order Management',
    kind: 'Information Systems, September 2025 to January 2026',
    summary: 'Designed an information system for a home-materials supplier, from supplier order to customer delivery.',
    points: [
      'A UML class diagram relating suppliers, customers, inventory and shipments',
      'BPMN process maps showing who handles each step',
      'Use cases at three levels, and a cost comparison of two implementation scenarios',
    ],
    tech: ['UML', 'BPMN', 'Cost estimation'],
  },
  {
    name: 'Unilever Financial & Strategic Analysis',
    kind: 'Accounting and Corporate Finance, September 2025 to January 2026',
    summary: 'Analysed Unilever’s financial performance from 2019 to 2024 as a team.',
    points: [
      'Working capital: customers pay in under 25 days, suppliers are paid after more than 110',
      'Compared margins, returns on equity and assets, leverage and interest coverage',
      'Benchmarked against Procter & Gamble, Nestlé and Henkel',
    ],
    tech: ['Ratio analysis', 'PESTLE', 'SWOT'],
  },
]

export const education = [
  {
    date: 'Sep 2025 to now',
    title: 'M.Sc. Engineering Management',
    org: 'Politecnico di Torino',
    text: 'Finance track, with a focus on business solutions.',
  },
  {
    date: 'Sep 2022 to Sep 2025',
    title: 'B.Sc. Computer Engineering',
    org: 'Politecnico di Torino',
    text: 'Major in Computer Engineering.',
  },
]

export const leadership = [
  {
    date: 'Apr 2023 to now',
    title: 'President',
    org: 'Politecnico Indian Students Association',
    text: 'Served as Governor from 2023 and Event Manager from 2024 before becoming President in September 2025. Lead planning and initiatives for more than 1,000 students, and organised a Red Bull-sponsored chess tournament with over 400 participants.',
  },
  {
    date: 'May to Jul 2024',
    tag: 'Volunteer',
    title: 'Logistics Coordinator',
    org: 'Torino 2025 FISU Games',
    text: 'Coordinated logistics across more than five venues, from pre-event inspections to on-site execution.',
  },
  {
    date: 'Nov 2022 to Jun 2023',
    tag: 'Volunteer',
    title: 'Marketing Manager',
    org: 'AIESEC',
    text: 'Led a volunteer team of more than ten, coordinating event logistics and tracking campaign performance.',
  },
]

export const certifications = [
  { name: 'Challenge@PoliTO', issuer: 'Politecnico di Torino', date: 'Jul 2026' },
  { name: 'AI Agent Challenge 2026, External Edition', issuer: 'Reply', date: 'Apr 2026' },
  { name: 'AI4Purpose Hackathon', issuer: 'Latitudo 40', date: 'Feb 2026' },
  { name: 'McKinsey Forward Program', issuer: 'McKinsey & Company', date: 'Dec 2025' },
  { name: 'INSIDE LVMH Certificate', issuer: 'LVMH', date: 'Dec 2025' },
  { name: 'C for Everyone: Programming Fundamentals', issuer: 'Coursera', date: 'Aug 2025' },
  { name: 'CS50’s Introduction to Computer Science', issuer: 'Harvard University', date: 'Jun 2025' },
  { name: 'The Complete Web Developer Course 3.0', issuer: 'Udemy', date: 'Jun 2025' },
  { name: 'Web Application Hacking & Penetration', issuer: 'Udemy', date: 'Jun 2025' },
  { name: 'Introduction to Machine Learning', issuer: 'Great Learning', date: 'Jun 2024' },
]

export const about = [
  'I am an Engineering Management master’s student at Politecnico di Torino, where I also completed a B.Sc. in Computer Engineering. I work at the seam between engineering and business: understanding what an organisation needs, translating it into a technical design, and judging the result by the value it delivers as well as by how well it runs.',
  'On the technical side, I build agentic AI systems: orchestration, retrieval, memory, evaluation, and the tooling that connects a model to real software, each measured against a benchmark and a baseline. On the business side, my training in finance, strategy and operations lets me weigh cost, risk and return before committing to a build.',
  'That combination comes from practice as well as study. I built Power BI and SQL reporting at Fibzio and a property platform at OpenSky VR Italia, I now lead technology at Workbloom, and I serve as president of the Politecnico Indian Students Association, a community of more than 1,000 students.',
]

export const skills = [
  {
    title: 'AI agents and LLM systems',
    items: ['Multi-agent orchestration', 'RAG and GraphRAG', 'Agent memory', 'Model Context Protocol', 'Evaluation and LLM-as-judge', 'Prompt design'],
  },
  {
    title: 'Machine learning and data',
    items: ['Multimodal classification', 'Gradient boosting and cross-validation', 'Hybrid retrieval and reranking', 'Data analysis and BI reporting', 'Financial and ratio analysis', 'Quantitative research and backtesting'],
  },
  {
    title: 'Engineering',
    items: ['Full-stack web development', 'API design', 'Database design', 'Containerised deployment', 'CI/CD pipelines', 'Workflow automation'],
  },
  {
    title: 'Leadership and delivery',
    items: ['Product and project management', 'Team leadership', 'Client training', 'Public speaking', 'Market research', 'Hindi, English and basic Italian'],
  },
]

export const principles = [
  { title: 'Measure everything', text: 'Every system ships with a seeded benchmark and a baseline. Work that cannot be measured is not finished.' },
  { title: 'Abstain before guessing', text: 'An agent that says “I don’t know” is more valuable than one that is confidently wrong.' },
  { title: 'Type the hand-offs', text: 'Agents fail at the seams, so the contracts between them are typed and validated.' },
  { title: 'Keep a human in the loop', text: 'Approval gates stay in place wherever a decision carries real consequences.' },
]

// How a product goes from an idea to production. A real sequence, so it is numbered.
export const shippingSteps = [
  { title: 'Find the real problem', text: 'Start with the user and the pain, not the technology. An idea earns its place only when the problem is specific and worth solving.' },
  { title: 'Break it down', text: 'Decompose the problem into small parts that can be built, tested and owned independently.' },
  { title: 'Scope the MVP', text: 'Cut everything that does not prove the core value, and define what success looks like before writing code.' },
  { title: 'Prototype fast', text: 'Reach a working demo in hours or days. Speed turns assumptions into evidence.' },
  { title: 'Validate and iterate', text: 'Put it in front of real users, measure against a baseline and let the results decide what to build next.' },
  { title: 'Ship to production', text: 'Harden what works with tests, evaluation gates, monitoring and human approval, then release and keep improving.' },
]
