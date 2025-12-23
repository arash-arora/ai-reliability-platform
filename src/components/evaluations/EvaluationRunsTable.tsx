import React, { useEffect, useState } from 'react';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface EvaluationRun {
    id: string;
    run_id: string;
    agent: string;
    dataset: string;
    metrics: Record<string, number>;
    timestamp: string;
}

const EvaluationRunsTable: React.FC = () => {
    const navigate = useNavigate();
    const [runs, setRuns] = useState<EvaluationRun[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchRuns = async () => {
        setLoading(true);
        try {
            const data = await apiFetch('/evaluations/runs');
            setRuns(data);
        } catch (error) {
            console.error('Failed to fetch runs:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRuns();
        const interval = setInterval(fetchRuns, 5000);
        return () => clearInterval(interval);
    }, []);

    const formatDate = (isoString: string) => {
        if (!isoString) return '-';
        return new Date(isoString).toLocaleString();
    };

    // Helper to format key metrics for display
    const formatMetrics = (metrics: Record<string, number>) => {
        if (!metrics) return '-';

        const MAPPINGS: Record<string, string> = {
            'hallucination': 'Hallucination Rate',
            'toxicity': 'Toxicity Score',
            'accuracy': 'Task Success',
            'adherence': 'Adherence',
            'tool_selection': 'Selection Accuracy',
            'latency': 'Latency',
        };

        return (
            <div className="flex gap-2 flex-wrap">
                {Object.entries(metrics).map(([key, value]) => {
                    const label = MAPPINGS[key] || key;
                    let displayValue = value.toString();

                    if (typeof value === 'number') {
                        if (['hallucination', 'toxicity', 'accuracy', 'adherence', 'tool_selection'].includes(key)) {
                            displayValue = `${(value * 100).toFixed(1)}%`;
                        } else if (key.includes('latency')) {
                            displayValue = `${value.toFixed(0)}ms`;
                        } else {
                            displayValue = value.toFixed(2);
                        }
                    }

                    return (
                        <Badge key={key} variant="outline" className="text-xs">
                            {label}: {displayValue}
                        </Badge>
                    );
                })}
            </div>
        );
    };

    return (
        <Card className="w-full mt-8">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xl font-bold">Detailed Run History</CardTitle>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={fetchRuns}
                    className="h-8 w-8 p-0"
                >
                    <RefreshCw className={`h - 4 w - 4 ${loading ? 'animate-spin' : ''} `} />
                </Button>
            </CardHeader>
            <CardContent>
                <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Timestamp</TableHead>
                                <TableHead>Agent</TableHead>
                                <TableHead>Dataset</TableHead>
                                <TableHead className="w-[400px]">Metrics</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading && runs.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-8">
                                        Loading execution history...
                                    </TableCell>
                                </TableRow>
                            ) : runs.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                                        No evaluation runs found. Trigger a new run above.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                runs.map((run) => (
                                    <TableRow key={run.id}>
                                        <TableCell className="font-medium text-xs text-muted-foreground whitespace-nowrap">
                                            {formatDate(run.timestamp)}
                                        </TableCell>
                                        <TableCell>{run.agent}</TableCell>
                                        <TableCell>{run.dataset}</TableCell>
                                        <TableCell>{formatMetrics(run.metrics)}</TableCell>
                                        <TableCell className="text-right">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => navigate(`/observability?trace_id=${run.run_id}`)}
                                                className="gap-1 h-8 text-xs bg-primary/10 hover:bg-primary/20 text-primary mr-2"
                                            >
                                                Trace <ExternalLink className="w-3 h-3" />
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={async () => {
                                                    try {
                                                        const btn = document.getElementById(`rerun-${run.id}`);
                                                        if (btn) {
                                                            btn.innerHTML = '<span class="animate-spin">↻</span>';
                                                            btn.setAttribute('disabled', 'true');
                                                        }
                                                        await apiFetch(`/evaluations/trace/${run.run_id}`, { method: 'POST' });
                                                        // Refresh list after a short delay to allow DB insert
                                                        setTimeout(fetchRuns, 1000);
                                                    } catch (e) {
                                                        console.error(e);
                                                        alert("Re-run failed");
                                                    } finally {
                                                        const btn = document.getElementById(`rerun-${run.id}`);
                                                        if (btn) {
                                                            btn.innerText = 'Re-run';
                                                            btn.removeAttribute('disabled');
                                                        }
                                                    }
                                                }}
                                                id={`rerun-${run.id}`}
                                                className="h-8 text-xs"
                                            >
                                                Re-run
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    );
};

export default EvaluationRunsTable;
