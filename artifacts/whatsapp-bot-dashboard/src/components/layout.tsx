import { Link, useLocation } from "wouter";
import { MessageSquare, LayoutDashboard, Settings, ScrollText, GitBranch, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Messages", href: "/messages", icon: MessageSquare },
  { name: "Message Flows", href: "/rules", icon: GitBranch },
  { name: "Configuration", href: "/config", icon: Settings },
  { name: "Webhook Logs", href: "/logs", icon: ScrollText },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const SidebarContent = () => (
    <div className="flex h-full flex-col gap-2">
      <div className="flex h-14 items-center px-6 border-b border-border/50">
        <MessageSquare className="h-6 w-6 text-primary mr-2" />
        <span className="font-semibold tracking-tight text-foreground">BotAdmin</span>
      </div>
      <div className="flex-1 overflow-auto py-4 px-3 space-y-1">
        {navigation.map((item) => {
          const isActive = location === item.href;
          return (
            <Link key={item.name} href={item.href} className="block">
              <Button
                variant={isActive ? "secondary" : "ghost"}
                className={`w-full justify-start ${isActive ? "bg-primary/10 text-primary hover:bg-primary/20 font-medium" : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"}`}
                data-testid={`nav-${item.name.toLowerCase().replace(" ", "-")}`}
              >
                <item.icon className="mr-3 h-4 w-4" />
                {item.name}
              </Button>
            </Link>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full flex-col bg-background md:flex-row">
      {/* Mobile Nav */}
      <div className="flex h-14 items-center border-b border-border/50 px-4 md:hidden sticky top-0 bg-background/95 backdrop-blur z-30">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="-ml-2 mr-2">
              <Menu className="h-5 w-5" />
              <span className="sr-only">Toggle navigation menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-64">
            <SidebarContent />
          </SheetContent>
        </Sheet>
        <div className="flex items-center font-semibold tracking-tight">
          <MessageSquare className="h-5 w-5 text-primary mr-2" />
          BotAdmin
        </div>
      </div>

      {/* Desktop Sidebar */}
      <div className="hidden border-r border-border/50 bg-card md:block md:w-64 md:shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </div>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-auto">
        <div className="mx-auto max-w-6xl">
          {children}
        </div>
      </main>
    </div>
  );
}
