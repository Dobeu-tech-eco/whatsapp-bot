import { useState } from "react";
import { useListWebhookEvents } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function Logs() {
  const [page, setPage] = useState(0);
  const limit = 20;
  
  const { data, isLoading } = useListWebhookEvents({
    limit,
    offset: page * limit,
  });

  const [selectedPayload, setSelectedPayload] = useState<any | null>(null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Webhook Logs</h1>
        <p className="text-muted-foreground mt-1">Raw event history from WhatsApp Cloud API.</p>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Event Type</TableHead>
                <TableHead>Processed</TableHead>
                <TableHead className="text-right">Payload</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-24 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : data?.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                    No webhook events found.
                  </TableCell>
                </TableRow>
              ) : (
                data?.items.map((event) => (
                  <TableRow key={event.id} data-testid={`log-row-${event.id}`}>
                    <TableCell className="whitespace-nowrap text-sm">
                      {format(new Date(event.createdAt), 'MMM d, h:mm:ss.SSS a')}
                    </TableCell>
                    <TableCell>
                      <code className="bg-muted px-2 py-1 rounded text-[11px] font-mono">
                        {event.eventType}
                      </code>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {event.processedAt ? format(new Date(event.processedAt), 'h:mm:ss a') : 'Pending'}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => setSelectedPayload(event.rawPayload)}
                        data-testid={`btn-view-payload-${event.id}`}
                      >
                        View JSON
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        
        {data && data.total > limit && (
          <div className="flex items-center justify-between p-4 border-t border-border/50">
            <div className="text-sm text-muted-foreground">
              Showing {page * limit + 1} to {Math.min((page + 1) * limit, data.total)} of {data.total}
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setPage(p => Math.max(0, p - 1))}
                disabled={page === 0}
              >
                Previous
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setPage(p => p + 1)}
                disabled={(page + 1) * limit >= data.total}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      <Dialog open={!!selectedPayload} onOpenChange={(open) => !open && setSelectedPayload(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Webhook Payload</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-auto rounded bg-muted p-4">
            <pre className="text-xs font-mono">
              {JSON.stringify(selectedPayload, null, 2)}
            </pre>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
