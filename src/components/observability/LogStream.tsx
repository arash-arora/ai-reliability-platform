import { useState } from 'react';
import {
  Search,
  Filter,
  AlertCircle,
  AlertTriangle,
  Info,
  Bug,
  Clock,
  ChevronDown,
  ChevronRight,
  Layers
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { apiFetch } from '@/lib/api';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

interface LogEntry {
  timestamp: string;
  service: string;
  level: string;
  message: string;
}

interface LogGroup {
  trace_id: string;
  log_count: number;
  first_log: string;
  last_log: string;
  logs: LogEntry[];
}

const levelConfig = {
  INFO: { icon: Info, color: 'text-primary', bg: 'bg-primary/10', badge: 'default' as const },
  WARN: { icon: AlertTriangle, color: 'text-warning', bg: 'bg-warning/10', badge: 'warning' as const },
  ERROR: { icon: AlertCircle, color: 'text-destructive', bg: 'bg-destructive/10', badge: 'destructive' as const },
  DEBUG: { icon: Bug, color: 'text-muted-foreground', bg: 'bg-muted', badge: 'secondary' as const },
};

export function LogStream() {
  const [selectedLevels, setSelectedLevels] = useState<string[]>(['INFO', 'WARN', 'ERROR', 'DEBUG']);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch grouped logs
  const { data: logGroups = [] } = useQuery<LogGroup[]>({
    queryKey: ['logs-grouped'],
    queryFn: async () => {
      return apiFetch('/observability/logs/grouped');
    },
    refetchInterval: 10000 // Poll every 10 seconds
  });

  const toggleGroup = (traceId: string) => {
    const newExpanded = new Set(expandedGroups);
    if (newExpanded.has(traceId)) {
      newExpanded.delete(traceId);
    } else {
      newExpanded.add(traceId);
    }
    setExpandedGroups(newExpanded);
  };

  const toggleLevel = (level: string) => {
    setSelectedLevels(prev =>
      prev.includes(level)
        ? prev.filter(l => l !== level)
        : [...prev, level]
    );
  };

  // Filter groups by search term
  const filteredGroups = logGroups.filter(group =>
    group.trace_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    group.logs.some(log => log.message.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="glass-panel">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <h3 className="font-semibold text-foreground">Logs by Workflow</h3>
            <div className="flex items-center gap-2 flex-wrap">
              {Object.entries(levelConfig).map(([level, config]) => {
                const Icon = config.icon;
                const isActive = selectedLevels.includes(level);
                return (
                  <button
                    key={level}
                    onClick={() => toggleLevel(level)}
                    className={cn(
                      "flex items-center gap-1.5 px-2 py-1 rounded text-xs font-medium transition-all",
                      isActive ? config.bg : "bg-muted/30 opacity-50"
                    )}
                  >
                    <Icon className={cn("w-3 h-3", isActive ? config.color : "text-muted-foreground")} />
                    <span className={isActive ? config.color : "text-muted-foreground"}>
                      {level}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="relative w-full sm:w-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search logs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-8 w-full sm:w-48 pl-9 pr-4 rounded-lg bg-muted/50 border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
        </div>
      </div>

      {/* Grouped Logs */}
      <div className="max-h-[500px] overflow-y-auto scrollbar-thin">
        {filteredGroups.length > 0 ? (
          <div className="divide-y divide-border">
            {filteredGroups.map((group) => {
              const isExpanded = expandedGroups.has(group.trace_id);
              const filteredLogs = group.logs.filter(log => selectedLevels.includes(log.level));

              return (
                <div key={group.trace_id} className="transition-colors hover:bg-muted/20">
                  <div
                    className="p-3 cursor-pointer flex items-center gap-3"
                    onClick={() => toggleGroup(group.trace_id)}
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    )}

                    <Layers className="h-4 w-4 shrink-0 text-primary" />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-mono font-medium truncate">{group.trace_id}</p>
                        <Badge variant="outline" className="shrink-0">{group.log_count} logs</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(group.first_log).toLocaleString()} - {new Date(group.last_log).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-border bg-muted/10">
                      <div className="divide-y divide-border/50">
                        {filteredLogs.map((log, idx) => {
                          const config = levelConfig[log.level as keyof typeof levelConfig] || levelConfig.INFO;
                          const Icon = config.icon;

                          return (
                            <div key={idx} className="p-3 hover:bg-accent/30 transition-colors">
                              <div className="flex items-start gap-3">
                                <div className={cn("p-1 rounded shrink-0", config.bg)}>
                                  <Icon className={cn("w-3 h-3", config.color)} />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap mb-1">
                                    <Badge variant={config.badge} className="text-[10px] shrink-0">
                                      {log.level}
                                    </Badge>
                                    <span className="text-xs font-medium text-primary">{log.service}</span>
                                    <span className="text-xs text-muted-foreground">
                                      {new Date(log.timestamp).toLocaleTimeString()}
                                    </span>
                                  </div>
                                  <p className="text-sm text-foreground break-words font-mono">{log.message}</p>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Layers className="w-12 h-12 text-muted-foreground mb-3" />
            <p className="text-sm text-muted-foreground">
              {searchTerm ? 'No logs match your search' : 'No log groups found'}
            </p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
        <span>Showing {filteredGroups.length} workflow groups</span>
        <Button variant="ghost" size="sm" className="text-xs">
          Refresh
        </Button>
      </div>
    </div>
  );
}
