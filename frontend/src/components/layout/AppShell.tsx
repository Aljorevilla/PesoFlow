import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  PieChart,
  Receipt,
  Wallet,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';

export type NavSection = 'overview' | 'salary' | 'budgets' | 'bills';

interface AppShellProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  children: ReactNode;
}

const NAV_ITEMS: {
  id: NavSection;
  label: string;
  shortLabel: string;
  subtitle: string;
  icon: typeof LayoutDashboard;
}[] = [
  {
    id: 'overview',
    label: 'Overview',
    shortLabel: 'Overview',
    subtitle: 'Summary of your income & planned expenses',
    icon: LayoutDashboard,
  },
  {
    id: 'salary',
    label: 'Salary & Paychecks',
    shortLabel: 'Salary',
    subtitle: 'Calculate & log your salary cutoffs',
    icon: Wallet,
  },
  {
    id: 'budgets',
    label: 'Budgets',
    shortLabel: 'Budgets',
    subtitle: 'Plan your semi-monthly cutoff budgets',
    icon: PieChart,
  },
  {
    id: 'bills',
    label: 'Bills Management',
    shortLabel: 'Bills',
    subtitle: 'Monitor bills, due dates & recurring schedules',
    icon: Receipt,
  },
];

export function AppShell({
  activeSection,
  onSelectSection,
  children,
}: AppShellProps) {
  const { user, logout } = useAuth();
  const [isSidebarHovered, setIsSidebarHovered] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (section: NavSection) => {
    onSelectSection(section);
    setIsMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-muted/30 text-foreground flex flex-col overflow-x-hidden">
      {/* Desktop Auto-Hide Hover Sidebar */}
      <aside
        onMouseEnter={() => setIsSidebarHovered(true)}
        onMouseLeave={() => setIsSidebarHovered(false)}
        onFocus={() => setIsSidebarHovered(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            setIsSidebarHovered(false);
          }
        }}
        className={cn(
          'hidden md:flex fixed inset-y-0 left-0 z-40 flex-col border-r bg-background transition-all duration-200 ease-in-out overflow-hidden',
          isSidebarHovered ? 'w-64 shadow-xl' : 'w-16',
        )}
      >
        <div className="h-16 px-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/pesoflow-logo.jpg"
              alt="PesoFlow logo"
              className="h-8 w-8 rounded-lg object-cover shrink-0 shadow-xs"
            />
            <div
              className={cn(
                'transition-opacity duration-150 whitespace-nowrap',
                isSidebarHovered ? 'opacity-100' : 'opacity-0 pointer-events-none',
              )}
            >
              <p className="font-semibold leading-none tracking-tight">PesoFlow</p>
              <p className="text-xs text-muted-foreground mt-1">Cashflow &amp; Salary</p>
            </div>
          </div>
          {isSidebarHovered && (
            <Badge variant="secondary" className="text-[10px] shrink-0">
              Draft
            </Badge>
          )}
        </div>

        <Separator />

        <nav className="p-2.5 flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <Button
                key={item.id}
                variant={isActive ? 'secondary' : 'ghost'}
                title={item.label}
                className={cn(
                  'h-10 transition-all',
                  isActive && 'bg-emerald-600/10 text-emerald-700 hover:bg-emerald-600/15 hover:text-emerald-700 font-semibold',
                  isSidebarHovered ? 'justify-start px-3 gap-3' : 'justify-center px-0',
                )}
                onClick={() => handleSelect(item.id)}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span
                  className={cn(
                    'whitespace-nowrap transition-opacity duration-150',
                    isSidebarHovered ? 'opacity-100' : 'opacity-0 w-0 overflow-hidden',
                  )}
                >
                  {item.label}
                </span>
              </Button>
            );
          })}
        </nav>

        <div className="mt-auto p-2.5 space-y-1 border-t">
          <Button
            variant="ghost"
            title="Sign Out"
            className={cn(
              'w-full h-10 text-destructive hover:text-destructive transition-all',
              isSidebarHovered ? 'justify-start px-3 gap-3' : 'justify-center px-0',
            )}
            onClick={logout}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span
              className={cn(
                'whitespace-nowrap transition-opacity duration-150',
                isSidebarHovered ? 'opacity-100' : 'opacity-0 w-0 overflow-hidden',
              )}
            >
              Sign Out
            </span>
          </Button>
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] bg-background h-full border-r flex flex-col shadow-xl">
            <div className="h-16 px-4 flex items-center justify-between border-b">
              <div className="flex items-center gap-2.5">
                <img
                  src="/pesoflow-logo.jpg"
                  alt="PesoFlow logo"
                  className="h-8 w-8 rounded-lg object-cover shrink-0 shadow-xs"
                />
                <div>
                  <p className="font-semibold leading-none tracking-tight">PesoFlow</p>
                  <p className="text-xs text-muted-foreground mt-1">Cashflow &amp; Salary</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close menu"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <nav className="p-3 flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <Button
                    key={item.id}
                    variant={isActive ? 'secondary' : 'ghost'}
                    className="justify-start gap-3 h-11"
                    onClick={() => handleSelect(item.id)}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Button>
                );
              })}
            </nav>

            <div className="mt-auto p-3 border-t space-y-1">
              <Button
                variant="ghost"
                className="w-full justify-start gap-3 h-10 text-destructive hover:text-destructive"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  logout();
                }}
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </Button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area (offset for collapsed desktop rail) */}
      <div className="flex-1 flex flex-col min-w-0 md:pl-16">
        <header className="sticky top-0 z-30 h-16 sm:h-[72px] border-b bg-background/95 backdrop-blur px-4 sm:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden shrink-0"
              aria-label="Open menu"
              onClick={() => setIsMobileMenuOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-semibold tracking-tight truncate">
                {NAV_ITEMS.find((n) => n.id === activeSection)?.label}
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground truncate">
                {NAV_ITEMS.find((n) => n.id === activeSection)?.subtitle}
              </p>
            </div>
          </div>

          <div className="relative shrink-0" ref={userMenuRef}>
            <button
              type="button"
              onClick={() => setIsUserMenuOpen((prev) => !prev)}
              className="flex items-center gap-2.5 rounded-lg border bg-background px-2.5 py-1.5 text-left hover:bg-muted/60 transition-colors"
            >
              {user?.photoUrl ? (
                <img
                  src={user.photoUrl}
                  alt={user.displayName}
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 rounded-full object-cover shrink-0"
                />
              ) : (
                <div className="h-8 w-8 rounded-full bg-primary/15 text-primary flex items-center justify-center text-xs font-semibold uppercase shrink-0">
                  {(user?.displayName ?? 'U').slice(0, 2)}
                </div>
              )}
              <div className="hidden sm:block min-w-0">
                <p className="text-sm font-medium leading-none truncate">
                  {user?.displayName}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-[160px]">
                  {user?.username}
                </p>
              </div>
              <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
            </button>

            {isUserMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl border bg-background p-1.5 shadow-lg z-50">
                <div className="px-2.5 py-2 border-b mb-1 sm:hidden">
                  <p className="text-sm font-medium truncate">{user?.displayName}</p>
                  <p className="text-xs text-muted-foreground truncate">{user?.username}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    logout();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-6 lg:p-8 pb-24 md:pb-8 max-w-[1440px] w-full min-w-0 mx-auto space-y-6">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t bg-background/95 backdrop-blur grid grid-cols-4 h-16 px-1"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={cn(
                'flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors',
                isActive ? 'text-emerald-700 font-semibold' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
