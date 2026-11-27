import { Plus, Download, Upload, Shield } from "lucide-react";
import { useUserStore } from "../store/user.store";

export function UserHeader() {
  const store = useUserStore();

  return (
    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 px-6 py-4 bg-zinc-950 border-b border-white/10 flex-shrink-0">
      <div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 uppercase tracking-wider">
            RBAC &amp; Security
          </span>
          <h1 className="text-xl font-extrabold text-white tracking-tight">Identity &amp; Access Governance</h1>
        </div>
        <p className="text-xs text-white/40 mt-0.5 font-sans">
          Manage system users, role authorizations, session tokens, and security permissions
        </p>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <button className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white/70 hover:text-white text-xs font-semibold rounded-xl border border-white/10 transition-colors cursor-pointer">
          <Upload className="w-3.5 h-3.5 text-white/40" />
          <span>Import</span>
        </button>
        <button className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white/70 hover:text-white text-xs font-semibold rounded-xl border border-white/10 transition-colors cursor-pointer">
          <Download className="w-3.5 h-3.5 text-white/40" />
          <span>Export</span>
        </button>
        <div className="w-px h-5 bg-white/10 mx-1 hidden sm:block" />
        <button
          onClick={() => store.setCreateModalOpen(true)}
          className="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold font-mono rounded-xl shadow-lg shadow-blue-950/30 transition-all cursor-pointer active:scale-95"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add User</span>
        </button>
      </div>
    </div>
  );
}
