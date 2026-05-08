import { useState, useEffect } from "react";
import { useListSubscriptions, useCreateSubscription, useUpdateSubscription, useDeleteSubscription, getListSubscriptionsQueryKey, useListClients } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, CreditCard, Trash2, Check, X, Clock, ExternalLink, Copy } from "lucide-react";
import { format } from "date-fns";

const createSchema = z.object({
  clientId: z.coerce.number().min(1, "Client is required"),
  plan: z.string().min(1, "Plan name is required"),
  priceMonthly: z.coerce.number().min(0, "Price is required"),
  status: z.string().default("active"),
  startDate: z.string().min(1, "Start date is required"),
});

type SubscriptionRequest = {
  id: number;
  name: string;
  email: string;
  phone: string;
  package: string;
  paymentMethod: string;
  status: string;
  createdAt: string;
  notes?: string | null;
};

function useSubscriptionRequests() {
  const [data, setData] = useState<SubscriptionRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const refetch = async () => {
    try {
      const res = await fetch("/api/subscription-requests", { credentials: "include" });
      if (res.ok) setData(await res.json());
    } catch {}
    setLoading(false);
  };

  useEffect(() => { refetch(); }, []);
  return { data, loading, refetch };
}

function PaymentLabel(method: string) {
  const map: Record<string, string> = {
    bank_transfer: "Bank Transfer", card: "Card", cash: "Cash", paypal: "PayPal", crypto: "Crypto",
  };
  return map[method] ?? method;
}

export default function Subscriptions() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { data: subs, isLoading } = useListSubscriptions();
  const { data: clients } = useListClients();
  const createSub = useCreateSubscription();
  const updateSub = useUpdateSubscription();
  const deleteSub = useDeleteSubscription();
  const { toast } = useToast();
  const requests = useSubscriptionRequests();

  const form = useForm<z.infer<typeof createSchema>>({
    resolver: zodResolver(createSchema),
    defaultValues: { plan: "", status: "active", startDate: new Date().toISOString().split("T")[0] },
  });

  function onSubmit(values: z.infer<typeof createSchema>) {
    createSub.mutate(
      { data: { ...values, startDate: new Date(values.startDate).toISOString() } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListSubscriptionsQueryKey() });
          setOpen(false);
          form.reset({ plan: "", status: "active", startDate: new Date().toISOString().split("T")[0] });
          toast({ title: "Subscription created" });
        },
        onError: () => toast({ title: "Error", variant: "destructive" }),
      }
    );
  }

  async function updateRequestStatus(id: number, status: "approved" | "rejected") {
    await fetch(`/api/subscription-requests/${id}`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    requests.refetch();
    toast({ title: status === "approved" ? "Request approved" : "Request rejected" });
  }

  async function deleteRequest(id: number) {
    await fetch(`/api/subscription-requests/${id}`, { method: "DELETE", credentials: "include" });
    requests.refetch();
  }

  const clientMap = Object.fromEntries((clients ?? []).map(c => [c.id, c.name]));
  const activeSubs = subs?.filter(s => s.status === "active") ?? [];
  const monthlyRevenue = activeSubs.reduce((sum, s) => sum + s.priceMonthly, 0);
  const pendingCount = requests.data.filter(r => r.status === "pending").length;

  const subscribeUrl = `${window.location.origin}/subscribe`;

  function copySubscribeLink() {
    navigator.clipboard.writeText(subscribeUrl);
    toast({ title: "Link copied to clipboard" });
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Subscriptions</h1>
          <p className="text-sm text-muted-foreground mt-1">{subs?.length ?? 0} active plans</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={copySubscribeLink}>
            <Copy className="h-4 w-4 mr-2" />Copy Client Link
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm"><Plus className="h-4 w-4 mr-2" />New Subscription</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New Subscription</DialogTitle></DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
                  <FormField control={form.control} name="clientId" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-wider">Client *</FormLabel>
                      <Select onValueChange={(v) => field.onChange(parseInt(v))} value={field.value ? String(field.value) : ""}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger></FormControl>
                        <SelectContent>
                          {clients?.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="plan" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-wider">Plan Name *</FormLabel>
                      <FormControl><Input placeholder="Premium Coaching" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-3">
                    <FormField control={form.control} name="priceMonthly" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs uppercase tracking-wider">Monthly Price ($) *</FormLabel>
                        <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="status" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs uppercase tracking-wider">Status</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                          <SelectContent>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="inactive">Inactive</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )} />
                  </div>
                  <FormField control={form.control} name="startDate" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-wider">Start Date</FormLabel>
                      <FormControl><Input type="date" {...field} /></FormControl>
                    </FormItem>
                  )} />
                  <Button type="submit" className="w-full" disabled={createSub.isPending}>
                    {createSub.isPending ? "Creating..." : "Create Subscription"}
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4">
        <Card><CardContent className="p-4 text-center">
          <p className="text-2xl font-bold">{activeSubs.length}</p>
          <p className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Active</p>
        </CardContent></Card>
        <Card><CardContent className="p-4 text-center">
          <p className="text-2xl font-bold">${monthlyRevenue.toFixed(0)}</p>
          <p className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Monthly Revenue</p>
        </CardContent></Card>
        <Card><CardContent className="p-4 text-center">
          <p className="text-2xl font-bold">{pendingCount}</p>
          <p className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Pending Requests</p>
        </CardContent></Card>
      </div>

      {/* Client subscribe link */}
      <div className="flex items-center gap-3 p-3 border border-border bg-muted/30">
        <ExternalLink className="h-4 w-4 text-primary shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-0.5">Client Signup Link</p>
          <p className="text-sm font-mono truncate text-foreground">{subscribeUrl}</p>
        </div>
        <Button size="sm" variant="outline" onClick={copySubscribeLink}>
          <Copy className="h-3.5 w-3.5" />
        </Button>
        <a href="/subscribe" target="_blank" rel="noopener noreferrer">
          <Button size="sm" variant="outline">
            <ExternalLink className="h-3.5 w-3.5" />
          </Button>
        </a>
      </div>

      <Tabs defaultValue="active">
        <TabsList>
          <TabsTrigger value="active">Active Subscriptions</TabsTrigger>
          <TabsTrigger value="requests" className="relative">
            Requests
            {pendingCount > 0 && (
              <span className="ml-2 bg-primary text-primary-foreground text-xs w-4 h-4 flex items-center justify-center font-bold">
                {pendingCount}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Active subscriptions tab */}
        <TabsContent value="active">
          {isLoading ? (
            <div className="space-y-2">{[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}</div>
          ) : subs?.length === 0 ? (
            <Card><CardContent className="py-12 text-center">
              <CreditCard className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">No subscriptions yet</p>
            </CardContent></Card>
          ) : (
            <div className="divide-y divide-border border border-border">
              {subs?.map(sub => (
                <div key={sub.id} className="flex items-center justify-between p-4">
                  <div>
                    <p className="font-medium text-sm">{sub.plan}</p>
                    <p className="text-xs text-muted-foreground">
                      {clientMap[sub.clientId] ?? `Client ${sub.clientId}`} · Since {format(new Date(sub.startDate), "MMM d, yyyy")}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-medium text-sm">${sub.priceMonthly}/mo</span>
                    <Select
                      defaultValue={sub.status}
                      onValueChange={(status) => {
                        updateSub.mutate({ id: sub.id, data: { status } }, {
                          onSuccess: () => queryClient.invalidateQueries({ queryKey: getListSubscriptionsQueryKey() }),
                        });
                      }}
                    >
                      <SelectTrigger className="w-28 h-7 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                    <button
                      onClick={() => deleteSub.mutate({ id: sub.id }, {
                        onSuccess: () => queryClient.invalidateQueries({ queryKey: getListSubscriptionsQueryKey() })
                      })}
                      className="text-muted-foreground hover:text-destructive p-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Requests tab */}
        <TabsContent value="requests">
          {requests.loading ? (
            <div className="space-y-2">{[1, 2, 3].map(i => <Skeleton key={i} className="h-20 w-full" />)}</div>
          ) : requests.data.length === 0 ? (
            <Card><CardContent className="py-12 text-center">
              <Clock className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">No subscription requests yet</p>
              <p className="text-xs text-muted-foreground mt-1">Share your client link above to receive requests</p>
            </CardContent></Card>
          ) : (
            <div className="divide-y divide-border border border-border">
              {requests.data.map(req => (
                <div key={req.id} className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-semibold text-sm">{req.name}</p>
                        <Badge
                          variant={req.status === "pending" ? "outline" : req.status === "approved" ? "default" : "destructive"}
                          className="text-xs capitalize"
                        >
                          {req.status === "pending" && <Clock className="h-3 w-3 mr-1" />}
                          {req.status === "approved" && <Check className="h-3 w-3 mr-1" />}
                          {req.status === "rejected" && <X className="h-3 w-3 mr-1" />}
                          {req.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{req.email} · {req.phone}</p>
                      <div className="flex gap-4 mt-2">
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider">Package</p>
                          <p className="text-xs font-medium mt-0.5">{req.package.split("|")[0]}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider">Payment</p>
                          <p className="text-xs font-medium mt-0.5">{PaymentLabel(req.paymentMethod)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider">Submitted</p>
                          <p className="text-xs font-medium mt-0.5">{format(new Date(req.createdAt), "MMM d, yyyy")}</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {req.status === "pending" && (
                        <>
                          <Button size="sm" onClick={() => updateRequestStatus(req.id, "approved")}>
                            <Check className="h-3.5 w-3.5 mr-1" />Approve
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => updateRequestStatus(req.id, "rejected")}>
                            <X className="h-3.5 w-3.5 mr-1" />Reject
                          </Button>
                        </>
                      )}
                      <button onClick={() => deleteRequest(req.id)} className="text-muted-foreground hover:text-destructive p-1 ml-1">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
