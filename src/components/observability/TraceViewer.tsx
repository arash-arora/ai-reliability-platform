import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import {
  Activity,
  Search,
  Filter,
  Clock,
  AlertCircle,
  CheckCircle,
  ChevronRight,
  Layers,
  Zap,
  Shield,
  FileCode,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface Trace {
  id: string;
  name: string;
  service: string;
  status: 'success' | 'error' | 'warning';
  duration: number;
  timestamp: string;
  spans: number;
  agent: string;
}

interface Span {
  span_id: string;
  parent_span_id: string;
  name: string;
  service: string;
  start_time: string;
  end_time: string;
  duration: number;
  attributes: Record<string, any>;
}

const statusConfig = {
  success: { color: 'text-success', bg: 'bg-success', badge: 'success' as const },
  error: { color: 'text-destructive', bg: 'bg-destructive', badge: 'critical' as const },
  warning: { color: 'text-warning', bg: 'bg-warning', badge: 'warning' as const },
};

const typeColors = {
  agent: 'bg-secondary',
  tool: 'bg-primary',
  model: 'bg-purple-500',
  external: 'bg-chart-3',
  workflow: 'bg-blue-500',
  llm: 'bg-purple-500',
};

import { useSearchParams } from 'react-router-dom';

export function TraceViewer() {
  const [searchParams] = useSearchParams();
  const [selectedTrace, setSelectedTrace] = useState<string | null>(searchParams.get('trace_id'));
  const [agentFilter, setAgentFilter] = useState<string>('all');
  const [traceIdFilter, setTraceIdFilter] = useState('');
  const [expandedSpan, setExpandedSpan] = useState<string | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);

  const handleEvaluateTrace = async () => {
    if (!selectedTrace) return;
    setIsEvaluating(true);
    try {
      await apiFetch(`/evaluations/trace/${selectedTrace}`, { method: 'POST' });
      alert("Evaluation completed! Metrics logged.");
    } catch (e) {
      console.error("Evaluation failed", e);
      alert("Evaluation failed. See console.");
    } finally {
      setIsEvaluating(false);
    }
  };

  const { data: traces = [] } = useQuery<Trace[]>({
    queryKey: ['traces', agentFilter, traceIdFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (agentFilter !== 'all') params.append('agent', agentFilter);
      if (traceIdFilter) params.append('trace_id', traceIdFilter);

      return apiFetch(`/observability/traces?${params.toString()}`);
    },
    refetchInterval: 5000 // Refresh every 5 seconds
  });

  // Fetch span details for selected trace
  const { data: spans = [] } = useQuery<Span[]>({
    queryKey: ['trace-spans', selectedTrace],
    queryFn: async () => {
      if (!selectedTrace) return [];
      return apiFetch(`/observability/traces/${selectedTrace}/spans`);
    },
    enabled: !!selectedTrace
  });

  const uniqueExecutions = Array.from(new Set(traces.map(t => t.id))).map(id => {
    return traces.find(t => t.id === id);
  }).filter(Boolean) as Trace[];

  // Calculate timeline for waterfall
  const getTimelineData = () => {
    if (spans.length === 0) return { minTime: 0, maxTime: 0, totalDuration: 0 };

    const times = spans.map(s => ({
      start: new Date(s.start_time).getTime(),
      end: new Date(s.end_time).getTime()
    }));

    const minTime = Math.min(...times.map(t => t.start));
    const maxTime = Math.max(...times.map(t => t.end));
    const totalDuration = maxTime - minTime;

    return { minTime, maxTime, totalDuration };
  };

  const { minTime, totalDuration } = getTimelineData();

  // Build span hierarchy
  const buildSpanHierarchy = () => {
    const spanMap = new Map(spans.map(s => [s.span_id, s]));
    const rootSpans = spans.filter(s => !s.parent_span_id || !spanMap.has(s.parent_span_id));

    const renderSpan = (span: Span, depth: number = 0): JSX.Element[] => {
      const children = spans.filter(s => s.parent_span_id === span.span_id);
      const startTime = new Date(span.start_time).getTime();
      const leftOffset = ((startTime - minTime) / totalDuration) * 100;
      const width = (span.duration / totalDuration) * 100;

      // Determine span type from name
      const getSpanType = (name: string) => {
        if (name.includes('workflow')) return 'workflow';
        if (name.includes('llm') || name.includes('model')) return 'llm';
        if (name.includes('agent')) return 'agent';
        if (name.includes('tool')) return 'tool';
        return 'external';
      };

      const spanType = getSpanType(span.name);
      const status = (span.attributes?.status as 'success' | 'error' | 'warning') || 'success';

      const isExpanded = expandedSpan === span.span_id;

      return [
        <div key={span.span_id} className="space-y-1">
          <div
            className="flex items-center gap-2 group hover:bg-accent/50 p-2 rounded transition-colors cursor-pointer"
            onClick={() => setExpandedSpan(isExpanded ? null : span.span_id)}
          >
            {/* Indentation for hierarchy */}
            <div style={{ width: `${depth * 20}px` }} className="shrink-0" />

            {/* Span info */}
            <div className="w-48 shrink-0 min-w-0">
              <p className="text-sm font-medium truncate">{span.name}</p>
              <p className="text-xs text-muted-foreground truncate">{span.service}</p>
            </div>

            {/* Timeline bar */}
            <div className="flex-1 relative h-8 min-w-0">
              <div
                className={cn(
                  "absolute h-6 rounded transition-all group-hover:opacity-80 flex items-center px-2",
                  typeColors[spanType as keyof typeof typeColors] || typeColors.external
                )}
                style={{
                  left: `${leftOffset}%`,
                  width: `${Math.max(width, 1)}%`
                }}
              >
                <span className="text-xs text-white font-medium whitespace-nowrap overflow-hidden text-ellipsis">
                  {span.duration}ms
                </span>
              </div>
            </div>

            {/* Status */}
            <Badge variant={statusConfig[status].badge} className="shrink-0">
              {status}
            </Badge>
          </div>

          {/* Expanded Details */}
          {isExpanded && (
            <div className="ml-12 p-3 bg-muted/30 rounded text-xs space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-muted-foreground">Span ID:</span>
                  <p className="font-mono text-foreground">{span.span_id}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Parent ID:</span>
                  <p className="font-mono text-foreground">{span.parent_span_id || 'None'}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Start Time:</span>
                  <p className="font-mono text-foreground">{new Date(span.start_time).toLocaleTimeString()}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">End Time:</span>
                  <p className="font-mono text-foreground">{new Date(span.end_time).toLocaleTimeString()}</p>
                </div>
              </div>

              {/* Specialized Attribute Sections */}

              {/* Governance Section */}
              {span.attributes?.governance && (
                <div className="mt-2 text-sm border-l-2 border-blue-500 pl-3 py-1">
                  <h4 className="font-semibold text-blue-500 flex items-center gap-2">
                    <Shield className="w-3 h-3" /> Governance Policy
                  </h4>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-1">
                    <div><span className="text-muted-foreground">Policy:</span> {span.attributes.governance.policy || 'N/A'}</div>
                    <div><span className="text-muted-foreground">Outcome:</span> <Badge variant={span.attributes.governance.outcome === 'allowed' ? 'outline' : 'destructive'} className="text-[10px] h-5">{span.attributes.governance.outcome}</Badge></div>
                    {span.attributes.governance.violations && span.attributes.governance.violations.length > 0 && (
                      <div className="col-span-2 text-red-500 text-xs mt-1">
                        Violation: {span.attributes.governance.violations.join(', ')}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Prompt Section */}
              {span.attributes?.prompt && (
                <div className="mt-2 text-sm border-l-2 border-orange-500 pl-3 py-1">
                  <h4 className="font-semibold text-orange-500 flex items-center gap-2">
                    <FileCode className="w-3 h-3" /> Prompt Details
                  </h4>
                  <div className="mt-1">
                    <div><span className="text-muted-foreground">Version:</span> <Badge variant="secondary" className="text-[10px] h-5 ml-2">{span.attributes.prompt.version || 'v1.0'}</Badge></div>
                    {span.attributes.prompt.template && (
                      <div className="mt-1">
                        <span className="text-muted-foreground block text-xs mb-0.5">Template Preview:</span>
                        <pre className="bg-muted p-2 rounded text-[10px] max-h-20 overflow-y-auto whitespace-pre-wrap font-mono opacity-80">
                          {span.attributes.prompt.template.substring(0, 150)}...
                        </pre>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Evaluation Section */}
              {span.attributes?.evaluation && (
                <div className="mt-2 text-sm border-l-2 border-green-500 pl-3 py-1">
                  <h4 className="font-semibold text-green-500 flex items-center gap-2">
                    <Activity className="w-3 h-3" /> Evaluation Results
                  </h4>
                  <div className="grid grid-cols-2 gap-2 mt-1">
                    <div><span className="text-muted-foreground">Score:</span> <span className="font-bold ml-1">{(span.attributes.evaluation.score * 100).toFixed(1)}%</span></div>
                    {span.attributes.evaluation.metrics && (
                      <div className="col-span-2 flex flex-wrap gap-1 mt-1">
                        {Object.entries(span.attributes.evaluation.metrics).map(([k, v]) => (
                          <Badge key={k} variant="outline" className="text-[10px] font-normal text-muted-foreground">
                            {k}: {typeof v === 'number' ? v.toFixed(2) : String(v)}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {span.attributes && Object.keys(span.attributes).length > 0 && (
                <div>
                  <span className="text-muted-foreground">Attributes:</span>
                  <div className="mt-1 p-2 bg-background rounded font-mono">
                    {JSON.stringify(span.attributes, null, 2)}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Render children */}
          {children.length > 0 && (
            <div className="space-y-1">
              {children.flatMap(child => renderSpan(child, depth + 1))}
            </div>
          )}
        </div>
      ];
    };

    return rootSpans.flatMap(span => renderSpan(span));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search trace ID..."
              value={traceIdFilter}
              onChange={(e) => setTraceIdFilter(e.target.value)}
              className="h-9 w-full pl-9 pr-4 rounded-lg bg-muted/50 border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <div className="relative w-full sm:w-auto">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <select
              className="h-9 w-full sm:w-auto pl-9 pr-4 rounded-lg bg-muted/50 border border-border text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-primary/50"
              value={agentFilter}
              onChange={(e) => setAgentFilter(e.target.value)}
            >
              <option value="all">All Agents</option>
              <option value="TravelWorkflow">TravelWorkflow</option>
              <option value="Researcher">Researcher</option>
              <option value="Planner">Planner</option>
              <option value="Governance">Governance</option>
            </select>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="muted">Last 1 hour</Badge>
          <Button variant="outline" size="sm">
            <Activity className="w-4 h-4 mr-2" />
            Live
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trace List */}
        <div className="glass-panel lg:col-span-1">
          <div className="p-3 border-b border-border">
            <h3 className="font-medium text-foreground">Recent Traces</h3>
            <p className="text-xs text-muted-foreground">{traces.length} traces</p>
          </div>
          <div className="divide-y divide-border max-h-[500px] overflow-y-auto scrollbar-thin">
            {uniqueExecutions.map((trace) => {
              const config = statusConfig[trace.status];
              return (
                <div
                  key={trace.id}
                  onClick={() => setSelectedTrace(trace.id)}
                  className={cn(
                    "p-3 cursor-pointer transition-all hover:bg-muted/30",
                    selectedTrace === trace.id && "bg-muted/50 border-l-2 border-l-primary"
                  )}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-foreground truncate">{trace.name}</span>
                    <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                  </div>
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <Badge variant={config.badge} className="text-[10px]">
                      {trace.status}
                    </Badge>
                    <span className="text-xs text-muted-foreground truncate">{trace.service}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground flex-wrap gap-2">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span className="font-mono">{trace.duration}ms</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Layers className="w-3 h-3" />
                      <span>{trace.spans} spans</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Trace Detail - Waterfall */}
        <div className="lg:col-span-2 glass-panel">
          <div className="p-3 border-b border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="min-w-0 flex items-center gap-4">
              <div>
                <h3 className="font-medium text-foreground">Trace Waterfall</h3>
                <p className="text-xs text-muted-foreground font-mono truncate">{selectedTrace || 'No trace selected'}</p>
              </div>
               {selectedTrace && (
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={handleEvaluateTrace} 
                  disabled={isEvaluating}
                  className="h-7 text-xs gap-1"
                >
                  <Activity className="w-3 h-3" />
                  {isEvaluating ? 'Evaluating...' : 'Evaluate Trace'}
                </Button>
              )}
            </div>
            <div className="flex items-center gap-4 flex-wrap">
              {[
                { label: 'Workflow', color: 'bg-blue-500' },
                { label: 'Agent', color: 'bg-secondary' },
                { label: 'LLM', color: 'bg-purple-500' },
                { label: 'Tool', color: 'bg-primary' },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-1.5">
                  <div className={cn("w-2 h-2 rounded-full", item.color)} />
                  <span className="text-xs text-muted-foreground">{item.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 space-y-2 overflow-x-auto">
            {spans.length > 0 ? (
              <>
                {/* Timeline Header */}
                <div className="flex items-center mb-4 min-w-[600px]">
                  <div className="w-48 shrink-0" />
                  <div className="flex-1 flex justify-between text-xs text-muted-foreground font-mono px-2">
                    <span>0ms</span>
                    <span>{Math.round(totalDuration / 4)}ms</span>
                    <span>{Math.round(totalDuration / 2)}ms</span>
                    <span>{Math.round(totalDuration * 3 / 4)}ms</span>
                    <span>{totalDuration}ms</span>
                  </div>
                  <div className="w-20 shrink-0" />
                </div>

                {/* Spans */}
                <div className="space-y-1 min-w-[600px]">
                  {buildSpanHierarchy()}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Layers className="w-12 h-12 text-muted-foreground mb-3" />
                <p className="text-sm text-muted-foreground">
                  {selectedTrace ? 'Loading span details...' : 'Select a trace to view details'}
                </p>
              </div>
            )}
          </div>

          {/* Span Details Summary */}
          {spans.length > 0 && (
            <div className="p-4 border-t border-border bg-muted/20">
              <h4 className="text-sm font-medium text-foreground mb-3">Trace Summary</h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Service</p>
                  <p className="font-mono text-foreground truncate">{spans[0]?.service || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Total Duration</p>
                  <p className="font-mono text-foreground">{totalDuration}ms</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Spans</p>
                  <p className="font-mono text-foreground">{spans.length}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Status</p>
                  <Badge variant="success">Success</Badge>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
