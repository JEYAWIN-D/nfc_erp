import { create } from 'zustand';
import type { MachineStatus } from '../types/factory.types';

export type ViewMode = '2d' | 'pseudo3d' | '3d';
export type DrillLevel = 'facility' | 'floor' | 'room' | 'row';
export type HeatmapMode = 'status' | 'reason';

interface FactoryStore {
  // Existing
  selectedMachineId: string | null;
  selectMachine: (id: string | null) => void;
  hoveredMachineId: string | null;
  hoverMachine: (id: string | null) => void;
  statusFilter: MachineStatus | 'all';
  setStatusFilter: (status: MachineStatus | 'all') => void;
  buildingFilter: string | 'all';
  setBuildingFilter: (buildingId: string | 'all') => void;
  zoom: number;
  setZoom: (zoom: number) => void;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;

  // Drill-down navigation
  drillLevel: DrillLevel;
  currentLevel: DrillLevel;
  selectedFacility: string | null;
  selectedFloor: string | null;
  selectedRoom: string | null;
  selectedRow: string | null;
  selectedFloorId: string | null;
  selectedRoomId: string | null;
  selectedRowId: string | null;
  drillToFloor: (floorId: string) => void;
  drillToRoom: (roomId: string) => void;
  drillToRow: (rowId: string) => void;
  drillUp: (level: DrillLevel) => void;
  navigateLevel: (level: DrillLevel, ids?: { facility?: string; floor?: string; room?: string; row?: string }) => void;

  // Heatmap
  heatmapMode: HeatmapMode | null; // null = normal status coloring
  setHeatmapMode: (mode: HeatmapMode | null) => void;

  // Search
  searchQuery: string;
  setSearchQuery: (q: string) => void;
}

export const useFactoryStore = create<FactoryStore>((set) => ({
  selectedMachineId: null,
  selectMachine: (id) => set({ selectedMachineId: id }),
  hoveredMachineId: null,
  hoverMachine: (id) => set({ hoveredMachineId: id }),
  statusFilter: 'all',
  setStatusFilter: (status) => set({ statusFilter: status }),
  buildingFilter: 'all',
  setBuildingFilter: (buildingId) => set({ buildingFilter: buildingId }),
  zoom: 1,
  setZoom: (zoom) => set({ zoom: Math.min(Math.max(zoom, 0.5), 2) }),
  viewMode: '2d',
  setViewMode: (mode) => set({ viewMode: mode }),

  // Drill-down
  drillLevel: 'facility',
  currentLevel: 'facility',
  selectedFacility: null,
  selectedFloor: null,
  selectedRoom: null,
  selectedRow: null,
  selectedFloorId: null,
  selectedRoomId: null,
  selectedRowId: null,
  drillToFloor: (floorId) => set({ drillLevel: 'floor', currentLevel: 'floor', selectedFloorId: floorId, selectedFloor: floorId, selectedRoomId: null, selectedRoom: null, selectedRowId: null, selectedRow: null }),
  drillToRoom: (roomId) => set({ drillLevel: 'room', currentLevel: 'room', selectedRoomId: roomId, selectedRoom: roomId, selectedRowId: null, selectedRow: null }),
  drillToRow: (rowId) => set({ drillLevel: 'row', currentLevel: 'row', selectedRowId: rowId, selectedRow: rowId }),
  drillUp: (level) => {
    if (level === 'facility') set({ drillLevel: 'facility', currentLevel: 'facility', selectedFloorId: null, selectedFloor: null, selectedRoomId: null, selectedRoom: null, selectedRowId: null, selectedRow: null, selectedMachineId: null });
    else if (level === 'floor') set({ drillLevel: 'floor', currentLevel: 'floor', selectedRoomId: null, selectedRoom: null, selectedRowId: null, selectedRow: null, selectedMachineId: null });
    else if (level === 'room') set({ drillLevel: 'room', currentLevel: 'room', selectedRowId: null, selectedRow: null, selectedMachineId: null });
  },
  navigateLevel: (level, ids) =>
    set((state) => ({
      drillLevel: level,
      currentLevel: level,
      selectedFacility: ids?.facility !== undefined ? ids.facility : state.selectedFacility,
      selectedFloor: ids?.floor !== undefined ? ids.floor : state.selectedFloor,
      selectedFloorId: ids?.floor !== undefined ? ids.floor : state.selectedFloorId,
      selectedRoom: ids?.room !== undefined ? ids.room : state.selectedRoom,
      selectedRoomId: ids?.room !== undefined ? ids.room : state.selectedRoomId,
      selectedRow: ids?.row !== undefined ? ids.row : state.selectedRow,
      selectedRowId: ids?.row !== undefined ? ids.row : state.selectedRowId,
    })),

  // Heatmap
  heatmapMode: null,
  setHeatmapMode: (mode) => set({ heatmapMode: mode }),

  // Search
  searchQuery: '',
  setSearchQuery: (q) => set({ searchQuery: q }),
}));
