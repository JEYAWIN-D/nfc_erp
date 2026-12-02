import React, { useState, useEffect } from 'react';
import { socketService } from '@/services/socket';
import {
  Activity,
  Wifi,
  WifiOff,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Radio,
  Cpu,
  Layers,
  Users,
  Search,
  Filter,
  ArrowUpRight,
  ArrowDownLeft,
  Clock,
  Send,
  Eye,
  ShieldAlert,
  Server,
  Play,
  X
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { formatTimeToIST } from '@/shared/utils/date.utils';
import {
  iotMonitoringApi,
  type IotCommandLog,
  type IotEventLog,
  type LiveMachineStatusItem,
  type IotMonitoringStats
} from './services/iot-monitoring.service';

export default function IotMonitoringPage() {
  const [activeTab, setActiveTab] = useState<'floor' | 'commands' | 'events' | 'sessions' | 'simulator'>('floor');
  const [stats, setStats] = useState<IotMonitoringStats | null>(null);
  const [machines, setMachines] = useState<LiveMachineStatusItem[]>([]);
  const [commands, setCommands] = useState<IotCommandLog[]>([]);
  const [events, setEvents] = useState<IotEventLog[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<any | null>(null);

  // Simulator state
  const [simDeviceId, setSimDeviceId] = useState('TERM-001');
  const [simNfcId, setSimNfcId] = useState('NFC-CARD-001');
  const [simTagCode, setSimTagCode] = useState('TAG-001');
  const [simLog, setSimLog] = useState<string | null>(null);

  const fetchAllData = async () => {
    setIsLoading(true);
    try {
      const [statsRes, machinesRes, commandsRes, eventsRes, sessionsRes] = await Promise.all([
        iotMonitoringApi.getStats(),
        iotMonitoringApi.getMachineStatus(),
        iotMonitoringApi.getCommands({ limit: 50 }),
        iotMonitoringApi.getEvents({ limit: 50 }),
        iotMonitoringApi.getSessions()
      ]);
      setStats(statsRes);
      setMachines(machinesRes);
      setCommands(commandsRes.items || []);
      setEvents(eventsRes.items || []);
      setSessions(sessionsRes || []);
    } catch (err: any) {
      toast.error('Failed to load IoT monitoring telemetry: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
    const interval = setInterval(fetchAllData, 3000); // 3s auto-poll telemetry
    const socket = socketService.connect();
    const handleLive = () => { fetchAllData(); };
    const events = [
      'attendance.updated', 'attendance.in', 'attendance.out',
      'machine.updated', 'bundle.updated', 'bundle.started', 'bundle.completed',
      'iot.bundle.scanned', 'iot.operator.verified', 'iot.operator.logged_out',
      'dashboard.refresh'
    ];
    events.forEach(evt => socket.on(evt, handleLive));
    return () => {
      clearInterval(interval);
      events.forEach(evt => socket.off(evt, handleLive));
    };
  }, []);

  const handleRetryCommand = async (uuid: string) => {
    try {
      await iotMonitoringApi.retryCommand(uuid);
      toast.success(`Command ${uuid} re-transmitted to device`);
      fetchAllData();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleSimulateAck = async (uuid: string, deviceId?: string) => {
    try {
      await iotMonitoringApi.simulateAck(uuid, deviceId);
      toast.success(`Device ${deviceId || ''} acknowledged command ${uuid}`);
      fetchAllData();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleSimulateNfc = async (valid: boolean) => {
    try {
      const card = valid ? simNfcId : 'NFC-INVALID-999';
      const res = await iotMonitoringApi.simulateNfcTap(simDeviceId, card);
      if (res.success) {
        toast.success(`NFC Tap Verified: ${res.data.workerName} on ${res.data.machineCode}`);
        setSimLog(`[SUCCESS] Verified: ${res.data.workerName} (${res.data.seatId}) - Action: ${res.data.action}`);
      } else {
        toast.error(`NFC Tap Rejected: ${res.data.reason}`);
        setSimLog(`[REJECTED] ${res.data.reason}`);
      }
      fetchAllData();
    } catch (e: any) {
      toast.error(e.response?.data?.error || e.message);
      setSimLog(`[ERROR] ${e.response?.data?.error || e.message}`);
    }
  };

  const handleSimulateBundle = async () => {
    try {
      const res = await iotMonitoringApi.simulateBundleScan(simDeviceId, simTagCode);
      if (res.success) {
        toast.success(`Bundle Scan: ${res.data.action} for ${res.data.bundleNumber}`);
        setSimLog(`[SUCCESS] Bundle ${res.data.bundleNumber} ${res.data.action} on ${simDeviceId}`);
      } else {
        toast.error(`Bundle Scan Failed: ${res.data.reason}`);
        setSimLog(`[REJECTED] ${res.data.reason}`);
      }
      fetchAllData();
    } catch (e: any) {
      toast.error(e.response?.data?.error || e.message);
      setSimLog(`[ERROR] ${e.response?.data?.error || e.message}`);
    }
  };

  // Filtered lists
  const filteredMachines = machines.filter(m =>
    m.machineCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.seatId.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (m.plannedOperator && m.plannedOperator.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (m.actualOperator && m.actualOperator.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="p-5 md:p-8 space-y-6 max-w-7xl mx-auto text-white">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-zinc-900/80 p-5 rounded-2xl border border-white/10 shadow-sm backdrop-blur-sm relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent pointer-events-none" />
        
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-cyan-500/10 border border-cyan-500/20 rounded-xl text-cyan-400">
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 uppercase tracking-wider">
                  Edge Mesh Stream
                </span>
                <h1 className="text-xl font-extrabold tracking-tight text-white">IoT Communication Monitoring</h1>
              </div>
              <p className="text-xs text-white/40 mt-0.5">
                Two-way hardware telemetry, edge terminal commands &amp; real-time operator verification
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full text-xs font-bold font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
            Live Stream OK
          </div>
          <button
            onClick={fetchAllData}
            disabled={isLoading}
            className="flex items-center gap-2 px-3.5 py-1.5 bg-zinc-950 border border-white/10 hover:border-white/20 rounded-xl text-xs font-bold font-mono transition-all cursor-pointer text-white"
          >
            <RotateCcw className={cn("w-3.5 h-3.5", isLoading && "animate-spin")} />
            Sync
          </button>
        </div>
      </div>

      {/* 4 Executive KPI Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-zinc-900/80 border border-white/10 hover:border-white/20 p-4 rounded-2xl shadow-sm backdrop-blur-sm relative overflow-hidden transition-all group">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-blue-500/50 to-transparent pointer-events-none" />
          <div className="flex justify-between items-center text-white/40 text-[10px] font-bold font-mono uppercase tracking-wider">
            <span>Commands Dispatched</span>
            <ArrowUpRight className="w-4 h-4 text-blue-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-white">{stats?.commands.total || 0}</div>
          <div className="mt-1 flex items-center gap-2 text-[10px] font-mono">
            <span className="text-emerald-400 font-bold">{stats?.commands.syncRate || 100}% Synced</span>
            <span className="text-white/40">({stats?.commands.pending || 0} pending)</span>
          </div>
        </div>

        <div className="bg-zinc-900/80 border border-white/10 hover:border-white/20 p-4 rounded-2xl shadow-sm backdrop-blur-sm relative overflow-hidden transition-all group">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent pointer-events-none" />
          <div className="flex justify-between items-center text-white/40 text-[10px] font-bold font-mono uppercase tracking-wider">
            <span>Hardware Signals</span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-white">{stats?.events.total || 0}</div>
          <div className="mt-1 flex items-center gap-2 text-[10px] font-mono">
            <span className="text-emerald-400 font-bold">{stats?.events.valid || 0} Valid</span>
            {stats && stats.events.mismatch > 0 && (
              <span className="text-rose-400 font-bold">({stats.events.mismatch} Mismatches)</span>
            )}
          </div>
        </div>

        <div className="bg-zinc-900/80 border border-white/10 hover:border-white/20 p-4 rounded-2xl shadow-sm backdrop-blur-sm relative overflow-hidden transition-all group">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-violet-500/50 to-transparent pointer-events-none" />
          <div className="flex justify-between items-center text-white/40 text-[10px] font-bold font-mono uppercase tracking-wider">
            <span>Edge IoT Terminals</span>
            <Server className="w-4 h-4 text-violet-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-white">
            {stats?.terminals.online || 0} <span className="text-xs font-normal text-white/40">/ {stats?.terminals.total || 0}</span>
          </div>
          <div className="mt-1 text-[10px] font-mono text-white/40">
            {stats?.terminals.offline === 0 ? 'All terminals online' : `${stats?.terminals.offline} offline/silent`}
          </div>
        </div>

        <div className="bg-zinc-900/80 border border-white/10 hover:border-white/20 p-4 rounded-2xl shadow-sm backdrop-blur-sm relative overflow-hidden transition-all group">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-amber-500/50 to-transparent pointer-events-none" />
          <div className="flex justify-between items-center text-white/40 text-[10px] font-bold font-mono uppercase tracking-wider">
            <span>Avg Ack Latency</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono text-white">
            {stats?.avgLatencyMs || 120} <span className="text-xs font-normal text-white/40">ms</span>
          </div>
          <div className="mt-1 text-[10px] font-mono text-emerald-400 font-bold">Real-time edge ack</div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 border-b border-white/10 pb-3 overflow-x-auto hide-scrollbar">
        {[
          { id: 'floor', label: 'Shop Floor & NFC Verification', icon: Cpu },
          { id: 'commands', label: 'Outgoing Requests (ERP -> Device)', icon: ArrowUpRight },
          { id: 'events', label: 'Incoming Signals (Device -> ERP)', icon: ArrowDownLeft },
          { id: 'sessions', label: 'Operator Sessions', icon: Users },
          { id: 'simulator', label: 'Hardware Simulator Test Suite', icon: Play },
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all border whitespace-nowrap cursor-pointer font-mono",
                isActive
                  ? "bg-cyan-500/20 border-cyan-500/40 text-cyan-300 shadow-md shadow-cyan-950/30"
                  : "bg-zinc-900/60 border-white/5 text-white/40 hover:text-white hover:bg-zinc-800"
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SHOP FLOOR & NFC VERIFICATION MATRIX */}
      {activeTab === 'floor' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
              <input
                type="text"
                placeholder="Search machine code, seat, operator..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-white/10 rounded-xl text-xs bg-zinc-950 text-white placeholder:text-white/30 outline-none focus:border-white/20"
              />
            </div>
            <div className="text-[10px] font-mono text-white/40">
              Showing {filteredMachines.length} of {machines.length} active machines
            </div>
          </div>

          <div className="overflow-x-auto border border-white/10 rounded-2xl bg-zinc-950/60 shadow-inner custom-scrollbar">
            <table className="w-full text-xs text-left">
              <thead className="bg-zinc-950 border-b border-white/10 text-[10px] font-mono text-white/40 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Machine &amp; Seat</th>
                  <th className="py-3 px-4">Planned Operator</th>
                  <th className="py-3 px-4">Actual Verified Operator</th>
                  <th className="py-3 px-4">NFC Status</th>
                  <th className="py-3 px-4">Active Bundle</th>
                  <th className="py-3 px-4">Machine State</th>
                  <th className="py-3 px-4">IoT Terminal</th>
                  <th className="py-3 px-4">Sync Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-sans">
                {filteredMachines.map(m => (
                  <tr key={m.machineId} className="hover:bg-zinc-800/40 transition">
                    <td className="py-3 px-4">
                      <div className="font-bold text-white font-mono">{m.machineCode}</div>
                      <div className="text-[10px] text-white/40 font-mono">{m.roomName} / {m.seatId}</div>
                    </td>
                    <td className="py-3 px-4">
                      {m.plannedOperator ? (
                        <span className="font-medium text-white/80">{m.plannedOperator}</span>
                      ) : (
                        <span className="text-white/30 italic text-xs">None (Unassigned)</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {m.actualOperator ? (
                        <span className="font-bold text-emerald-400">
                          {m.actualOperator}
                        </span>
                      ) : (
                        <span className="text-white/30 italic text-xs">Awaiting NFC Tap</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className={cn(
                        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono border",
                        m.nfcStatus === 'Verified' && "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
                        m.nfcStatus === 'Not Tapped' && "bg-amber-500/15 text-amber-400 border-amber-500/30",
                        m.nfcStatus === 'Wrong Card' && "bg-rose-500/15 text-rose-400 border-rose-500/30 animate-pulse",
                        m.nfcStatus === 'Unassigned' && "bg-zinc-800 text-zinc-400 border-white/10"
                      )}>
                        {m.nfcStatus === 'Verified' && <CheckCircle2 className="w-3 h-3" />}
                        {m.nfcStatus === 'Not Tapped' && <Clock className="w-3 h-3" />}
                        {m.nfcStatus === 'Wrong Card' && <AlertTriangle className="w-3 h-3" />}
                        {m.nfcStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {m.activeBundle ? (
                        <div>
                          <div className="font-bold font-mono text-cyan-300">{m.activeBundle}</div>
                          <div className="text-[10px] text-white/40">{m.currentOperation}</div>
                        </div>
                      ) : (
                        <span className="text-white/30 italic">None</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className={cn(
                        "px-2 py-0.5 rounded-md text-[10px] font-bold font-mono border",
                        m.machineStatus === 'Running' && "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
                        m.machineStatus === 'Idle' && "bg-blue-500/15 text-blue-300 border-blue-500/30",
                        m.machineStatus === 'Waiting' && "bg-amber-500/15 text-amber-300 border-amber-500/30",
                        m.machineStatus === 'Stopped' && "bg-rose-500/15 text-rose-300 border-rose-500/30"
                      )}>
                        {m.machineStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className={cn(
                          "w-1.5 h-1.5 rounded-full",
                          m.deviceConnectivity === 'Online' ? "bg-emerald-400" : "bg-zinc-600"
                        )} />
                        <span className="text-[10px] font-mono text-white/70">{m.terminalCode || 'N/A'}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={cn(
                        "px-2 py-0.5 rounded-md text-[10px] font-bold font-mono border",
                        m.configSyncStatus === 'ACKNOWLEDGED' || m.configSyncStatus === 'SYNCHRONIZED'
                          ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                          : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                      )}>
                        {m.configSyncStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: OUTGOING REQUESTS MONITORING (ERP -> DEVICE) */}
      {activeTab === 'commands' && (
        <div className="overflow-x-auto border border-white/10 rounded-2xl bg-zinc-950/60 shadow-inner custom-scrollbar">
          <table className="w-full text-xs text-left">
            <thead className="bg-zinc-950 border-b border-white/10 text-[10px] font-mono text-white/40 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Command UUID</th>
                <th className="py-3 px-4">Command Type</th>
                <th className="py-3 px-4">Device ID</th>
                <th className="py-3 px-4">Seat / Machine</th>
                <th className="py-3 px-4">Delivery Status</th>
                <th className="py-3 px-4">Ack Status</th>
                <th className="py-3 px-4">Latency</th>
                <th className="py-3 px-4">Sent At</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-sans">
              {commands.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-white/40 text-xs font-mono">
                    No outgoing commands recorded yet. Publish an order or allocate machines to dispatch commands.
                  </td>
                </tr>
              ) : (
                commands.map(cmd => (
                  <tr key={cmd.id} className="hover:bg-zinc-800/40 transition">
                    <td className="py-3 px-4 font-mono text-[10px] text-white/60">{cmd.command_uuid}</td>
                    <td className="py-3 px-4 font-bold font-mono text-[11px] text-cyan-300">{cmd.command_type}</td>
                    <td className="py-3 px-4 font-mono text-xs text-white/80">{cmd.device_id}</td>
                    <td className="py-3 px-4 text-xs font-mono text-white/60">{cmd.seat_id || `M-${cmd.machine_id}`}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold font-mono bg-blue-500/15 text-blue-300 border border-blue-500/30">
                        {cmd.delivery_status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={cn(
                        "px-2 py-0.5 rounded-full text-[10px] font-bold font-mono border",
                        cmd.acknowledgement_status === 'ACKNOWLEDGED'
                          ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                          : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                      )}>
                        {cmd.acknowledgement_status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-white/60">
                      {cmd.response_time_ms ? `${cmd.response_time_ms} ms` : '-'}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-white/40">
                      {formatTimeToIST(cmd.created_at)}
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => setSelectedItem(cmd)}
                        className="px-2.5 py-1 text-xs font-mono border border-white/10 hover:border-white/25 rounded-lg bg-zinc-900 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 inline mr-1" />
                        Inspect
                      </button>
                      {cmd.acknowledgement_status === 'PENDING' && (
                        <button
                          onClick={() => handleSimulateAck(cmd.command_uuid, cmd.device_id)}
                          className="px-2.5 py-1 text-xs font-mono font-bold bg-emerald-600 text-white rounded-lg hover:bg-emerald-500 cursor-pointer"
                        >
                          Ack
                        </button>
                      )}
                      <button
                        onClick={() => handleRetryCommand(cmd.command_uuid)}
                        className="px-2.5 py-1 text-xs font-mono border border-white/10 hover:border-white/25 rounded-lg bg-zinc-900 cursor-pointer text-white/70 hover:text-white"
                      >
                        Retry
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: INCOMING SIGNALS MONITORING (DEVICE -> ERP) */}
      {activeTab === 'events' && (
        <div className="overflow-x-auto border border-white/10 rounded-2xl bg-zinc-950/60 shadow-inner custom-scrollbar">
          <table className="w-full text-xs text-left">
            <thead className="bg-zinc-950 border-b border-white/10 text-[10px] font-mono text-white/40 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Event UUID</th>
                <th className="py-3 px-4">Signal Type</th>
                <th className="py-3 px-4">Device ID</th>
                <th className="py-3 px-4">Seat / Machine</th>
                <th className="py-3 px-4">Validation</th>
                <th className="py-3 px-4">Processing Status</th>
                <th className="py-3 px-4">Duration</th>
                <th className="py-3 px-4">Received Time</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-sans">
              {events.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-white/40 text-xs font-mono">
                    No hardware signals captured yet. Tap an NFC card or scan a bundle to see live signals.
                  </td>
                </tr>
              ) : (
                events.map(evt => (
                  <tr key={evt.id} className="hover:bg-zinc-800/40 transition">
                    <td className="py-3 px-4 font-mono text-[10px] text-white/60">{evt.eventUuid}</td>
                    <td className="py-3 px-4 font-bold text-xs text-white">{evt.eventType}</td>
                    <td className="py-3 px-4 font-mono text-xs text-white/80">{evt.deviceId}</td>
                    <td className="py-3 px-4 text-xs font-mono text-white/60">{evt.seat_id || (evt.machineId ? `M-${evt.machineId}` : '-')}</td>
                    <td className="py-3 px-4">
                      <span className={cn(
                        "px-2 py-0.5 rounded-full text-[10px] font-bold font-mono border",
                        evt.validationResult === 'VALID' && "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
                        evt.validationResult === 'MISMATCH' && "bg-rose-500/15 text-rose-300 border-rose-500/30",
                        evt.validationResult === 'INVALID' && "bg-rose-500/15 text-rose-300 border-rose-500/30"
                      )}>
                        {evt.validationResult}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={cn(
                        "px-2 py-0.5 rounded-full text-[10px] font-bold font-mono border",
                        evt.processingStatus === 'PROCESSED' ? "bg-blue-500/15 text-blue-300 border-blue-500/30" : "bg-rose-500/15 text-rose-300 border-rose-500/30"
                      )}>
                        {evt.processingStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-white/60">{evt.processing_duration_ms || 4} ms</td>
                    <td className="py-3 px-4 text-xs font-mono text-white/40">
                      {formatTimeToIST(evt.receivedTimestamp)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setSelectedItem(evt)}
                        className="px-2.5 py-1 text-xs font-mono border border-white/10 hover:border-white/25 rounded-lg bg-zinc-900 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 inline mr-1" />
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: OPERATOR SESSIONS */}
      {activeTab === 'sessions' && (
        <div className="overflow-x-auto border border-white/10 rounded-2xl bg-zinc-950/60 shadow-inner custom-scrollbar">
          <table className="w-full text-xs text-left">
            <thead className="bg-zinc-950 border-b border-white/10 text-[10px] font-mono text-white/40 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Session UUID</th>
                <th className="py-3 px-4">Machine ID</th>
                <th className="py-3 px-4">Worker ID</th>
                <th className="py-3 px-4">Seat</th>
                <th className="py-3 px-4">Login Time</th>
                <th className="py-3 px-4">Logout Time</th>
                <th className="py-3 px-4">Duration</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-sans">
              {sessions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-white/40 text-xs font-mono">
                    No active operator sessions. Tap a staff NFC card on a machine reader to begin a verified session.
                  </td>
                </tr>
              ) : (
                sessions.map(s => (
                  <tr key={s.id} className="hover:bg-zinc-800/40 transition">
                    <td className="py-3 px-4 font-mono text-[10px] text-white/60">{s.session_uuid}</td>
                    <td className="py-3 px-4 font-bold font-mono text-xs text-white">Machine #{s.machine_id}</td>
                    <td className="py-3 px-4 text-xs font-mono text-white/70">Worker #{s.worker_id}</td>
                    <td className="py-3 px-4 text-xs font-mono text-white/60">{s.seat_id || '-'}</td>
                    <td className="py-3 px-4 text-xs font-mono text-white/40">{formatTimeToIST(s.login_time)}</td>
                    <td className="py-3 px-4 text-xs font-mono text-white/40">{s.logout_time ? formatTimeToIST(s.logout_time) : '-'}</td>
                    <td className="py-3 px-4 text-xs font-mono text-emerald-400 font-bold">{s.session_duration_minutes ? `${s.session_duration_minutes} min` : 'Active'}</td>
                    <td className="py-3 px-4">
                      <span className={cn(
                        "px-2 py-0.5 rounded-full text-[10px] font-bold font-mono border",
                        s.status === 'ACTIVE' ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" : "bg-zinc-800 text-zinc-400 border-white/10"
                      )}>
                        {s.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 5: HARDWARE SIMULATOR TEST SUITE */}
      {activeTab === 'simulator' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-zinc-900/80 p-6 rounded-2xl border border-white/10 shadow-sm space-y-4 backdrop-blur-sm relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent pointer-events-none" />
            <h2 className="text-base font-bold flex items-center gap-2 text-white">
              <Play className="w-4 h-4 text-cyan-400" />
              Edge Terminal Signal Injector
            </h2>
            <p className="text-xs text-white/40">
              Simulate physical hardware actions against the backend. All injections trigger real database updates and WebSocket broadcasts.
            </p>

            <div className="space-y-3 font-mono text-xs">
              <div>
                <label className="text-[10px] font-bold text-white/50 uppercase">Target IoT Terminal</label>
                <input
                  type="text"
                  value={simDeviceId}
                  onChange={e => setSimDeviceId(e.target.value)}
                  className="w-full mt-1 p-2 bg-zinc-950 border border-white/10 rounded-xl text-white outline-none focus:border-white/20"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-white/50 uppercase">Staff NFC Card ID</label>
                <input
                  type="text"
                  value={simNfcId}
                  onChange={e => setSimNfcId(e.target.value)}
                  className="w-full mt-1 p-2 bg-zinc-950 border border-white/10 rounded-xl text-white outline-none focus:border-white/20"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-white/50 uppercase">Bundle Tag Code</label>
                <input
                  type="text"
                  value={simTagCode}
                  onChange={e => setSimTagCode(e.target.value)}
                  className="w-full mt-1 p-2 bg-zinc-950 border border-white/10 rounded-xl text-white outline-none focus:border-white/20"
                />
              </div>
            </div>

            <div className="pt-2 grid grid-cols-2 gap-3">
              <button
                onClick={() => handleSimulateNfc(true)}
                className="px-3 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold font-mono hover:bg-emerald-500 transition cursor-pointer"
              >
                Simulate Correct NFC Tap
              </button>
              <button
                onClick={() => handleSimulateNfc(false)}
                className="px-3 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold font-mono hover:bg-rose-500 transition cursor-pointer"
              >
                Simulate Wrong NFC Tap
              </button>
              <button
                onClick={handleSimulateBundle}
                className="px-3 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold font-mono hover:bg-blue-500 transition col-span-2 cursor-pointer"
              >
                Simulate Bundle Scan (Open/Close)
              </button>
            </div>
          </div>

          <div className="bg-zinc-900/80 p-6 rounded-2xl border border-white/10 shadow-sm flex flex-col backdrop-blur-sm relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent pointer-events-none" />
            <h2 className="text-base font-bold flex items-center gap-2 mb-2 text-white">
              <Activity className="w-4 h-4 text-emerald-400" />
              Live Device Communication Console
            </h2>
            <div className="flex-1 bg-zinc-950 border border-white/10 text-emerald-400 p-4 rounded-xl font-mono text-xs overflow-y-auto min-h-[220px] max-h-[300px] custom-scrollbar">
              <div className="text-white/40">[SYSTEM] Listening for hardware events...</div>
              {simLog && <div className="mt-2 text-white font-bold">{simLog}</div>}
              {events.slice(0, 5).map(e => (
                <div key={e.id} className="mt-1 text-[11px] text-white/50">
                  [{formatTimeToIST(e.receivedTimestamp)}] {e.eventType} on {e.deviceId} -&gt; {e.validationResult} ({e.processingStatus})
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* INSPECT DETAIL MODAL */}
      {selectedItem && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-white/10 p-6 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col relative overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent pointer-events-none" />
            <div className="flex justify-between items-center pb-3 border-b border-white/10">
              <h3 className="font-bold text-sm font-mono text-white">
                Payload Inspector: {selectedItem.command_uuid || selectedItem.eventUuid}
              </h3>
              <button
                onClick={() => setSelectedItem(null)}
                className="text-white/40 hover:text-white text-xs font-bold cursor-pointer"
              >
                ✕ Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto mt-4 p-4 bg-zinc-950 border border-white/5 rounded-xl custom-scrollbar">
              <pre className="text-xs font-mono whitespace-pre-wrap text-emerald-300">
                {JSON.stringify(selectedItem, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
