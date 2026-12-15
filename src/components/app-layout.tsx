import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import {
  LayoutDashboard,
  FolderKanban,
  ListChecks,
  Users,
  LogOut,
  Target,
  Tags,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { signOut } from "@/integrations/api/auth";
import { useAuth } from "@/hooks/use-auth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const NAV: Array<{ to: string; label: string; icon: LucideIcon; roles?: string[] }> = [
  { to: "/dashboard", label: "Visão geral", icon: LayoutDashboard },
  { to: "/activities", label: "Atividades", icon: ListChecks },
  { to: "/projects", label: "Projetos", icon: FolderKanban },
  { to: "/requesters", label: "Solicitantes", icon: Users },
  { to: "/goals", label: "Metas", icon: Target, roles: ["admin", "gestor"] },
  { to: "/catalogs", label: "Categorias e tipos", icon: Tags, roles: ["admin", "gestor"] },
  { to: "/users", label: "Usuários", icon: ShieldCheck, roles: ["admin"] },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const visibleNav = NAV.filter(
    (item) => !item.roles || item.roles.some((role) => user?.roles?.includes(role)),
  );
  const currentPage = visibleNav.find((item) => pathname.startsWith(item.to))?.label ?? "Atlas";
  const initials = (user?.full_name ?? user?.email ?? "?")
    .split(" ")
    .map((part: string) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  async function handleSignOut() {
    await signOut();
    navigate({ to: "/auth", replace: true });
  }

  const navLinks = (mobile = false) =>
    visibleNav.map((item) => {
      const active = pathname.startsWith(item.to);
      return (
        <Link
          key={item.to}
          to={item.to}
          aria-current={active ? "page" : undefined}
          className={
            mobile
              ? `inline-flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-xs font-medium ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`
              : `group flex items-center gap-3 rounded-md px-3 py-2 text-[13px] font-medium transition-colors ${
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground/75 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"
                }`
          }
        >
          <item.icon className={mobile ? "h-3.5 w-3.5" : "h-4 w-4 opacity-80"} />
          {item.label}
          {!mobile && active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-amber-300" />}
        </Link>
      );
    });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-sidebar text-sidebar-foreground md:flex">
        <Link
          to="/dashboard"
          className="flex h-[76px] items-center gap-3 border-b border-sidebar-border px-5"
        >
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-amber-300 font-display text-lg font-extrabold text-[#263c37]">
            A
          </span>
          <span>
            <span className="block font-display text-[17px] font-bold tracking-tight">atlas</span>
            <span className="mt-0.5 block text-[9px] font-medium uppercase tracking-[0.2em] text-sidebar-foreground/55">
              gestão de trabalho
            </span>
          </span>
        </Link>

        <div className="px-4 pt-7">
          <div className="mb-2 px-3 text-[9px] font-semibold uppercase tracking-[0.18em] text-sidebar-foreground/45">
            Espaço de trabalho
          </div>
          <nav className="space-y-1">{navLinks()}</nav>
        </div>

        <div className="mt-auto border-t border-sidebar-border p-3">
          <DropdownMenu>
            <DropdownMenuTrigger className="flex w-full items-center gap-3 rounded-md p-2 text-left transition-colors hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-foreground/40">
              <Avatar className="h-8 w-8 rounded-md">
                <AvatarFallback className="rounded-md bg-sidebar-accent text-xs font-semibold text-sidebar-foreground">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold">
                  {user?.full_name ?? user?.email}
                </span>
                <span className="mt-0.5 block truncate text-[10px] text-sidebar-foreground/55">
                  {user?.roles?.[0] ?? "Usuário"}
                </span>
              </span>
              <span className="text-xs text-sidebar-foreground/50">•••</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" side="top" className="w-56">
              <DropdownMenuLabel>{user?.email}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleSignOut}>
                <LogOut className="mr-2 h-4 w-4" />
                Sair da conta
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      <div className="min-h-screen md:pl-60">
        <header className="sticky top-0 z-20 flex h-[62px] items-center justify-between border-b border-border bg-background/95 px-5 backdrop-blur md:px-8">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium text-muted-foreground">Atlas</span>
            <span className="text-border">/</span>
            <span className="font-semibold text-foreground">{currentPage}</span>
          </div>
          <div className="hidden items-center gap-2 text-[11px] text-muted-foreground sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-success" />
            Sistema operacional
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger className="grid h-8 w-8 place-items-center rounded-md bg-muted text-[10px] font-bold text-foreground md:hidden">
              {initials}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>{user?.email}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleSignOut}>
                <LogOut className="mr-2 h-4 w-4" />
                Sair da conta
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <nav
          aria-label="Navegação principal"
          className="flex gap-1 overflow-x-auto border-b border-border bg-card px-3 py-2 md:hidden"
        >
          {navLinks(true)}
        </nav>

        <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 md:px-8 md:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
