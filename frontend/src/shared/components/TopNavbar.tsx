import { useState, useEffect, useMemo } from "react";
import { Menu, Clock } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Breadcrumb } from "./Breadcrumb";
import { SearchBar } from "./SearchBar";
import { ThemeSwitcher } from "./ThemeSwitcher";
import { FontSizeController } from "./FontSizeController";
import { NotificationBell } from "./NotificationPanel";
import { ProfileDropdown } from "./ProfileDropdown";
import { useSidebarStore } from "@/store/sidebar.store";
import { getCurrentDate, getCurrentTime } from "@/shared/utils/date.utils";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";
import { useShifts, isAllowedShift } from "@/features/shift/hooks/useShifts";

interface TopNavbarProps {
  sidebarWidth: number;
}

export function TopNavbar({ sidebarWidth }: TopNavbarProps) {
  const { toggleMobile } = useSidebarStore();
  const isMobile = useIsMobile();
  const [time, setTime] = useState(getCurrentTime());
  const date = getCurrentDate();
  const { data: shifts = [] } = useShifts();

  // Dynamically determine current active shift from current clock time
  const currentActiveShift = useMemo(() => {
    const shiftList = (Array.isArray(shifts) ? shifts : []).filter(isAllowedShift);
    if (shiftList.length === 0) return { shiftName: "General Shift", shiftCode: "GEN-01", startTime: "09:00", endTime: "17:30" };
    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    
    const active = shiftList.find((s: any) => {
      if (!s.startTime || !s.endTime) return false;
      const [sh, sm] = s.startTime.split(':').map(Number);
      const [eh, em] = s.endTime.split(':').map(Number);
      const startM = (sh || 0) * 60 + (sm || 0);
      const endM = (eh || 0) * 60 + (em || 0);
      if (s.isOvernight || startM > endM) {
        return currentMinutes >= startM || currentMinutes < endM;
      }
      return currentMinutes >= startM && currentMinutes <= endM;
    });
    return active || shiftList[0];
  }, [shifts, time]);

  // Live clock
  useEffect(() => {
    const interval = setInterval(() => setTime(getCurrentTime()), 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <motion.header
      animate={{ paddingLeft: isMobile ? 0 : sidebarWidth }}
      transition={{ type: "spring", damping: 28, stiffness: 300 }}
      className="fixed top-0 right-0 left-0 z-20 h-14 bg-background/80 backdrop-blur-md border-b flex items-center pr-4"
    >
      <div className="flex items-center justify-between gap-3 w-full px-3">
        {/* Mobile hamburger & Breadcrumb */}
        <div className="flex items-center gap-2 min-w-0 max-w-[45%]">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden h-8 w-8 shrink-0"
            onClick={toggleMobile}
          >
            <Menu className="h-4 w-4" />
          </Button>

          <div className="hidden md:flex items-center min-w-0 overflow-hidden">
            <Breadcrumb />
          </div>
        </div>

        {/* Right side controls */}
        <div className="flex items-center gap-2 ml-auto shrink-0">
          {/* Quick Search */}
          <SearchBar className="hidden md:flex w-36 lg:w-48 xl:w-56" />

          {/* Live active shift */}
          <div 
            className="hidden lg:flex items-center gap-2 text-xs px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-foreground shrink-0 shadow-xs"
            title={`Active Factory Shift: ${currentActiveShift?.startTime || '07:00'} - ${currentActiveShift?.endTime || '15:00'}`}
          >
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="font-semibold text-emerald-400 text-xs">{currentActiveShift?.shiftName || 'General Shift'}</span>
            <span className="text-[11px] text-muted-foreground font-mono">({currentActiveShift?.startTime || '09:00'}–{currentActiveShift?.endTime || '17:30'})</span>
          </div>

          {/* Date & Time */}
          <div className={cn(
            "hidden 2xl:flex flex-col items-end leading-none shrink-0",
            "px-2.5 py-1 rounded-lg bg-muted/40 border text-xs"
          )}>
            <span className="font-mono font-semibold text-foreground text-[11px]">{time}</span>
            <span className="text-muted-foreground text-[10px] mt-0.5">{date}</span>
          </div>

          <FontSizeController />
          <ThemeSwitcher />
          <NotificationBell />
          <ProfileDropdown />
        </div>
      </div>
    </motion.header>
  );
}
