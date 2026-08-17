import { Plus, Download, Upload, Printer } from "lucide-react";
import { useProductionOrderStore } from "../store/production-order.store";

export function ProductionOrderHeader() {
  const store = useProductionOrderStore();

  return (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 px-4 sm:px-6 py-4 bg-zinc-950 border-b border-white/[0.05] flex-shrink-0">
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">Production Orders</h1>
        <p className="text-xs sm:text-sm text-white/50 mt-1">Manage customer production orders from creation to completion.</p>
      </div>

      <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
        <button className="flex items-center gap-2 px-3 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-xs sm:text-sm font-medium rounded-md border border-white/10 transition-colors">
          <Printer className="w-4 h-4 text-white/60" /> Print
        </button>
        <button className="flex items-center gap-2 px-3 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-xs sm:text-sm font-medium rounded-md border border-white/10 transition-colors">
          <Download className="w-4 h-4 text-white/60" /> Export
        </button>
        <button className="flex items-center gap-2 px-3 py-2 bg-zinc-900 hover:bg-zinc-800 text-white text-xs sm:text-sm font-medium rounded-md border border-white/10 transition-colors">
          <Upload className="w-4 h-4 text-white/60" /> Import
        </button>
        <div className="hidden sm:block w-px h-6 bg-white/10 mx-1" />
        <button
          onClick={() => store.setCreateModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-bold rounded-md shadow-lg shadow-blue-900/20 transition-colors ml-auto sm:ml-0"
        >
          <Plus className="w-4 h-4" /> Create Order
        </button>
      </div>
    </div>
  );
}
