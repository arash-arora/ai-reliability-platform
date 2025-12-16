from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any, Union
from enum import Enum
from datetime import datetime

# --- Observability ---

class LogLevel(str, Enum):
    DEBUG = "DEBUG"
    INFO = "INFO"
    WARNING = "WARNING"
    ERROR = "ERROR"
    CRITICAL = "CRITICAL"

class LogEntry(BaseModel):
    timestamp: datetime
    service: str = "backend"
    level: LogLevel
    message: str
    trace_id: Optional[str] = None
    span_id: Optional[str] = None
    attributes: Dict[str, str] = {}

class Span(BaseModel):
    trace_id: str
    span_id: str
    parent_span_id: Optional[str] = None
    service: str
    name: str
    start_time: datetime
    end_time: datetime
    attributes: Dict[str, str] = {}

class ServiceHealth(BaseModel):
    service_name: str
    status: str
    uptime_seconds: float
    error_rate: float
    p95_latency: float

# --- Insights ---

class InsightType(str, Enum):
    OPTIMIZATION = "optimization"
    WARNING = "warning"
    SUCCESS = "success"

class Insight(BaseModel):
    id: str
    type: InsightType
    title: str
    description: str
    impact: str
    agent: str
    timestamp: datetime

# --- Prompts ---

class PromptStatus(str, Enum):
    ACTIVE = "active"
    TESTING = "testing"
    ARCHIVED = "archived"

class PromptVersion(BaseModel):
    id: str
    version: str
    agent: str
    system_prompt: str
    status: PromptStatus
    created_at: datetime
    # Analytics derived fields
    accuracy: Optional[float] = None
    token_usage: Optional[float] = None
    avg_latency: Optional[str] = None

class CreatePromptRequest(BaseModel):
    agent: str
    version: str
    system_prompt: str
    status: PromptStatus = PromptStatus.TESTING

# --- Integrations (MCP) ---

class IntegrationStatus(str, Enum):
    CONNECTED = "connected"
    DISCONNECTED = "disconnected"
    SYNCING = "syncing"

class IntegrationType(str, Enum):
    TICKETING = "ticketing"
    MONITORING = "monitoring"
    COMMUNICATION = "communication"

class MCPIntegration(BaseModel):
    id: str
    name: str
    description: str
    logo_emoji: str
    status: IntegrationStatus
    type: IntegrationType
    base_url: str
    events_processed: int = 0
    last_sync: datetime
class AILensReport(BaseModel):
    id: str
    timestamp: datetime
    time_range_start: datetime
    time_range_end: datetime
    summary: str
    key_insights: List[str]
    recommendations: List[str]
    correlated_metric: float
    failure_clusters: List[Dict[str, Any]] = [] # [{"cluster_name": "...", "count": 5, "description": "..."}]
    root_cause_analysis: List[str] = []


class AnalysisRequest(BaseModel):
    time_range_start: datetime
    time_range_end: datetime
    focus_agent: Optional[str] = None

# --- Evaluation Configurations ---

class MetricConfig(BaseModel):
    name: str # e.g. "faithfulness", "hallucination"
    provider: str # "ragas", "deepeval", "custom"
    threshold: float = 0.5
    parameters: Dict[str, Any] = {} # Extra params for the metric

class EvaluationConfig(BaseModel):
    id: str
    name: str
    agent_id: Optional[str] = None # If None, applies globally or as default
    metrics: List[MetricConfig]
    created_at: datetime
    updated_at: datetime

class EvaluationLogRequest(BaseModel):
    run_id: str
    agent_id: Optional[str] = None
    agent: Optional[str] = None # Alias for agent_id
    dataset: str
    score: Optional[float] = None
    metrics: Dict[str, Any] # e.g. {"accuracy": 0.95}
    timestamp: Optional[datetime] = None

class EvaluationRunRequest(BaseModel):
    dataset_id: str
    agent_url: str
    agent_name: str
    judge_model: str = "gpt-4"

# --- Datasets ---

class Dataset(BaseModel):
    id: str
    name: str
    description: str
    row_count: int
    created_at: datetime
    # In a real app, content might be stored in S3/Blob, here we might store sample or full JSON
    content: List[Dict[str, Any]] = []

class GenerateDatasetRequest(BaseModel):
    topic: str
    num_rows: int = 10

