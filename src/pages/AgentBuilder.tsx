import { useState } from "react";

const AgentBuilder = () => {
    const [loading, setLoading] = useState(true);

    // Use dynamic hostname for VM compatibility
    const langflowUrl = `http://${window.location.hostname}:8021`;

    return (
        <div className="flex flex-col h-full bg-muted/20 rounded-lg overflow-hidden border border-border">

            <div className="flex-1 relative">
                {loading && (
                    <div className="absolute inset-0 flex items-center justify-center z-0">
                        <div className="flex flex-col items-center gap-4">
                            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                            <p className="text-muted-foreground animate-pulse">Initializing Agent Builder Environment...</p>
                        </div>
                    </div>
                )}

                <iframe
                    src={langflowUrl}
                    className="w-full h-full border-none relative z-10"
                    onLoad={() => setLoading(false)}
                    title="Agent Builder"
                    allow="clipboard-write"
                />

                {/* Overlay to hint at integration */}
                {!loading && (
                    <div className="absolute bottom-4 right-4 z-20 bg-background/80 backdrop-blur border border-border p-2 rounded-lg text-xs text-muted-foreground shadow-sm">
                        Powered by Internal Flow Engine
                    </div>
                )}
            </div>
        </div>
    );
};

export default AgentBuilder;
