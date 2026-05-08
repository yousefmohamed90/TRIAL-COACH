import { useGetWeightProgress, useGetCheckinTrend, useGetNutritionSummary, useGetDashboardStats, useListClients } from "@workspace/api-client-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";

export default function Analytics() {
  const [clientId, setClientId] = useState<number | undefined>(undefined);
  const { data: clients } = useListClients();
  const { data: weightData, isLoading: wLoading } = useGetWeightProgress({ clientId });
  const { data: trendData, isLoading: tLoading } = useGetCheckinTrend();
  const { data: nutritionSummary } = useGetNutritionSummary();
  const { data: stats } = useGetDashboardStats();

  const CHART_COLORS = [
    "hsl(var(--primary))",
    "hsl(var(--chart-3))",
    "hsl(var(--chart-4))",
    "hsl(var(--chart-5))",
  ];

  const complianceData = nutritionSummary ? [
    { name: "Following plan", value: nutritionSummary.complianceRate },
    { name: "Not following", value: 100 - nutritionSummary.complianceRate },
  ] : [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
          <p className="text-sm text-muted-foreground mt-1">Performance insights across your client base</p>
        </div>
        <Select
          onValueChange={(v) => setClientId(v === "all" ? undefined : parseInt(v))}
          defaultValue="all"
        >
          <SelectTrigger className="w-48">
            <SelectValue placeholder="All clients" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All clients</SelectItem>
            {clients?.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* KPI Row */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card><CardContent className="p-4 text-center">
            <p className="text-3xl font-bold">{stats.totalClients}</p>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Total Clients</p>
          </CardContent></Card>
          <Card><CardContent className="p-4 text-center">
            <p className="text-3xl font-bold">{stats.checkinsThisWeek}</p>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Check-ins this Week</p>
          </CardContent></Card>
          <Card><CardContent className="p-4 text-center">
            <p className="text-3xl font-bold">{stats.nutritionComplianceRate}%</p>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Nutrition Compliance</p>
          </CardContent></Card>
          <Card><CardContent className="p-4 text-center">
            <p className="text-3xl font-bold">
              {stats.avgClientMoodScore ? stats.avgClientMoodScore.toFixed(1) : "—"}
            </p>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mt-1">Avg Mood Score</p>
          </CardContent></Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Weight Progress */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase tracking-wider font-medium text-muted-foreground">Weight Progress</CardTitle>
          </CardHeader>
          <CardContent>
            {wLoading ? <Skeleton className="h-[220px]" /> : weightData && weightData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={weightData.slice(-30)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" domain={["auto", "auto"]} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", fontSize: 12 }} />
                  <Line type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[220px] flex items-center justify-center text-muted-foreground text-sm">No weight data</div>
            )}
          </CardContent>
        </Card>

        {/* Check-in Trend */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase tracking-wider font-medium text-muted-foreground">Daily Check-ins (30 days)</CardTitle>
          </CardHeader>
          <CardContent>
            {tLoading ? <Skeleton className="h-[220px]" /> : trendData && trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={trendData.slice(-20)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", fontSize: 12 }} />
                  <Bar dataKey="count" name="Check-ins" fill="hsl(var(--primary))" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[220px] flex items-center justify-center text-muted-foreground text-sm">No check-in data</div>
            )}
          </CardContent>
        </Card>

        {/* Mood & Energy Over Time */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase tracking-wider font-medium text-muted-foreground">Mood & Energy Trend</CardTitle>
          </CardHeader>
          <CardContent>
            {trendData && trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={trendData.filter(d => d.avgMood || d.avgEnergy).slice(-20)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" domain={[1, 10]} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line type="monotone" dataKey="avgMood" name="Avg Mood" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="avgEnergy" name="Avg Energy" stroke="hsl(var(--chart-3))" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[220px] flex items-center justify-center text-muted-foreground text-sm">No mood/energy data</div>
            )}
          </CardContent>
        </Card>

        {/* Nutrition Compliance */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase tracking-wider font-medium text-muted-foreground">Nutrition Compliance</CardTitle>
          </CardHeader>
          <CardContent>
            {complianceData.length > 0 ? (
              <div className="flex items-center justify-center gap-6">
                <ResponsiveContainer width="50%" height={220}>
                  <PieChart>
                    <Pie data={complianceData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} dataKey="value" paddingAngle={3}>
                      {complianceData.map((_, i) => (
                        <Cell key={i} fill={i === 0 ? "hsl(var(--primary))" : "hsl(var(--muted))"} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2">
                  <div>
                    <p className="text-3xl font-bold">{nutritionSummary?.complianceRate}%</p>
                    <p className="text-xs text-muted-foreground">Following plan</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold">{nutritionSummary?.totalMealPlans}</p>
                    <p className="text-xs text-muted-foreground">Active meal plans</p>
                  </div>
                  {nutritionSummary?.avgCaloriesTarget && (
                    <div>
                      <p className="text-lg font-bold">{Math.round(nutritionSummary.avgCaloriesTarget)}</p>
                      <p className="text-xs text-muted-foreground">Avg target kcal</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="h-[220px] flex items-center justify-center text-muted-foreground text-sm">No nutrition data</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
