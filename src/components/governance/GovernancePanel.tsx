import { apiFetch } from '@/lib/api';
import { useState, useEffect } from 'react';
import { Shield, AlertTriangle, UserCheck, FileText, Lock, Eye, Plus, X, Loader2, Code, Copy, Check, ChevronsUpDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { useToast } from '@/components/ui/use-toast';

interface Policy {
  id: string;
  name: string;
  description: string;
  type: 'guardrail' | 'boundary' | 'hitl' | 'audit';
  enabled: boolean;
  applied_to: string[];
  config?: Record<string, any>;
}

interface AuditLog {
  id: string;
  action: string;
  agent: string;
  user: string;
  timestamp: string;
  status: 'success' | 'blocked' | 'review';
}

const typeIcons = {
  guardrail: Shield,
  boundary: Lock,
  hitl: UserCheck,
  audit: FileText,
};

const typeColors = {
  guardrail: 'text-primary bg-primary/10',
  boundary: 'text-warning bg-warning/10',
  hitl: 'text-secondary bg-secondary/10',
  audit: 'text-muted-foreground bg-muted',
};

const INTEGRATION_CODE = `# Install the AgentOps SDK
pip install agentops-sdk

# In your agent code:
from aireliability import PolicyEnforcer

# Initialize with your platform URL
enforcer = PolicyEnforcer(
    api_url="http://localhost:8000",
    agent_name="MyAgent"
)

# Option 1: Decorator pattern
@enforcer.apply_policies
def my_agent_function(input_text):
    response = llm.chat(input_text)
    return response  # Policies auto-applied

# Option 2: Explicit evaluation
def process_request(input_text):
    # Pre-check policies before action
    pre_check = enforcer.evaluate(
        action="process_incident",
        input_text=input_text
    )
    
    if not pre_check["allowed"]:
        return {"error": f"Blocked by: {pre_check['blocked_by']}"}
    
    if pre_check["requires_approval"]:
        # Wait for human approval
        enforcer.request_approval(action="process_incident")
    
    # Execute your logic
    response = llm.chat(input_text)
    
    # Post-check and apply modifications (PII masking, etc.)
    result = enforcer.evaluate(
        action="process_incident",
        output_text=response
    )
    
    return result["modified_output"]`;

export function GovernancePanel() {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showCodePanel, setShowCodePanel] = useState(false);
  const [copied, setCopied] = useState(false);
  const [templates, setTemplates] = useState<Record<string, any>>({});
  const [agents, setAgents] = useState<Array<{ name: string, type: string, status: string }>>([]);
  const [filterAgent, setFilterAgent] = useState<string>('all');
  const [newPolicy, setNewPolicy] = useState({
    name: '', description: '', type: 'guardrail', selectedAgents: ['All Agents']
  });
  const [showAgentSelect, setShowAgentSelect] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchPolicies();
    fetchAuditLogs();
    fetchTemplates();
    fetchAgents();
  }, []);

  const fetchPolicies = async () => {
    try {
      const data = await apiFetch('/governance/policies');
      setPolicies(data);
    } catch (e) {
      console.error("Failed to load policies", e);
    }
  };

  const fetchAuditLogs = async () => {
    try {
      const data = await apiFetch('/governance/audit-logs?limit=10');
      setAuditLogs(data);
    } catch (e) {
      console.error("Failed to load audit logs", e);
    }
  };

  const fetchTemplates = async () => {
    try {
      const data = await apiFetch('/governance/policies/templates');
      setTemplates(data);
    } catch (e) {
      console.error("Failed to load templates", e);
    }
  };

  const fetchAgents = async () => {
    try {
      const data = await apiFetch('/governance/agents');
      setAgents(data);
    } catch (e) {
      console.error("Failed to load agents", e);
    }
  };

  const togglePolicy = async (id: string, enabled: boolean) => {
    try {
      await apiFetch(`/governance/policies/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ enabled })
      });
      setPolicies(prev => prev.map(p => p.id === id ? { ...p, enabled } : p));
      toast({ title: "Policy Updated", description: `Policy ${enabled ? 'enabled' : 'disabled'}` });
    } catch (error) {
      toast({ title: "Error", description: "Failed to update policy", variant: "destructive" });
    }
  };

  const createPolicy = async () => {
    setLoading(true);
    try {
      const template = templates[newPolicy.type === 'guardrail' ? 'pii_masking' :
        newPolicy.type === 'boundary' ? 'token_limit' :
          newPolicy.type === 'hitl' ? 'hitl_approval' : 'audit_logging'];

      await fetch('http://localhost:8000/governance/policies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newPolicy.name || template?.name || 'New Policy',
          description: newPolicy.description || template?.description || '',
          type: newPolicy.type,
          config: template?.config || {},
          applied_to: newPolicy.selectedAgents,
          enabled: true
        })
      });

      toast({ title: "Policy Created", description: "New governance policy added" });
      setShowAddModal(false);
      setNewPolicy({ name: '', description: '', type: 'guardrail', selectedAgents: ['All Agents'] });
      fetchPolicies();
    } catch (error) {
      toast({ title: "Error", description: "Failed to create policy", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const deletePolicy = async (id: string) => {
    try {
      await fetch(`http://localhost:8000/governance/policies/${id}`, { method: 'DELETE' });
      setPolicies(prev => prev.filter(p => p.id !== id));
      toast({ title: "Policy Deleted" });
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete policy", variant: "destructive" });
    }
  };

  const copyCode = () => {
    navigator.clipboard.writeText(INTEGRATION_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const applyTemplate = (templateKey: string) => {
    const template = templates[templateKey];
    if (template) {
      setNewPolicy({
        name: template.name,
        description: template.description,
        type: template.type,
        selectedAgents: ['All Agents']
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Agent Governance</h2>
          <p className="text-muted-foreground">Policies, guardrails, and audit controls</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowCodePanel(!showCodePanel)}>
            <Code className="w-4 h-4 mr-2" />
            Integration Code
          </Button>
          <Button onClick={() => setShowAddModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Add Policy
          </Button>
        </div>
      </div>

      {/* Integration Code Panel */}
      {showCodePanel && (
        <Card className="border-primary/30">
          <CardHeader className="pb-3">
            <div className="flex justify-between items-center">
              <CardTitle className="text-lg flex items-center gap-2">
                <Code className="w-5 h-5" />
                SDK Integration
              </CardTitle>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={copyCode}>
                  {copied ? <Check className="w-4 h-4 mr-1" /> : <Copy className="w-4 h-4 mr-1" />}
                  {copied ? 'Copied!' : 'Copy'}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setShowCodePanel(false)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <CardDescription>Add this code to your agent to enforce governance policies</CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-sm font-mono">
              <code>{INTEGRATION_CODE}</code>
            </pre>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-3 gap-6">
        {/* Policies */}
        <div className="col-span-2 glass-panel">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">Governance Policies</h3>
              <p className="text-sm text-muted-foreground">{policies.length} policies configured</p>
            </div>
            <select
              className="p-2 rounded-md border bg-background text-sm"
              value={filterAgent}
              onChange={(e) => setFilterAgent(e.target.value)}
            >
              <option value="all">All Agents</option>
              {agents.map((agent) => (
                <option key={agent.name} value={agent.name}>{agent.name}</option>
              ))}
            </select>
          </div>

          <div className="divide-y divide-border max-h-[500px] overflow-y-auto">
            {policies
              .filter(policy => filterAgent === 'all' || policy.applied_to?.includes(filterAgent) || policy.applied_to?.includes('All Agents'))
              .map((policy) => {
                const Icon = typeIcons[policy.type] || Shield;

                return (
                  <div key={policy.id} className="p-4 hover:bg-muted/20 transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <div className={cn("p-2 rounded-lg", typeColors[policy.type])}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-medium">{policy.name}</h4>
                            <Badge variant="muted" className="text-[10px]">{policy.type.toUpperCase()}</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">{policy.description}</p>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">Applied to:</span>
                            {policy.applied_to?.map((agent, i) => (
                              <Badge key={i} variant="outline" className="text-[10px]">{agent}</Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={policy.enabled}
                          onCheckedChange={(checked) => togglePolicy(policy.id, checked)}
                        />
                        <Button variant="ghost" size="icon" onClick={() => deletePolicy(policy.id)}>
                          <X className="w-4 h-4 text-muted-foreground hover:text-destructive" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>

        {/* Audit Logs */}
        <div className="glass-panel">
          <div className="p-4 border-b border-border">
            <h3 className="text-lg font-semibold">Audit Logs</h3>
            <p className="text-sm text-muted-foreground">Recent agent activities</p>
          </div>

          <div className="divide-y divide-border max-h-[500px] overflow-y-auto">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-3">
                <div className="flex items-center justify-between mb-1">
                  <Badge
                    variant={log.status === 'success' ? 'success' : log.status === 'blocked' ? 'critical' : 'warning'}
                    className="text-[10px]"
                  >
                    {log.status}
                  </Badge>
                  <span className="text-xs text-muted-foreground">{log.timestamp}</span>
                </div>
                <p className="text-sm mb-1">{log.action}</p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-mono text-primary">{log.agent}</span>
                  <span>{log.user}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="p-3 border-t border-border">
            <Button variant="outline" size="sm" className="w-full">View All Logs</Button>
          </div>
        </div>
      </div>

      {/* Add Policy Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-2xl max-h-[90vh] flex flex-col">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Add Governance Policy</CardTitle>
              <CardDescription className="text-sm">Create a new policy to control agent behavior</CardDescription>
            </CardHeader>
            <CardContent className="overflow-y-auto flex-1 space-y-3">
              {/* Quick Templates */}
              <div>
                <label className="text-sm font-medium mb-2 block">Quick Templates</label>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(templates).map(([key, template]: [string, any]) => (
                    <Button key={key} variant="outline" size="sm" className="h-7 text-xs" onClick={() => applyTemplate(key)}>
                      {template.name}
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium mb-1 block">Policy Name</label>
                <Input
                  placeholder="e.g., PII Data Masking"
                  value={newPolicy.name}
                  onChange={(e) => setNewPolicy(prev => ({ ...prev, name: e.target.value }))}
                  className="h-9"
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-1 block">Description</label>
                <Input
                  placeholder="What does this policy do?"
                  value={newPolicy.description}
                  onChange={(e) => setNewPolicy(prev => ({ ...prev, description: e.target.value }))}
                  className="h-9"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">Type</label>
                  <select
                    className="w-full h-9 px-3 py-1 text-sm rounded-md border bg-background"
                    value={newPolicy.type}
                    onChange={(e) => setNewPolicy(prev => ({ ...prev, type: e.target.value }))}
                  >
                    <option value="guardrail">Guardrail (Safety)</option>
                    <option value="boundary">Boundary (Limits)</option>
                    <option value="hitl">Human-in-the-Loop</option>
                    <option value="audit">Audit (Logging)</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Apply To</label>
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-2 mb-2">
                      {newPolicy.selectedAgents.length === 0 && (
                        <span className="text-sm text-muted-foreground italic">No agents selected</span>
                      )}
                      {newPolicy.selectedAgents.map(agentName => (
                        <Badge key={agentName} variant="secondary" className="h-5 gap-1">
                          {agentName}
                          <X
                            className="w-3 h-3 cursor-pointer hover:text-destructive"
                            onClick={() => {
                              const newSelection = newPolicy.selectedAgents.filter(a => a !== agentName);
                              setNewPolicy(prev => ({ ...prev, selectedAgents: newSelection }));
                            }}
                          />
                        </Badge>
                      ))}
                    </div>

                    <Popover open={showAgentSelect} onOpenChange={setShowAgentSelect}>
                      <PopoverTrigger asChild>
                        <Button variant="outline" role="combobox" aria-expanded={showAgentSelect} className="w-full justify-between h-9">
                          <span className="truncate text-muted-foreground font-normal">
                            {newPolicy.selectedAgents.length > 0 ? "Add more agents..." : "Select agents..."}
                          </span>
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[400px] p-0" align="start">
                        <Command>
                          <CommandInput placeholder="Search agents..." />
                          <CommandList>
                            <CommandEmpty>No agent found.</CommandEmpty>
                            <CommandGroup>
                              <CommandItem
                                value="All Agents"
                                onSelect={() => {
                                  setNewPolicy(prev => ({ ...prev, selectedAgents: ['All Agents'] }));
                                  setShowAgentSelect(false);
                                }}
                              >
                                <Check className={cn("mr-2 h-4 w-4", newPolicy.selectedAgents.includes('All Agents') ? "opacity-100" : "opacity-0")} />
                                All Agents
                              </CommandItem>
                              {agents.map((agent) => (
                                <CommandItem
                                  key={agent.name}
                                  value={agent.name}
                                  onSelect={() => {
                                    let newSelection = [...newPolicy.selectedAgents];
                                    if (newSelection.includes('All Agents')) {
                                      newSelection = []; // Clear All Agents if selecting specific
                                    }

                                    if (newSelection.includes(agent.name)) {
                                      newSelection = newSelection.filter(a => a !== agent.name);
                                    } else {
                                      newSelection.push(agent.name);
                                    }
                                    setNewPolicy(prev => ({ ...prev, selectedAgents: newSelection }));
                                  }}
                                >
                                  <Check className={cn("mr-2 h-4 w-4", newPolicy.selectedAgents.includes(agent.name) ? "opacity-100" : "opacity-0")} />
                                  {agent.name}
                                  <span className="ml-auto text-xs text-muted-foreground capitalize">{agent.type}</span>
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              </div>
            </CardContent>
            <div className="p-4 border-t flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowAddModal(false)}>Cancel</Button>
              <Button size="sm" onClick={createPolicy} disabled={loading}>
                {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                Create Policy
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
