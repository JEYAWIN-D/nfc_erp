import { motion } from "framer-motion";
import { Outlet } from "react-router-dom";
import { Sidebar, MobileSidebar } from "@/shared/components/Sidebar";
import { TopNavbar } from "@/shared/components/TopNavbar";
import { NotificationPanel } from "@/shared/components/NotificationPanel";
import { useSidebarStore } from "@/store/sidebar.store";
import { SIDEBAR_WIDTH, SIDEBAR_COLLAPSED_WIDTH, NAVBAR_HEIGHT } from "@/shared/utils/constants";
import { useIsMobile } from "@/hooks/use-mobile";

// Page transitions
const pageVariants = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
};

export function DashboardLayout() {
  const { isCollapsed } = useSidebarStore();
  const isMobile = useIsMobile();
  const sidebarWidth = isCollapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH;
  const contentPadding = isMobile ? 0 : sidebarWidth;

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <Sidebar />

      {/* Mobile Drawer */}
      <MobileSidebar />

      {/* Navbar */}
      <TopNavbar sidebarWidth={sidebarWidth} />

      {/* Notification Panel (portal-like, fixed) */}
      <NotificationPanel />

      {/* Main content area */}
      <motion.div
        animate={{ paddingLeft: contentPadding }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
        className="flex flex-col min-h-screen"
        style={{ paddingTop: NAVBAR_HEIGHT }}
      >
        <motion.div
          key="page-content"
          variants={pageVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="flex-1"
        >
          <Outlet />
        </motion.div>

        {/* Footer */}
        <footer className="border-t px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground bg-card/40">
          <div className="flex items-center gap-2">
            <img src="/dasa-mark.png" alt="DASA" className="w-4 h-4 object-contain" />
            <span className="font-semibold text-foreground">&quot;TEXNEX&quot; Smart Garments</span>
            <span>— ERP Platform v1.0.0</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span>© {new Date().getFullYear()}</span>
            <span className="text-amber-500 font-semibold">Powered by DASA Tech Software Solutions</span>
          </div>
        </footer>
      </motion.div>
    </div>
  );
}
