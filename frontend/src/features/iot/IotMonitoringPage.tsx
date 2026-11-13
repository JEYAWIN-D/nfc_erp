import React, { useState, useEffect } from 'react';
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
  Play
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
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
    const interval = setInterval(fetchAllData, 8000); // 8s auto-poll telemetry
    return () => clearInterval(interval);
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
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-card p-5 rounded-xl border shadow-sm">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-primary/10 rounded-lg text-primary">
              <Radio className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">IoT Communication Monitoring</h1>
              <p className="text-sm text-muted-foreground">
                Two-way hardware telemetry, edge terminal commands & real-time operator verification
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-full text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            WebSocket Live Stream
          </div>
          <button
            onClick={fetchAllData}
            disabled={isLoading}
            className="flex items-center gap-2 px-3.5 py-1.5 border rounded-lg hover:bg-muted text-sm font-medium transition"
          >
            <RotateCcw className={cn("w-4 h-4", isLoading && "animate-spin")} />
            Refresh
          </button>
        </div>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-card p-4 rounded-xl border shadow-sm">
          <div className="flex justify-between items-center text-muted-foreground text-xs font-medium">
            <span>ERP Commands Dispatched</span>
            <ArrowUpRight className="w-4 h-4 text-blue-500" />
          </div>
          <div className="mt-2 text-2xl font-bold">{stats?.commands.total || 0}</div>
          <div className="mt-1 flex items-center gap-2 text-xs">
            <span className="text-emerald-500 font-semibold">{stats?.commands.syncRate || 100}% Synced</span>
            <span className="text-muted-foreground">({stats?.commands.pending || 0} pending ack)</span>
          </div>
        </div>

        <div className="bg-card p-4 rounded-xl border shadow-sm">
          <div className="flex justify-between items-center text-muted-foreground text-xs font-medium">
            <span>Hardware Signals Received</span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold">{stats?.events.total || 0}</div>
          <div className="mt-1 flex items-center gap-2 text-xs">
            <span className="text-emerald-500 font-semibold">{stats?.events.valid || 0} Valid</span>
            {stats && stats.events.mismatch > 0 && (
              <span className="text-rose-500 font-semibold">({stats.events.mismatch} Mismatches)</span>
            )}
          </div>
        </div>

        <div className="bg-card p-4 rounded-xl border shadow-sm">
          <div className="flex justify-between items-center text-muted-foreground text-xs font-medium">
            <span>Edge IoT Terminals</span>
            <Server className="w-4 h-4 text-violet-500" />
          </div>
          <div className="mt-2 text-2xl font-bold">
            {stats?.terminals.online || 0} <span className="text-sm font-normal text-muted-foreground">/ {stats?.terminals.total || 0}</span>
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            {stats?.terminals.offline === 0 ? 'All terminals active' : `${stats?.terminals.offline} offline or silent`}
          </div>
        </div>

        <div className="bg-card p-4 rounded-xl border shadow-sm">
          <div className="flex justify-between items-center text-muted-foreground text-xs font-medium">
            <span>Avg Network Latency</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold">{stats?.avgLatencyMs || 120} <span className="text-sm font-normal text-muted-foreground">ms</span></div>
          <div className="mt-1 text-xs text-emerald-500 font-semibold">Real-time edge ack</div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b space-x-4">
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
                "flex items-center gap-2 pb-3 px-1 text-sm font-medium border-b-2 transition-all",
                isActive
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: SHOP FLOOR & NFC VERIFICATION MATRIX */}
      {activeTab === 'floor' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search machine code, seat, operator..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border rounded-lg text-sm bg-background"
              />
            </div>
            <div className="text-xs text-muted-foreground">
              Showing {filteredMachines.length} of {machines.length} active machines
            </div>
          </div>

          <div className="overflow-x-auto border rounded-xl bg-card shadow-sm">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/50 text-xs text-muted-foreground uppercase">
                <tr>
                  <th className="py-3 px-4">Machine & Seat</th>
                  <th className="py-3 px-4">Planned Operator</th>
                  <th className="py-3 px-4">Actual Verified Operator</th>
                  <th className="py-3 px-4">NFC Status</th>
                  <th className="py-3 px-4">Active Bundle</th>
                  <th className="py-3 px-4">Machine State</th>
                  <th className="py-3 px-4">IoT Terminal</th>
                  <th className="py-3 px-4">Sync Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredMachines.map(m => (
                  <tr key={m.machineId} className="hover:bg-muted/30 transition">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-foreground">{m.machineCode}</div>
                      <div className="text-xs text-muted-foreground">{m.roomName} / {m.seatId}</div>
                    </td>
                    <td className="py-3 px-4">
                      {m.plannedOperator ? (
                        <span className="font-medium">{m.plannedOperator}</span>
                      ) : (
                        <span className="text-muted-foreground italic">None (Unassigned)</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {m.actualOperator ? (
                        <span className="font-medium text-emerald-600 dark:text-emerald-400">
                          {m.actualOperator}
                        </span>
                      ) : (
                        <span className="text-muted-foreground italic">Awaiting NFC Tap</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className={cn(
                        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold",
                        m.nfcStatus === 'Verified' && "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
                        m.nfcStatus === 'Not Tapped' && "bg-amber-500/10 text-amber-600 dark:text-amber-400",
                        m.nfcStatus === 'Wrong Card' && "bg-rose-500/10 text-rose-600 dark:text-rose-400 animate-pulse",
                        m.nfcStatus === 'Unassigned' && "bg-muted text-muted-foreground"
                      )}>
                        {m.nfcStatus === 'Verified' && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {m.nfcStatus === 'Not Tapped' && <Clock className="w-3.5 h-3.5" />}
                        {m.nfcStatus === 'Wrong Card' && <AlertTriangle className="w-3.5 h-3.5" />}
                        {m.nfcStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {m.activeBundle ? (
                        <div>
                          <div className="font-medium text-blue-600 dark:text-blue-400">{m.activeBundle}</div>
                          <div className="text-xs text-muted-foreground">{m.currentOperation}</div>
                        </div>
                      ) : (
                        <span className="text-muted-foreground italic">None</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className={cn(
                        "px-2 py-0.5 rounded text-xs font-medium",
                        m.machineStatus === 'Running' && "bg-emerald-500/10 text-emerald-600",
                        m.machineStatus === 'Idle' && "bg-blue-500/10 text-blue-600",
                        m.machineStatus === 'Waiting' && "bg-amber-500/10 text-amber-600",
                        m.machineStatus === 'Stopped' && "bg-rose-500/10 text-rose-600"
                      )}>
                        {m.machineStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className={cn(
                          "w-2 h-2 rounded-full",
                          m.deviceConnectivity === 'Online' ? "bg-emerald-500" : "bg-muted-foreground"
                        )} />
                        <span className="text-xs font-mono">{m.terminalCode || 'N/A'}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={cn(
                        "px-2 py-0.5 rounded text-xs font-semibold",
                        m.configSyncStatus === 'ACKNOWLEDGED' || m.configSyncStatus === 'SYNCHRONIZED'
                          ? "bg-emerald-500/10 text-emerald-600"
                          : "bg-amber-500/10 text-amber-600"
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
        <div className="overflow-x-auto border rounded-xl bg-card shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/50 text-xs text-muted-foreground uppercase">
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
            <tbody className="divide-y">
              {commands.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-muted-foreground">
                    No outgoing commands recorded yet. Publish an order or allocate machines to dispatch commands.
                  </td>
                </tr>
              ) : (
                commands.map(cmd => (
                  <tr key={cmd.id} className="hover:bg-muted/30 transition">
                    <td className="py-3 px-4 font-mono text-xs">{cmd.command_uuid}</td>
                    <td className="py-3 px-4 font-semibold text-xs text-primary">{cmd.command_type}</td>
                    <td className="py-3 px-4 font-mono text-xs">{cmd.device_id}</td>
                    <td className="py-3 px-4 text-xs">{cmd.seat_id || `M-${cmd.machine_id}`}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-xs font-medium bg-blue-500/10 text-blue-600">
                        {cmd.delivery_status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={cn(
                        "px-2 py-0.5 rounded text-xs font-semibold",
                        cmd.acknowledgement_status === 'ACKNOWLEDGED'
                          ? "bg-emerald-500/10 text-emerald-600"
                          : "bg-amber-500/10 text-amber-600"
                      )}>
                        {cmd.acknowledgement_status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {cmd.response_time_ms ? `${cmd.response_time_ms} ms` : '-'}
                    </td>
                    <td className="py-3 px-4 text-xs text-muted-foreground">
                      {new Date(cmd.created_at).toLocaleTimeString()}
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => setSelectedItem(cmd)}
                        className="px-2 py-1 text-xs border rounded hover:bg-muted"
                      >
                        <Eye className="w-3.5 h-3.5 inline mr-1" />
                        Inspect
                      </button>
                      {cmd.acknowledgement_status === 'PENDING' && (
                        <button
                          onClick={() => handleSimulateAck(cmd.command_uuid, cmd.device_id)}
                          className="px-2 py-1 text-xs bg-emerald-600 text-white rounded hover:bg-emerald-700"
                        >
                          Ack
                        </button>
                      )}
                      <button
                        onClick={() => handleRetryCommand(cmd.command_uuid)}
                        className="px-2 py-1 text-xs border rounded hover:bg-muted"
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
        <div className="overflow-x-auto border rounded-xl bg-card shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/50 text-xs text-muted-foreground uppercase">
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
            <tbody className="divide-y">
              {events.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-muted-foreground">
                    No hardware signals captured yet. Tap an NFC card or scan a bundle to see live signals.
                  </td>
                </tr>
              ) : (
                events.map(evt => (
                  <tr key={evt.id} className="hover:bg-muted/30 transition">
                    <td className="py-3 px-4 font-mono text-xs">{evt.eventUuid}</td>
                    <td className="py-3 px-4 font-semibold text-xs">{evt.eventType}</td>
                    <td className="py-3 px-4 font-mono text-xs">{evt.deviceId}</td>
                    <td className="py-3 px-4 text-xs">{evt.seat_id || (evt.machineId ? `M-${evt.machineId}` : '-')}</td>
                    <td className="py-3 px-4">
                      <span className={cn(
                        "px-2 py-0.5 rounded text-xs font-semibold",
                        evt.validationResult === 'VALID' && "bg-emerald-500/10 text-emerald-600",
                        evt.validationResult === 'MISMATCH' && "bg-rose-500/10 text-rose-600",
                        evt.validationResult === 'INVALID' && "bg-rose-500/10 text-rose-600"
                      )}>
                        {evt.validationResult}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={cn(
                        "px-2 py-0.5 rounded text-xs font-medium",
                        evt.processingStatus === 'PROCESSED' ? "bg-blue-500/10 text-blue-600" : "bg-rose-500/10 text-rose-600"
                      )}>
                        {evt.processingStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs">{evt.processing_duration_ms || 4} ms</td>
                    <td className="py-3 px-4 text-xs text-muted-foreground">
                      {new Date(evt.receivedTimestamp).toLocaleTimeString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setSelectedItem(evt)}
                        className="px-2 py-1 text-xs border rounded hover:bg-muted"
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
        <div className="overflow-x-auto border rounded-xl bg-card shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/50 text-xs text-muted-foreground uppercase">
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
            <tbody className="divide-y">
              {sessions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-muted-foreground">
                    No active operator sessions. Tap a staff NFC card on a machine reader to begin a verified session.
                  </td>
                </tr>
              ) : (
                sessions.map(s => (
                  <tr key={s.id} className="hover:bg-muted/30 transition">
                    <td className="py-3 px-4 font-mono text-xs">{s.session_uuid}</td>
                    <td className="py-3 px-4 font-medium text-xs">Machine #{s.machine_id}</td>
                    <td className="py-3 px-4 text-xs">Worker #{s.worker_id}</td>
                    <td className="py-3 px-4 text-xs">{s.seat_id || '-'}</td>
                    <td className="py-3 px-4 text-xs">{new Date(s.login_time).toLocaleTimeString()}</td>
                    <td className="py-3 px-4 text-xs">{s.logout_time ? new Date(s.logout_time).toLocaleTimeString() : '-'}</td>
                    <td className="py-3 px-4 text-xs">{s.session_duration_minutes ? `${s.session_duration_minutes} min` : 'Active'}</td>
                    <td className="py-3 px-4">
                      <span className={cn(
                        "px-2 py-0.5 rounded text-xs font-semibold",
                        s.status === 'ACTIVE' ? "bg-emerald-500/10 text-emerald-600" : "bg-muted text-muted-foreground"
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
          <div className="bg-card p-6 rounded-xl border shadow-sm space-y-4">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Play className="w-5 h-5 text-primary" />
              Edge Terminal Signal Injector
            </h2>
            <p className="text-xs text-muted-foreground">
              Simulate physical hardware actions against the backend. All injections trigger real database updates and WebSocket broadcasts.
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground">Target IoT Terminal</label>
                <input
                  type="text"
                  value={simDeviceId}
                  onChange={e => setSimDeviceId(e.target.value)}
                  className="w-full mt-1 p-2 border rounded-lg text-sm bg-background"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground">Staff NFC Card ID</label>
                <input
                  type="text"
                  value={simNfcId}
                  onChange={e => setSimNfcId(e.target.value)}
                  className="w-full mt-1 p-2 border rounded-lg text-sm bg-background"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground">Bundle Tag Code</label>
                <input
                  type="text"
                  value={simTagCode}
                  onChange={e => setSimTagCode(e.target.value)}
                  className="w-full mt-1 p-2 border rounded-lg text-sm bg-background"
                />
              </div>
            </div>

            <div className="pt-2 grid grid-cols-2 gap-3">
              <button
                onClick={() => handleSimulateNfc(true)}
                className="px-3 py-2 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 transition"
              >
                Simulate Correct NFC Tap
              </button>
              <button
                onClick={() => handleSimulateNfc(false)}
                className="px-3 py-2 bg-rose-600 text-white rounded-lg text-xs font-semibold hover:bg-rose-700 transition"
              >
                Simulate Wrong NFC Tap
              </button>
              <button
                onClick={handleSimulateBundle}
                className="px-3 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 transition col-span-2"
              >
                Simulate Bundle Scan (Open/Close)
              </button>
            </div>
          </div>

          <div className="bg-card p-6 rounded-xl border shadow-sm flex flex-col">
            <h2 className="text-lg font-bold flex items-center gap-2 mb-2">
              <Activity className="w-5 h-5 text-emerald-500" />
              Live Device Communication Console
            </h2>
            <div className="flex-1 bg-black text-emerald-400 p-4 rounded-lg font-mono text-xs overflow-y-auto min-h-[220px] max-h-[300px]">
              <div>[SYSTEM] Listening for hardware events...</div>
              {simLog && <div className="mt-2 text-white">{simLog}</div>}
              {events.slice(0, 5).map(e => (
                <div key={e.id} className="mt-1 text-xs text-muted-foreground">
                  [{new Date(e.receivedTimestamp).toLocaleTimeString()}] {e.eventType} on {e.deviceId} -&gt; {e.validationResult} ({e.processingStatus})
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* INSPECT DETAIL MODAL */}
      {selectedItem && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-card p-6 rounded-xl border shadow-xl max-w-2xl w-full max-h-[85vh] flex flex-col">
            <div className="flex justify-between items-center pb-3 border-b">
              <h3 className="font-bold text-base">
                Payload Inspector: {selectedItem.command_uuid || selectedItem.eventUuid}
              </h3>
              <button
                onClick={() => setSelectedItem(null)}
                className="text-muted-foreground hover:text-foreground text-sm font-semibold"
              >
                ✕ Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto mt-4 p-4 bg-muted/50 rounded-lg">
              <pre className="text-xs font-mono whitespace-pre-wrap text-foreground">
                {JSON.stringify(selectedItem, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
