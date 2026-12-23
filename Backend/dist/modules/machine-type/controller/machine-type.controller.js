"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MachineTypeController = void 0;
const zod_1 = require("zod");
const machine_type_service_1 = require("../service/machine-type.service");
const createMachineTypeSchema = zod_1.z.object({
    code: zod_1.z.string().trim().min(1, 'Machine type code is required').max(50),
    name: zod_1.z.string().trim().min(1, 'Machine type name is required').max(100),
    description: zod_1.z.string().trim().max(255).optional().nullable(),
    status: zod_1.z.enum(['ACTIVE', 'INACTIVE']).optional(),
});
const updateMachineTypeSchema = createMachineTypeSchema.partial();
class MachineTypeController {
    service = new machine_type_service_1.MachineTypeService();
    getAll = async (req, res, next) => {
        try {
            const records = await this.service.getAll();
            res.status(200).json({ success: true, data: records });
        }
        catch (error) {
            next(error);
        }
    };
    getById = async (req, res, next) => {
        try {
            const id = Number(req.params.id);
            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({ success: false, message: 'Invalid machine type ID' });
            }
            const record = await this.service.getById(id);
            res.status(200).json({ success: true, data: record });
        }
        catch (error) {
            next(error);
        }
    };
    create = async (req, res, next) => {
        try {
            const data = createMachineTypeSchema.parse(req.body);
            const record = await this.service.create(data);
            res.status(201).json({ success: true, data: record });
        }
        catch (error) {
            next(error);
        }
    };
    update = async (req, res, next) => {
        try {
            const id = Number(req.params.id);
            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({ success: false, message: 'Invalid machine type ID' });
            }
            const data = updateMachineTypeSchema.parse(req.body);
            const record = await this.service.update(id, data);
            res.status(200).json({ success: true, data: record });
        }
        catch (error) {
            next(error);
        }
    };
    delete = async (req, res, next) => {
        try {
            const id = Number(req.params.id);
            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({ success: false, message: 'Invalid machine type ID' });
            }
            await this.service.delete(id);
            res.status(200).json({ success: true, message: "Deleted successfully" });
        }
        catch (error) {
            next(error);
        }
    };
}
exports.MachineTypeController = MachineTypeController;
