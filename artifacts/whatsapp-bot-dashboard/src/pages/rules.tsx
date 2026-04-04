import { useState, useEffect } from "react";
import { 
  useListRules, 
  useCreateRule, 
  useUpdateRule, 
  useDeleteRule, 
  useGetRule,
  getListRulesQueryKey,
  getGetRuleQueryKey,
  CreateRuleBodyMatchType
} from "@workspace/api-client-react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit2, Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

type RuleFormData = {
  keyword: string;
  matchType: CreateRuleBodyMatchType;
  replyText: string;
  isActive: boolean;
  priority: number;
};

export default function Rules() {
  const { data, isLoading } = useListRules();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const createMut = useCreateRule();
  const updateMut = useUpdateRule();
  const deleteMut = useDeleteRule();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  
  const { data: ruleData, isLoading: isLoadingRule } = useGetRule(editingId as number, {
    query: {
      enabled: editingId !== null,
      queryKey: getGetRuleQueryKey(editingId as number)
    }
  });

  const [formData, setFormData] = useState<RuleFormData>({
    keyword: "",
    matchType: "exact",
    replyText: "",
    isActive: true,
    priority: 10,
  });

  useEffect(() => {
    if (editingId && ruleData) {
      setFormData({
        keyword: ruleData.keyword,
        matchType: ruleData.matchType as CreateRuleBodyMatchType,
        replyText: ruleData.replyText,
        isActive: ruleData.isActive,
        priority: ruleData.priority,
      });
    }
  }, [editingId, ruleData]);

  const [deleteId, setDeleteId] = useState<number | null>(null);

  const handleOpenNew = () => {
    setEditingId(null);
    setFormData({
      keyword: "",
      matchType: "exact",
      replyText: "",
      isActive: true,
      priority: 10,
    });
    setDialogOpen(true);
  };

  const handleOpenEdit = (id: number) => {
    setEditingId(id);
    setDialogOpen(true);
  };

  const handleSave = () => {
    if (!formData.keyword || !formData.replyText) {
      toast({ title: "Validation Error", description: "Keyword and reply text are required.", variant: "destructive" });
      return;
    }

    if (editingId) {
      updateMut.mutate({ id: editingId, data: formData }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListRulesQueryKey() });
          setDialogOpen(false);
          toast({ title: "Rule updated" });
        },
        onError: (err: Error) => {
          toast({ title: "Error", description: err?.message || "Failed to update rule", variant: "destructive" });
        }
      });
    } else {
      createMut.mutate({ data: formData }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListRulesQueryKey() });
          setDialogOpen(false);
          toast({ title: "Rule created" });
        },
        onError: (err: Error) => {
          toast({ title: "Error", description: err?.message || "Failed to create rule", variant: "destructive" });
        }
      });
    }
  };

  const handleToggleActive = (id: number, isActive: boolean) => {
    updateMut.mutate({ id, data: { isActive } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListRulesQueryKey() });
      }
    });
  };

  const handleDelete = () => {
    if (!deleteId) return;
    deleteMut.mutate({ id: deleteId }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListRulesQueryKey() });
        setDeleteId(null);
        toast({ title: "Rule deleted" });
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Message Flows</h1>
          <p className="text-muted-foreground mt-1">Configure automated replies based on keywords.</p>
        </div>
        <Button onClick={handleOpenNew} data-testid="btn-create-rule">
          <Plus className="w-4 h-4 mr-2" /> New Rule
        </Button>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">Active</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Keyword</TableHead>
                <TableHead>Match Type</TableHead>
                <TableHead className="w-1/3">Reply</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-6 w-10 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-20 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-8 w-16 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : data?.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No rules configured yet. Create one to automate replies.
                  </TableCell>
                </TableRow>
              ) : (
                data?.items.map((rule) => (
                  <TableRow key={rule.id} data-testid={`rule-row-${rule.id}`}>
                    <TableCell>
                      <Switch 
                        checked={rule.isActive} 
                        onCheckedChange={(v) => handleToggleActive(rule.id, v)}
                        disabled={updateMut.isPending}
                        data-testid={`switch-active-${rule.id}`}
                      />
                    </TableCell>
                    <TableCell className="text-muted-foreground font-mono">{rule.priority}</TableCell>
                    <TableCell className="font-medium">{rule.keyword}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="uppercase text-[10px]">
                        {rule.matchType.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-xs truncate" title={rule.replyText}>
                      {rule.replyText}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(rule.id)} data-testid={`btn-edit-${rule.id}`}>
                          <Edit2 className="w-4 h-4 text-muted-foreground" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteId(rule.id)} data-testid={`btn-delete-${rule.id}`}>
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={(open) => {
        if (!open) {
          setDialogOpen(false);
          setEditingId(null);
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Rule" : "Create New Rule"}</DialogTitle>
          </DialogHeader>
          
          {editingId && isLoadingRule ? (
            <div className="space-y-4 py-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : (
            <div className="space-y-4 py-4">
              <div className="flex gap-4">
                <div className="flex-1 space-y-2">
                  <Label htmlFor="keyword">Keyword</Label>
                  <Input 
                    id="keyword" 
                    value={formData.keyword} 
                    onChange={(e) => setFormData({...formData, keyword: e.target.value})} 
                    data-testid="input-keyword"
                  />
                </div>
                <div className="w-1/3 space-y-2">
                  <Label htmlFor="priority">Priority</Label>
                  <Input 
                    id="priority" 
                    type="number"
                    value={formData.priority} 
                    onChange={(e) => setFormData({...formData, priority: parseInt(e.target.value) || 0})} 
                    data-testid="input-priority"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label>Match Type</Label>
                <Select 
                  value={formData.matchType} 
                  onValueChange={(v: CreateRuleBodyMatchType) => setFormData({...formData, matchType: v})}
                >
                  <SelectTrigger data-testid="select-matchtype">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="exact">Exact Match</SelectItem>
                    <SelectItem value="contains">Contains</SelectItem>
                    <SelectItem value="starts_with">Starts With</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="replyText">Reply Text</Label>
                <Textarea 
                  id="replyText" 
                  value={formData.replyText} 
                  onChange={(e) => setFormData({...formData, replyText: e.target.value})} 
                  className="min-h-[100px]"
                  data-testid="input-replytext"
                />
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <Switch 
                  id="isActive" 
                  checked={formData.isActive} 
                  onCheckedChange={(v) => setFormData({...formData, isActive: v})}
                />
                <Label htmlFor="isActive">Rule is active immediately</Label>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createMut.isPending || updateMut.isPending || isLoadingRule} data-testid="btn-save-rule">
              {editingId ? "Save Changes" : "Create Rule"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the automation rule.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90" data-testid="btn-confirm-delete">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
