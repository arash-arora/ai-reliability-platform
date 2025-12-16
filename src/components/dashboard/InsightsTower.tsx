import { useState, useEffect } from 'react';
import { Brain, Sparkles, TrendingUp, AlertTriangle, CheckCircle, RefreshCw, Loader2, Zap, Target, Activity } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useToast } from '@/components/ui/use-toast';

interface Insight {
  id: string;
  type: 'optimization' | 'warning' | 'success';
  title: string;
  description: string;
  impact: string;
  agent: string;
  timestamp: string;
}

interface Stats {
  auto_optimizations: number;
  avg_improvement: string;
  pending_actions: number;
  total: number;
}

const typeConfig = {
  optimization: {
    icon: Sparkles,
    color: 'text-primary',
    bg: 'bg-primary/10',
    border: 'border-primary/30',
    label: 'Optimization'
  },
  warning: {
    icon: AlertTriangle,
    color: 'text-warning',
    bg: 'bg-warning/10',
    border: 'border-warning/30',
    label: 'Warning'
  },
  success: {
    icon: CheckCircle,
    color: 'text-success',
    bg: 'bg-success/10',
    border: 'border-success/30',
    label: 'Success'
  },
};

export function InsightsTower({ compact = false }: { compact?: boolean }) {
  const [insights, setInsights] = useState<Insight[]>([]);
  const [stats, setStats] = useState<Stats>({ auto_optimizations: 0, avg_improvement: '+0%', pending_actions: 0, total: 0 });
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchInsights();
    fetchStats();
  }, []);

  const fetchInsights = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/insights/');
      setInsights(data);
    } catch (error) {
      console.error('Failed to fetch insights:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const data = await apiFetch('/insights/stats');
      setStats(data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      // Clear existing insights first
      await apiFetch('/insights/clear', { method: 'DELETE' });

      // Reset local state
      setInsights([]);
      setStats({ auto_optimizations: 0, avg_improvement: '+0%', pending_actions: 0, total: 0 });

      // Generate new insights
      const data = await apiFetch('/insights/generate', { method: 'POST' });

      if (data.status === 'generated') {
        toast({ title: "Insights Generated", description: `${data.insights?.length || 0} new insights created` });
        fetchInsights();
        fetchStats();
      } else if (data.status === 'error') {
        toast({ title: "Generation Error", description: data.message || "Failed to generate insights", variant: "destructive" });
      } else {
        toast({ title: "Generation Complete", description: data.message || "Insights processed" });
        fetchInsights();
        fetchStats();
      }
    } catch (error) {
      console.error('Generation error:', error);
      toast({ title: "Error", description: "Failed to generate insights", variant: "destructive" });
    } finally {
      setGenerating(false);
    }
  };

  const handleApply = async (insightId: string) => {
    try {
      const res = await fetch(`http://localhost:8000/insights/apply/${insightId}`, { method: 'POST' });
      const data = await res.json();

      if (data.status === 'applied') {
        toast({ title: "Applied", description: "Optimization applied successfully" });
        // Remove from list or mark as applied
        setInsights(prev => prev.filter(i => i.id !== insightId));
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to apply insight", variant: "destructive" });
    }
  };

  const handleApplyAll = async () => {
    for (const insight of insights.filter(i => i.type === 'optimization')) {
      await handleApply(insight.id);
    }
    toast({ title: "All Applied", description: "All recommended optimizations applied" });
  };

  return (
    <div className={cn("glass-panel overflow-hidden flex flex-col", compact ? "h-[400px]" : "h-full")}>
      {/* Header with gradient */}
      <div className={cn(
        "bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-purple-500/10 border-b border-border",
        compact ? "p-3" : "p-5"
      )}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={cn(
              "rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center animate-float shadow-lg",
              compact ? "w-8 h-8" : "w-12 h-12"
            )}>
              <Brain className={cn("text-white", compact ? "w-4 h-4" : "w-6 h-6")} />
            </div>
            <div>
              <h3 className={cn("font-semibold text-gradient-insights", compact ? "text-sm" : "text-xl")}>
                {compact ? "AI Insights" : "AI InsightsTower"}
              </h3>
              {!compact && <p className="text-sm text-muted-foreground">Meta-agent self-improvement system</p>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!compact && (
              <Badge variant="insights" className="animate-pulse-glow">
                <Activity className="w-3 h-3 mr-1" />
                Live
              </Badge>
            )}
            <Button variant="outline" size="sm" onClick={handleGenerate} disabled={generating} className={cn(compact && "h-7 text-xs px-2")}>
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
              {!compact && <span className="ml-1">{generating ? 'Analyzing...' : 'Generate'}</span>}
            </Button>
            {!compact && (
              <Button variant="ghost" size="icon" onClick={fetchInsights} disabled={loading}>
                <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
              </Button>
            )}
          </div>
        </div>

        {/* Quick stats - Hidden in compact mode */}
        {!compact && (
          <div className="grid grid-cols-4 gap-3 mt-4">
            <div className="text-center p-3 rounded-lg bg-background/50 border border-border/50">
              <p className="text-2xl font-mono font-bold text-foreground">{stats.auto_optimizations}</p>
              <p className="text-xs text-muted-foreground">Auto-optimizations</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-background/50 border border-border/50">
              <p className="text-2xl font-mono font-bold text-success">{stats.avg_improvement}</p>
              <p className="text-xs text-muted-foreground">Avg Improvement</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-background/50 border border-border/50">
              <p className="text-2xl font-mono font-bold text-warning">{stats.pending_actions}</p>
              <p className="text-xs text-muted-foreground">Pending Actions</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-background/50 border border-border/50">
              <p className="text-2xl font-mono font-bold text-primary">{stats.total}</p>
              <p className="text-xs text-muted-foreground">Total Insights</p>
            </div>
          </div>
        )}
      </div>

      {/* Insights list */}
      <div className={cn("flex-1 overflow-y-auto scrollbar-thin", compact ? "p-2 space-y-2" : "p-4 space-y-3")}>
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : insights.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Target className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="text-xs">No insights yet.</p>
          </div>
        ) : (
          insights.map((insight) => {
            const config = typeConfig[insight.type] || typeConfig.optimization;
            const Icon = config.icon;

            return (
              <div
                key={insight.id}
                className={cn(
                  "rounded-lg border transition-all hover:shadow-md",
                  config.border,
                  config.bg,
                  compact ? "p-3" : "p-4"
                )}
              >
                <div className="flex items-start gap-3">
                  <div className={cn("rounded-lg", config.bg, compact ? "p-1.5" : "p-2")}>
                    <Icon className={cn(config.color, compact ? "w-4 h-4" : "w-5 h-5")} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h4 className={cn("font-semibold text-foreground", compact ? "text-xs" : "text-sm")}>{insight.title}</h4>
                      {!compact && (
                        <div className="flex items-center gap-2">
                          <Badge variant="muted" className="shrink-0">{insight.impact}</Badge>
                          {insight.type === 'optimization' && (
                            <Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => handleApply(insight.id)}>
                              Apply
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                    <p className={cn("text-muted-foreground mb-2 line-clamp-2", compact ? "text-xs" : "text-sm")}>{insight.description}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-primary font-mono bg-primary/10 px-2 py-0.5 rounded">{insight.agent}</span>
                      {!compact && (
                        <span className="text-xs text-muted-foreground">
                          {typeof insight.timestamp === 'string' && insight.timestamp.includes('T')
                            ? new Date(insight.timestamp).toLocaleString()
                            : insight.timestamp}
                        </span>
                      )}
                      {compact && insight.type === 'optimization' && (
                        <Button size="sm" variant="ghost" className="h-5 px-2 text-[10px]" onClick={() => handleApply(insight.id)}>
                          Apply
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Action bar - Hidden or Simplified in compact */}
      {!compact && (
        <div className="p-4 border-t border-border bg-muted/30">
          <Button
            variant="insights"
            className="w-full"
            onClick={handleApplyAll}
            disabled={!insights.some(i => i.type === 'optimization')}
          >
            <Sparkles className="w-4 h-4 mr-2" />
            Apply All Recommended Optimizations
          </Button>
        </div>
      )}
    </div>
  );
}
