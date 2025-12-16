import React, { createContext, useContext, useState, useEffect } from 'react';

import { useAuth } from './AuthContext';

type PageId = 'dashboard' | 'observability' | 'insights-tower' | 'evaluation' | 'datasets' | 'prompts' | 'governance' | 'integrations' | 'ai-lens' | 'memory' | 'connect-data' | 'settings' | 'agents' | 'builder';

interface FeatureFlagContextType {
    enabledPages: Record<PageId, boolean>;
    readOnlyConfig: Record<PageId, boolean>;
    togglePage: (pageId: PageId) => void;
    toggleReadOnlyAccess: (pageId: PageId) => void;
    isPageEnabled: (pageId: PageId) => boolean;
}

const defaultEnabledPages: Record<PageId, boolean> = {
    'dashboard': true,
    'observability': true,
    'insights-tower': true,
    'evaluation': true,
    'datasets': true,
    'prompts': true,
    'governance': true,
    'integrations': true,
    'ai-lens': true,
    'memory': true,
    'connect-data': true,
    'agents': true,
    'builder': true,
    'settings': true
};

const defaultReadOnlyConfig: Record<PageId, boolean> = {
    ...defaultEnabledPages,
    'settings': false,         // Default: viewers can't see settings
    'governance': false,       // Default: viewers can't see governance
    'connect-data': false,     // Default: viewers can't connect data
    'integrations': false      // Default: viewers can't manage integrations
};

const FeatureFlagContext = createContext<FeatureFlagContextType | undefined>(undefined);

export function FeatureFlagProvider({ children }: { children: React.ReactNode }) {
    const { user } = useAuth();

    const [enabledPages, setEnabledPages] = useState<Record<PageId, boolean>>(() => {
        const saved = localStorage.getItem('featureFlags');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                // Merge with defaults to ensure new keys (like 'agents', 'builder') are picked up
                return { ...defaultEnabledPages, ...parsed, builder: true };
            } catch (e) {
                return defaultEnabledPages;
            }
        }
        return defaultEnabledPages;
    });

    const [readOnlyConfig, setReadOnlyConfig] = useState<Record<PageId, boolean>>(() => {
        const saved = localStorage.getItem('readOnlyConfig');
        return saved ? JSON.parse(saved) : defaultReadOnlyConfig;
    });

    useEffect(() => {
        localStorage.setItem('featureFlags', JSON.stringify(enabledPages));
    }, [enabledPages]);

    useEffect(() => {
        localStorage.setItem('readOnlyConfig', JSON.stringify(readOnlyConfig));
    }, [readOnlyConfig]);

    const togglePage = (pageId: PageId) => {
        setEnabledPages(prev => ({
            ...prev,
            [pageId]: !prev[pageId]
        }));
    };

    const toggleReadOnlyAccess = (pageId: PageId) => {
        setReadOnlyConfig(prev => ({
            ...prev,
            [pageId]: !prev[pageId]
        }));
    };

    const isPageEnabled = (pageId: PageId) => {
        // 1. Check if globally enabled
        if (!enabledPages[pageId]) return false;

        // 2. If no user logged in, assume enabled (or handle as restricted)
        // For this app, we rely on Auth wrapper, but just in case:
        if (!user) return enabledPages[pageId];

        // 3. Developer sees everything that is enabled
        if (user.role === 'developer') return true;

        // 4. Read-only user checks readOnlyConfig
        if (user.role === 'read-only') {
            // Special case: Settings always hidden for read-only unless explicitly allowed (but usually hidden)
            if (pageId === 'settings') return false;
            return !!readOnlyConfig[pageId];
        }

        return false;
    };

    return (
        <FeatureFlagContext.Provider value={{
            enabledPages,
            readOnlyConfig,
            togglePage,
            toggleReadOnlyAccess,
            isPageEnabled
        }}>
            {children}
        </FeatureFlagContext.Provider>
    );
}

export function useFeatureFlags() {
    const context = useContext(FeatureFlagContext);
    if (context === undefined) {
        throw new Error('useFeatureFlags must be used within a FeatureFlagProvider');
    }
    return context;
}
