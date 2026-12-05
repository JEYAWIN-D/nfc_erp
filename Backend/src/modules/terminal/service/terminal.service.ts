import { TerminalRepository } from "../repository/terminal.repository";
import { CreateTerminalDto, UpdateTerminalDto, TerminalSearchParams } from "../types/terminal.types";
import { RecordStatus } from "@prisma/client";
import { websocketService, WEBSOCKET_EVENTS } from "../../websocket";

export class TerminalService {
  private terminalRepo: TerminalRepository;

  constructor() {
    this.terminalRepo = new TerminalRepository();
  }

  async createTerminal(data: CreateTerminalDto) {
    const existing = await this.terminalRepo.findByCode(data.terminalCode);
    if (existing) {
      throw new Error(`Terminal with code ${data.terminalCode} already exists`);
    }

    const created = await this.terminalRepo.create(data);
    websocketService.publish('terminal.updated', created);
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
    return created;
  }

  async getAllTerminals(params: TerminalSearchParams) {
    return this.terminalRepo.findAll(params);
  }

  async getTerminalById(id: number) {
    const terminal = await this.terminalRepo.findById(id);
    if (!terminal) throw new Error("Terminal not found");
    return terminal;
  }

  async updateTerminal(id: number, data: UpdateTerminalDto) {
    const terminal = await this.terminalRepo.findById(id);
    if (!terminal) throw new Error("Terminal not found");

    const updated = await this.terminalRepo.update(id, data);
    websocketService.publish('terminal.updated', updated);
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
    return updated;
  }

  async changeTerminalStatus(id: number, status: RecordStatus) {
    const terminal = await this.terminalRepo.findById(id);
    if (!terminal) throw new Error("Terminal not found");

    const updated = await this.terminalRepo.changeStatus(id, status);

    if (status === RecordStatus.ACTIVE) {
        websocketService.publish(WEBSOCKET_EVENTS.MACHINE_ONLINE, updated);
    } else {
        websocketService.publish(WEBSOCKET_EVENTS.MACHINE_OFFLINE, updated);
    }
    websocketService.publish('terminal.updated', updated);
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});

    return updated;
  }

  async recordHeartbeat(identifier: string | number, ipAddress?: string) {
    let terminal = typeof identifier === 'number'
      ? await this.terminalRepo.findById(identifier)
      : await this.terminalRepo.findByCode(identifier);

    if (!terminal && typeof identifier === 'string' && !isNaN(Number(identifier))) {
      terminal = await this.terminalRepo.findById(Number(identifier));
    }

    if (!terminal) {
      throw new Error(`Terminal ${identifier} not found`);
    }

    const updated = await this.terminalRepo.update(terminal.id, {
      lastHeartbeat: new Date(),
      status: RecordStatus.ACTIVE,
      ...(ipAddress ? { ipAddress } : {})
    });

    websocketService.publish('terminal.heartbeat', updated);
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});

    return updated;
  }
}
