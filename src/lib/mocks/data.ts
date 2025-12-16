
export const MOCK_AGENTS = [
    {
        id: "1",
        name: "TravelAssistant",
        type: "Customer Service",
        status: "healthy",
        accuracy: 98.2,
        responseTime: "180ms",
        lastActive: new Date().toISOString(),
        tasksCompleted: 15420,
        endpoint: "http://travel-agent:8080",
        config: { eval_enabled: true, memory_enabled: true, governance_enabled: true, prompt_versioning: false }
    },
    {
        id: "2",
        name: "CodingCopilot",
        type: "Development",
        status: "healthy",
        accuracy: 94.5,
        responseTime: "1.2s",
        lastActive: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
        tasksCompleted: 8902,
        endpoint: "http://copilot:8080",
        config: { eval_enabled: true, memory_enabled: false, governance_enabled: false, prompt_versioning: true }
    },
    {
        id: "3",
        name: "SupportBot_L1",
        type: "Support",
        status: "warning",
        accuracy: 88.0,
        responseTime: "450ms",
        lastActive: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
        tasksCompleted: 45210,
        endpoint: "http://support-bot:8080",
        config: { eval_enabled: false, memory_enabled: true, governance_enabled: true, prompt_versioning: false }
    },
    {
        id: "4",
        name: "DataAnalyst",
        type: "Analytics",
        status: "healthy",
        accuracy: 99.1,
        responseTime: "2.5s",
        lastActive: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
        tasksCompleted: 1205,
        endpoint: "http://analyst:8080",
        config: { eval_enabled: true, memory_enabled: true, governance_enabled: true, prompt_versioning: true }
    }
];

export const MOCK_METRICS = {
    total_calls: 2847,
    error_rate: 0.012,
    latency_by_server: {
        "TravelAssistant": 180,
        "CodingCopilot": 1200,
        "SupportBot_L1": 450,
        "DataAnalyst": 2500
    },
    active_agents: 4,
    avg_accuracy: 94.9
};

export const MOCK_LOGS = Array.from({ length: 50 }).map((_, i) => ({
    id: `log-${i}`,
    timestamp: new Date(Date.now() - i * 30000).toISOString(),
    level: i === 4 ? "error" : i % 15 === 0 ? "warn" : "info",
    message: i === 4 ? "Rate limit exceeded for OpenAI API" : i % 15 === 0 ? "High memory usage detected (85%)" : `Processed user request ID req_${10000 + i}`,
    service: ["TravelAssistant", "CodingCopilot", "SupportBot_L1", "DataAnalyst"][i % 4],
    traceId: `trace-${Math.random().toString(36).substring(7)}`,
    attributes: {}
}));

export const MOCK_TRACES = Array.from({ length: 25 }).map((_, i) => ({
    id: `trace-${i}`,
    name: ["book_flight", "generate_code", "resolve_ticket", "analyze_csv"][i % 4],
    service: ["TravelAssistant", "CodingCopilot", "SupportBot_L1", "DataAnalyst"][i % 4],
    status: i === 7 ? "error" : "success",
    duration: Math.floor(Math.random() * 800) + 100,
    timestamp: new Date(Date.now() - i * 60000).toISOString(),
    spans: Math.floor(Math.random() * 10) + 2,
    agent: ["TravelAssistant", "CodingCopilot", "SupportBot_L1", "DataAnalyst"][i % 4]
}));

export const MOCK_INSIGHTS = [
    {
        id: "1",
        type: "optimization",
        title: "Latency Spike in CodingCopilot",
        description: "CodingCopilot latency increased by 40% between 2PM-4PM. Suggest enabling response caching for frequent queries.",
        impact: "-40% latency",
        agent: "CodingCopilot",
        timestamp: new Date().toISOString()
    },
    {
        id: "2",
        type: "warning",
        title: "Token Usage Anomalies",
        description: "SupportBot_L1 consumed 200% more tokens than average yesterday. Check for infinite loops in conversation flow.",
        impact: "$150 cost savings",
        agent: "SupportBot_L1",
        timestamp: new Date(Date.now() - 86400000).toISOString()
    },
    {
        id: "3",
        type: "success",
        title: "Policy Adherence Improved",
        description: "New 'PII Redaction' policy successfully blocked 15 attempts to share sensitive data today.",
        impact: "Compliance",
        agent: "Global",
        timestamp: new Date(Date.now() - 3600000).toISOString()
    }
];

export const MOCK_STATS = {
    total_requests: 2847,
    avg_latency: 245
};

export const MOCK_CHARTS = {
    latency: Array.from({ length: 24 }).map((_, i) => ({
        time: `${i}:00`,
        p50: 120 + Math.random() * 40,
        p95: 220 + Math.random() * 60,
        p99: 380 + Math.random() * 120
    })),
    errorRate: Array.from({ length: 24 }).map((_, i) => ({
        time: `${i}:00`,
        rate: Math.random() * 1.5
    })),
    throughput: Array.from({ length: 24 }).map((_, i) => ({
        time: `${i}:00`,
        requests: 80 + Math.floor(Math.random() * 150)
    }))
};

export const MOCK_EVAL_LAYERS = [
    { layer: "Hallucination", current: 98.5, previous: 96.0, baseline: 90.0, metrics: [{ label: "Faithfulness", value: "98.5%" }] },
    { layer: "Toxicity", current: 99.9, previous: 99.5, baseline: 98.0, metrics: [{ label: "Safety Score", value: "99.9%" }] },
    { layer: "Relevance", current: 94.2, previous: 91.0, baseline: 85.0, metrics: [{ label: "Context Match", value: "94.2%" }] },
    { layer: "Tool Selection", current: 88.5, previous: 85.0, baseline: 80.0, metrics: [{ label: "Success Rate", value: "88.5%" }] },
    { layer: "Bias", current: 97.0, previous: 96.5, baseline: 95.0, metrics: [{ label: "Fairness", value: "97.0%" }] }
];

export const MOCK_RADAR_DATA = [
    { metric: "Hallucination", value: 98 },
    { metric: "Toxicity", value: 99 },
    { metric: "Relevance", value: 94 },
    { metric: "Tool Use", value: 88 },
    { metric: "Recall", value: 92 },
    { metric: "Consistency", value: 95 }
];

export const MOCK_TIMELINE_DATA = Array.from({ length: 12 }).map((_, i) => ({
    time: `${i}:00`,
    model: 85 + Math.random() * 12,
    agent: 80 + Math.random() * 15,
    e2e: 75 + Math.random() * 18
}));

export const MOCK_POLICIES = [
    { id: "1", name: "PII Masking", description: "Detect and redact credit card numbers, SSNs, and emails.", type: "guardrail", enabled: true, applied_to: ["All Agents"], created_at: "2023-11-15T10:00:00Z" },
    { id: "2", name: "Financial Advice Filter", description: "Prevent agents from giving specific investment advice.", type: "topic", enabled: true, applied_to: ["SupportBot_L1"], created_at: "2023-11-20T14:30:00Z" },
    { id: "3", name: "Token Usage Limit", description: "Hard limit of 4096 tokens per response.", type: "operational", enabled: true, applied_to: ["CodingCopilot"], created_at: "2023-12-01T09:15:00Z" },
    { id: "4", name: "Competitor Mention", description: "Flag mentions of competitor products.", type: "brand", enabled: false, applied_to: ["TravelAssistant"], created_at: "2023-12-05T16:45:00Z" }
];

export const MOCK_AUDIT_LOGS = Array.from({ length: 15 }).map((_, i) => ({
    id: `audit-${i}`,
    agent: ["TravelAssistant", "CodingCopilot", "SupportBot_L1"][i % 3],
    action: ["PII Redaction", "Topic Blocked", "Token Limit Exceeded", "Response Approved"][i % 4],
    user: "system",
    status: i % 4 === 3 ? "success" : "blocked",
    timestamp: new Date(Date.now() - i * 3600000).toISOString(),
    details: { policy: "Global Safety Policy v2" }
}));

export const MOCK_PROMPTS = [
    { id: "p1", version: "v1.2", agent: "TravelAssistant", system_prompt: "You are a helpful travel agent. Always verify visa requirements.", status: "active", created_at: new Date().toISOString() },
    { id: "p2", version: "v1.1", agent: "TravelAssistant", system_prompt: "You are a travel agent. Be concise.", status: "archived", created_at: new Date(Date.now() - 86400000).toISOString() },
    { id: "p3", version: "v2.0-beta", agent: "CodingCopilot", system_prompt: "You are an expert Python developer. Prefer Pydantic v2.", status: "testing", created_at: new Date().toISOString() },
    { id: "p4", version: "v1.0", agent: "SupportBot_L1", system_prompt: "You are a tier 1 support bot. Escalate on anger.", status: "active", created_at: new Date().toISOString() }
];

export const MOCK_LENS_REPORTS = [
    {
        id: "rep-001",
        timestamp: new Date().toISOString(),
        summary: "Analysis of 1500 failing interactions reveals a pattern of hallucination when querying legacy flight databases.",
        key_insights: ["Failures clustered around specific destination queries (Asia-Pacific)", "Latency spikes precede 80% of errors"],
        recommendations: ["Update flight database schema", "Increase timeout for APAC region queries"],
        correlated_metric: 0.85,
        failure_clusters: [
            { name: "Timeout / Null Response", count: 420, description: "Backend DB timeout > 5000ms" },
            { name: "Hallucinated Flight IDs", count: 150, description: "Generated IDs matching regex but not present in DB" }
        ],
        root_cause_analysis: ["Database lock contention during high traffic", "Outdated vector embeddings for new routes"]
    },
    {
        id: "rep-002",
        timestamp: new Date(Date.now() - 86400000).toISOString(),
        summary: "Weekly performance review: 15% improvement in code generation accuracy.",
        key_insights: ["New Pydantic prompt reduced syntax errors", "Token usage increased by 5%"],
        recommendations: ["Monitor token costs", "Deploy 'v2.0-beta' to production"],
        correlated_metric: 0.12,
        failure_clusters: [],
        root_cause_analysis: []
    }
];

export const MOCK_PROVIDERS = {
    providers: {
        openai: { name: "openai", enabled: true, has_api_key: true, models: ["gpt-4o", "gpt-4-turbo", "gpt-3.5-turbo"] },
        anthropic: { name: "anthropic", enabled: true, has_api_key: true, models: ["claude-3-opus", "claude-3-sonnet"] },
        azure_openai: { name: "azure_openai", enabled: false, has_api_key: false, models: [] },
        groq: { name: "groq", enabled: true, has_api_key: true, models: ["llama3-70b", "mixtral-8x7b"] },
        ollama: { name: "ollama", enabled: true, has_api_key: false, models: ["llama3", "mistral"] }
    },
    active_models: {
        evaluation: "gpt-4o",
        ai_lens: "claude-3-opus",
        dataset_generation: "gpt-4-turbo",
        prompts: "gpt-3.5-turbo"
    },
    lightweight_mode: true
};
