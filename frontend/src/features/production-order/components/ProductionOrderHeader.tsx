import { Plus, Download, Upload, Printer, Sparkles, Layers } from "lucide-react";
import { useProductionOrderStore } from "../store/production-order.store";
import { toast } from "sonner";

export function ProductionOrderHeader() {
  const store = useProductionOrderStore();

  const handlePrint = () => {
    window.print();
  };

  const handleExport = () => {
    toast.success("Exporting production orders to CSV...");
  };

  const handleImport = () => {
    toast.info("Importing production orders is available via ERP bridge.");
  };

  return (
    <header className="bg-zinc-900/95 border-b border-white/10 px-4 sm:px-6 py-4 shadow-sm backdrop-blur-md flex-shrink-0">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        {/* Left Info & Context */}
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/30 font-bold uppercase tracking-wider whitespace-nowrap flex items-center gap-1.5">
              <Layers className="w-3 h-3 text-blue-400" />
              Enterprise Order Registry
            </span>
            <span className="text-xs text-zinc-400 font-mono flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              TEXNEX MES &bull; Plant 1
            </span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Production Orders
            </h1>
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            Manage customer manufacturing contracts, line schedules, bundle traceability, and floor execution.
          </p>
        </div>

        {/* Action Toolbar */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
          <div className="flex items-center gap-1.5 bg-zinc-800/80 p-1 rounded-xl border border-white/10 shadow-xs">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              title="Print Order Overview"
            >
              <Printer className="w-3.5 h-3.5 text-zinc-400" />
              <span>Print</span>
            </button>
            <button
              onClick={handleExport}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              title="Export Orders to CSV"
            >
              <Download className="w-3.5 h-3.5 text-zinc-400" />
              <span>Export</span>
            </button>
            <button
              onClick={handleImport}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              title="Import Orders"
            >
              <Upload className="w-3.5 h-3.5 text-zinc-400" />
              <span>Import</span>
            </button>
          </div>

          <button
            onClick={() => store.setCreateModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-all cursor-pointer shadow-lg shadow-blue-950/40 border border-blue-400/30 shrink-0 whitespace-nowrap hover:scale-[1.02] active:scale-[0.98]"
          >
            <Plus className="w-4 h-4 text-blue-100" />
            <span>Create Order</span>
          </button>
        </div>
      </div>
    </header>
  );
}
