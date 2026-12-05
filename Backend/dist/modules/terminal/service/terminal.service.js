"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TerminalService = void 0;
const terminal_repository_1 = require("../repository/terminal.repository");
const client_1 = require("@prisma/client");
const websocket_1 = require("../../websocket");
class TerminalService {
    terminalRepo;
    constructor() {
        this.terminalRepo = new terminal_repository_1.TerminalRepository();
    }
    async createTerminal(data) {
        const existing = await this.terminalRepo.findByCode(data.terminalCode);
        if (existing) {
            throw new Error(`Terminal with code ${data.terminalCode} already exists`);
        }
        const created = await this.terminalRepo.create(data);
        websocket_1.websocketService.publish('terminal.updated', created);
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        return created;
    }
    async getAllTerminals(params) {
        return this.terminalRepo.findAll(params);
    }
    async getTerminalById(id) {
        const terminal = await this.terminalRepo.findById(id);
        if (!terminal)
            throw new Error("Terminal not found");
        return terminal;
    }
    async updateTerminal(id, data) {
        const terminal = await this.terminalRepo.findById(id);
        if (!terminal)
            throw new Error("Terminal not found");
        const updated = await this.terminalRepo.update(id, data);
        websocket_1.websocketService.publish('terminal.updated', updated);
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        return updated;
    }
    async changeTerminalStatus(id, status) {
        const terminal = await this.terminalRepo.findById(id);
        if (!terminal)
            throw new Error("Terminal not found");
        const updated = await this.terminalRepo.changeStatus(id, status);
        if (status === client_1.RecordStatus.ACTIVE) {
            websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.MACHINE_ONLINE, updated);
        }
        else {
            websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.MACHINE_OFFLINE, updated);
        }
        websocket_1.websocketService.publish('terminal.updated', updated);
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        return updated;
    }
    async recordHeartbeat(identifier, ipAddress) {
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
            status: client_1.RecordStatus.ACTIVE,
            ...(ipAddress ? { ipAddress } : {})
        });
        websocket_1.websocketService.publish('terminal.heartbeat', updated);
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        return updated;
    }
}
exports.TerminalService = TerminalService;
