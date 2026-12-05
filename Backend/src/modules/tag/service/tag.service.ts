import { TagRepository } from '../repository/tag.repository';
import { CreateTagDTO, AssignTagDTO } from '../dto/tag.dto';
import prisma from '../../../config/prisma';
import { websocketService, WEBSOCKET_EVENTS } from '../../websocket';

const repo = new TagRepository();

export class TagService {
  async getAllTags() {
    return repo.findAll();
  }

  async getAvailableTags() {
    return repo.findAvailable();
  }

  async getTagById(id: number) {
    const tag = await repo.findById(id);
    if (!tag) throw new Error(`Tag ${id} not found`);
    return tag;
  }

  async createTag(dto: CreateTagDTO) {
    const existing = await repo.findByCode(dto.tagCode);
    if (existing) throw new Error(`Tag with code "${dto.tagCode}" already exists`);
    const created = await repo.create(dto.tagCode, dto.assignedBy);
    websocketService.publish('tag.updated', created);
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
    return created;
  }

  async assignTag(id: number, dto: AssignTagDTO) {
    const tag = await repo.findById(id);
    if (!tag) throw new Error('Tag not found');
    if (tag.status === 'ASSIGNED') throw new Error(`Tag is already assigned to bundle ${tag.bundleId}`);

    const bundle = await prisma.bundle.findUnique({ where: { id: dto.bundleId } });
    if (!bundle) throw new Error('Bundle not found');

    const assigned = await repo.assign(id, dto.bundleId, dto.assignedBy);
    websocketService.publish('tag.updated', assigned);
    websocketService.publish(WEBSOCKET_EVENTS.BUNDLE_UPDATED, { id: dto.bundleId });
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
    return assigned;
  }

  async releaseTag(id: number) {
    const tag = await repo.findById(id);
    if (!tag) throw new Error('Tag not found');
    if (tag.status === 'AVAILABLE') throw new Error('Tag is already in Available pool');
    const released = await repo.release(id);
    websocketService.publish('tag.updated', released);
    websocketService.publish(WEBSOCKET_EVENTS.BUNDLE_UPDATED, {});
    websocketService.publish(WEBSOCKET_EVENTS.DASHBOARD_REFRESH, {});
    return released;
  }
}
