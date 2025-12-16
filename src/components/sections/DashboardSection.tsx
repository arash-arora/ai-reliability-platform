import { useState, useEffect } from 'react';
import { Activity, Bot, Brain, Zap, Clock, Target, AlertTriangle } from 'lucide-react';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { AgentStatusCard } from '@/components/dashboard/AgentStatusCard';
import { EvaluationChart, LayerMetricsChart } from '@/components/dashboard/EvaluationChart';
import { InsightsTower } from '@/components/dashboard/InsightsTower';
import { apiFetch } from '@/lib/api';

import { useQuery } from '@tanstack/react-query';

interface Agent {
  name: string;
  type: string;
  status: 'healthy' | 'warning' | 'critical' | 'idle';
  accuracy: number;
  responseTime: string;
  lastActive: string;
  tasksCompleted: number;
}

interface DashboardMetrics {
  total_calls: number;
  error_rate: number;
  latency_by_server: Record<string, number>;
  active_agents: number;
  avg_accuracy: number;
}

export function DashboardSection() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await apiFetch('/dashboard/agents');
        setAgents(data);
      } catch (e) {
        console.error("Failed to load agents", e);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    const loadMetrics = async () => {
      try {
        const data = await apiFetch('/dashboard/metrics/mcp');
        setMetrics(data);
      } catch (e) {
        console.error("Failed to load metrics", e);
      }
    };
    loadMetrics();
  }, []);

  return (
    <div className="space-y-4">
      {/* Top Metrics */}
      <div className="data-grid">
        <MetricCard
          title="Active Agents"
          value={metrics?.active_agents?.toString() || "0"}
          subtitle="Running workflows"
          icon={<Bot className="w-5 h-5 text-primary" />}
          variant="primary"
        />
        <MetricCard
          title="Avg Accuracy"
          value={`${metrics?.avg_accuracy?.toString() || "0"}% `}
          subtitle="Across all agents"
          icon={<Target className="w-5 h-5 text-success" />}
          variant="success"
        />
        <MetricCard
          title="Integration Calls"
          value={metrics?.total_calls?.toString() || "0"}
          subtitle="Total MCP Ops"
          icon={<Zap className="w-5 h-5 text-primary" />}
        />
        <MetricCard
          title="Error Rate"
          value={`${((metrics?.error_rate || 0) * 100).toFixed(1)}% `}
          subtitle="Requires attention"
          icon={<AlertTriangle className="w-5 h-5 text-warning" />}
          variant={(metrics?.error_rate || 0) > 0.1 ? "warning" : "success"}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2">
          <EvaluationChart />
        </div>
        <div>
          <LayerMetricsChart />
        </div>
      </div>

      {/* Agents and Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Agent Cards */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">Active Agents</h2>
            <span className="text-sm text-muted-foreground">{agents.length} agents registered</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {agents.map((agent) => (
              <AgentStatusCard key={agent.name} {...agent} />
            ))}
          </div>
        </div>

        {/* Insights Tower */}
        <div className="h-full">
          <InsightsTower compact={true} />
        </div>
      </div>
    </div>
  );
}
