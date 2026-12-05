import { MachineTypeRepository } from '../repository/machine-type.repository';
import { websocketService, WEBSOCKET_EVENTS } from '../../websocket';

export class MachineTypeService {
  private repository = new MachineTypeRepository();

  async getAll() {
    return this.repository.findAll();
  }

  async getById(id: number) {
    const record = await this.repository.findById(id);
    if (!record) {
      throw new Error("Machine type not found");
    }
    return record;
  }

  async create(data: any) {
    const created = await this.repository.create(data);
    websocketService.publish('machine-type.updated', created);
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
    return created;
  }

  async update(id: number, data: any) {
    const record = await this.repository.findById(id);
    if (!record) {
      throw new Error("Machine type not found");
    }
    const updated = await this.repository.update(id, data);
    websocketService.publish('machine-type.updated', updated);
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
    return updated;
  }

  async delete(id: number) {
    const record = await this.repository.findById(id);
    if (!record) {
      throw new Error("Machine type not found");
    }
    const deleted = await this.repository.delete(id);
    websocketService.publish('machine-type.updated', { id });
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
    return deleted;
  }
}
