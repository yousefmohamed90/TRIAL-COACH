import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import { useAuth } from "@/lib/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Sun, Moon, Monitor, User, Shield, Globe, Zap, Eye, EyeOff, CheckCircle } from "lucide-react";

export default function Settings() {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();

  const [domain, setDomain] = useState("");
  const [polarKey, setPolarKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [hasPolarKey, setHasPolarKey] = useState(false);
  const [savingDomain, setSavingDomain] = useState(false);
  const [savingPolar, setSavingPolar] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "include" })
      .then(r => r.json())
      .then(u => {
        if (u?.customDomain) setDomain(u.customDomain);
        if (u?.hasPolarKey) setHasPolarKey(true);
      });
  }, []);

  async function saveDomain() {
    setSavingDomain(true);
    const res = await fetch("/api/settings/profile", {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customDomain: domain }),
    });
    setSavingDomain(false);
    if (res.ok) toast({ title: "Domain saved" });
    else toast({ title: "Failed to save domain", variant: "destructive" });
  }

  async function savePolarKey() {
    setSavingPolar(true);
    const res = await fetch("/api/settings/profile", {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ polarApiKey: polarKey }),
    });
    setSavingPolar(false);
    if (res.ok) {
      toast({ title: "Polar API key saved" });
      setHasPolarKey(!!polarKey);
      setPolarKey("");
    } else {
      toast({ title: "Failed to save", variant: "destructive" });
    }
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage your account and preferences</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Profile */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase tracking-wider font-medium text-muted-foreground flex items-center gap-2">
              <User className="h-3.5 w-3.5" />Profile
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Name</p>
              <p className="font-medium mt-1">{user?.name ?? "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Email</p>
              <p className="font-medium mt-1">{user?.email ?? "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Role</p>
              <Badge variant="outline" className="mt-1 capitalize">{user?.role ?? "—"}</Badge>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Member since</p>
              <p className="font-medium mt-1">
                {user?.createdAt ? new Date(user.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" }) : "—"}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Theme */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase tracking-wider font-medium text-muted-foreground flex items-center gap-2">
              <Monitor className="h-3.5 w-3.5" />Appearance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-3">Theme</p>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => setTheme("light")}
                className={`flex flex-col items-center gap-2 p-3 border transition-colors ${theme === "light" ? "border-primary bg-primary/10" : "border-border hover:bg-muted"}`}
              >
                <Sun className="h-4 w-4" />
                <span className="text-xs">Light</span>
              </button>
              <button
                onClick={() => setTheme("dark")}
                className={`flex flex-col items-center gap-2 p-3 border transition-colors ${theme === "dark" ? "border-primary bg-primary/10" : "border-border hover:bg-muted"}`}
              >
                <Moon className="h-4 w-4" />
                <span className="text-xs">Dark</span>
              </button>
              <button
                onClick={() => setTheme("system")}
                className={`flex flex-col items-center gap-2 p-3 border transition-colors ${theme === "system" ? "border-primary bg-primary/10" : "border-border hover:bg-muted"}`}
              >
                <Monitor className="h-4 w-4" />
                <span className="text-xs">System</span>
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Custom Domain */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase tracking-wider font-medium text-muted-foreground flex items-center gap-2">
              <Globe className="h-3.5 w-3.5" />Custom Domain
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Use your own domain for your public client signup page. Point a CNAME record to your Trainova URL.
            </p>
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Your Domain</p>
              <Input
                placeholder="coaching.yourname.com"
                value={domain}
                onChange={e => setDomain(e.target.value)}
                className="h-9"
              />
            </div>
            {domain && (
              <div className="text-xs space-y-1 border border-border p-3 bg-muted/30">
                <p className="font-semibold uppercase tracking-wider mb-2">DNS Setup</p>
                <p className="text-muted-foreground">Add this CNAME record to your DNS provider:</p>
                <div className="mt-2 space-y-1 font-mono">
                  <p><span className="text-muted-foreground">Type:</span> CNAME</p>
                  <p><span className="text-muted-foreground">Name:</span> {domain.split(".")[0]}</p>
                  <p className="break-all"><span className="text-muted-foreground">Value:</span> {window.location.hostname}</p>
                </div>
              </div>
            )}
            <Button size="sm" onClick={saveDomain} disabled={savingDomain} className="w-full">
              {savingDomain ? "Saving..." : "Save Domain"}
            </Button>
          </CardContent>
        </Card>

        {/* Polar Payments */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase tracking-wider font-medium text-muted-foreground flex items-center gap-2">
              <Zap className="h-3.5 w-3.5" />Polar Payments
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Connect your Polar account to accept payments for subscription plans. Create products in Polar, then link them to your plans.
            </p>

            {hasPolarKey && (
              <div className="flex items-center gap-2 text-xs text-primary border border-primary/30 bg-primary/10 px-3 py-2">
                <CheckCircle className="h-3.5 w-3.5 shrink-0" />
                Polar API key connected
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">
                {hasPolarKey ? "Update API Key" : "Polar API Key"}
              </p>
              <div className="relative">
                <Input
                  type={showKey ? "text" : "password"}
                  placeholder={hasPolarKey ? "Enter new key to replace..." : "polar_sk_..."}
                  value={polarKey}
                  onChange={e => setPolarKey(e.target.value)}
                  className="h-9 pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                Get your API key from{" "}
                <a href="https://polar.sh/settings" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  polar.sh/settings
                </a>
              </p>
            </div>

            <Button size="sm" onClick={savePolarKey} disabled={savingPolar || !polarKey} className="w-full">
              {savingPolar ? "Saving..." : "Save API Key"}
            </Button>
          </CardContent>
        </Card>

        {/* Platform Info */}
        <Card className="md:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase tracking-wider font-medium text-muted-foreground flex items-center gap-2">
              <Shield className="h-3.5 w-3.5" />Platform
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Platform", value: "Trainova" },
                { label: "Version", value: "1.0.0" },
                { label: "Plan", value: "Professional" },
                { label: "Status", value: "Active" },
              ].map(item => (
                <div key={item.label}>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">{item.label}</p>
                  <p className="font-medium mt-1">{item.value}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
