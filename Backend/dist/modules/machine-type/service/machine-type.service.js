"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MachineTypeService = void 0;
const machine_type_repository_1 = require("../repository/machine-type.repository");
const websocket_1 = require("../../websocket");
class MachineTypeService {
    repository = new machine_type_repository_1.MachineTypeRepository();
    async getAll() {
        return this.repository.findAll();
    }
    async getById(id) {
        const record = await this.repository.findById(id);
        if (!record) {
            throw new Error("Machine type not found");
        }
        return record;
    }
    async create(data) {
        const created = await this.repository.create(data);
        websocket_1.websocketService.publish('machine-type.updated', created);
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        return created;
    }
    async update(id, data) {
        const record = await this.repository.findById(id);
        if (!record) {
            throw new Error("Machine type not found");
        }
        const updated = await this.repository.update(id, data);
        websocket_1.websocketService.publish('machine-type.updated', updated);
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        return updated;
    }
    async delete(id) {
        const record = await this.repository.findById(id);
        if (!record) {
            throw new Error("Machine type not found");
        }
        const deleted = await this.repository.delete(id);
        websocket_1.websocketService.publish('machine-type.updated', { id });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        return deleted;
    }
}
exports.MachineTypeService = MachineTypeService;
