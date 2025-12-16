import { useState, useEffect } from 'react';
import { Bell, Search, User, Zap, Sun, Moon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface HeaderProps {
  title: string;
  subtitle?: string;
}

export function Header({ title, subtitle }: HeaderProps) {
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    // Check for saved preference or system preference
    const saved = localStorage.getItem('theme');
    if (saved === 'light') {
      setIsDark(false);
      document.documentElement.classList.add('light');
    }
  }, []);

  const isDemoMode = localStorage.getItem('demoMode') === 'true' || import.meta.env.VITE_DEMO_MODE === 'true';

  const handleDemoToggle = () => {
    // If we are on port 8012 (Main App), go to 8025 (Demo App)
    if (window.location.port === '8012') {
      window.open('http://localhost:8025', '_blank');
      return;
    }

    // If on 8025, we are already in demo mode. Maybe go back or reload?
    if (window.location.port === '8025') {
      // Optional: redirect back to 8012
      // window.location.href = 'http://localhost:8012';
      window.location.reload();
      return;
    }

    const newMode = !isDemoMode;
    localStorage.setItem('demoMode', String(newMode));
    window.location.reload();
  };

  const toggleTheme = () => {
    if (isDark) {
      document.documentElement.classList.add('light');
      localStorage.setItem('theme', 'light');
    } else {
      document.documentElement.classList.remove('light');
      localStorage.setItem('theme', 'dark');
    }
    setIsDark(!isDark);
  };

  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      console.log('Searching for:', (e.target as HTMLInputElement).value);
      // Placeholder for actual search logic
      const query = (e.target as HTMLInputElement).value;
      if (query.trim()) {
        // Dispatch custom event or callback
        // For now, visual feedback
        // alert(`Search functionality for "${query}" is coming soon!`);
        console.log("Search query", query);
      }
    }
  };

  return (
    <header className="h-16 border-b border-border bg-card/50 backdrop-blur-sm flex items-center justify-between px-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search agents, prompts..."
            onKeyDown={handleSearch}
            className="h-9 w-64 pl-9 pr-4 rounded-lg bg-muted/50 border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all"
          />
          <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">⌘K</kbd>
        </div>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg hover:bg-muted transition-colors"
          title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {isDark ? (
            <Sun className="w-5 h-5 text-muted-foreground hover:text-warning" />
          ) : (
            <Moon className="w-5 h-5 text-muted-foreground hover:text-primary" />
          )}
        </button>

        {/* Demo Mode Toggle Removed as per request */}
        {/* <Button
          variant={isDemoMode ? "default" : "outline"}
          size="sm"
          className={isDemoMode ? "bg-indigo-600 hover:bg-indigo-700" : ""}
          onClick={handleDemoToggle}
        >
          {isDemoMode ? "Exit Demo" : "Demo Mode"}
        </Button> */}

        {/* Quick Actions */}
        <Button
          variant="glow"
          size="sm"
          className="gap-2"
          onClick={() => window.open(`http://${window.location.hostname}:8020`, '_blank')}
        >
          <Zap className="w-4 h-4" />
          Launch Demo App
        </Button>

        {/* Notifications */}
        <button className="relative p-2 rounded-lg hover:bg-muted transition-colors">
          <Bell className="w-5 h-5 text-muted-foreground" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-destructive rounded-full" />
        </button>

        {/* User */}
        <div className="flex items-center gap-3 pl-4 border-l border-border">
          <div className="text-right">
            <p className="text-sm font-medium text-foreground">Admin User</p>
            <p className="text-xs text-muted-foreground">Platform Admin</p>
          </div>
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
            <User className="w-5 h-5 text-primary-foreground" />
          </div>
        </div>
      </div>
    </header>
  );
}

