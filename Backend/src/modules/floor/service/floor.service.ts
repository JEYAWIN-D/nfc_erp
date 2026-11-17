import { FloorRepository } from "../repository/floor.repository";
import { CreateFloorDTO, UpdateFloorDTO } from "../validation/floor.validation";
import prisma from "../../../config/prisma";
import { websocketService, WEBSOCKET_EVENTS } from "../../websocket";

export class FloorService {
  private repository: FloorRepository;

  constructor(repository?: FloorRepository) {
    this.repository = repository || new FloorRepository();
  }

  async create(data: CreateFloorDTO) {
    let floorNumber = data.floorNumber;

    // If floorNumber is not provided or already taken, auto-assign next available floorNumber
    if (floorNumber === undefined || floorNumber === null || isNaN(floorNumber)) {
      const maxFloor = await prisma.floor.findFirst({ orderBy: { floorNumber: 'desc' } });
      floorNumber = (maxFloor?.floorNumber || 0) + 1;
    } else {
      const existing = await this.repository.findByFloorNumber(floorNumber);
      if (existing) {
        const maxFloor = await prisma.floor.findFirst({ orderBy: { floorNumber: 'desc' } });
        floorNumber = (maxFloor?.floorNumber || 0) + 1;
      }
    }

    const floor = await this.repository.create({
      name: data.name || `Floor ${floorNumber}`,
      floorNumber,
      factoryName: data.factoryName || "Main Factory",
      status: data.status,
    });

    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});

    return floor;
  }

  async getById(id: number) {
    return await this.repository.findById(id);
  }

  async getAll() {
    return await this.repository.findAll();
  }

  async update(id: number, data: UpdateFloorDTO) {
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
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
    return updated;
  }

  async delete(id: number) {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new Error("Floor not found.");
    }
    const result = await this.repository.delete(id);
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
    websocketService.publish(WEBSOCKET_EVENTS.MACHINE_UPDATED, {});
    return result;
  }
}
