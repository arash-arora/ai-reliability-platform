
import React from 'react';
import { ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from 'recharts';

interface RadarData {
    metric: string;
    value: number;
}

interface EvaluationRadarChartProps {
    data: RadarData[];
}

const EvaluationRadarChart: React.FC<EvaluationRadarChartProps> = ({ data }) => {
    return (
        <div className="glass-panel p-5">
            <h3 className="text-lg font-semibold text-foreground mb-4">Quality Dimensions</h3>
            <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={data}>
                        <PolarGrid stroke="hsl(var(--border))" />
                        <PolarAngleAxis
                            dataKey="metric"
                            tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                        />
                        <PolarRadiusAxis
                            angle={30}
                            domain={[0, 100]}
                            tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }}
                        />
                        <Radar
                            name="Current"
                            dataKey="value"
                            stroke="hsl(var(--primary))"
                            fill="hsl(var(--primary))"
                            fillOpacity={0.3}
                            strokeWidth={2}
                        />
                    </RadarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

export default EvaluationRadarChart;
