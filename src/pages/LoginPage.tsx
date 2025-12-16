import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Unlock, ChevronRight, Sparkles } from "lucide-react";
import { useNavigate } from 'react-router-dom';
import { useAuth, UserRole } from '@/context/AuthContext';
import { useToast } from "@/components/ui/use-toast";

export default function LoginPage() {
    const { login } = useAuth();
    const { toast } = useToast();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [username, setUsername] = useState('admin');
    const [password, setPassword] = useState('password');

    const handleLogin = () => {
        setLoading(true);
        // Simulate auth delay
        setTimeout(() => {
            if (username === 'admin' && password === 'password') {
                login(username, 'developer');
                navigate('/');
            } else if (username === 'view' && password === 'view') {
                login(username, 'read-only');
                navigate('/');
            } else {
                toast({
                    title: "Invalid Credentials",
                    description: "Please check username and password",
                    variant: "destructive"
                });
                setLoading(false);
            }
        }, 800);
    };

    return (
        <div className="min-h-screen w-full bg-[#0a0a0a] relative overflow-hidden flex items-center justify-center font-sans tracking-tight">

            {/* Live Background Effects */}
            <div className="absolute inset-0 w-full h-full overflow-hidden z-0 pointer-events-none">
                {/* Animated Gradients */}
                <div className="absolute top-[-50%] left-[-50%] w-[200%] h-[200%] bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-indigo-900/20 via-[#0a0a0a] to-[#0a0a0a] animate-[spin_60s_linear_infinite]" />

                {/* Drifting Orbs */}
                <div className="absolute top-[20%] left-[20%] w-72 h-72 bg-purple-600/30 rounded-full blur-[100px] animate-blob" />
                <div className="absolute top-[60%] right-[20%] w-72 h-72 bg-blue-600/20 rounded-full blur-[100px] animate-blob animation-delay-2000" />
                <div className="absolute bottom-[10%] left-[40%] w-72 h-72 bg-indigo-600/20 rounded-full blur-[100px] animate-blob animation-delay-4000" />

                {/* Grid Pattern */}
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
            </div>

            <div className="relative z-10 w-full max-w-[400px] p-8">

                {/* Header */}
                <div className="text-center mb-12 space-y-4">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/20 mb-6 group transition-transform hover:scale-105 duration-300">
                        <Sparkles className="w-8 h-8 text-white group-hover:rotate-12 transition-transform" />
                    </div>

                    <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-white via-indigo-200 to-indigo-400 drop-shadow-md">
                        AgentOps
                    </h1>
                    <p className="text-muted-foreground text-lg font-light">
                        Unlock AI Challenges
                    </p>
                </div>

                {/* Login Card */}
                <div className="space-y-4 backdrop-blur-xl bg-white/5 border border-white/10 p-6 rounded-2xl shadow-2xl">

                    <Button
                        variant="outline"
                        className="w-full h-12 text-base font-medium border-white/10 bg-white/5 hover:bg-white/10 hover:text-white transition-all group"
                        disabled
                    >
                        <span className="mr-2">🔐</span> Sign In with SSO
                        <span className="ml-auto text-xs text-muted-foreground bg-white/5 px-2 py-0.5 rounded-full border border-white/5 group-hover:bg-white/10">Disabled</span>
                    </Button>

                    <div className="relative py-2">
                        <div className="absolute inset-0 flex items-center">
                            <span className="w-full border-t border-white/10" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                            <span className="bg-[#0a0a0a]/50 backdrop-blur-md px-2 text-muted-foreground">Or continue with</span>
                        </div>
                    </div>

                    <div className="space-y-3">
                        <div className="space-y-1">
                            <label className="text-xs text-muted-foreground ml-1">Username</label>
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="w-full h-10 px-3 rounded-md bg-white/5 border border-white/10 text-sm text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all placeholder:text-muted-foreground/50"
                                placeholder="Username"
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs text-muted-foreground ml-1">Password</label>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full h-10 px-3 rounded-md bg-white/5 border border-white/10 text-sm text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all placeholder:text-muted-foreground/50"
                                placeholder="Password"
                            />
                        </div>
                        <p className="text-[10px] text-muted-foreground/60 text-center">
                            Developer: <span className="font-mono text-indigo-300">admin</span> / <span className="font-mono text-indigo-300">password</span>
                            <br />
                            Read-Only: <span className="font-mono text-indigo-300">view</span> / <span className="font-mono text-indigo-300">view</span>
                        </p>
                    </div>

                    <Button
                        className="w-full h-12 text-base font-medium bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-lg shadow-indigo-500/25 transition-all hover:scale-[1.02] active:scale-[0.98]"
                        onClick={handleLogin}
                        disabled={loading}
                    >
                        {loading ? (
                            <span className="animate-pulse">Accessing Platform...</span>
                        ) : (
                            <>
                                Enter Platform <ChevronRight className="w-4 h-4 ml-2" />
                            </>
                        )}
                    </Button>

                </div>

                <p className="mt-8 text-center text-sm text-muted-foreground/50 hover:text-muted-foreground transition-colors cursor-pointer">
                    Need help? Contact Administrator
                </p>

            </div>
        </div>
    );
}
