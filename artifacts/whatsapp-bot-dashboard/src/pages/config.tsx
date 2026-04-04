import { useState, useEffect, useRef } from "react";
import { useGetConfig, useUpdateConfig, getGetConfigQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, Save } from "lucide-react";

export default function Config() {
  const { data: config, isLoading } = useGetConfig();
  const updateMut = useUpdateConfig();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    botEnabled: false,
    phoneNumberId: "",
    apiVersion: "",
    verifyToken: "",
  });

  const [showToken, setShowToken] = useState(false);
  const initialized = useRef(false);

  useEffect(() => {
    if (config && !initialized.current) {
      setFormData({
        botEnabled: config.botEnabled,
        phoneNumberId: config.phoneNumberId || "",
        apiVersion: config.apiVersion || "",
        verifyToken: config.items.find(i => i.key === "verify_token")?.value || "",
      });
      initialized.current = true;
    }
  }, [config]);

  const handleSave = () => {
    updateMut.mutate({ data: formData }, {
      onSuccess: () => {
        toast({ title: "Configuration saved" });
        queryClient.invalidateQueries({ queryKey: getGetConfigQueryKey() });
      },
      onError: (err: Error) => {
        toast({ title: "Failed to save", description: err?.message, variant: "destructive" });
      }
    });
  };

  const handleToggleBot = (checked: boolean) => {
    setFormData(prev => ({ ...prev, botEnabled: checked }));
    updateMut.mutate({ data: { botEnabled: checked } }, {
      onSuccess: () => {
        toast({ title: checked ? "Bot enabled" : "Bot disabled" });
        queryClient.invalidateQueries({ queryKey: getGetConfigQueryKey() });
      }
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-2xl">
        <Skeleton className="h-10 w-48" />
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-32 mb-2" />
            <Skeleton className="h-4 w-64" />
          </CardHeader>
          <CardContent className="space-y-6">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Configuration</h1>
        <p className="text-muted-foreground mt-1">Manage API credentials and core bot settings.</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Master Switch</CardTitle>
              <CardDescription>Enable or disable automated replies globally.</CardDescription>
            </div>
            <Switch 
              checked={formData.botEnabled} 
              onCheckedChange={handleToggleBot}
              disabled={updateMut.isPending}
              data-testid="switch-bot-enabled"
            />
          </div>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>WhatsApp Cloud API</CardTitle>
          <CardDescription>Connection settings for the Meta Graph API.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="phoneNumberId">Phone Number ID</Label>
            <Input 
              id="phoneNumberId" 
              value={formData.phoneNumberId} 
              onChange={(e) => setFormData(p => ({...p, phoneNumberId: e.target.value}))} 
              placeholder="e.g. 101234567890123"
              data-testid="input-phone-id"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="apiVersion">API Version</Label>
            <Input 
              id="apiVersion" 
              value={formData.apiVersion} 
              onChange={(e) => setFormData(p => ({...p, apiVersion: e.target.value}))} 
              placeholder="e.g. v18.0"
              data-testid="input-api-version"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="verifyToken">Webhook Verify Token</Label>
            <div className="flex relative">
              <Input 
                id="verifyToken" 
                type={showToken ? "text" : "password"}
                value={formData.verifyToken} 
                onChange={(e) => setFormData(p => ({...p, verifyToken: e.target.value}))} 
                className="pr-10"
                data-testid="input-verify-token"
              />
              <Button 
                variant="ghost" 
                size="icon" 
                className="absolute right-0 top-0 h-full px-3 text-muted-foreground hover:text-foreground"
                onClick={() => setShowToken(!showToken)}
                type="button"
              >
                {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">Must match the token configured in the Meta App dashboard.</p>
          </div>
        </CardContent>
        <CardFooter className="border-t border-border/50 px-6 py-4 flex justify-end">
          <Button 
            onClick={handleSave} 
            disabled={updateMut.isPending}
            data-testid="btn-save-config"
          >
            <Save className="w-4 h-4 mr-2" /> Save Configuration
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
