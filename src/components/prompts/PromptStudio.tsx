import { useState, useEffect } from 'react';
import { Play, History, GitBranch, Zap, Clock, Target, MessageSquare, ChevronRight, Plus, Save, Loader2, RefreshCw, Code, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useToast } from '@/components/ui/use-toast';
import { apiFetch } from '@/lib/api';

interface PromptVersion {
  id: string;
  version: string;
  agent: string;
  system_prompt: string;
  status: 'active' | 'testing' | 'archived';
  created_at: string;
}

const statusColors = {
  active: 'bg-success/10 text-success border-success/30',
  testing: 'bg-warning/10 text-warning border-warning/30',
  archived: 'bg-muted text-muted-foreground border-muted',
};

export function PromptStudio() {
  const [prompts, setPrompts] = useState<PromptVersion[]>([]);
  const [availableAgents, setAvailableAgents] = useState<string[]>([]);
  const [selectedPrompt, setSelectedPrompt] = useState<PromptVersion | null>(null);
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);

  // Editor state
  const [editAgent, setEditAgent] = useState('');
  const [editVersion, setEditVersion] = useState('');
  const [editSystemPrompt, setEditSystemPrompt] = useState('');
  const [testInput, setTestInput] = useState('');
  const [testOutput, setTestOutput] = useState('');
  const [testMetrics, setTestMetrics] = useState<{
    latency_ms: number;
    total_tokens: number;
    cost: number;
  } | null>(null);

  const { toast } = useToast();

  useEffect(() => {
    fetchPrompts();
  }, []);

  const fetchPrompts = async () => {
    setLoading(true);
    try {
      const [promptsData, agentsData] = await Promise.all([
        apiFetch('/prompts/'),
        apiFetch('/dashboard/agents')
      ]);

      setPrompts(promptsData);

      // If we have selectedPrompt, keep it. 
      // If not, and we have prompts, select first.
      if (promptsData.length > 0 && !selectedPrompt) {
        selectPrompt(promptsData[0]);
      }

      // Store agents list for merging in render (or state if preferred)
      // For now, let's just use it in the grouping logic
      setAvailableAgents(agentsData.map((a: any) => a.name));

    } catch (error) {
      console.error('Failed to fetch data:', error);
      setPrompts([]);
    } finally {
      setLoading(false);
    }
  };

  const selectPrompt = (prompt: PromptVersion) => {
    setSelectedPrompt(prompt);
    setEditAgent(prompt.agent);
    setEditVersion(prompt.version);
    setEditSystemPrompt(prompt.system_prompt);
    setTestOutput('');
  };

  const handleNewPrompt = () => {
    setSelectedPrompt(null);
    setEditAgent('');
    setEditVersion('v1.0');
    setEditSystemPrompt('You are a helpful assistant specialized in...');
    setTestOutput('');
  };

  const handleSavePrompt = async () => {
    if (!editAgent || !editSystemPrompt) {
      toast({ title: 'Error', description: 'Agent name and prompt are required', variant: 'destructive' });
      return;
    }

    setSaving(true);
    try {
      const res = await apiFetch('/prompts/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agent: editAgent,
          version: editVersion,
          system_prompt: editSystemPrompt,
          status: 'testing'
        })
      });
      const data = res; // apiFetch already parses JSON

      toast({ title: 'Prompt Saved', description: `Created new prompt for ${editAgent}` });
      fetchPrompts();
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to save prompt', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const handleTestPrompt = async () => {
    if (!editSystemPrompt || !testInput) {
      toast({ title: 'Error', description: 'System prompt and test input are required', variant: 'destructive' });
      return;
    }

    setTesting(true);
    setTestOutput('');
    setTestMetrics(null);
    try {
      const res = await apiFetch('/prompts/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_prompt: editSystemPrompt,
          user_input: testInput,
          model: 'gpt-4o'
        })
      });
      const data = res; // apiFetch already parses JSON
      setTestOutput(data.response || data.error || 'No response');
      if (data.metrics) {
        setTestMetrics(data.metrics);
      }
    } catch (error) {
      setTestOutput('Error: Failed to test prompt. Check if backend is running.');
    } finally {
      setTesting(false);
    }
  };

  // Group prompts by agent
  const groupedPrompts = prompts.reduce((acc, prompt) => {
    if (!acc[prompt.agent]) acc[prompt.agent] = [];
    acc[prompt.agent].push(prompt);
    return acc;
  }, {} as Record<string, PromptVersion[]>);

  // Ensure all available agents are in the list
  availableAgents.forEach(agent => {
    if (!groupedPrompts[agent]) {
      groupedPrompts[agent] = [];
    }
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Prompt Studio</h2>
          <p className="text-muted-foreground">Create, test, and version your agent prompts</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchPrompts} disabled={loading}>
            <RefreshCw className={cn("w-4 h-4 mr-2", loading && "animate-spin")} />
            Refresh
          </Button>
          <Button onClick={handleNewPrompt}>
            <Plus className="w-4 h-4 mr-2" />
            New Prompt
          </Button>
        </div>
      </div>

      {/* Metrics Overview */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold">{prompts.length}</div>
            <p className="text-sm text-muted-foreground">Total Prompts</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold text-success">{prompts.filter(p => p.status === 'active').length}</div>
            <p className="text-sm text-muted-foreground">Active</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold text-warning">{prompts.filter(p => p.status === 'testing').length}</div>
            <p className="text-sm text-muted-foreground">Testing</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold">{Object.keys(groupedPrompts).length}</div>
            <p className="text-sm text-muted-foreground">Agents</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Prompt List */}
        <div className="col-span-4 glass-panel">
          <div className="p-4 border-b border-border">
            <h3 className="font-semibold flex items-center gap-2">
              <History className="w-4 h-4" />
              Prompt Versions
            </h3>
          </div>
          <div className="max-h-[500px] overflow-y-auto scrollbar-thin">
            {Object.entries(groupedPrompts).map(([agent, versions]) => (
              <div key={agent} className="border-b border-border last:border-0">
                <div className="px-4 py-2 bg-muted/30 flex items-center gap-2">
                  <GitBranch className="w-4 h-4 text-primary" />
                  <span className="font-medium text-sm">{agent}</span>
                  <Badge variant="muted" className="ml-auto">{versions.length}</Badge>
                </div>
                {versions.length === 0 && (
                  <div
                    onClick={() => {
                      setSelectedPrompt(null);
                      setEditAgent(agent);
                      setEditVersion('v1.0');
                      setEditSystemPrompt('You are a helpful assistant...');
                      setTestOutput('');
                    }}
                    className="px-4 py-3 cursor-pointer hover:bg-muted/30 transition-colors text-xs text-muted-foreground italic flex items-center gap-2"
                  >
                    <Plus className="w-3 h-3" /> Create first prompt
                  </div>
                )}
                {versions.map((prompt) => (
                  <div
                    key={prompt.id}
                    onClick={() => selectPrompt(prompt)}
                    className={cn(
                      "px-4 py-3 cursor-pointer hover:bg-muted/30 transition-colors flex items-center justify-between",
                      selectedPrompt?.id === prompt.id && "bg-primary/10 border-l-2 border-primary"
                    )}
                  >
                    <div>
                      <span className="font-mono text-sm">{prompt.version}</span>
                      <p className="text-xs text-muted-foreground truncate max-w-[200px]">
                        {prompt.system_prompt.slice(0, 50)}...
                      </p>
                    </div>
                    <Badge variant="outline" className={cn("text-xs", statusColors[prompt.status])}>
                      {prompt.status}
                    </Badge>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Editor */}
        <div className="col-span-8 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                {selectedPrompt ? `Edit: ${selectedPrompt.agent} ${selectedPrompt.version}` : 'New Prompt'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium mb-1 block">Agent Name</label>
                  <Input
                    placeholder="e.g., IncidentClassifier"
                    value={editAgent}
                    onChange={(e) => setEditAgent(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Version</label>
                  <Input
                    placeholder="v1.0"
                    value={editVersion}
                    onChange={(e) => setEditVersion(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium mb-1 block">System Prompt</label>
                <textarea
                  className="w-full h-32 p-3 rounded-md border bg-background font-mono text-sm resize-none"
                  placeholder="You are a helpful assistant..."
                  value={editSystemPrompt}
                  onChange={(e) => setEditSystemPrompt(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={handleSavePrompt} disabled={saving}>
                  {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                  Save Prompt
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Test Panel */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Play className="w-5 h-5" />
                Test Prompt
              </CardTitle>
              <CardDescription>Send a test message to see how your prompt responds</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Test Input</label>
                <textarea
                  className="w-full h-20 p-3 rounded-md border bg-background text-sm resize-none"
                  placeholder="Type a test message..."
                  value={testInput}
                  onChange={(e) => setTestInput(e.target.value)}
                />
              </div>

              <Button onClick={handleTestPrompt} disabled={testing} className="w-full">
                {testing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Zap className="w-4 h-4 mr-2" />}
                {testing ? 'Testing...' : 'Run Test'}
              </Button>

              {testOutput && (
                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium">Response</label>
                    {testMetrics && (
                      <div className="flex gap-2">
                        <Badge variant="outline" className="text-xs gap-1">
                          <Clock className="w-3 h-3" /> {testMetrics.latency_ms}ms
                        </Badge>
                        <Badge variant="outline" className="text-xs gap-1">
                          <Code className="w-3 h-3" /> {testMetrics.total_tokens} tokens
                        </Badge>
                        <Badge variant="outline" className="text-xs gap-1 border-green-500/30 text-green-500">
                          <Zap className="w-3 h-3" /> ${testMetrics.cost}
                        </Badge>
                      </div>
                    )}
                  </div>
                  <div className="p-4 rounded-md bg-muted/50 border">
                    <pre className="text-sm whitespace-pre-wrap font-mono">{testOutput}</pre>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
