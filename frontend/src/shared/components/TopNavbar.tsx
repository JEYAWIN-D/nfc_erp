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
import { useShifts } from "@/features/shift/hooks/useShifts";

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
    const shiftList = Array.isArray(shifts) ? shifts : [];
    if (shiftList.length === 0) return { shiftName: "Shift A", shiftCode: "SH-A", startTime: "07:00", endTime: "15:00" };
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
      <div className="flex items-center gap-3 w-full">
        {/* Mobile hamburger */}
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden h-9 w-9 ml-3"
          onClick={toggleMobile}
        >
          <Menu className="h-4 w-4" />
        </Button>

        {/* Breadcrumb */}
        <div className="hidden md:flex items-center min-w-0 flex-1 pl-2">
          <Breadcrumb />
        </div>

        {/* Right side */}
        <div className="flex items-center gap-2 ml-auto shrink-0">
          {/* Brand badge */}
          <div className="hidden 2xl:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs text-amber-300 font-semibold">
            <img src="/dasa-mark.png" alt="DASA" className="w-3.5 h-3.5 object-contain" />
            <span className="font-mono tracking-wider font-bold">TEXNEX</span>
            <span className="text-[10px] text-amber-400/80 font-normal">| Powered by DASA</span>
          </div>

          {/* Search */}
          <SearchBar className="hidden md:flex w-52 xl:w-72" />

          {/* Date & Time */}
          <div className={cn(
            "hidden xl:flex flex-col items-end leading-none",
            "px-3 py-1.5 rounded-lg bg-muted/50 border text-xs"
          )}>
            <span className="font-mono font-semibold text-foreground">{time}</span>
            <span className="text-muted-foreground">{date}</span>
          </div>

          {/* Live active shift */}
          <div 
            className="hidden lg:flex items-center gap-1.5 text-xs text-muted-foreground px-2.5 py-1 rounded-lg bg-muted/50 border hover:bg-muted transition-colors"
            title={`Active Factory Shift: ${currentActiveShift?.startTime || '07:00'} - ${currentActiveShift?.endTime || '15:00'}`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-bold text-foreground">{currentActiveShift?.shiftName || 'Shift A'}</span>
            <span className="text-[10px] text-muted-foreground font-mono">({currentActiveShift?.startTime || '07:00'}-{currentActiveShift?.endTime || '15:00'})</span>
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
