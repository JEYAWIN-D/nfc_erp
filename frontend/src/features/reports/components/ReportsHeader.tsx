import { Download, FileText, Printer, FileSpreadsheet, Sparkles } from "lucide-react";
import { useReportsStore } from "../store/reports.store";
import { reportsService } from "../services/reports.service";

export function ReportsHeader() {
  const { openPrintModal, activeCategory } = useReportsStore();

  const handleExport = (format: 'excel' | 'pdf' | 'csv') => {
    if (format === 'pdf') {
      openPrintModal(null, "portrait");
    } else {
      reportsService.exportReport('projects', format);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 px-4 sm:px-6 py-4 bg-slate-900/80 border-b border-slate-800 flex-shrink-0 backdrop-blur-sm">
      <div>
        <div className="flex items-center gap-2.5">
          <span className="px-2.5 py-1 rounded-md bg-blue-500/10 border border-blue-500/20 text-blue-400 font-mono font-bold text-xs uppercase tracking-wider">
            TEXNEX MES
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-slate-100 tracking-tight">
            Production &amp; Quality Intelligence
          </h1>
        </div>
        <p className="text-xs text-slate-400 mt-1">
          Viewing: <strong className="text-slate-200">{activeCategory}</strong> • Multi-orientation reporting, project sorting &amp; high-fidelity exports.
        </p>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <button 
          onClick={() => handleExport('excel')}
          className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-300 text-xs font-semibold rounded-xl border border-emerald-500/30 transition-all cursor-pointer shadow-sm"
          title="Export complete tabular records to Excel (.xlsx)"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" /> Export Excel
        </button>
        <button 
          onClick={() => handleExport('pdf')}
          className="flex items-center gap-1.5 px-3 py-2 bg-rose-600/15 hover:bg-rose-600/25 text-rose-300 text-xs font-semibold rounded-xl border border-rose-500/30 transition-all cursor-pointer shadow-sm"
          title="Open interactive multi-orientation PDF print preview"
        >
          <FileText className="w-3.5 h-3.5 text-rose-400" /> PDF Document
        </button>
        <button 
          onClick={() => handleExport('csv')}
          className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl border border-slate-700 transition-all cursor-pointer shadow-sm"
          title="Export comma-separated values (.csv)"
        >
          <Download className="w-3.5 h-3.5" /> CSV
        </button>
        <button 
          onClick={() => openPrintModal(null, "landscape")}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-blue-900/30 transition-all cursor-pointer"
          title="Print directly with graphs, shifts &amp; routing tables"
        >
          <Printer className="w-3.5 h-3.5" /> Print Report
        </button>
      </div>
    </div>
  );
}
