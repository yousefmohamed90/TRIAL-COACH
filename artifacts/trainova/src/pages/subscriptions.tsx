import { useState } from "react";
import { useListSubscriptions, useCreateSubscription, useUpdateSubscription, useDeleteSubscription, getListSubscriptionsQueryKey, useListClients } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, CreditCard, Trash2, DollarSign } from "lucide-react";
import { format } from "date-fns";

const createSchema = z.object({
  clientId: z.coerce.number().min(1, "Client is required"),
  plan: z.string().min(1, "Plan name is required"),
  priceMonthly: z.coerce.number().min(0, "Price is required"),
  status: z.string().default("active"),
  startDate: z.string().min(1, "Start date is required"),
});

export default function Subscriptions() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { data: subs, isLoading } = useListSubscriptions();
  const { data: clients } = useListClients();
  const createSub = useCreateSubscription();
  const updateSub = useUpdateSubscription();
  const deleteSub = useDeleteSubscription();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof createSchema>>({
    resolver: zodResolver(createSchema),
    defaultValues: {
      plan: "",
      status: "active",
      startDate: new Date().toISOString().split("T")[0],
    },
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

  const clientMap = Object.fromEntries((clients ?? []).map(c => [c.id, c.name]));
  const activeSubs = subs?.filter(s => s.status === "active") ?? [];
  const monthlyRevenue = activeSubs.reduce((sum, s) => sum + s.priceMonthly, 0);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Subscriptions</h1>
          <p className="text-sm text-muted-foreground mt-1">{subs?.length ?? 0} total</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-subscription" size="sm">
              <Plus className="h-4 w-4 mr-2" />New Subscription
            </Button>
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

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{activeSubs.length}</p>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Active</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">${monthlyRevenue.toFixed(0)}</p>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Monthly Revenue</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{subs?.length ?? 0}</p>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Total</p>
          </CardContent>
        </Card>
      </div>

      {isLoading ? (
        <div className="space-y-2">{[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : subs?.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <CreditCard className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground text-sm">No subscriptions yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="divide-y divide-border border border-border">
          {subs?.map(sub => (
            <div key={sub.id} data-testid={`row-subscription-${sub.id}`} className="flex items-center justify-between p-4">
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
                  <SelectTrigger className="w-28 h-7 text-xs">
                    <SelectValue />
                  </SelectTrigger>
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
    </div>
  );
}
