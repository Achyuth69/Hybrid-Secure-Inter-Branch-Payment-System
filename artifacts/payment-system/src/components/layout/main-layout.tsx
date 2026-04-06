import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Shield, LayoutDashboard, Send, List, Link as LinkIcon, Lock, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const [location] = useLocation();
  const { logout } = useAuth();

  const navigation = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Send Funds", href: "/send", icon: Send },
    { name: "Transactions", href: "/transactions", icon: List },
    { name: "Blockchain", href: "/blockchain", icon: LinkIcon },
    { name: "Security Console", href: "/security", icon: Shield },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Sidebar */}
      <div className="w-full md:w-64 bg-sidebar border-b md:border-r border-sidebar-border flex flex-col shrink-0">
        <div className="p-4 flex items-center gap-3 border-b border-sidebar-border">
          <div className="w-8 h-8 bg-primary/20 flex items-center justify-center rounded-md border border-primary/30">
            <Lock className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="font-bold text-sidebar-foreground tracking-tight text-sm uppercase">HYBRID SECURE</h1>
            <p className="text-[10px] text-muted-foreground font-mono uppercase tracking-wider">Inter-Branch System</p>
          </div>
        </div>
        
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto flex flex-col gap-1">
          {navigation.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.name} href={item.href} className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors border",
                isActive 
                  ? "bg-primary/10 text-primary border-primary/20 shadow-sm" 
                  : "text-sidebar-foreground/70 border-transparent hover:bg-sidebar-accent hover:text-sidebar-foreground hover:border-sidebar-accent-border"
              )} data-testid={`nav-${item.name.toLowerCase().replace(/\s+/g, '-')}`}>
                <item.icon className={cn("w-4 h-4", isActive ? "text-primary" : "text-muted-foreground")} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-sidebar-border">
          <button 
            onClick={logout}
            className="flex w-full items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-destructive/80 hover:text-destructive hover:bg-destructive/10 border border-transparent hover:border-destructive/20 transition-colors"
            data-testid="nav-logout"
          >
            <LogOut className="w-4 h-4" />
            Logout Session
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-6xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
