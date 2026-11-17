"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FloorService = void 0;
const floor_repository_1 = require("../repository/floor.repository");
const prisma_1 = __importDefault(require("../../../config/prisma"));
const websocket_1 = require("../../websocket");
class FloorService {
    repository;
    constructor(repository) {
        this.repository = repository || new floor_repository_1.FloorRepository();
    }
    async create(data) {
        let floorNumber = data.floorNumber;
        // If floorNumber is not provided or already taken, auto-assign next available floorNumber
        if (floorNumber === undefined || floorNumber === null || isNaN(floorNumber)) {
            const maxFloor = await prisma_1.default.floor.findFirst({ orderBy: { floorNumber: 'desc' } });
            floorNumber = (maxFloor?.floorNumber || 0) + 1;
        }
        else {
            const existing = await this.repository.findByFloorNumber(floorNumber);
            if (existing) {
                const maxFloor = await prisma_1.default.floor.findFirst({ orderBy: { floorNumber: 'desc' } });
                floorNumber = (maxFloor?.floorNumber || 0) + 1;
            }
        }
        const floor = await this.repository.create({
            name: data.name || `Floor ${floorNumber}`,
            floorNumber,
            factoryName: data.factoryName || "Main Factory",
            status: data.status,
        });
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        return floor;
    }
    async getById(id) {
        return await this.repository.findById(id);
    }
    async getAll() {
        return await this.repository.findAll();
    }
    async update(id, data) {
        const existing = await this.repository.findById(id);
        if (!existing) {
            throw new Error("Floor not found.");
        }
        if (data.floorNumber !== undefined && data.floorNumber !== existing.floorNumber) {
            const conflict = await this.repository.findByFloorNumber(data.floorNumber);
            if (conflict) {
                throw new Error("Floor number already exists.");
            }
        }
        const updated = await this.repository.update(id, data);
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        return updated;
    }
    async delete(id) {
        const existing = await this.repository.findById(id);
        if (!existing) {
            throw new Error("Floor not found.");
        }
        const result = await this.repository.delete(id);
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
        websocket_1.websocketService.publish(websocket_1.WEBSOCKET_EVENTS.MACHINE_UPDATED, {});
        return result;
    }
}
exports.FloorService = FloorService;
