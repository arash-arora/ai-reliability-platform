import { useState } from 'react';
import { apiFetch } from '@/lib/api';
import { Check, ChevronRight, Upload, Play, Code, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
// import { Editor } from '@monaco-editor/react'; // Assuming we might want a real editor later, using textarea for now or simple pre

export function OnboardingWizard({ onClose }: { onClose: () => void }) {
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState({
        name: '',
        endpoint: 'http://localhost:8080/api/v1/agent',
        config: {
            eval_enabled: true,
            memory_enabled: false,
            governance_enabled: true,
            prompt_versioning: false
        }
    });

    const [codeFile, setCodeFile] = useState<File | null>(null);
    const [transformedCode, setTransformedCode] = useState<string | null>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    const handleNext = () => setStep(step + 1);
    const handleBack = () => setStep(step - 1);

    const handleSubmit = async () => {
        try {
            await apiFetch('/agents/onboard', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            onClose();
        } catch (e) {
            console.error(e);
            alert('Failed to onboard agent');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between border-b pb-4">
                <div>
                    <h3 className="text-xl font-semibold">Onboard New Agent</h3>
                    <p className="text-sm text-muted-foreground">Step {step} of 3</p>
                </div>
                <StepsIndicator currentStep={step} totalSteps={3} />
            </div>

            <div className="py-4">
                {step === 1 && (
                    <div className="space-y-4 max-w-md mx-auto">
                        <div className="space-y-2">
                            <Label>Agent Name</Label>
                            <Input
                                placeholder="e.g., Travel Assistant"
                                value={formData.name}
                                onChange={e => setFormData({ ...formData, name: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Endpoint URL</Label>
                            <Input
                                placeholder="http://..."
                                value={formData.endpoint}
                                onChange={e => setFormData({ ...formData, endpoint: e.target.value })}
                            />
                            <p className="text-xs text-muted-foreground">The HTTP endpoint where your agent accepts requests.</p>
                        </div>
                    </div>
                )}

                {step === 2 && (
                    <div className="space-y-6 max-w-2xl mx-auto">
                        <div>
                            <h4 className="font-medium mb-4">Platform Features</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FeatureToggle
                                    label="Evaluation"
                                    description="Auto-score traces for accuracy and relevance."
                                    checked={formData.config.eval_enabled}
                                    onChange={(c) => setFormData({ ...formData, config: { ...formData.config, eval_enabled: c } })}
                                />
                                <FeatureToggle
                                    label="Memory"
                                    description="Enable long-term user memory (User ID required)."
                                    checked={formData.config.memory_enabled}
                                    onChange={(c) => setFormData({ ...formData, config: { ...formData.config, memory_enabled: c } })}
                                />
                                <FeatureToggle
                                    label="Governance"
                                    description="Enforce safety policies and PII redaction."
                                    checked={formData.config.governance_enabled}
                                    onChange={(c) => setFormData({ ...formData, config: { ...formData.config, governance_enabled: c } })}
                                />
                                <FeatureToggle
                                    label="Prompt Versioning"
                                    description="Track and roll back prompt templates."
                                    checked={formData.config.prompt_versioning}
                                    onChange={(c) => setFormData({ ...formData, config: { ...formData.config, prompt_versioning: c } })}
                                />
                            </div>
                        </div>
                    </div>
                )}

                {step === 3 && (
                    <div className="space-y-6">
                        <div className="text-center mb-8">
                            <h4 className="text-lg font-medium">Integration "Platformizer"</h4>
                            <p className="text-muted-foreground">We can automatically instrument your code to support the selected features.</p>
                        </div>

                        {!transformedCode ? (
                            <div className="flex flex-col items-center justify-center border-2 border-dashed border-muted rounded-xl p-12 bg-muted/10">
                                <Upload className="w-12 h-12 text-muted-foreground mb-4" />
                                <h5 className="font-medium mb-2">Upload your Agent Code</h5>
                                <p className="text-sm text-muted-foreground mb-6">Supported formats: .py</p>
                                <div className="flex gap-4">
                                    <input
                                        type="file"
                                        accept=".py"
                                        className="hidden"
                                        id="code-upload"
                                        onChange={async (e) => {
                                            const file = e.target.files?.[0];
                                            if (!file) return;
                                            setCodeFile(file);

                                            setIsAnalyzing(true);
                                            const fd = new FormData();
                                            fd.append('file', file);

                                            // Construct feature string
                                            const features = Object.entries(formData.config)
                                                .filter(([_, v]) => v)
                                                .map(([k]) => k.replace('_enabled', ''))
                                                .join(',');

                                            try {
                                                const data = await apiFetch(`/agents/transform-code?features=${features}`, {
                                                    method: 'POST',
                                                    body: fd
                                                });
                                                setTransformedCode(data.transformed_code);
                                            } finally {
                                                setIsAnalyzing(false);
                                            }
                                        }}
                                    />
                                    <Label htmlFor="code-upload">
                                        <Button variant="outline" asChild disabled={isAnalyzing}>
                                            <span>{isAnalyzing ? 'Analyzing...' : 'Select File'}</span>
                                        </Button>
                                    </Label>
                                    <Button variant="ghost" onClick={handleSubmit}>Skip Integration</Button>
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-6 h-[500px]">
                                <div className="space-y-2 flex flex-col">
                                    <Label>Original Code (Concept)</Label>
                                    <div className="flex-1 bg-muted p-4 rounded-md font-mono text-xs overflow-auto opacity-70">
                                        {codeFile?.name || "Uploaded File"}
                                    </div>
                                </div>
                                <div className="space-y-2 flex flex-col">
                                    <div className="flex items-center justify-between">
                                        <Label className="text-primary font-bold flex items-center gap-2">
                                            <Code className="w-4 h-4" /> Platform-Ready Code
                                        </Label>
                                        <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(transformedCode)}>Copy</Button>
                                    </div>
                                    <textarea
                                        className="flex-1 bg-slate-950 text-slate-50 p-4 rounded-md font-mono text-xs resize-none focus:outline-none"
                                        value={transformedCode}
                                        readOnly
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            <div className="flex justify-between pt-4 border-t">
                <Button variant="ghost" onClick={handleBack} disabled={step === 1}>Back</Button>
                {step < 3 ? (
                    <Button onClick={handleNext}>
                        Next <ChevronRight className="w-4 h-4 ml-2" />
                    </Button>
                ) : (
                    <Button onClick={handleSubmit} disabled={!transformedCode && !codeFile && false}>
                        {transformedCode ? 'Complete & Save' : 'Finish'}
                    </Button>
                )}
            </div>
        </div>
    );
}

function StepsIndicator({ currentStep, totalSteps }: { currentStep: number, totalSteps: number }) {
    return (
        <div className="flex gap-2">
            {Array.from({ length: totalSteps }).map((_, i) => (
                <div
                    key={i}
                    className={`w-2 h-2 rounded-full ${i + 1 === currentStep ? 'bg-primary' : 'bg-muted'}`}
                />
            ))}
        </div>
    );
}

function FeatureToggle({ label, description, checked, onChange }: any) {
    return (
        <div className={`p-4 rounded-lg border ${checked ? 'border-primary/50 bg-primary/5' : 'border-border'} flex items-start justify-between space-x-4 cursor-pointer`} onClick={() => onChange(!checked)}>
            <div className="space-y-1">
                <Label className="cursor-pointer">{label}</Label>
                <p className="text-sm text-muted-foreground">{description}</p>
            </div>
            <Switch checked={checked} onCheckedChange={onChange} />
        </div>
    );
}
