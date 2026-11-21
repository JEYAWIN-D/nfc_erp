import { NavLink, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Factory,
  Building2,
  Users,
  Cog,
  Computer,
  Terminal,
  Wrench,
  Clock,
  ClipboardList,
  ScanLine,
  FileText,
  Layers,
  ShieldCheck,
  UserCheck,
  BarChart3,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  X,
  CalendarDays,
  Kanban,
  Zap,
  Tag,
  Radio,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/shared/components/Logo";
import { useSidebarStore } from "@/store/sidebar.store";
import { useAuthStore } from "@/store/auth.store";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { NavItem } from "@/shared/types";

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", icon: LayoutDashboard, path: "/dashboard" },
      { label: "Live Factory", icon: Factory, path: "/live-factory" },
    ],
  },
  {
    title: "Production & Planning",
    items: [
      { label: "Production Orders", icon: FileText, path: "/production-orders" },
      { label: "Production Planning", icon: CalendarDays, path: "/planning/center" },
      { label: "Planning Board", icon: Kanban, path: "/planning/board" },
      { label: "Floor Execution (IoT)", icon: Zap, path: "/iot-demo" },
      { label: "IoT Monitoring", icon: Radio, path: "/iot/monitoring" },
    ],
  },
  {
    title: "Workforce & Shifts",
    items: [
      { label: "Shifts & Monitoring", icon: Clock, path: "/shifts" },
      { label: "Factory Workers", icon: Users, path: "/workers" },
      { label: "Attendance Tracking", icon: ScanLine, path: "/attendance" },
      { label: "Worker Assignments", icon: ClipboardList, path: "/assignments" },
    ],
  },
  {
    title: "Quality Control (QC)",
    items: [
      { label: "Quality Control", icon: ShieldCheck, path: "/qc" },
      { label: "QC Inspectors", icon: UserCheck, path: "/qc-staff" },
      { label: "Tag & QC Workflow", icon: Tag, path: "/tag-workflow" },
    ],
  },
  {
    title: "Machinery & Plant",
    items: [
      { label: "Machines Inventory", icon: Cog, path: "/machines" },
      { label: "Machine Types", icon: Computer, path: "/machine-types" },
      { label: "Hardware Terminals", icon: Terminal, path: "/terminals" },
      { label: "Departments & Rooms", icon: Building2, path: "/departments" },
      { label: "Operations Master", icon: Wrench, path: "/operations" },
      { label: "Bundle Management", icon: Layers, path: "/bundles" },
    ],
  },
  {
    title: "Reports & Admin",
    items: [
      { label: "Manufacturing Reports", icon: BarChart3, path: "/reports" },
      { label: "User Management", icon: Users, path: "/users" },
      { label: "System Settings", icon: Settings, path: "/settings" },
    ],
  },
];

interface NavItemButtonProps {
  item: NavItem;
  isCollapsed: boolean;
  onClick?: () => void;
}

function NavItemButton({ item, isCollapsed, onClick }: NavItemButtonProps) {
  const location = useLocation();
  const isActive = location.pathname === item.path || (item.path !== "/" && location.pathname.startsWith(item.path + "/"));
  const Icon = item.icon;

  const content = (
    <NavLink
      to={item.path}
      onClick={onClick}
      className={cn(
        "relative flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold",
        "transition-all duration-150 group",
        isActive
          ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20 font-bold"
          : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
      )}
    >
      <Icon className={cn("w-4 h-4 flex-shrink-0 transition-colors", isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground")} />
      {!isCollapsed && (
        <span className="truncate leading-none">
          {item.label}
        </span>
      )}
      {item.badge && !isCollapsed && (
        <span className="ml-auto text-[10px] font-bold bg-primary/20 text-primary rounded-full px-1.5 py-0.5">
          {item.badge}
        </span>
      )}
    </NavLink>
  );

  if (isCollapsed) {
    return (
      <Tooltip>
        <TooltipTrigger render={content} />
        <TooltipContent side="right" className="font-semibold text-xs">
          {item.label}
        </TooltipContent>
      </Tooltip>
    );
  }

  return content;
}

// ─── Desktop Sidebar ───────────────────────────────────────────────────────

export function Sidebar() {
  const { isCollapsed, toggleCollapse } = useSidebarStore();
  const navigate = useNavigate();
  const { logout } = useAuthStore();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <TooltipProvider>
      <motion.aside
        initial={false}
        animate={{ width: isCollapsed ? 68 : 240 }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
        className="hidden lg:flex flex-col h-screen bg-card border-r fixed left-0 top-0 z-30 overflow-hidden shadow-sm"
      >
        {/* Logo Header */}
        <div className="flex items-center justify-between h-14 px-3 border-b flex-shrink-0 bg-card">
          <Logo collapsed={isCollapsed} />
          <button
            onClick={toggleCollapse}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="ml-auto flex-shrink-0 w-7 h-7 rounded-lg hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Categorized Nav items */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-2 space-y-4 custom-scrollbar">
          {NAV_GROUPS.map((group, gIdx) => (
            <div key={group.title || gIdx} className="space-y-1">
              {!isCollapsed && (
                <div className="px-3 pt-1 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/70">
                  {group.title}
                </div>
              )}
              {isCollapsed && gIdx > 0 && (
                <div className="my-1.5 border-t border-border/40 mx-2" />
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <NavItemButton key={item.path} item={item} isCollapsed={isCollapsed} />
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* Logout Footer */}
        <div className="p-2 border-t flex-shrink-0 bg-muted/20">
          {!isCollapsed && (
            <div className="px-2 pt-0.5 pb-2 flex items-center justify-center gap-1 text-[9px] text-muted-foreground/70 font-semibold uppercase tracking-wider border-b border-border/30 mb-1.5">
              <span>Powered by</span>
              <span className="text-amber-500 font-extrabold">DASA TECH</span>
            </div>
          )}
          <Tooltip>
            <TooltipTrigger render={
              <button
                onClick={handleLogout}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold w-full",
                  "text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                )}
              >
                <LogOut className="w-4 h-4 flex-shrink-0" />
                {!isCollapsed && <span>Logout</span>}
              </button>
            } />
            {isCollapsed && (
              <TooltipContent side="right">Logout</TooltipContent>
            )}
          </Tooltip>
        </div>
      </motion.aside>
    </TooltipProvider>
  );
}

// ─── Mobile Sidebar Drawer ──────────────────────────────────────────────────

export function MobileSidebar() {
  const { isMobileOpen, closeMobile } = useSidebarStore();
  const navigate = useNavigate();
  const { logout } = useAuthStore();

  const handleLogout = () => {
    logout();
    navigate("/login");
    closeMobile();
  };

  return (
    <AnimatePresence>
      {isMobileOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
            onClick={closeMobile}
          />
          {/* Sidebar Drawer */}
          <motion.aside
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            className="fixed inset-y-0 left-0 z-50 w-72 bg-card border-r flex flex-col lg:hidden shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between h-14 px-4 border-b">
              <Logo />
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg cursor-pointer" onClick={closeMobile}>
                <X className="w-4 h-4" />
              </Button>
            </div>

            <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-4 custom-scrollbar">
              {NAV_GROUPS.map((group, gIdx) => (
                <div key={group.title || gIdx} className="space-y-1">
                  <div className="px-2 pt-1 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/70">
                    {group.title}
                  </div>
                  <div className="space-y-0.5">
                    {group.items.map((item) => (
                      <NavItemButton key={item.path} item={item} isCollapsed={false} onClick={closeMobile} />
                    ))}
                  </div>
                </div>
              ))}
            </nav>

            <div className="p-3 border-t bg-muted/20">
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold w-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
              <div className="pt-2 text-center text-[10px] text-muted-foreground/80 font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 border-t border-border/20 mt-2">
                <img src="/dasa-mark.png" alt="DASA" className="w-3.5 h-3.5 object-contain" />
                <span>&quot;TEXNEX&quot; • Powered by DASA</span>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
