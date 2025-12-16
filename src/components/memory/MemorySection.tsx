import { apiFetch } from '@/lib/api';
import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Brain, Search, Plus, User, Code, Copy, Check, TrendingUp, Database, Users, Clock, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { useToast } from "@/components/ui/use-toast";

const INTEGRATION_CODE = `import requests

PLATFORM_URL = "http://localhost:8000"

# Save memory after agent interaction
def save_to_memory(user_id: str, text: str):
    response = requests.post(f"{PLATFORM_URL}/memory/add", json={
        "user_id": user_id,
        "text": text,
        "metadata": {"source": "agent"}
    })
    return response.json()

# Search memories before responding
def search_memory(user_id: str, query: str, limit: int = 3):
    response = requests.post(f"{PLATFORM_URL}/memory/search", json={
        "user_id": user_id,
        "query": query,
        "limit": limit
    })
    return response.json()

# Example usage:
# context = search_memory("user_123", "user preferences")
# save_to_memory("user_123", "User likes dark mode")`;

export function MemorySection() {
    const [memoryText, setMemoryText] = useState("");
    const [userId, setUserId] = useState("user_default");
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [copied, setCopied] = useState(false);
    const [stats, setStats] = useState<any>(null);
    const { toast } = useToast();

    const [users, setUsers] = useState<string[]>([]);
    const [openCombobox, setOpenCombobox] = useState(false);

    useEffect(() => {
        fetchStats();
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            const data = await apiFetch('/memory/users');
            setUsers(data);
            // Auto-select demo user if available
            if (data.includes('user_demo_stream_01')) {
                setUserId('user_demo_stream_01');
            }
        } catch (e) {
            console.error("Failed to load users", e);
        }
    };

    const fetchStats = async () => {
        try {
            const data = await apiFetch('/memory/stats');
            setStats(data);
        } catch (e) {
            console.error("Failed to load stats", e);
        }
    };

    const handleAddMemory = async () => {
        try {
            const data = await apiFetch('/memory/add', {
                method: 'POST',
                body: JSON.stringify({
                    user_id: userId,
                    text: memoryText,
                    metadata: { source: "ui_manual_entry" }
                })
            });

            // apiFetch throws if not ok, so if we get here it succeeded
            if (data.status === 'success') {
                toast({ title: "Memory Added", description: "Agent memory updated successfully." });
                setMemoryText("");
                fetchStats(); // Refresh stats after adding memory
            } else {
                throw new Error("Failed to add memory");
            }
        } catch (error) {
            toast({ title: "Error", description: "Could not add memory.", variant: "destructive" });
        }
    };

    const handleSearch = async () => {
        try {
            const response = await fetch('http://localhost:8000/memory/search', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: userId,
                    query: searchQuery,
                    limit: 5
                })
            });

            const data = await response.json();
            setSearchResults(data);
        } catch (error) {
            console.error("Search failed", error);
        }
    };

    const handleCopyCode = () => {
        navigator.clipboard.writeText(INTEGRATION_CODE);
        setCopied(true);
        toast({ title: "Copied!", description: "Integration code copied to clipboard." });
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Agent Memory</h2>
                    <p className="text-muted-foreground">Manage long-term semantic knowledge for your agents.</p>
                </div>
            </div>

            {/* Statistics Cards */}
            {stats && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                                <Database className="w-4 h-4" />
                                Total Memories
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.total_memories}</div>
                            <p className="text-xs text-muted-foreground mt-1">Stored in vector DB</p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                                <TrendingUp className="w-4 h-4" />
                                Active Memories
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.active_memories}</div>
                            <p className="text-xs text-muted-foreground mt-1">Currently accessible</p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                                <Users className="w-4 h-4" />
                                Unique Users
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.unique_users}</div>
                            <p className="text-xs text-muted-foreground mt-1">Agents/users tracked</p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                                <Clock className="w-4 h-4" />
                                Avg Search Time
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.avg_search_time_ms.toFixed(1)}ms</div>
                            <p className="text-xs text-muted-foreground mt-1">{stats.total_searches} total searches</p>
                        </CardContent>
                    </Card>
                </div>
            )}

            {/* Memory Growth Chart */}
            {stats && stats.memory_growth && stats.memory_growth.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Memory Growth (Last 7 Days)</CardTitle>
                        <CardDescription>Daily memory creation trend</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-end justify-between h-32 gap-2">
                            {stats.memory_growth.map((day: any, idx: number) => (
                                <div key={idx} className="flex-1 flex flex-col items-center gap-2">
                                    <div className="w-full bg-primary/20 rounded-t" style={{ height: `${(day.count / 35) * 100}%`, minHeight: '4px' }}>
                                        <div className="w-full bg-primary rounded-t h-full" />
                                    </div>
                                    <span className="text-xs text-muted-foreground">{day.date}</span>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                {/* Add Memory Form */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Plus className="w-5 h-5" /> Add New Memory</CardTitle>
                        <CardDescription>Manually inject knowledge into the active agent's context.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Agent/User ID</label>
                            <Popover open={openCombobox} onOpenChange={setOpenCombobox}>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        role="combobox"
                                        aria-expanded={openCombobox}
                                        className="w-full justify-between"
                                    >
                                        {userId
                                            ? users.find((u) => u === userId) || userId
                                            : "Select or type user..."}
                                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-[300px] p-0">
                                    <Command>
                                        <CommandInput
                                            placeholder="Search or enter new ID..."
                                            value={userId}
                                            onValueChange={setUserId}
                                        />
                                        <CommandList>
                                            <CommandEmpty>
                                                <div className="p-2 text-sm text-muted-foreground">
                                                    No user found. Start typing to create '{userId}'.
                                                </div>
                                            </CommandEmpty>
                                            <CommandGroup heading="Existing Users">
                                                {users.map((u) => (
                                                    <CommandItem
                                                        key={u}
                                                        value={u}
                                                        onSelect={(currentValue) => {
                                                            setUserId(currentValue === userId ? "" : currentValue);
                                                            setOpenCombobox(false);
                                                        }}
                                                    >
                                                        <Check
                                                            className={cn(
                                                                "mr-2 h-4 w-4",
                                                                userId === u ? "opacity-100" : "opacity-0"
                                                            )}
                                                        />
                                                        {u}
                                                    </CommandItem>
                                                ))}
                                            </CommandGroup>
                                        </CommandList>
                                    </Command>
                                </PopoverContent>
                            </Popover>
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Memory Content</label>
                            <Textarea
                                value={memoryText}
                                onChange={(e) => setMemoryText(e.target.value)}
                                placeholder="The user prefers concise python code..."
                                className="min-h-[100px]"
                            />
                        </div>
                        <Button onClick={handleAddMemory} disabled={!memoryText} className="w-full">
                            Save to Memory Store
                        </Button>
                    </CardContent>
                </Card>

                {/* Search Memory */}
                <Card className="flex flex-col">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Search className="w-5 h-5" /> Recall / Search</CardTitle>
                        <CardDescription>Test the semantic retrieval capabilities.</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1 space-y-4">
                        <div className="flex gap-2">
                            <Input
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search query..."
                            />
                            <Button variant="secondary" onClick={handleSearch}>Search</Button>
                        </div>

                        <div className="space-y-3 mt-4">
                            {searchResults.length === 0 && searchQuery && (
                                <div className="text-center text-muted-foreground text-sm py-8">No memories found.</div>
                            )}
                            {searchResults.map((result: any, idx) => (
                                <div key={idx} className="p-3 rounded-lg border bg-card/50">
                                    <div className="flex justify-between items-start mb-1">
                                        <Badge variant="outline" className="text-[10px]">{result.id || 'ID'}</Badge>
                                        <span className="text-[10px] text-muted-foreground">Score: {result.score?.toFixed(3)}</span>
                                    </div>
                                    <p className="text-sm">{result.memory || result.text || JSON.stringify(result)}</p>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

            </div>

            {/* Integration Code Snippets */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Code className="w-5 h-5" /> Integration Code</CardTitle>
                    <CardDescription>Copy this Python snippet to integrate memory into your agent workflow.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="relative">
                        <Button
                            variant="outline"
                            size="sm"
                            className="absolute top-2 right-2 z-10"
                            onClick={handleCopyCode}
                        >
                            {copied ? <Check className="w-4 h-4 mr-1" /> : <Copy className="w-4 h-4 mr-1" />}
                            {copied ? "Copied" : "Copy"}
                        </Button>
                        <pre className="bg-muted/50 rounded-lg p-4 overflow-x-auto text-sm font-mono">
                            <code>{INTEGRATION_CODE}</code>
                        </pre>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
