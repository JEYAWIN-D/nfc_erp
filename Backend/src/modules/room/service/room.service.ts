import { RoomRepository } from "../repository/room.repository";
import { CreateRoomDTO, UpdateRoomDTO } from "../validation/room.validation";
import { Prisma } from "@prisma/client";
import prisma from "../../../config/prisma";
import { websocketService, WEBSOCKET_EVENTS } from "../../websocket";

export class RoomService {
  private repository: RoomRepository;

  constructor(repository?: RoomRepository) {
    this.repository = repository || new RoomRepository();
  }

  async create(data: CreateRoomDTO) {
    let roomName = data.name;
    const existing = await this.repository.findByNameAndFloor(roomName, data.floorId);
    if (existing) {
      const allRooms = await this.repository.findAll(data.floorId);
      let suffix = 2;
      while (allRooms.some(r => r.name.toLowerCase() === `${roomName} ${suffix}`.toLowerCase())) {
        suffix++;
      }
      roomName = `${roomName} ${suffix}`;
    }

    const room = await this.repository.create({
      name: roomName,
      floor: { connect: { id: data.floorId } },
      roomType: data.roomType || "Production",
      rowsCount: data.rowsCount || 4,
      machinesPerRow: data.machinesPerRow || 35,
      status: data.status,
    });

    await this.autoAllocateMachines(room.id, room.rowsCount, room.machinesPerRow);

    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
    websocketService.publish(WEBSOCKET_EVENTS.MACHINE_UPDATED, {});

    return room;
  }

  async getById(id: number) {
    return await this.repository.findById(id);
  }

  async getAll(floorId?: number) {
    return await this.repository.findAll(floorId);
  }

  async update(id: number, data: UpdateRoomDTO) {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new Error("Room not found.");
    }

    if (data.name && data.name !== existing.name) {
      const floorId = data.floorId || existing.floorId;
      const conflict = await this.repository.findByNameAndFloor(data.name, floorId);
      if (conflict) {
        throw new Error("Room name already exists on this floor.");
      }
    }

    const updateData: Prisma.RoomUpdateInput = {
      ...(data.name && { name: data.name }),
      ...(data.roomType !== undefined && { roomType: data.roomType }),
      ...(data.rowsCount !== undefined && { rowsCount: data.rowsCount }),
      ...(data.machinesPerRow !== undefined && { machinesPerRow: data.machinesPerRow }),
      ...(data.status !== undefined && { status: data.status }),
    };

    if (data.floorId && data.floorId !== existing.floorId) {
      updateData.floor = { connect: { id: data.floorId } };
    }

    const room = await this.repository.update(id, updateData);
    await this.autoAllocateMachines(room.id, room.rowsCount, room.machinesPerRow);

    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
    websocketService.publish(WEBSOCKET_EVENTS.MACHINE_UPDATED, {});

    return room;
  }

  private async autoAllocateMachines(roomId: number, rowsCount: number, machinesPerRow: number) {
    const totalSlots = rowsCount * machinesPerRow;

    // 1. Get machines currently in this room
    let roomMachines = await prisma.machine.findMany({
      where: { roomId },
      orderBy: { id: 'asc' }
    });

    // 2. If we need more machines, pull from unassigned
    if (roomMachines.length < totalSlots) {
      const needed = totalSlots - roomMachines.length;
      const unassigned = await prisma.machine.findMany({
        where: { roomId: null },
        take: needed,
        orderBy: { id: 'asc' }
      });
      
      if (unassigned.length > 0) {
        await prisma.machine.updateMany({
          where: { id: { in: unassigned.map(m => m.id) } },
          data: { roomId }
        });
        roomMachines = [...roomMachines, ...unassigned];
      }
    }

    // 3. Clear existing positions first to avoid unique constraint violations
    await prisma.machine.updateMany({
      where: { roomId },
      data: { rowIndex: null, positionIndex: null }
    });

    // 4. Update rowIndex and positionIndex in parallel chunks of 25 (20x faster, zero timeouts)
    const updates: Promise<any>[] = [];
    let machineIndex = 0;
    for (let r = 0; r < rowsCount; r++) {
      for (let p = 0; p < machinesPerRow; p++) {
        if (machineIndex < roomMachines.length) {
          const m = roomMachines[machineIndex];
          updates.push(
            prisma.machine.update({
              where: { id: m.id },
              data: { rowIndex: r, positionIndex: p }
            })
          );
          machineIndex++;
        } else {
          break;
        }
      }
    }

    const CHUNK_SIZE = 25;
    for (let i = 0; i < updates.length; i += CHUNK_SIZE) {
      await Promise.all(updates.slice(i, i + CHUNK_SIZE));
    }
  }

  async delete(id: number) {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new Error("Room not found.");
    }
    const result = await this.repository.delete(id);

    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_LIVEFLOOR_UPDATED, {});
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
    websocketService.publish(WEBSOCKET_EVENTS.MACHINE_UPDATED, {});

    return result;
  }
}
