"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OperationService = void 0;
const operation_repository_1 = require("../repository/operation.repository");
const websocket_1 = require("../../websocket");
class OperationService {
    repository = new operation_repository_1.OperationRepository();
    async create(data) {
        const existingCode = await this.repository.findByCode(data.operationCode);
        if (existingCode) {
            throw new Error("Operation Code already exists");
        }
        const existingName = await this.repository.findByName(data.operationName);
        if (existingName) {
            throw new Error("Operation Name already exists");
        }
        const created = await this.repository.create(data);
        websocket_1.websocketService.publish("operation.updated", created);
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        return created;
    }
    async getAll(params) {
        try {
            const existingQC = await this.repository.findByCode("OP-FQC");
            if (!existingQC) {
                const qcByName = await this.repository.findByName("Final QC Check");
                if (!qcByName) {
                    await this.repository.create({
                        operationCode: "OP-FQC",
                        operationName: "Final QC Check",
                        description: "End-of-line final quality control inspection and verification",
                        standardMinuteValue: 0.5,
                        displayOrder: 99,
                        status: "ACTIVE",
                    });
                }
            }
        }
        catch {
            // ignore auto-seed error
        }
        return await this.repository.findAll(params);
    }
    async getById(id) {
        const operation = await this.repository.findById(id);
        if (!operation) {
            throw new Error("Operation not found");
        }
        return operation;
    }
    async update(id, data) {
        const operation = await this.repository.findById(id);
        if (!operation) {
            throw new Error("Operation not found");
        }
        if (data.operationName && data.operationName !== operation.operationName) {
            const existingName = await this.repository.findByName(data.operationName);
            if (existingName) {
                throw new Error("Operation Name already exists");
            }
        }
        const updated = await this.repository.update(id, data);
        websocket_1.websocketService.publish("operation.updated", updated);
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        return updated;
    }
    async changeStatus(id, status) {
        const operation = await this.repository.findById(id);
        if (!operation) {
            throw new Error("Operation not found");
        }
        const updated = await this.repository.changeStatus(id, status);
        websocket_1.websocketService.publish("operation.updated", updated);
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        return updated;
    }
}
exports.OperationService = OperationService;
