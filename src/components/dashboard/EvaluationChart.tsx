import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { useQuery } from '@tanstack/react-query';
import { Layers, TrendingUp } from 'lucide-react';
import { apiFetch } from '@/lib/api';

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}

const CustomTooltip = ({ active, payload, label }: CustomTooltipProps) => {
  if (active && payload && payload.length) {
    return (
      <div className="glass-panel p-3 border border-border">
        <p className="text-sm font-medium text-foreground mb-2">{label}</p>
        {payload.map((entry, index) => (
          <div key={index} className="flex items-center gap-2 text-xs">
            <div
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-muted-foreground capitalize">{entry.name}:</span>
            <span className="font-mono text-foreground">{entry.value}%</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export function EvaluationChart() {
  const { data: timelineData = [], isLoading } = useQuery({
    queryKey: ['dashboard-eval-timeline'],
    queryFn: async () => {
      return await apiFetch('/evaluations/timeline');
    }
  });

  return (
    <div className="glass-panel p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Performance by Layer</h3>
          <p className="text-sm text-muted-foreground">Real-time evaluation metrics</p>
        </div>
        <div className="flex gap-4">
          {[
            { label: 'Model', color: 'bg-chart-1' },
            { label: 'Agent', color: 'bg-chart-2' },
            { label: 'E2E', color: 'bg-chart-3' },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-1.5">
              <div className={`w-2 h-2 rounded-full ${item.color}`} />
              <span className="text-xs text-muted-foreground">{item.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="h-48">
        {isLoading ? (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            <TrendingUp className="w-6 h-6 animate-pulse" />
          </div>
        ) : timelineData.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <TrendingUp className="w-12 h-12 mb-3 opacity-50" />
            <p className="text-sm">No evaluation timeline data available</p>
            <p className="text-xs mt-1">Run evaluations to see performance trends</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={timelineData}>
              <defs>
                <linearGradient id="colorModel" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorAgent" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis
                dataKey="time"
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
                tickLine={false}
              />
              <YAxis
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
                tickLine={false}
                domain={[0, 100]}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="model"
                stroke="hsl(var(--chart-1))"
                fill="url(#colorModel)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="agent"
                stroke="hsl(var(--chart-2))"
                fill="url(#colorAgent)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="e2e"
                stroke="hsl(var(--chart-3))"
                fill="transparent"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

export function LayerMetricsChart() {
  const { data: layerData = [], isLoading } = useQuery({
    queryKey: ['dashboard-eval-layers'],
    queryFn: async () => {
      return await apiFetch('/evaluations/layers');
    }
  });

  // Transform layer data for the chart
  const chartData = layerData.map((layer: any) => ({
    layer: layer.layer.replace(' Layer', ''),
    score: layer.current,
    baseline: layer.baseline
  }));

  return (
    <div className="glass-panel p-4">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-foreground">Layer Comparison</h3>
        <p className="text-sm text-muted-foreground">Current vs Baseline Performance</p>
      </div>

      <div className="h-40">
        {isLoading ? (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            <Layers className="w-6 h-6 animate-pulse" />
          </div>
        ) : chartData.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <Layers className="w-12 h-12 mb-3 opacity-50" />
            <p className="text-sm">No layer metrics available</p>
            <p className="text-xs mt-1">Run evaluations to see layer comparison</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
              <XAxis
                type="number"
                domain={[0, 100]}
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
              />
              <YAxis
                type="category"
                dataKey="layer"
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
                width={80}
              />
              <Tooltip
                contentStyle={{
                  background: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px'
                }}
              />
              <Bar dataKey="baseline" fill="hsl(var(--muted))" radius={[0, 4, 4, 0]} />
              <Bar dataKey="score" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
