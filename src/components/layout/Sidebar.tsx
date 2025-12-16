import { useState } from 'react';
import {
  LayoutDashboard,
  Brain,
  BarChart3,
  MessageSquare,
  Shield,
  Plug,
  Settings,
  ChevronLeft,
  ChevronRight,
  Zap,
  Activity,
  Eye,
  Bot
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: string;
  badgeVariant?: 'default' | 'success' | 'warning' | 'insights';
}

interface SidebarProps {
  activeSection: string;
  onSectionChange: (section: string) => void;
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
  { id: 'agents', label: 'Agents', icon: <Bot className="w-5 h-5" /> },
  { id: 'observability', label: 'Observability', icon: <Eye className="w-5 h-5" /> },
  { id: 'builder', label: 'Agent Builder', icon: <Bot className="w-5 h-5" />, badge: 'New', badgeVariant: 'insights' },
  { id: 'insights-tower', label: 'AI InsightsTower', icon: <Brain className="w-5 h-5" /> },
  { id: 'ai-lens', label: 'AI Lens', icon: <Zap className="w-5 h-5" /> },
  { id: 'memory', label: 'Context Engineering', icon: <Brain className="w-5 h-5" /> },
  { id: 'evaluation', label: 'Evaluation Metrics', icon: <BarChart3 className="w-5 h-5" /> },
  { id: 'prompts', label: 'Prompt Studio', icon: <MessageSquare className="w-5 h-5" /> },
  { id: 'governance', label: 'Agent Governance', icon: <Shield className="w-5 h-5" /> },
  { id: 'integrations', label: 'MCP Integrations', icon: <Plug className="w-5 h-5" /> },
  { id: 'connect-data', label: 'Connect Data', icon: <Plug className="w-5 h-5" /> },
  { id: 'settings', label: 'Settings', icon: <Settings className="w-5 h-5" /> },
];

import { useFeatureFlags } from '@/context/FeatureFlagContext';
import { useAuth } from '@/context/AuthContext';

export function Sidebar({ activeSection, onSectionChange }: SidebarProps) {
  const { isPageEnabled } = useFeatureFlags();
  const { logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        "h-screen bg-sidebar border-r border-sidebar-border flex flex-col transition-all duration-300",
        collapsed ? "w-20" : "w-64"
      )}
    >
      {/* Logo */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-sidebar-border">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Activity className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-semibold text-foreground">AI Reliability Platform</span>
          </div>
        )}
        {collapsed && (
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center mx-auto">
            <Activity className="w-5 h-5 text-primary-foreground" />
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-md hover:bg-sidebar-accent text-muted-foreground hover:text-foreground transition-colors"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto scrollbar-thin">
        {navItems.filter(item => isPageEnabled(item.id as any)).map((item) => (
          <button
            key={item.id}
            onClick={() => onSectionChange(item.id)}
            className={cn(
              "nav-item w-full",
              activeSection === item.id && "nav-item-active"
            )}
          >
            {item.icon}
            {!collapsed && (
              <>
                <span className="flex-1 text-left">{item.label}</span>
                {item.badge && (
                  <Badge className="text-[10px] px-1.5">
                    {item.badge}
                  </Badge>
                )}
              </>
            )}
          </button>
        ))}
      </nav>

      {/* Status Indicator */}
      <div className="p-3 border-t border-sidebar-border">
        <div className={cn(
          "flex items-center gap-3 px-3 py-2 rounded-lg bg-sidebar-accent",
          collapsed && "justify-center"
        )}>
          <div className="status-dot status-healthy" />
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-foreground truncate">System Active</p>
              <p className="text-[10px] text-muted-foreground">All systems operational</p>
            </div>
          )}
        </div>
      </div>

      {/* Logout */}
      <div className="p-3 border-t border-sidebar-border">
        <button
          onClick={logout}
          className={cn(
            "nav-item w-full text-red-400 hover:text-red-300 hover:bg-red-900/10",
            collapsed && "justify-center"
          )}
        >
          <div className="flex items-center gap-2">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-5 h-5"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" x2="9" y1="12" y2="12" />
            </svg>
            {!collapsed && <span>Logout</span>}
          </div>
        </button>
      </div>

    </aside>
  );
}
