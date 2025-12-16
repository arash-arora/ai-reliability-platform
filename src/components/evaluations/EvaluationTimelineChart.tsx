
import React from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

interface TimelineData {
    time: string;
    e2e: number;
    model: number;
    agent: number;
}

interface EvaluationTimelineChartProps {
    data: TimelineData[];
}

const EvaluationTimelineChart: React.FC<EvaluationTimelineChartProps> = ({ data }) => {
    return (
        <div className="glass-panel p-5">
            <h3 className="text-lg font-semibold text-foreground mb-4">Performance Timeline</h3>
            <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data}>
                        <defs>
                            <linearGradient id="colorE2E" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="time" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                        <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} domain={[60, 100]} />
                        <Tooltip
                            contentStyle={{
                                background: 'hsl(var(--card))',
                                border: '1px solid hsl(var(--border))',
                                borderRadius: '8px'
                            }}
                        />
                        <Area type="monotone" dataKey="e2e" stroke="hsl(var(--primary))" fill="url(#colorE2E)" strokeWidth={2} />
                        <Area type="monotone" dataKey="model" stroke="hsl(var(--chart-1))" fill="transparent" strokeWidth={1.5} />
                        <Area type="monotone" dataKey="agent" stroke="hsl(var(--chart-2))" fill="transparent" strokeWidth={1.5} />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

export default EvaluationTimelineChart;
