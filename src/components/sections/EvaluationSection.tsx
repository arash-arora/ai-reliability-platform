import { BarChart3, Layers, Bot, Wrench, GitBranch, Target, TrendingUp, Clock } from 'lucide-react';
import EvaluationRadarChart from '../evaluations/EvaluationRadarChart';
import EvaluationTimelineChart from '../evaluations/EvaluationTimelineChart';
import EvaluationLayerCard from '../evaluations/EvaluationLayerCard';
import EvaluationRunsTable from '../evaluations/EvaluationRunsTable';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { useState, useEffect } from 'react';
import { apiFetch } from '@/lib/api';

export function EvaluationSection() {
  const [layerData, setLayers] = useState<any[]>([]);
  const [radarData, setRadar] = useState<any[]>([]);
  const [timelineData, setTimeline] = useState<any[]>([]);
  const [agentMetrics, setAgents] = useState<any[]>([]);
  const [workflowMetrics, setWorkflows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Helper for safe fetching
  const safeFetch = async (endpoint: string, setter: (data: any) => void) => {
    try {
      const data = await apiFetch(endpoint);
      setter(data);
    } catch (e) {
      console.warn(`Failed to fetch ${endpoint}`, e);
      setter([]); // Fallback
    }
  };

  useEffect(() => {
    const loadData = async (isInitial = false) => {
      if (isInitial) setLoading(true);
      await Promise.all([
        safeFetch('/evaluations/layers', setLayers),
        safeFetch('/evaluations/radar', setRadar),
        safeFetch('/evaluations/timeline', setTimeline),
        safeFetch('/evaluations/agents', setAgents),
        safeFetch('/evaluations/workflows', setWorkflows)
      ]);
      if (isInitial) setLoading(false);
    };
    
    loadData(true);
    const interval = setInterval(() => loadData(false), 5000);
    return () => clearInterval(interval);
  }, []);

  // Use loading state if needed for initial render or strict null checks
  const layersLoading = loading;

  return (
    <div className="space-y-6">
      {/* Layer Cards - Dynamically generated from API */}
      <h3 className="text-lg font-semibold -mb-2">Evaluation Layers</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {layersLoading ? (
          <div className="glass-panel p-8 text-center text-muted-foreground">
            <Layers className="w-12 h-12 mx-auto mb-3 opacity-50 animate-pulse" />
            <p>Loading evaluation metrics...</p>
          </div>
        ) : layerData.length === 0 ? (
          <div className="glass-panel p-8 text-center text-muted-foreground">
            <Layers className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="font-medium mb-2">No evaluation data available</p>
            <p className="text-sm">Run evaluations from the demo app or trigger an evaluation to see metrics here.</p>
            <p className="text-xs mt-2">Tip: Make sure SEED_DATA=true in your environment to populate sample data.</p>
          </div>
        ) : (
          layerData.map((layer: any, index: number) => {
            const icons = [Layers, Bot, Wrench, GitBranch, Target];
            const colors = ['border-l-chart-1', 'border-l-chart-2', 'border-l-chart-3', 'border-l-chart-4', 'border-l-chart-5'];
            const Icon = icons[index % icons.length];
            return (
              <EvaluationLayerCard
                key={layer.layer}
                icon={<Icon className={`w - 5 h - 5 text - chart - ${(index % 5) + 1} `} />}
                title={layer.layer}
                description={`Current: ${layer.current}%, Previous: ${layer.previous}% `}
                metrics={layer.metrics || [{ label: 'Score', value: `${layer.current}% ` }]}
                color={colors[index % colors.length]}
              />
            );
          })
        )}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-2 gap-6">
        {/* Radar Chart */}
        <EvaluationRadarChart data={radarData} />

        {/* Timeline Chart */}
        <EvaluationTimelineChart data={timelineData} />
      </div>

      {/* Comparison Table */}
      <div className="glass-panel">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h3 className="text-lg font-semibold text-foreground">Layer Performance Comparison</h3>
          <Button variant="outline" size="sm">Export Report</Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left p-4 text-sm font-medium text-muted-foreground">Layer</th>
                <th className="text-center p-4 text-sm font-medium text-muted-foreground">Current</th>
                <th className="text-center p-4 text-sm font-medium text-muted-foreground">Previous</th>
                <th className="text-center p-4 text-sm font-medium text-muted-foreground">Baseline</th>
                <th className="text-center p-4 text-sm font-medium text-muted-foreground">Trend</th>
              </tr>
            </thead>
            <tbody>
              {layerData.map((row: any) => (
                <tr key={row.layer} className="border-b border-border hover:bg-muted/20">
                  <td className="p-4 font-medium text-foreground">{row.layer}</td>
                  <td className="p-4 text-center">
                    <span className="font-mono text-success">{row.current}%</span>
                  </td>
                  <td className="p-4 text-center">
                    <span className="font-mono text-muted-foreground">{row.previous}%</span>
                  </td>
                  <td className="p-4 text-center">
                    <span className="font-mono text-muted-foreground">{row.baseline}%</span>
                  </td>
                  <td className="p-4 text-center">
                    <Badge variant="secondary" className="gap-1">
                      <TrendingUp className="w-3 h-3" />
                      +{row.current - row.previous}%
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Agent Performance */}
        <div className="glass-panel p-0 overflow-hidden">
          <div className="p-4 border-b border-border">
            <h3 className="font-semibold flex items-center gap-2"><Bot className="w-4 h-4" /> Agent Performance</h3>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-muted/30">
              <tr>
                <th className="p-3 text-left">Agent</th>
                <th className="p-3 text-right">Runs</th>
                <th className="p-3 text-right">Accuracy</th>
                <th className="p-3 text-right">Latency</th>
              </tr>
            </thead>
            <tbody>
              {agentMetrics.length === 0 ? (
                <tr><td colSpan={4} className="p-4 text-center text-muted-foreground">No data</td></tr>
              ) : (
                agentMetrics.map((a: any) => (
                  <tr key={a.name} className="border-b border-border last:border-0 hover:bg-muted/10">
                    <td className="p-3 font-medium">{a.name}</td>
                    <td className="p-3 text-right">{a.runs}</td>
                    <td className={`p - 3 text - right ${a.accuracy >= 80 ? 'text-success' : 'text-warning'} `}>{a.accuracy}%</td>
                    <td className="p-3 text-right">{a.avg_latency}ms</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Workflow Performance */}
        <div className="glass-panel p-0 overflow-hidden">
          <div className="p-4 border-b border-border">
            <h3 className="font-semibold flex items-center gap-2"><Target className="w-4 h-4" /> Workflow Metrics</h3>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-muted/30">
              <tr>
                <th className="p-3 text-left">Workflow/Dataset</th>
                <th className="p-3 text-right">Runs</th>
                <th className="p-3 text-right">Success Rate</th>
                <th className="p-3 text-right">Duration</th>
              </tr>
            </thead>
            <tbody>
              {workflowMetrics.length === 0 ? (
                <tr><td colSpan={4} className="p-4 text-center text-muted-foreground">No data</td></tr>
              ) : (
                workflowMetrics.map((w: any) => (
                  <tr key={w.name} className="border-b border-border last:border-0 hover:bg-muted/10">
                    <td className="p-3 font-medium">{w.name}</td>
                    <td className="p-3 text-right">{w.runs}</td>
                    <td className={`p - 3 text - right ${w.success_rate >= 90 ? 'text-success' : 'text-foreground'} `}>{w.success_rate}%</td>
                    <td className="p-3 text-right">{w.avg_duration}ms</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detailed Runs Table */}
      <EvaluationRunsTable />
    </div>
  );
}
