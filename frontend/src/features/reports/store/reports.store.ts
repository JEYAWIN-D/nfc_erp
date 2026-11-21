import { create } from "zustand";

export type ReportCategory = 
  | "Project-Wise (Orders)"
  | "Factory Overview"
  | "Production" 
  | "Worker Performance" 
  | "Machine Utilization" 
  | "Attendance" 
  | "QC" 
  | "Bundle" 
  | "Downtime" 
  | "Shift";

export type PrintOrientation = "portrait" | "landscape" | "a3" | "thermal";

interface ReportsStore {
  activeCategory: ReportCategory;
  
  // Filter states
  projectFilter: string; // 'all' or productionOrderId
  statusFilter: string;  // 'all' or OrderStatus
  dateFilter: string;
  departmentFilter: string;
  shiftFilter: string;
  workerFilter: string;
  machineFilter: string;
  operationFilter: string;
  searchQuery: string;

  // Sorting states
  sortBy: string;        // 'orderNumber', 'targetQuantity', 'completedQuantity', 'completionRate', 'defectRate', 'createdAt', 'status', 'priority'
  sortOrder: "asc" | "desc";

  // Print & Modal states
  isPrintModalOpen: boolean;
  printOrientation: PrintOrientation;
  selectedProjectForPrint: any | null;

  // Actions
  setActiveCategory: (cat: ReportCategory) => void;
  setProjectFilter: (v: string) => void;
  setStatusFilter: (v: string) => void;
  setDateFilter: (v: string) => void;
  setDepartmentFilter: (v: string) => void;
  setShiftFilter: (v: string) => void;
  setWorkerFilter: (v: string) => void;
  setMachineFilter: (v: string) => void;
  setOperationFilter: (v: string) => void;
  setSearchQuery: (v: string) => void;
  setSortBy: (field: string) => void;
  setSortOrder: (order: "asc" | "desc") => void;
  toggleSortOrder: () => void;
  setIsPrintModalOpen: (open: boolean) => void;
  setPrintOrientation: (orientation: PrintOrientation) => void;
  setSelectedProjectForPrint: (project: any | null) => void;
  openPrintModal: (project?: any, orientation?: PrintOrientation) => void;
  resetFilters: () => void;
}

const FILTER_DEFAULTS = {
  projectFilter: "all",
  statusFilter: "all",
  dateFilter: "all",
  departmentFilter: "all",
  shiftFilter: "all",
  workerFilter: "all",
  machineFilter: "all",
  operationFilter: "all",
  searchQuery: "",
  sortBy: "orderNumber",
  sortOrder: "desc" as const,
};

export const useReportsStore = create<ReportsStore>((set) => ({
  activeCategory: "Project-Wise (Orders)",
  
  ...FILTER_DEFAULTS,

  isPrintModalOpen: false,
  printOrientation: "portrait",
  selectedProjectForPrint: null,

  setActiveCategory: (cat) => set({ activeCategory: cat }),
  setProjectFilter: (v) => set({ projectFilter: v }),
  setStatusFilter: (v) => set({ statusFilter: v }),
  setDateFilter: (v) => set({ dateFilter: v }),
  setDepartmentFilter: (v) => set({ departmentFilter: v }),
  setShiftFilter: (v) => set({ shiftFilter: v }),
  setWorkerFilter: (v) => set({ workerFilter: v }),
  setMachineFilter: (v) => set({ machineFilter: v }),
  setOperationFilter: (v) => set({ operationFilter: v }),
  setSearchQuery: (v) => set({ searchQuery: v }),
  
  setSortBy: (field) => set((state) => ({
    sortBy: field,
    sortOrder: state.sortBy === field && state.sortOrder === "desc" ? "asc" : "desc"
  })),
  setSortOrder: (order) => set({ sortOrder: order }),
  toggleSortOrder: () => set((state) => ({ sortOrder: state.sortOrder === "asc" ? "desc" : "asc" })),
  
  setIsPrintModalOpen: (open) => set({ isPrintModalOpen: open }),
  setPrintOrientation: (orientation) => set({ printOrientation: orientation }),
  setSelectedProjectForPrint: (project) => set({ selectedProjectForPrint: project }),
  openPrintModal: (project = null, orientation = "portrait") => set({
    isPrintModalOpen: true,
    selectedProjectForPrint: project,
    printOrientation: orientation
  }),

  resetFilters: () => set(FILTER_DEFAULTS),
}));
