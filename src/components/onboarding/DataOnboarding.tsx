
import { useState } from 'react';
import { Terminal, Copy, CheckCircle, RefreshCw, Server, Code, Globe, Shield, BarChart3, MessageSquare, Plug, ExternalLink, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { useToast } from '@/components/ui/use-toast';
import { apiFetch } from '@/lib/api';

interface DataOnboardingProps {
    onNavigate?: (section: string) => void;
}

export function DataOnboarding({ onNavigate }: DataOnboardingProps) {
    const [checking, setChecking] = useState(false);
    const [connected, setConnected] = useState(false);
    const [lastTrace, setLastTrace] = useState<string | null>(null);
    const { toast } = useToast();

    // Evaluation Runner State
    const [agentName, setAgentName] = useState("");
    const [agentUrl, setAgentUrl] = useState("http://host.docker.internal:3000/api/chat");
    const [isRunningEval, setIsRunningEval] = useState(false);

    const handleRunEvaluation = async () => {
        if (!agentName || !agentUrl) {
            toast({ title: "Missing Information", description: "Please provide both Agent Name and API Endpoint.", variant: "destructive" });
            return;
        }

        setIsRunningEval(true);
        try {
            const res = await apiFetch('/evaluations/run', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    dataset_id: "default-dataset", // Mock dataset for now
                    agent_url: agentUrl,
                    agent_name: agentName,
                    judge_model: "gpt-4"
                })
            });

            if (res.ok) {
                toast({
                    title: "Evaluation Started",
                    description: `Testing ${agentName} against standard test suite. Check the Evaluation Metrics page for results.`,
                    className: "bg-success/10 border-success/30 text-success"
                });
            } else {
                toast({ title: "Error", description: "Failed to start evaluation run.", variant: "destructive" });
            }
        } catch (e) {
            toast({ title: "Connection Error", description: "Could not reach backend.", variant: "destructive" });
        } finally {
            setIsRunningEval(false);
        }
    };

    const handleCopy = (text: string) => {
        navigator.clipboard.writeText(text);
        toast({ title: "Copied to clipboard", duration: 2000 });
    };

    const checkConnection = async () => {
        setChecking(true);
        try {
            const res = await apiFetch('/observability/status');
            const data = await res.json();

            if (data.last_trace_received) {
                setConnected(true);
                setLastTrace(data.last_trace_received);
                toast({
                    title: "Connection Successful!",
                    description: "We are receiving telemetry data from your application.",
                    className: "bg-success/10 border-success/30 text-success"
                });
            } else {
                setConnected(false);
                toast({
                    title: "No Data Received Yet",
                    description: "Please send some test telemetry and try again.",
                    variant: "destructive"
                });
            }
        } catch (error) {
            toast({ title: "Connection Error", description: "Could not reach the backend server.", variant: "destructive" });
        } finally {
            setChecking(false);
        }
    };

    const SnippetResult = ({ success }: { success: boolean }) => (
        <div className={cn(
            "mt-6 p-4 rounded-lg border flex items-center justify-between",
            success ? "bg-success/10 border-success/30" : "bg-muted/30 border-border"
        )}>
            <div className="flex items-center gap-3">
                <div className={cn("p-2 rounded-full", success ? "bg-success/20 text-success" : "bg-muted text-muted-foreground")}>
                    {success ? <CheckCircle className="w-5 h-5" /> : <RefreshCw className="w-5 h-5" />}
                </div>
                <div>
                    <h4 className={cn("font-medium", success ? "text-success" : "text-foreground")}>
                        {success ? "Data Flowing" : "Waiting for Data"}
                    </h4>
                    <p className="text-sm text-muted-foreground">
                        {success ? `Last trace received: ${new Date(lastTrace!).toLocaleTimeString()}` : "Instrumentation not detected yet"}
                    </p>
                </div>
            </div>
            <Button
                size="sm"
                variant={success ? "outline" : "default"}
                onClick={checkConnection}
                disabled={checking}
                className={cn(success && "border-success/30 text-success hover:text-success hover:bg-success/10")}
            >
                {checking ? <RefreshCw className="w-4 h-4 animate-spin mr-2" /> : <RefreshCw className="w-4 h-4 mr-2" />}
                {success ? "Check Again" : "Check Connection"}
            </Button>
        </div>
    );

    const CodeBlock = ({ code }: { code: string }) => (
        <div className="relative group">
            <div className="bg-muted/50 rounded-lg p-4 font-mono text-sm text-foreground/80 border border-border overflow-x-auto">
                <pre>{code}</pre>
            </div>
            <Button size="icon" variant="ghost" className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleCopy(code)}>
                <Copy className="w-4 h-4" />
            </Button>
        </div>
    );

    return (
        <div className="max-w-4xl mx-auto space-y-8 pb-10">
            <div className="text-center space-y-4">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 mb-4 animate-float">
                    <Globe className="w-8 h-8 text-primary" />
                </div>
                <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/60">
                    Connect Your Data
                </h1>
                <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                    Integrate Observability, Governance, Evaluation, and Prompts into your AI agents.
                </p>
            </div>

            <Card className="glass-panel border-0 p-1">
                <Tabs defaultValue="observability" className="w-full">
                    <TabsList className="w-full justify-start h-14 bg-muted/20 p-1 mb-6">
                        <TabsTrigger value="observability" className="flex-1 h-full data-[state=active]:bg-primary/20">
                            <Terminal className="w-4 h-4 mr-2" /> Observability
                        </TabsTrigger>
                        <TabsTrigger value="governance" className="flex-1 h-full data-[state=active]:bg-primary/20">
                            <Shield className="w-4 h-4 mr-2" /> Governance
                        </TabsTrigger>
                        <TabsTrigger value="evaluation" className="flex-1 h-full data-[state=active]:bg-primary/20">
                            <BarChart3 className="w-4 h-4 mr-2" /> Evaluation
                        </TabsTrigger>
                        <TabsTrigger value="prompts" className="flex-1 h-full data-[state=active]:bg-primary/20">
                            <MessageSquare className="w-4 h-4 mr-2" /> Prompts
                        </TabsTrigger>
                        <TabsTrigger value="integrations" className="flex-1 h-full data-[state=active]:bg-primary/20">
                            <Plug className="w-4 h-4 mr-2" /> Integrations
                        </TabsTrigger>
                    </TabsList>

                    <div className="p-6 pt-0">
                        {/* OBSERVABILITY */}
                        <TabsContent value="observability">
                            <Tabs defaultValue="python">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-lg font-semibold">Instrument Tracing & Logs</h3>
                                    <TabsList>
                                        <TabsTrigger value="python">Python</TabsTrigger>
                                        <TabsTrigger value="node">Node.js</TabsTrigger>
                                        <TabsTrigger value="api">API</TabsTrigger>
                                    </TabsList>
                                </div>
                                <TabsContent value="python" className="space-y-6">
                                    <div className="space-y-2">
                                        <p className="text-sm font-medium">1. Install Dependencies</p>
                                        <CodeBlock code="pip install opentelemetry-api opentelemetry-sdk opentelemetry-exporter-otlp" />
                                    </div>
                                    <div className="space-y-2">
                                        <p className="text-sm font-medium">2. Configure Provider</p>
                                        <CodeBlock code={`from opentelemetry import trace
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor
from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter

provider = TracerProvider()
processor = BatchSpanProcessor(OTLPSpanExporter(endpoint="http://localhost:8000/v1/traces"))
provider.add_span_processor(processor)
trace.set_tracer_provider(provider)`} />
                                    </div>
                                </TabsContent>
                                <TabsContent value="node" className="space-y-6">
                                    <div className="space-y-2">
                                        <p className="text-sm font-medium">1. Install Packages</p>
                                        <CodeBlock code="npm install @opentelemetry/api @opentelemetry/sdk-node" />
                                    </div>
                                    <div className="space-y-2">
                                        <p className="text-sm font-medium">2. Setup SDK</p>
                                        <CodeBlock code={`const { NodeSDK } = require('@opentelemetry/sdk-node');
const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-http');

const sdk = new NodeSDK({
  traceExporter: new OTLPTraceExporter({ url: 'http://localhost:8000/v1/traces' }),
});
sdk.start();`} />
                                    </div>
                                </TabsContent>
                                <TabsContent value="api" className="space-y-6">
                                    <div className="space-y-2">
                                        <p className="text-sm font-medium">Send Trace via cURL</p>
                                        <CodeBlock code={`curl -X POST http://localhost:8000/v1/traces \\
  -H "Content-Type: application/json" \\
  -d '{ ... }'`} />
                                    </div>
                                </TabsContent>
                            </Tabs>
                            <SnippetResult success={connected} />
                        </TabsContent>

                        {/* GOVERNANCE */}
                        <TabsContent value="governance">
                            <Tabs defaultValue="python">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-lg font-semibold">Check Policies at Runtime</h3>
                                    <TabsList>
                                        <TabsTrigger value="python">Python</TabsTrigger>
                                        <TabsTrigger value="node">Node.js</TabsTrigger>
                                        <TabsTrigger value="api">API</TabsTrigger>
                                    </TabsList>
                                </div>
                                <TabsContent value="python" className="space-y-6">
                                    <div className="space-y-2">
                                        <p className="text-sm font-medium">Check Input content before processing</p>
                                        <CodeBlock code={`import requests

def check_policy(text, agent_name):
    resp = requests.post("http://localhost:8000/governance/policies/evaluate", json={
        "text": text,
        "agent": agent_name
    })
    return resp.json()["allowed"]

# Usage
if check_policy("user input", "support-agent"):
    process_request()
else:
    print("Policy violation detected")`} />
                                    </div>
                                </TabsContent>
                                <TabsContent value="node" className="space-y-6">
                                    <div className="space-y-2">
                                        <p className="text-sm font-medium">Check Policy via Fetch</p>
                                        <CodeBlock code={`async function checkPolicy(text, agent) {
  const res = await fetch("http://localhost:8000/governance/policies/evaluate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, agent })
  });
  const result = await res.json();
  return result.allowed;
}`} />
                                    </div>
                                </TabsContent>
                                <TabsContent value="api" className="space-y-6">
                                    <div className="space-y-2">
                                        <p className="text-sm font-medium">Policy Check Endpoint</p>
                                        <CodeBlock code={`curl -X POST http://localhost:8000/governance/policies/evaluate \\
  -H "Content-Type: application/json" \\
  -d '{"text": "suspicious input", "agent": "my-agent"}'`} />
                                    </div>
                                </TabsContent>
                            </Tabs>
                        </TabsContent>

                        <TabsContent value="evaluation">
                            <div className="space-y-6">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-lg font-semibold">Connect Your Agent</h3>
                                </div>
                                <div className="bg-muted/30 border border-border rounded-lg p-6 space-y-6">
                                    <div className="space-y-4">
                                        <div className="space-y-2">
                                            <h4 className="font-medium text-foreground">1. Agent Details</h4>
                                            <p className="text-sm text-muted-foreground">
                                                Tell us where your agent is running. We will send test queries to this endpoint.
                                            </p>
                                        </div>

                                        <div className="grid gap-4 md:grid-cols-2">
                                            <div className="space-y-2">
                                                <label className="text-sm font-medium">Agent Name</label>
                                                <input
                                                    type="text"
                                                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                                    placeholder="e.g., Customer Support Bot"
                                                    value={agentName}
                                                    onChange={(e) => setAgentName(e.target.value)}
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-sm font-medium">API Endpoint (POST)</label>
                                                <input
                                                    type="text"
                                                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                                    placeholder="http://localhost:3000/api/chat"
                                                    value={agentUrl}
                                                    onChange={(e) => setAgentUrl(e.target.value)}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-4 pt-4 border-t border-border">
                                        <div className="space-y-2">
                                            <h4 className="font-medium text-foreground">2. API Contract</h4>
                                            <div className="bg-primary/5 border border-primary/20 rounded-md p-4">
                                                <p className="text-sm text-muted-foreground mb-2">Your agent typically receives a JSON body like:</p>
                                                <code className="text-xs bg-muted px-1 py-0.5 rounded">{"{ \"query\": \"user question\" }"}</code>
                                                <p className="text-sm text-muted-foreground mt-2 mb-2">And must return a JSON response:</p>
                                                <code className="text-xs bg-muted px-1 py-0.5 rounded">{"{ \"response\": \"agent answer\" }"}</code>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="pt-4 flex justify-end gap-3">
                                        <Button
                                            variant="outline"
                                            onClick={() => window.open('http://localhost:6006', '_blank')}
                                            className="gap-2"
                                        >
                                            <ExternalLink className="w-4 h-4" />
                                            Open Trace UI
                                        </Button>
                                        <Button
                                            onClick={handleRunEvaluation}
                                            disabled={isRunningEval}
                                            className="gap-2"
                                        >
                                            {isRunningEval ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                                            {isRunningEval ? "Running Tests..." : "Run Connectivity Test"}
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </TabsContent>

                        {/* PROMPTS */}
                        <TabsContent value="prompts">
                            <Tabs defaultValue="python">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-lg font-semibold">Fetch Managed Prompts</h3>
                                    <TabsList>
                                        <TabsTrigger value="python">Python</TabsTrigger>
                                        <TabsTrigger value="node">Node.js</TabsTrigger>
                                    </TabsList>
                                </div>
                                <TabsContent value="python" className="space-y-6">
                                    <div className="space-y-2">
                                        <p className="text-sm font-medium">Get Latest Prompt Version</p>
                                        <CodeBlock code={`import requests

def get_prompt(agent_name):
    resp = requests.get(f"http://localhost:8000/prompts/{agent_name}/latest")
    return resp.json()["template"]

# Usage
system_prompt = get_prompt("customer-service")
llm.chat(system_prompt, user_input)`} />
                                    </div>
                                </TabsContent>
                                <TabsContent value="node" className="space-y-6">
                                    <div className="space-y-2">
                                        <p className="text-sm font-medium">Get Latest Prompt</p>
                                        <CodeBlock code={`async function getPrompt(agent) {
  const res = await fetch(\`http://localhost:8000/prompts/\${agent}/latest\`);
  const data = await res.json();
  return data.template;
}`} />
                                    </div>
                                </TabsContent>
                            </Tabs>
                        </TabsContent>

                        {/* INTEGRATIONS */}
                        <TabsContent value="integrations">
                            <div className="mb-6 p-4 rounded-lg bg-primary/5 border border-primary/20">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h3 className="text-lg font-semibold text-primary mb-1">Model Context Protocol (MCP)</h3>
                                        <p className="text-sm text-foreground/80">
                                            Connect external data sources like Jira, Slack, or GitHub.
                                            This allows the Insights Tower to perform automated verification of agent actions.
                                        </p>
                                    </div>
                                    <Button onClick={() => onNavigate?.('integrations')} variant="outline" className="gap-2">
                                        Manage Connections <ExternalLink className="w-4 h-4" />
                                    </Button>
                                </div>
                            </div>

                            <Tabs defaultValue="python">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-lg font-semibold">Build a Custom MCP Server</h3>
                                    <TabsList>
                                        <TabsTrigger value="python">Python</TabsTrigger>
                                        <TabsTrigger value="node">Node.js</TabsTrigger>
                                    </TabsList>
                                </div>
                                <TabsContent value="python" className="space-y-6">
                                    <div className="space-y-2">
                                        <p className="text-sm font-medium">1. Install FastMCP</p>
                                        <CodeBlock code="pip install mcp" />
                                    </div>
                                    <div className="space-y-2">
                                        <p className="text-sm font-medium">2. Create Server</p>
                                        <CodeBlock code={`from mcp.server.fastmcp import FastMCP

mcp = FastMCP("My Custom Tool")

@mcp.tool()
def calculate_metric(a: int, b: int) -> int:
    """Calculate a custom business metric for the agent"""
    return a * b + 10

if __name__ == "__main__":
    mcp.run()
# Then run: python server.py`} />
                                    </div>
                                </TabsContent>
                                <TabsContent value="node" className="space-y-6">
                                    <div className="space-y-2">
                                        <p className="text-sm font-medium">1. Install SDK</p>
                                        <CodeBlock code="npm install @modelcontextprotocol/sdk zod" />
                                    </div>
                                    <div className="space-y-2">
                                        <p className="text-sm font-medium">2. Create Server</p>
                                        <CodeBlock code={`import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({ name: "my-tool", version: "1.0.0" });

server.tool("calculate_metric", { a: z.number() }, async ({ a }) => {
  return { content: [{ type: "text", text: String(a * 2) }] };
});

const transport = new StdioServerTransport();
await server.connect(transport);`} />
                                    </div>
                                </TabsContent>
                            </Tabs>
                        </TabsContent>

                    </div>
                </Tabs>
            </Card>
        </div>
    );
}
