import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Settings, Key, Cpu, Zap, BarChart3, MessageSquare, Database, Check, Eye, EyeOff, Cloud, Server, ChevronDown, ChevronUp, Globe } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { apiFetch } from '@/lib/api';

interface ProviderData {
    name: string;
    enabled: boolean;
    has_api_key?: boolean;
    has_credentials?: boolean;
    models: string[];
    // Hyperscaler fields
    api_base?: string;
    api_version?: string;
    deployment_name?: string;
    aws_region_name?: string;
    vertex_project?: string;
    vertex_location?: string;
}

const PROVIDER_INFO: Record<string, { displayName: string; icon: React.ReactNode; color: string }> = {
    openai: { displayName: "OpenAI", icon: <Cpu className="w-5 h-5" />, color: "text-emerald-500" },
    azure_openai: { displayName: "Azure OpenAI", icon: <Cloud className="w-5 h-5" />, color: "text-blue-500" },
    anthropic: { displayName: "Anthropic", icon: <Zap className="w-5 h-5" />, color: "text-orange-500" },
    aws_bedrock: { displayName: "AWS Bedrock", icon: <Cloud className="w-5 h-5" />, color: "text-amber-500" },
    gcp_vertex: { displayName: "GCP Vertex AI", icon: <Cloud className="w-5 h-5" />, color: "text-red-500" },
    groq: { displayName: "Groq", icon: <Zap className="w-5 h-5" />, color: "text-purple-500" },
    ollama: { displayName: "Ollama (Local)", icon: <Server className="w-5 h-5" />, color: "text-green-500" },
};

const FEATURE_INFO: Record<string, { label: string; icon: React.ReactNode; description: string }> = {
    evaluation: { label: "Evaluation", icon: <BarChart3 className="w-4 h-4" />, description: "Model for RAG/LLM evaluations" },
    ai_lens: { label: "AI Lens", icon: <Eye className="w-4 h-4" />, description: "Model for telemetry analysis" },
    dataset_generation: { label: "Dataset Gen", icon: <Database className="w-4 h-4" />, description: "Synthetic dataset creation" },
    prompts: { label: "Prompts", icon: <MessageSquare className="w-4 h-4" />, description: "Prompt testing" },
};

const REGION_OPTIONS = {
    aws: ["us-east-1", "us-west-2", "eu-west-1", "eu-central-1", "ap-northeast-1", "ap-southeast-1"],
    gcp: ["us-central1", "us-east1", "europe-west1", "europe-west4", "asia-east1", "asia-northeast1"]
};

export function ModelManagementSection() {
    const [providers, setProviders] = useState<Record<string, ProviderData>>({});
    const [activeModels, setActiveModels] = useState<Record<string, string>>({});
    const [lightweightMode, setLightweightMode] = useState(true);
    const [expandedProvider, setExpandedProvider] = useState<string | null>(null);
    const [formData, setFormData] = useState<Record<string, Record<string, string>>>({});
    const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
    const { toast } = useToast();

    useEffect(() => { fetchConfig(); }, []);

    const fetchConfig = async () => {
        try {
            const res = await fetch('http://localhost:8000/settings/models');
            const data = await res.json();
            setProviders(data.providers);
            setActiveModels(data.active_models);
            setLightweightMode(data.lightweight_mode);

            // Initialize form data from providers
            const initialForm: Record<string, Record<string, string>> = {};
            Object.entries(data.providers).forEach(([name, config]: [string, any]) => {
                initialForm[name] = {
                    api_key: "",
                    api_base: config.api_base || "",
                    api_version: config.api_version || "",
                    deployment_name: config.deployment_name || "",
                    aws_access_key_id: "",
                    aws_secret_access_key: "",
                    aws_region_name: config.aws_region_name || "us-east-1",
                    vertex_project: config.vertex_project || "",
                    vertex_location: config.vertex_location || "us-central1",
                    vertex_credentials: ""
                };
            });
            setFormData(initialForm);
        } catch (error) {
            console.error("Failed to fetch config", error);
            toast({ title: "Connection Error", description: "Failed to load provider settings. Ensure backend is running.", variant: "destructive" });
        }
    };

    const updateFormField = (provider: string, field: string, value: string) => {
        setFormData(prev => ({
            ...prev,
            [provider]: { ...prev[provider], [field]: value }
        }));
    };

    const handleSaveProvider = async (providerName: string, enabled: boolean) => {
        try {
            const payload: Record<string, any> = {
                name: providerName,
                enabled,
                ...formData[providerName]
            };

            await fetch('http://localhost:8000/settings/models/provider', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            setProviders(prev => ({
                ...prev,
                [providerName]: { ...prev[providerName], enabled, has_api_key: true, has_credentials: true }
            }));

            toast({ title: "Provider Saved", description: `${PROVIDER_INFO[providerName]?.displayName} configuration saved.` });
        } catch (error) {
            toast({ title: "Error", description: "Failed to save provider", variant: "destructive" });
        }
    };

    const handleModelChange = async (feature: string, model: string) => {
        try {
            await fetch('http://localhost:8000/settings/models/active', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ feature, model })
            });
            setActiveModels(prev => ({ ...prev, [feature]: model }));
            toast({ title: "Model Updated", description: `${feature} now uses ${model}` });
        } catch (error) {
            toast({ title: "Error", description: "Failed to update model", variant: "destructive" });
        }
    };

    const handleLightweightToggle = async (enabled: boolean) => {
        try {
            await fetch(`http://localhost:8000/settings/models/lightweight?enabled=${enabled}`, { method: 'POST' });
            setLightweightMode(enabled);
            toast({ title: enabled ? "Lightweight Mode" : "Full Mode", description: enabled ? "Using mock responses" : "Using real LLM calls" });
        } catch (error) {
            toast({ title: "Error", description: "Failed to toggle mode", variant: "destructive" });
        }
    };

    const allModels = Object.values(providers).flatMap(p => p.enabled ? p.models : []);

    const renderProviderFields = (name: string) => {
        const form = formData[name] || {};

        switch (name) {
            case "openai":
            case "anthropic":
            case "groq":
                return (
                    <div className="space-y-3">
                        <div>
                            <label className="text-xs text-muted-foreground mb-1 block">API Key</label>
                            <div className="flex gap-2">
                                <Input
                                    type={showSecrets[name] ? "text" : "password"}
                                    placeholder="sk-..."
                                    value={form.api_key || ""}
                                    onChange={(e) => updateFormField(name, "api_key", e.target.value)}
                                />
                                <Button variant="ghost" size="icon" onClick={() => setShowSecrets(p => ({ ...p, [name]: !p[name] }))}>
                                    {showSecrets[name] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </Button>
                            </div>
                        </div>
                    </div>
                );

            case "azure_openai":
                return (
                    <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-xs text-muted-foreground mb-1 block">API Base (Endpoint)</label>
                                <Input placeholder="https://your-resource.openai.azure.com" value={form.api_base || ""} onChange={(e) => updateFormField(name, "api_base", e.target.value)} />
                            </div>
                            <div>
                                <label className="text-xs text-muted-foreground mb-1 block">API Version</label>
                                <Input placeholder="2024-02-15-preview" value={form.api_version || ""} onChange={(e) => updateFormField(name, "api_version", e.target.value)} />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-xs text-muted-foreground mb-1 block">Deployment Name</label>
                                <Input placeholder="my-gpt4-deployment" value={form.deployment_name || ""} onChange={(e) => updateFormField(name, "deployment_name", e.target.value)} />
                            </div>
                            <div>
                                <label className="text-xs text-muted-foreground mb-1 block">API Key</label>
                                <Input type="password" placeholder="Azure API Key" value={form.api_key || ""} onChange={(e) => updateFormField(name, "api_key", e.target.value)} />
                            </div>
                        </div>
                    </div>
                );

            case "aws_bedrock":
                return (
                    <div className="space-y-3">
                        <div className="grid grid-cols-3 gap-3">
                            <div>
                                <label className="text-xs text-muted-foreground mb-1 block">AWS Region</label>
                                <select className="w-full p-2 rounded-md border bg-background text-sm" value={form.aws_region_name || "us-east-1"} onChange={(e) => updateFormField(name, "aws_region_name", e.target.value)}>
                                    {REGION_OPTIONS.aws.map(r => <option key={r} value={r}>{r}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="text-xs text-muted-foreground mb-1 block">Access Key ID</label>
                                <Input placeholder="AKIA..." value={form.aws_access_key_id || ""} onChange={(e) => updateFormField(name, "aws_access_key_id", e.target.value)} />
                            </div>
                            <div>
                                <label className="text-xs text-muted-foreground mb-1 block">Secret Access Key</label>
                                <Input type="password" placeholder="Secret Key" value={form.aws_secret_access_key || ""} onChange={(e) => updateFormField(name, "aws_secret_access_key", e.target.value)} />
                            </div>
                        </div>
                    </div>
                );

            case "gcp_vertex":
                return (
                    <div className="space-y-3">
                        <div className="grid grid-cols-3 gap-3">
                            <div>
                                <label className="text-xs text-muted-foreground mb-1 block">GCP Project ID</label>
                                <Input placeholder="my-project-123" value={form.vertex_project || ""} onChange={(e) => updateFormField(name, "vertex_project", e.target.value)} />
                            </div>
                            <div>
                                <label className="text-xs text-muted-foreground mb-1 block">Location</label>
                                <select className="w-full p-2 rounded-md border bg-background text-sm" value={form.vertex_location || "us-central1"} onChange={(e) => updateFormField(name, "vertex_location", e.target.value)}>
                                    {REGION_OPTIONS.gcp.map(r => <option key={r} value={r}>{r}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="text-xs text-muted-foreground mb-1 block">Service Account JSON</label>
                                <Input placeholder="Path or JSON string" value={form.vertex_credentials || ""} onChange={(e) => updateFormField(name, "vertex_credentials", e.target.value)} />
                            </div>
                        </div>
                    </div>
                );

            case "ollama":
                return (
                    <div className="space-y-3">
                        <div>
                            <label className="text-xs text-muted-foreground mb-1 block">Ollama Server URL</label>
                            <Input placeholder="http://localhost:11434" value={form.api_base || "http://localhost:11434"} onChange={(e) => updateFormField(name, "api_base", e.target.value)} />
                        </div>
                    </div>
                );

            default:
                return null;
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Model Management</h2>
                    <p className="text-muted-foreground">Configure LLM providers and select models for each feature.</p>
                </div>
                <Badge variant={lightweightMode ? "secondary" : "default"} className="text-sm px-3 py-1">
                    {lightweightMode ? "🪶 Lightweight" : "🚀 Full Mode"}
                </Badge>
            </div>

            {/* Mode Toggle */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg"><Zap className="w-5 h-5" /> Operating Mode</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
                        <div>
                            <p className="font-medium">{lightweightMode ? "Lightweight Mode" : "Full Mode"}</p>
                            <p className="text-sm text-muted-foreground">
                                {lightweightMode ? "Mock responses, no API key needed" : "Real LLM calls, API key required"}
                            </p>
                        </div>
                        <Switch checked={!lightweightMode} onCheckedChange={(checked) => handleLightweightToggle(!checked)} />
                    </div>
                </CardContent>
            </Card>

            {/* Provider Configuration */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg"><Key className="w-5 h-5" /> LLM Providers</CardTitle>
                    <CardDescription>Configure credentials for each provider. Click a provider to expand configuration.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                    {Object.entries(providers).map(([name, provider]) => (
                        <div key={name} className="border rounded-lg overflow-hidden">
                            <div
                                className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/30 transition-colors"
                                onClick={() => setExpandedProvider(expandedProvider === name ? null : name)}
                            >
                                <div className="flex items-center gap-3">
                                    <div className={PROVIDER_INFO[name]?.color}>{PROVIDER_INFO[name]?.icon}</div>
                                    <div>
                                        <p className="font-medium">{PROVIDER_INFO[name]?.displayName}</p>
                                        <p className="text-xs text-muted-foreground">{provider.models.slice(0, 2).join(", ")}{provider.models.length > 2 && ` +${provider.models.length - 2}`}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    {(provider.has_api_key || provider.has_credentials) && <Check className="w-4 h-4 text-green-500" />}
                                    <Switch
                                        checked={provider.enabled}
                                        onCheckedChange={(checked) => handleSaveProvider(name, checked)}
                                        onClick={(e) => e.stopPropagation()}
                                    />
                                    {expandedProvider === name ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                </div>
                            </div>

                            {expandedProvider === name && (
                                <div className="p-4 pt-0 border-t bg-muted/20">
                                    {renderProviderFields(name)}
                                    <div className="mt-4 flex justify-end">
                                        <Button size="sm" onClick={() => handleSaveProvider(name, provider.enabled)}>Save Configuration</Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </CardContent>
            </Card>

            {/* Feature Model Selection */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg"><Settings className="w-5 h-5" /> Feature-Specific Models</CardTitle>
                    <CardDescription>Select which model to use for each AI feature.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        {Object.entries(FEATURE_INFO).map(([feature, info]) => (
                            <div key={feature} className="p-4 rounded-lg border bg-card">
                                <div className="flex items-center gap-2 mb-2">
                                    {info.icon}
                                    <p className="font-medium text-sm">{info.label}</p>
                                </div>
                                <p className="text-xs text-muted-foreground mb-3">{info.description}</p>
                                <select
                                    value={activeModels[feature] || ""}
                                    onChange={(e) => handleModelChange(feature, e.target.value)}
                                    className="w-full p-2 rounded-md border bg-background text-sm"
                                    disabled={lightweightMode}
                                >
                                    {allModels.length === 0 && <option value="">Enable a provider</option>}
                                    {allModels.map((model) => (
                                        <option key={model} value={model}>{model}</option>
                                    ))}
                                </select>
                            </div>
                        ))}
                    </div>
                    {lightweightMode && (
                        <p className="text-sm text-muted-foreground mt-4 text-center">
                            💡 Enable Full Mode to select models
                        </p>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
