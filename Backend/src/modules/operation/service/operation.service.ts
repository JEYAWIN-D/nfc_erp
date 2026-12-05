import { OperationRepository } from "../repository/operation.repository";
import { CreateOperationDto, UpdateOperationDto } from "../dto/operation.dto";
import { RecordStatus } from "@prisma/client";
import { OperationSearchParams } from "../types/operation.types";
import { websocketService, WEBSOCKET_EVENTS } from "../../websocket";

export class OperationService {
  private repository = new OperationRepository();

  async create(data: CreateOperationDto) {
    const existingCode = await this.repository.findByCode(data.operationCode);
    if (existingCode) {
      throw new Error("Operation Code already exists");
    }

    const existingName = await this.repository.findByName(data.operationName);
    if (existingName) {
      throw new Error("Operation Name already exists");
    }

    const created = await this.repository.create(data);
    websocketService.publish("operation.updated", created);
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
    return created;
  }

  async getAll(params: any) {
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
    } catch {
      // ignore auto-seed error
    }
    return await this.repository.findAll(params as OperationSearchParams);
  }

  async getById(id: number) {
    const operation = await this.repository.findById(id);
    if (!operation) {
      throw new Error("Operation not found");
    }
    return operation;
  }

  async update(id: number, data: UpdateOperationDto) {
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
    websocketService.publish("operation.updated", updated);
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
    return updated;
  }

  async changeStatus(id: number, status: RecordStatus) {
    const operation = await this.repository.findById(id);
    if (!operation) {
      throw new Error("Operation not found");
    }
    const updated = await this.repository.changeStatus(id, status);
    websocketService.publish("operation.updated", updated);
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
    return updated;
  }
}
