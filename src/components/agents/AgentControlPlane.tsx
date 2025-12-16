import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Settings, Shield, Brain, Activity, FileCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { OnboardingWizard } from './OnboardingWizard';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { apiFetch } from '@/lib/api';

interface AgentConfig {
    eval_enabled: boolean;
    memory_enabled: boolean;
    governance_enabled: boolean;
    prompt_versioning: boolean;
}

interface Agent {
    id: string;
    name: string;
    endpoint: string;
    config: AgentConfig;
    created_at: string;
}

export function AgentControlPlane() {
    const [isWizardOpen, setIsWizardOpen] = useState(false);

    const { data: agents = [], isLoading, refetch } = useQuery<Agent[]>({
        queryKey: ['agents'],
        queryFn: async () => {
            return apiFetch('/agents/');
        }
    });

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Agent Control Plane</h2>
                    <p className="text-muted-foreground">Manage, configure, and platformize your AI agents.</p>
                </div>
                <Button onClick={() => setIsWizardOpen(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Onboard New Agent
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {agents.map((agent) => (
                    <Card key={agent.id} className="glass-panel">
                        <CardHeader className="pb-3">
                            <div className="flex justify-between items-start">
                                <div>
                                    <CardTitle className="text-lg flex items-center gap-2">
                                        {agent.name}
                                    </CardTitle>
                                    <CardDescription className="font-mono text-xs mt-1 truncate max-w-[200px]" title={agent.endpoint}>
                                        {agent.endpoint}
                                    </CardDescription>
                                </div>
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                    <Settings className="w-4 h-4" />
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="flex flex-wrap gap-2">
                                <FeatureBadge icon={Brain} label="Memory" enabled={agent.config.memory_enabled} />
                                <FeatureBadge icon={Shield} label="Governance" enabled={agent.config.governance_enabled} />
                                <FeatureBadge icon={Activity} label="Eval" enabled={agent.config.eval_enabled} />
                                <FeatureBadge icon={FileCode} label="Prompts" enabled={agent.config.prompt_versioning} />
                            </div>
                        </CardContent>
                    </Card>
                ))}

                {agents.length === 0 && !isLoading && (
                    <div className="col-span-full py-12 text-center text-muted-foreground border-2 border-dashed border-muted rounded-lg">
                        <p>No agents onboarded yet.</p>
                        <Button variant="link" onClick={() => setIsWizardOpen(true)}>Onboard your first agent</Button>
                    </div>
                )}
            </div>

            <Dialog open={isWizardOpen} onOpenChange={setIsWizardOpen}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <OnboardingWizard onClose={() => { setIsWizardOpen(false); refetch(); }} />
                </DialogContent>
            </Dialog>
        </div>
    );
}

function FeatureBadge({ icon: Icon, label, enabled }: { icon: any, label: string, enabled: boolean }) {
    return (
        <Badge variant={enabled ? "default" : "outline"} className={`flex items - center gap - 1 ${!enabled && "opacity-50 grayscale"} `}>
            <Icon className="w-3 h-3" />
            {label}
        </Badge>
    );
}
