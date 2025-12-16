import { Plug, CheckCircle, AlertCircle, Clock, ExternalLink, Settings, RefreshCw, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from '@/components/ui/use-toast';
import { apiFetch } from '@/lib/api';

interface Integration {
  id: string;
  name: string;
  description: string;
  logo_emoji: string;
  status: 'connected' | 'disconnected' | 'syncing';
  last_sync: string;
  events_processed: number;
  type: 'ticketing' | 'monitoring' | 'communication';
  base_url: string;
}

const statusConfig = {
  connected: { label: 'Connected', icon: CheckCircle, color: 'text-success', badge: 'success' as const },
  disconnected: { label: 'Disconnected', icon: AlertCircle, color: 'text-destructive', badge: 'critical' as const },
  syncing: { label: 'Syncing', icon: RefreshCw, color: 'text-warning', badge: 'warning' as const },
};

export function MCPIntegrations() {
  const [metrics, setMetrics] = useState({ total_calls: 0, error_rate: 0, latency_by_server: {} });
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();

  // Form State
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newType, setNewType] = useState('ticketing');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchMetrics();
    fetchIntegrations();
  }, []);

  const fetchMetrics = () => {
    fetch('http://localhost:8000/dashboard/metrics/mcp')
      .then(res => res.json())
      .then(data => setMetrics(data))
      .catch(err => console.error("Failed to fetch metrics", err));
  };

  const fetchIntegrations = () => {
    fetch('http://localhost:8000/integrations/')
      .then(res => res.json())
      .then(data => {
        setIntegrations(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to fetch integrations", err);
        setLoading(false);
      });
  };

  const handleConnect = async () => {
    if (!newName || !newUrl) {
      toast({ title: "Validation Error", description: "Name and URL are required.", variant: "destructive" });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`http://localhost:8000/integrations/connect?name=${encodeURIComponent(newName)}&base_url=${encodeURIComponent(newUrl)}&type=${encodeURIComponent(newType)}`, {
        method: 'POST',
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Failed to connect");
      }

      toast({ title: "Connected", description: `Successfully connected to ${newName}`, className: "bg-success/10 border-success/30 text-success" });
      setIsDialogOpen(false);
      setNewName('');
      setNewUrl('');
      fetchIntegrations(); // Refresh list
    } catch (error: any) {
      toast({ title: "Connection Failed", description: error.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const connectedCount = integrations.filter(i => i.status === 'connected').length;

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid grid-cols-4 gap-4">
        <div className="glass-panel p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Plug className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-mono font-semibold text-foreground">{metrics?.total_calls || 0}</p>
              <p className="text-xs text-muted-foreground">Total API Calls</p>
            </div>
          </div>
        </div>
        <div className="glass-panel p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-success/10">
              <CheckCircle className="w-5 h-5 text-success" />
            </div>
            <div>
              <p className="text-2xl font-mono font-semibold text-foreground">{((1 - (metrics?.error_rate || 0)) * 100).toFixed(1)}%</p>
              <p className="text-xs text-muted-foreground">Success Rate</p>
            </div>
          </div>
        </div>
        <div className="glass-panel p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-secondary/10">
              <Clock className="w-5 h-5 text-secondary" />
            </div>
            <div>
              <p className="text-2xl font-mono font-semibold text-foreground">{((metrics?.error_rate || 0) * 100).toFixed(1)}%</p>
              <p className="text-xs text-muted-foreground">Error Rate</p>
            </div>
          </div>
        </div>
        <div className="glass-panel p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-warning/10">
              <RefreshCw className="w-5 h-5 text-warning" />
            </div>
            <div>
              <p className="text-2xl font-mono font-semibold text-foreground">Live</p>
              <p className="text-xs text-muted-foreground">Monitoring Active</p>
            </div>
          </div>
        </div>
      </div>

      {/* Integration Cards */}
      <div className="glass-panel">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-foreground">MCP Tool Integrations</h3>
            <p className="text-sm text-muted-foreground">Connect with IT Service Management tools via MCP</p>
          </div>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="glow" size="sm">
                <Plug className="w-4 h-4 mr-2" />
                Add Integration
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Connect New Tool</DialogTitle>
                <DialogDescription>
                  Enter the details of your remote MCP server.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input placeholder="e.g. Corporate Jira" value={newName} onChange={e => setNewName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Base URL</Label>
                  <Input placeholder="http://localhost:8080" value={newUrl} onChange={e => setNewUrl(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select value={newType} onValueChange={setNewType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ticketing">Ticketing (Jira, ServiceNow)</SelectItem>
                      <SelectItem value="monitoring">Monitoring (PagerDuty, Datadog)</SelectItem>
                      <SelectItem value="communication">Communication (Slack, Teams)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                <Button onClick={handleConnect} disabled={submitting}>
                  {submitting && <RefreshCw className="w-4 h-4 mr-2 animate-spin" />}
                  Connect
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-2 gap-4 p-4">
          {integrations.length === 0 && !loading && (
            <div className="col-span-2 text-center py-10 text-muted-foreground">
              No integrations connected. Click "Add Integration" to start.
            </div>
          )}

          {integrations.map((integration) => {
            const config = statusConfig[integration.status] || statusConfig.disconnected;
            const StatusIcon = config.icon;

            return (
              <div
                key={integration.id}
                className={cn(
                  "p-4 rounded-lg border transition-all hover:border-primary/30",
                  integration.status === 'connected' ? 'border-success/30 bg-success/5' :
                    integration.status === 'syncing' ? 'border-warning/30 bg-warning/5' :
                      'border-border bg-card'
                )}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="text-3xl">{integration.logo_emoji}</div>
                    <div>
                      <h4 className="font-medium text-foreground">{integration.name}</h4>
                      <p className="text-xs text-muted-foreground">{integration.description}</p>
                    </div>
                  </div>
                  <Badge variant={config.badge} className="flex items-center gap-1">
                    <StatusIcon className={cn("w-3 h-3", integration.status === 'syncing' && "animate-spin")} />
                    {config.label}
                  </Badge>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-border">
                  <div className="text-xs text-muted-foreground">
                    <span>Last sync: </span>
                    <span className="text-foreground">{new Date(integration.last_sync).toLocaleTimeString()}</span>
                  </div>
                  {integration.status === 'connected' && (
                    <div className="text-xs text-muted-foreground">
                      <span className="font-mono text-primary">{integration.events_processed.toLocaleString()}</span>
                      <span> events</span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2 mt-3">
                  {integration.status === 'disconnected' ? (
                    <Button variant="outline" size="sm" className="flex-1">
                      Connect
                    </Button>
                  ) : (
                    <>
                      <Button variant="ghost" size="sm" className="flex-1">
                        <Settings className="w-4 h-4 mr-1" />
                        Configure
                      </Button>
                      <Button variant="ghost" size="sm" asChild>
                        <a href={integration.base_url} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      </Button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
