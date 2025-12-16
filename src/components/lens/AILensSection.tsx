import { apiFetch } from '@/lib/api';
import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, AlertTriangle, CheckCircle, Search, FileText, Zap } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface FailureCluster {
    name: string;
    count: number;
    description: string;
}

interface Report {
    id: string;
    timestamp: string;
    summary: string;
    key_insights: string[];
    recommendations: string[];
    correlated_metric: number;
    failure_clusters?: FailureCluster[];
    root_cause_analysis?: string[];
}

export function AILensSection() {
    const [analyzing, setAnalyzing] = useState(false);
    const [reports, setReports] = useState<Report[]>([]);
    const [selectedReport, setSelectedReport] = useState<Report | null>(null);
    const { toast } = useToast();

    const handleAnalyze = async () => {
        setAnalyzing(true);
        try {
            // Trigger analysis for a mock timeframe
            const data = await apiFetch('/lens/analyze', {
                method: 'POST',
                body: JSON.stringify({
                    time_range_start: "2023-01-01T00:00:00",
                    time_range_end: "2023-01-02T00:00:00"
                })
            });

            toast({
                title: "Analysis Complete",
                description: "New AI Lens report generated successfully.",
            });
            fetchReports(); // Refresh list
            setSelectedReport(data);
        } catch (error) {
            console.error("Analysis failed", error);
            toast({
                title: "Error",
                description: "Failed to generate analysis.",
                variant: "destructive"
            });
        } finally {
            setAnalyzing(false);
        }
    };

    const fetchReports = async () => {
        try {
            const data = await apiFetch('/lens/reports');
            setReports(data);
        } catch (e) {
            console.error("Failed to fetch reports", e);
        }
    };

    // Initial fetch
    useEffect(() => {
        fetchReports();
    }, []);

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">AI Lens Analysis</h2>
                    <p className="text-muted-foreground">Deep correlation analysis and failure clustering.</p>
                </div>
                <Button onClick={handleAnalyze} disabled={analyzing} className="gap-2">
                    {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                    {analyzing ? 'Analyzing...' : 'Run Deep Analysis'}
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Reports List */}
                <Card className="md:col-span-1 h-[600px] flex flex-col">
                    <CardHeader>
                        <CardTitle>History</CardTitle>
                        <CardDescription>Past analysis reports</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1 overflow-y-auto space-y-3">
                        {reports.map((report) => (
                            <div
                                key={report.id}
                                onClick={() => setSelectedReport(report)}
                                className={`p-4 rounded-lg border cursor-pointer transition-colors ${selectedReport?.id === report.id ? 'bg-accent border-primary' : 'hover:bg-accent/50'}`}
                            >
                                <div className="flex justify-between items-start mb-2">
                                    <Badge variant="outline">{new Date(report.timestamp).toLocaleDateString()}</Badge>
                                    <span className="text-xs text-muted-foreground">{new Date(report.timestamp).toLocaleTimeString()}</span>
                                </div>
                                <p className="text-sm font-medium line-clamp-2">{report.summary}</p>
                            </div>
                        ))}
                    </CardContent>
                </Card>

                {/* Report Detail */}
                <Card className="md:col-span-2 h-[600px] flex flex-col">
                    <CardHeader>
                        <CardTitle>Report Details</CardTitle>
                        <CardDescription>
                            {selectedReport ? `Analysis ID: ${selectedReport.id.slice(0, 8)}` : "Select a report to view details"}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1 overflow-y-auto">
                        {selectedReport ? (
                            <div className="space-y-6">

                                {/* Summary Section */}
                                <div className="p-4 rounded-lg bg-secondary/20 border">
                                    <h3 className="font-semibold mb-2 flex items-center gap-2">
                                        <FileText className="w-4 h-4 text-primary" /> Executive Summary
                                    </h3>
                                    <p className="text-sm text-muted-foreground">{selectedReport.summary}</p>
                                </div>

                                {/* Failure Clusters (Galileo Style) */}
                                {selectedReport.failure_clusters && selectedReport.failure_clusters.length > 0 && (
                                    <div>
                                        <h3 className="font-semibold mb-3 flex items-center gap-2">
                                            <AlertTriangle className="w-4 h-4 text-destructive" /> Failure Clusters
                                        </h3>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            {selectedReport.failure_clusters.map((cluster, idx) => (
                                                <div key={idx} className="p-3 rounded-md border border-destructive/20 bg-destructive/5">
                                                    <div className="flex justify-between items-center mb-1">
                                                        <span className="font-medium text-destructive">{cluster.name}</span>
                                                        <Badge variant="destructive">{cluster.count}</Badge>
                                                    </div>
                                                    <p className="text-xs text-muted-foreground">{cluster.description}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Root Cause Analysis */}
                                {selectedReport.root_cause_analysis && selectedReport.root_cause_analysis.length > 0 && (
                                    <div>
                                        <h3 className="font-semibold mb-3 flex items-center gap-2">
                                            <Search className="w-4 h-4 text-blue-500" /> Root Cause Analysis
                                        </h3>
                                        <ul className="space-y-2">
                                            {selectedReport.root_cause_analysis.map((cause, idx) => (
                                                <li key={idx} className="text-sm flex gap-2">
                                                    <span className="text-blue-500">•</span> {cause}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {/* Recommendations */}
                                <div>
                                    <h3 className="font-semibold mb-3 flex items-center gap-2">
                                        <CheckCircle className="w-4 h-4 text-green-500" /> Recommendations
                                    </h3>
                                    <ul className="space-y-2">
                                        {selectedReport.recommendations.map((rec, idx) => (
                                            <li key={idx} className="text-sm flex gap-2">
                                                <span className="text-green-500">•</span> {rec}
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                            </div>
                        ) : (
                            <div className="h-full flex items-center justify-center text-muted-foreground">
                                No report selected
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
