import { useState } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Header } from '@/components/layout/Header';
import { DashboardSection } from '@/components/sections/DashboardSection';
import { AILensSection } from '@/components/lens/AILensSection';
import { MemorySection } from '@/components/memory/MemorySection';
import { EvaluationSection } from '@/components/sections/EvaluationSection';
import { ObservabilitySection } from '@/components/sections/ObservabilitySection';
import { DataOnboarding } from '@/components/onboarding/DataOnboarding';
import { PromptStudio } from '@/components/prompts/PromptStudio';
import { GovernancePanel } from '@/components/governance/GovernancePanel';
import { MCPIntegrations } from '@/components/integrations/MCPIntegrations';
import { InsightsTower } from '@/components/dashboard/InsightsTower';
import { SettingsPage } from '@/components/settings/SettingsPage';
import { DatasetPanel } from '@/components/datasets/DatasetPanel';
import { AgentControlPlane } from '@/components/agents/AgentControlPlane';
import AgentBuilder from './AgentBuilder';

const sectionConfig: Record<string, { title: string; subtitle: string }> = {
  'dashboard': { title: 'Dashboard', subtitle: 'Real-time observability overview' },
  'observability': { title: 'Observability', subtitle: 'Traces, logs, and service health monitoring' },
  'builder': { title: 'Agent Builder', subtitle: 'Low-Code Agent Prototyping Environment' }, // New Access
  'insights-tower': { title: 'AI InsightsTower', subtitle: 'Meta-agent self-improvement system' },
  'evaluation': { title: 'Evaluation Metrics', subtitle: 'Multi-layer performance analysis' },
  'agents': { title: 'Agent Control Plane', subtitle: 'Manage and deploy AI agents' },
  'datasets': { title: 'Dataset Management', subtitle: 'Generate and manage evaluation datasets' },
  'prompts': { title: 'Prompt Studio', subtitle: 'Manage and test agent prompts' },
  'governance': { title: 'Agent Governance', subtitle: 'Policies, guardrails, and audit' },
  'integrations': { title: 'MCP Integrations', subtitle: 'IT Service Management connections' },
  'ai-lens': { title: 'AI Lens', subtitle: 'Deep trace analysis and failure clustering' },
  'memory': { title: 'Agent Memory', subtitle: 'Manage semantic memory and knowledge' },
  'settings': { title: 'Settings', subtitle: 'Manage platform configurations' },
};

import { useEffect } from 'react';
import { useFeatureFlags } from '@/context/FeatureFlagContext';
import { cn } from '@/lib/utils'; // Import cn

const Index = () => {
  const [activeSection, setActiveSection] = useState('dashboard');
  const { isPageEnabled } = useFeatureFlags();

  useEffect(() => {
    if (!isPageEnabled(activeSection as any)) {
      setActiveSection('dashboard');
    }
  }, [activeSection, isPageEnabled]);

  const config = sectionConfig[activeSection] || sectionConfig['dashboard'];

  const renderSection = () => {
    switch (activeSection) {
      case 'dashboard':
        return <DashboardSection />;
      case 'observability':
        return <ObservabilitySection />;
      case 'builder':
        return <AgentBuilder />;
      case 'connect-data':
        return <DataOnboarding onNavigate={setActiveSection} />;
      case 'insights-tower':
        return <InsightsTower />;
      case 'evaluation':
        return <EvaluationSection />;
      case 'agents':
        return <AgentControlPlane />;
      case 'datasets':
        return <DatasetPanel />;
      case 'prompts':
        return <PromptStudio />;
      case 'governance':
        return <GovernancePanel />;
      case 'integrations':
        return <MCPIntegrations />;
      case 'ai-lens':
        return <AILensSection />;
      case 'memory':
        return <MemorySection />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardSection />;
    }
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar activeSection={activeSection} onSectionChange={setActiveSection} />

      <main className="flex-1 flex flex-col overflow-hidden">
        <Header title={config.title} subtitle={config.subtitle} />

        <div className={cn(
          "flex-1 overflow-y-auto scrollbar-thin", // Base classes
          activeSection === 'builder' ? "p-0 overflow-hidden" : "p-6" // Conditional padding/overflow
        )}>
          <div className={cn(
            "animate-fade-in",
            activeSection === 'builder' ? "h-full" : "" // Ensure builder takes full height
          )}>
            {renderSection()}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Index;
