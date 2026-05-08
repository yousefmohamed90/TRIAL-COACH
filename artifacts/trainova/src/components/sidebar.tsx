import { Link, useLocation } from "wouter";
import { useLogout } from "@workspace/api-client-react";
import { 
  LayoutDashboard, 
  Users, 
  Dumbbell, 
  Utensils, 
  ClipboardCheck, 
  CreditCard, 
  LineChart, 
  Settings,
  LogOut
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/workout-plans", label: "Workouts", icon: Dumbbell },
  { href: "/nutrition", label: "Nutrition", icon: Utensils },
  { href: "/checkins", label: "Check-ins", icon: ClipboardCheck },
  { href: "/subscriptions", label: "Subscriptions", icon: CreditCard },
  { href: "/analytics", label: "Analytics", icon: LineChart },
];

export function Sidebar() {
  const [location, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const logout = useLogout();

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        queryClient.clear();
        setLocation("/login");
      }
    });
  };

  return (
    <div className="w-64 border-r border-border bg-card h-screen flex flex-col sticky top-0">
      <div className="p-6 border-b border-border">
        <h1 className="text-2xl font-bold tracking-tighter text-primary">TRAINOVA</h1>
        <p className="text-xs text-muted-foreground uppercase tracking-widest mt-1">Command Center</p>
      </div>

      <div className="flex-1 py-6 px-4 space-y-1 overflow-y-auto">
        <div className="text-xs font-semibold text-muted-foreground mb-4 px-2 uppercase tracking-wider">Platform</div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = location.startsWith(item.href);
          return (
            <Link key={item.href} href={item.href}>
              <div className={`flex items-center gap-3 px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                isActive 
                  ? "bg-primary text-primary-foreground" 
                  : "text-foreground hover:bg-muted"
              }`}>
                <Icon className="h-4 w-4" />
                {item.label}
              </div>
            </Link>
          );
        })}
      </div>

      <div className="p-4 border-t border-border space-y-1">
        <Link href="/settings">
          <div className={`flex items-center gap-3 px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
            location.startsWith("/settings") ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted"
          }`}>
            <Settings className="h-4 w-4" />
            Settings
          </div>
        </Link>
        <button 
          onClick={handleLogout}
          className="flex w-full items-center gap-3 px-3 py-2 text-sm font-medium text-foreground hover:bg-destructive hover:text-destructive-foreground transition-colors text-left"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );
}
