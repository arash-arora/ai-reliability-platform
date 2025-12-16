import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useFeatureFlags } from "@/context/FeatureFlagContext";
import { AlertCircle } from "lucide-react";

export function PageManagementSection() {
    const { enabledPages, readOnlyConfig, togglePage, toggleReadOnlyAccess } = useFeatureFlags();

    const pages = [
        { id: 'observability', label: 'Observability', description: 'Traces, logs, and service health monitoring' },
        { id: 'insights-tower', label: 'AI InsightsTower', description: 'Meta-agent self-improvement system' },
        { id: 'ai-lens', label: 'AI Lens', description: 'Deep trace analysis and failure clustering' },
        { id: 'memory', label: 'Agent Memory', description: 'Manage semantic memory and knowledge' },
        { id: 'evaluation', label: 'Evaluation Metrics', description: 'Multi-layer performance analysis' },
        { id: 'prompts', label: 'Prompt Studio', description: 'Manage and test agent prompts' },
        { id: 'governance', label: 'Agent Governance', description: 'Policies, guardrails, and audit' },
        { id: 'integrations', label: 'MCP Integrations', description: 'IT Service Management connections' },
        { id: 'connect-data', label: 'Connect Data', description: 'Data onboarding wizard' },
        { id: 'builder', label: 'Agent Builder', description: 'Visual agent workflow editor' },
    ];

    return (
        <div className="space-y-6">
            <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-lg flex gap-3 items-start">
                <AlertCircle className="w-5 h-5 text-blue-400 mt-0.5" />
                <div>
                    <h4 className="font-medium text-blue-100">Page Visibility Control</h4>
                    <p className="text-sm text-blue-200/70">
                        Enable or disable specific pages in the sidebar to customize the workspace experience.
                        Dashboard and Model Management settings cannot be disabled.
                    </p>
                </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {pages.map((page) => (
                    <Card key={page.id} className="bg-card/50 backdrop-blur-sm border-border">
                        <CardHeader className="p-4 pb-2">
                            <div className="flex items-center justify-between">
                                <CardTitle className="text-base font-medium">{page.label}</CardTitle>
                                <div className="flex items-center gap-4">
                                    <div className="flex flex-col items-end">
                                        <Label className="text-[10px] text-muted-foreground mb-1">Global</Label>
                                        <Switch
                                            checked={enabledPages[page.id as keyof typeof enabledPages]}
                                            onCheckedChange={() => togglePage(page.id as any)}
                                        />
                                    </div>
                                    <div className="flex flex-col items-end border-l border-border pl-4">
                                        <Label className="text-[10px] text-muted-foreground mb-1">Read-Only</Label>
                                        <Switch
                                            checked={readOnlyConfig[page.id as keyof typeof readOnlyConfig]}
                                            onCheckedChange={() => toggleReadOnlyAccess(page.id as any)}
                                            disabled={!enabledPages[page.id as keyof typeof enabledPages]}
                                        />
                                    </div>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="p-4 pt-2">
                            <CardDescription className="text-xs">
                                {page.description}
                            </CardDescription>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
}
