import { useState } from "react";
import { useListMessages, useSendMessage, getListMessagesQueryKey } from "@workspace/api-client-react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { ArrowDownLeft, ArrowUpRight, Send, Search } from "lucide-react";

export default function Messages() {
  const [page, setPage] = useState(0);
  const limit = 20;
  const [direction, setDirection] = useState<"all" | "inbound" | "outbound">("all");
  
  const { data, isLoading } = useListMessages({
    limit,
    offset: page * limit,
    direction: direction === "all" ? undefined : direction,
  });

  const [sendOpen, setSendOpen] = useState(false);
  const [sendTo, setSendTo] = useState("");
  const [sendMsg, setSendMsg] = useState("");
  const sendMessageMut = useSendMessage();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleSend = () => {
    if (!sendTo || !sendMsg) return;
    sendMessageMut.mutate({ data: { to: sendTo, message: sendMsg } }, {
      onSuccess: () => {
        toast({ title: "Message sent", description: "Successfully dispatched." });
        setSendOpen(false);
        setSendTo("");
        setSendMsg("");
        queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey() });
      },
      onError: (err: Error) => {
        toast({ title: "Failed to send", description: err?.message || "Unknown error", variant: "destructive" });
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Messages</h1>
          <p className="text-muted-foreground mt-1">Full communication history.</p>
        </div>
        
        <Dialog open={sendOpen} onOpenChange={setSendOpen}>
          <DialogTrigger asChild>
            <Button data-testid="btn-new-message"><Send className="w-4 h-4 mr-2" /> Send Message</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Send Manual Message</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="to">To Number (with country code)</Label>
                <Input 
                  id="to" 
                  placeholder="e.g. 1234567890" 
                  value={sendTo} 
                  onChange={(e) => setSendTo(e.target.value)} 
                  data-testid="input-send-to"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="msg">Message</Label>
                <Textarea 
                  id="msg" 
                  placeholder="Type message here..." 
                  value={sendMsg} 
                  onChange={(e) => setSendMsg(e.target.value)} 
                  className="min-h-[100px]"
                  data-testid="input-send-msg"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setSendOpen(false)}>Cancel</Button>
              <Button 
                onClick={handleSend} 
                disabled={sendMessageMut.isPending || !sendTo || !sendMsg}
                data-testid="btn-confirm-send"
              >
                {sendMessageMut.isPending ? "Sending..." : "Send"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex gap-4 items-center">
        <div className="w-[200px]">
          <Select value={direction} onValueChange={(v: "all" | "inbound" | "outbound") => { setDirection(v); setPage(0); }}>
            <SelectTrigger data-testid="select-direction">
              <SelectValue placeholder="Filter by direction" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Directions</SelectItem>
              <SelectItem value="inbound">Inbound Only</SelectItem>
              <SelectItem value="outbound">Outbound Only</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12"></TableHead>
                <TableHead>Number</TableHead>
                <TableHead className="w-1/2">Message</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-6 w-6 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-full max-w-md" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-16 rounded-full" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-4 w-24 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : data?.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    No messages found.
                  </TableCell>
                </TableRow>
              ) : (
                data?.items.map((msg) => (
                  <TableRow key={msg.id} data-testid={`msg-row-${msg.id}`}>
                    <TableCell>
                      {msg.direction === 'inbound' ? (
                        <ArrowDownLeft className="h-4 w-4 text-primary" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
                      )}
                    </TableCell>
                    <TableCell className="font-medium">
                      {msg.direction === 'inbound' ? msg.fromNumber : msg.toNumber}
                    </TableCell>
                    <TableCell className="max-w-md truncate" title={msg.messageText}>
                      {msg.messageText}
                    </TableCell>
                    <TableCell>
                      <Badge variant={msg.status === 'failed' ? 'destructive' : 'secondary'} className="text-[10px] px-1.5 py-0 uppercase">
                        {msg.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground whitespace-nowrap text-sm">
                      {format(new Date(msg.createdAt), 'MMM d, h:mm a')}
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
    </div>
  );
}
