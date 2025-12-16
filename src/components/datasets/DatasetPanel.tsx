import { apiFetch } from '@/lib/api';
import { useState, useEffect } from 'react';
import { Database, Plus, RefreshCw, Loader2, FileJson, Trash2, Download, Sparkles, ChevronDown, ChevronUp, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useToast } from '@/components/ui/use-toast';

interface Dataset {
    id: string;
    name: string;
    description: string;
    row_count: number;
    content: Array<{ question: string; ground_truth: string }>;
    created_at: string;
}

export function DatasetPanel() {
    const [datasets, setDatasets] = useState<Dataset[]>([]);
    const [loading, setLoading] = useState(false);
    const [generating, setGenerating] = useState(false);
    const [showGenerateModal, setShowGenerateModal] = useState(false);
    const [expandedDataset, setExpandedDataset] = useState<string | null>(null);

    // Generation form
    const [genTopic, setGenTopic] = useState('');
    const [genRows, setGenRows] = useState(10);

    const { toast } = useToast();

    useEffect(() => {
        fetchDatasets();
    }, []);

    const fetchDatasets = async () => {
        setLoading(true);
        try {
            const data = await apiFetch('/datasets/');
            setDatasets(data);
        } catch (e) {
            console.error('Failed to fetch datasets:', e);
        } finally {
            setLoading(false);
        }
    };

    const handleGenerate = async () => {
        if (!genTopic) {
            toast({ title: 'Error', description: 'Please enter a topic', variant: 'destructive' });
            return;
        }

        setGenerating(true);
        try {
            const data = await apiFetch('/datasets/generate', {
                method: 'POST',
                body: JSON.stringify({ topic: genTopic, num_rows: genRows })
            });

            toast({ title: 'Dataset Generated', description: `Created ${data.row_count} Q&A pairs` });
            setShowGenerateModal(false);
            setGenTopic('');
            fetchDatasets();
        } catch (error) {
            toast({ title: 'Error', description: 'Failed to generate dataset', variant: 'destructive' });
        } finally {
            setGenerating(false);
        }
    };

    const handleDelete = async (id: string) => {
        try {
            await fetch(`http://localhost:8000/datasets/${id}`, { method: 'DELETE' });
            setDatasets(prev => prev.filter(d => d.id !== id));
            toast({ title: 'Dataset Deleted' });
        } catch (error) {
            toast({ title: 'Error', description: 'Failed to delete dataset', variant: 'destructive' });
        }
    };

    const handleDownload = (dataset: Dataset) => {
        const blob = new Blob([JSON.stringify(dataset.content, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${dataset.name.replace(/\s+/g, '_')}.json`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Dataset Management</h2>
                    <p className="text-muted-foreground">Generate and manage evaluation datasets</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={fetchDatasets} disabled={loading}>
                        <RefreshCw className={cn("w-4 h-4 mr-2", loading && "animate-spin")} />
                        Refresh
                    </Button>
                    <Button onClick={() => setShowGenerateModal(true)}>
                        <Sparkles className="w-4 h-4 mr-2" />
                        Generate Dataset
                    </Button>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4">
                <Card>
                    <CardContent className="pt-4">
                        <div className="text-2xl font-bold">{datasets.length}</div>
                        <p className="text-sm text-muted-foreground">Total Datasets</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="pt-4">
                        <div className="text-2xl font-bold text-primary">
                            {datasets.reduce((sum, d) => sum + d.row_count, 0)}
                        </div>
                        <p className="text-sm text-muted-foreground">Total Q&A Pairs</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="pt-4">
                        <div className="text-2xl font-bold text-success">
                            {datasets.filter(d => d.name.includes('Generated')).length}
                        </div>
                        <p className="text-sm text-muted-foreground">AI Generated</p>
                    </CardContent>
                </Card>
            </div>

            {/* Dataset List */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Database className="w-5 h-5" />
                        Datasets
                    </CardTitle>
                    <CardDescription>Click a dataset to view its contents</CardDescription>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="flex items-center justify-center py-8">
                            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                        </div>
                    ) : datasets.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                            <Database className="w-12 h-12 mx-auto mb-3 opacity-50" />
                            <p>No datasets yet. Generate one to get started!</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {datasets.map((dataset) => (
                                <div key={dataset.id} className="border rounded-lg overflow-hidden">
                                    <div
                                        className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/30 transition-colors"
                                        onClick={() => setExpandedDataset(expandedDataset === dataset.id ? null : dataset.id)}
                                    >
                                        <div className="flex items-center gap-3">
                                            <FileJson className="w-5 h-5 text-primary" />
                                            <div>
                                                <p className="font-medium">{dataset.name}</p>
                                                <p className="text-sm text-muted-foreground">{dataset.description}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <Badge variant="outline">{dataset.row_count} rows</Badge>
                                            <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); handleDownload(dataset); }}>
                                                <Download className="w-4 h-4" />
                                            </Button>
                                            <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); handleDelete(dataset.id); }}>
                                                <Trash2 className="w-4 h-4 text-destructive" />
                                            </Button>
                                            {expandedDataset === dataset.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                        </div>
                                    </div>

                                    {expandedDataset === dataset.id && (
                                        <div className="border-t bg-muted/20 p-4">
                                            <div className="max-h-64 overflow-y-auto space-y-2">
                                                {dataset.content?.slice(0, 10).map((item, idx) => (
                                                    <div key={idx} className="p-3 rounded-md bg-background border">
                                                        <p className="text-sm font-medium mb-1">Q: {item.question}</p>
                                                        <p className="text-sm text-muted-foreground">A: {item.ground_truth}</p>
                                                    </div>
                                                ))}
                                                {dataset.content?.length > 10 && (
                                                    <p className="text-sm text-muted-foreground text-center">
                                                        ... and {dataset.content.length - 10} more rows
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Generate Modal */}
            {showGenerateModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <Card className="w-full max-w-md">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Sparkles className="w-5 h-5" />
                                Generate Dataset
                            </CardTitle>
                            <CardDescription>Use AI to generate Q&A pairs for evaluation</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <label className="text-sm font-medium mb-1 block">Topic</label>
                                <Input
                                    placeholder="e.g., Kubernetes troubleshooting, Python basics..."
                                    value={genTopic}
                                    onChange={(e) => setGenTopic(e.target.value)}
                                />
                            </div>

                            <div>
                                <label className="text-sm font-medium mb-1 block">Number of Q&A Pairs</label>
                                <Input
                                    type="number"
                                    min={1}
                                    max={50}
                                    value={genRows}
                                    onChange={(e) => setGenRows(parseInt(e.target.value) || 10)}
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-4">
                                <Button variant="outline" onClick={() => setShowGenerateModal(false)}>Cancel</Button>
                                <Button onClick={handleGenerate} disabled={generating}>
                                    {generating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Sparkles className="w-4 h-4 mr-2" />}
                                    {generating ? 'Generating...' : 'Generate'}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
    );
}
