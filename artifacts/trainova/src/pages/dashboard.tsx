import { useGetDashboardStats, useGetRecentActivity, useGetWeightProgress, useGetCheckinTrend } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Users, CreditCard, DollarSign, ClipboardCheck, Dumbbell, Utensils, TrendingUp } from "lucide-react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { format } from "date-fns";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: activity, isLoading: activityLoading } = useGetRecentActivity();
  const { data: weightData } = useGetWeightProgress({});
  const { data: trendData } = useGetCheckinTrend();

  const statsCards = [
    { label: "Total Clients", value: stats?.totalClients, icon: Users, color: "text-chart-3" },
    { label: "Active Subscriptions", value: stats?.activeSubscriptions, icon: CreditCard, color: "text-primary" },
    { label: "Monthly Revenue", value: stats ? `$${stats.monthlyRevenue.toFixed(0)}` : undefined, icon: DollarSign, color: "text-chart-1" },
    { label: "Check-ins This Week", value: stats?.checkinsThisWeek, icon: ClipboardCheck, color: "text-chart-5" },
    { label: "Workout Plans", value: stats?.workoutPlansCount, icon: Dumbbell, color: "text-chart-4" },
    { label: "Meal Plans", value: stats?.mealPlansCount, icon: Utensils, color: "text-chart-2" },
  ];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">Your coaching overview</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {statsCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label} data-testid={`card-stat-${card.label.toLowerCase().replace(/ /g, "-")}`}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">{card.label}</p>
                  <Icon className={`h-4 w-4 ${card.color}`} />
                </div>
                {statsLoading ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  <p className="text-3xl font-bold tracking-tight">{card.value ?? "—"}</p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Compliance */}
      {stats && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Nutrition Compliance Rate</p>
              <TrendingUp className="h-4 w-4 text-primary" />
            </div>
            <div className="flex items-end gap-3">
              <p className="text-3xl font-bold">{stats.nutritionComplianceRate}%</p>
              <div className="flex-1 mb-1">
                <div className="h-2 bg-muted">
                  <div className="h-2 bg-primary transition-all" style={{ width: `${stats.nutritionComplianceRate}%` }} />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Weight Progress Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm uppercase tracking-wider font-medium text-muted-foreground">Weight Progress</CardTitle>
          </CardHeader>
          <CardContent>
            {weightData && weightData.length > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={weightData.slice(-20)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" domain={["auto", "auto"]} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", fontSize: 12 }} />
                  <Line type="monotone" dataKey="weightKg" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[180px] flex items-center justify-center text-muted-foreground text-sm">No weight data yet</div>
            )}
          </CardContent>
        </Card>

        {/* Check-in Trend */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm uppercase tracking-wider font-medium text-muted-foreground">Check-in Activity (30 days)</CardTitle>
          </CardHeader>
          <CardContent>
            {trendData && trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={trendData.slice(-14)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", fontSize: 12 }} />
                  <Bar dataKey="count" fill="hsl(var(--primary))" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[180px] flex items-center justify-center text-muted-foreground text-sm">No check-in data yet</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm uppercase tracking-wider font-medium text-muted-foreground">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {activityLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-10 w-full" />)}
            </div>
          ) : activity && activity.length > 0 ? (
            <div className="divide-y divide-border">
              {activity.map((item, i) => (
                <div key={i} data-testid={`activity-item-${i}`} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{item.description}</p>
                    {item.clientName && <p className="text-xs text-muted-foreground">{item.clientName}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs capitalize">{item.type}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(item.createdAt), "MMM d")}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground py-4 text-center">No recent activity</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
