import { useGetMessageStats, useGetConfig } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquare, ArrowDownLeft, ArrowUpRight, Activity, Bot } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";

export default function Dashboard() {
  const { data: stats, isLoading, isError } = useGetMessageStats();
  const { data: config, isLoading: isLoadingConfig } = useGetConfig();

  if (isError) {
    return (
      <div className="p-8 text-center text-destructive">
        Failed to load dashboard statistics.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-2">
            Monitor your WhatsApp bot's live performance and recent activity.
          </p>
        </div>
        <div className="flex items-center gap-2 bg-card border border-border/50 px-4 py-2 rounded-lg">
          <Bot className="w-5 h-5 text-primary" />
          <span className="font-medium text-sm">Bot Status:</span>
          {isLoadingConfig ? (
            <Skeleton className="h-5 w-16 rounded-full" />
          ) : (
            <Badge variant={config?.botEnabled ? "default" : "secondary"} data-testid="badge-bot-status">
              {config?.botEnabled ? "Active" : "Disabled"}
            </Badge>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Inbound</CardTitle>
            <ArrowDownLeft className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-8 w-20" /> : (
              <div className="text-2xl font-bold" data-testid="stat-total-inbound">{stats?.totalInbound.toLocaleString()}</div>
            )}
            <p className="text-xs text-muted-foreground mt-1">All time received</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Outbound</CardTitle>
            <ArrowUpRight className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-8 w-20" /> : (
              <div className="text-2xl font-bold" data-testid="stat-total-outbound">{stats?.totalOutbound.toLocaleString()}</div>
            )}
            <p className="text-xs text-muted-foreground mt-1">All time sent</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Inbound</CardTitle>
            <MessageSquare className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-8 w-20" /> : (
              <div className="text-2xl font-bold" data-testid="stat-today-inbound">{stats?.todayInbound.toLocaleString()}</div>
            )}
            <p className="text-xs text-muted-foreground mt-1">Messages received today</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Outbound</CardTitle>
            <Activity className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-8 w-20" /> : (
              <div className="text-2xl font-bold" data-testid="stat-today-outbound">{stats?.todayOutbound.toLocaleString()}</div>
            )}
            <p className="text-xs text-muted-foreground mt-1">Messages sent today</p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">Recent Messages</h2>
        <Card>
          <div className="divide-y divide-border/50">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="p-4 flex gap-4">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-1/4" />
                    <Skeleton className="h-4 w-full" />
                  </div>
                </div>
              ))
            ) : stats?.recentMessages.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                No recent messages found.
              </div>
            ) : (
              stats?.recentMessages.map((msg) => (
                <div key={msg.id} className="p-4 flex gap-4 items-start hover:bg-muted/50 transition-colors" data-testid={`recent-msg-${msg.id}`}>
                  <div className={`mt-1 rounded-full p-2 ${msg.direction === 'inbound' ? 'bg-primary/10 text-primary' : 'bg-secondary text-secondary-foreground'}`}>
                    {msg.direction === 'inbound' ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between">
                      <div className="font-medium text-sm">
                        {msg.direction === 'inbound' ? msg.fromNumber : msg.toNumber}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {format(new Date(msg.createdAt), 'MMM d, h:mm a')}
                      </div>
                    </div>
                    <p className="text-sm text-foreground/90 line-clamp-2">{msg.messageText}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0 uppercase">
                        {msg.status}
                      </Badge>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
