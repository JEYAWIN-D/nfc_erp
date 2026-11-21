import { ReportsHeader } from "./components/ReportsHeader";
import { ReportsSidebar } from "./components/ReportsSidebar";
import { ReportsFilter } from "./components/ReportsFilter";
import { DashboardView } from "./components/views/DashboardView";
import { ProjectWiseReportView } from "./components/views/ProjectWiseReportView";
import { useReportsStore } from "./store/reports.store";

export default function ReportsPage() {
  const { activeCategory } = useReportsStore();

  return (
    <div className="h-full flex flex-col bg-slate-950 text-slate-100 overflow-hidden relative">
      <ReportsHeader />
      <ReportsFilter />
      <div className="flex-1 flex overflow-hidden">
        <ReportsSidebar />
        {activeCategory === "Project-Wise (Orders)" ? (
          <ProjectWiseReportView />
        ) : (
          <DashboardView />
        )}
      </div>
    </div>
  );
}
