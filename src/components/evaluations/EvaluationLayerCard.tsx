

import React from 'react';
import { cn } from '@/lib/utils';

interface LayerCardProps {
    icon: React.ReactNode;
    title: string;
    description: string;
    metrics: { label: string; value: string | number; trend?: 'up' | 'down' | 'neutral' }[];
    color: string;
}

const EvaluationLayerCard: React.FC<LayerCardProps> = ({ icon, title, description, metrics, color }) => {
    return (
        <div className={cn("glass-panel p-5 card-hover border-l-4", color)}>
            <div className="flex items-start gap-3 mb-4">
                <div className="p-2 rounded-lg bg-muted/50">{icon}</div>
                <div>
                    <h3 className="font-semibold text-foreground">{title}</h3>
                    <p className="text-sm text-muted-foreground">{description}</p>
                </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
                {metrics.map((metric, i) => (
                    <div key={i}>
                        <p className="text-xl font-mono font-semibold text-foreground">{metric.value}</p>
                        <p className="text-xs text-muted-foreground">{metric.label}</p>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default EvaluationLayerCard;
