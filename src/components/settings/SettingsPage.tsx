import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ModelManagementSection } from "./ModelManagementSection";
import { PageManagementSection } from "./PageManagementSection";
import AgentBuilder from "../../pages/AgentBuilder";
import { Settings, Globe, Cpu, Bot } from "lucide-react";

export function SettingsPage() {
    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold tracking-tight">Settings</h2>
                <p className="text-muted-foreground">Manage platform configurations and preferences.</p>
            </div>

            <Tabs defaultValue="general" className="w-full">
                <TabsList className="grid w-full grid-cols-2 lg:w-[400px]">
                    <TabsTrigger value="general" className="gap-2">
                        <Globe className="w-4 h-4" />
                        General
                    </TabsTrigger>
                    <TabsTrigger value="llm" className="gap-2">
                        <Cpu className="w-4 h-4" />
                        LLM Provider
                    </TabsTrigger>
                    <TabsTrigger value="builder" className="gap-2">
                        <Bot className="w-4 h-4" />
                        Agents Builder
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="general" className="mt-6">
                    <PageManagementSection />
                </TabsContent>

                <TabsContent value="llm" className="mt-6">
                    <ModelManagementSection />
                </TabsContent>

                <TabsContent value="builder" className="mt-6 h-[800px]">
                    <div className="h-full border rounded-lg overflow-hidden">
                        <AgentBuilder />
                    </div>
                </TabsContent>
            </Tabs>
        </div>
    );
}
