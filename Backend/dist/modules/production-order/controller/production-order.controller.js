"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductionOrderController = void 0;
const production_order_service_1 = require("../service/production-order.service");
const order_traceability_service_1 = require("../service/order-traceability.service");
const production_order_validation_1 = require("../validation/production-order.validation");
class ProductionOrderController {
    service;
    constructor() {
        this.service = new production_order_service_1.ProductionOrderService();
    }
    create = async (req, res) => {
        try {
            const validatedData = production_order_validation_1.createProductionOrderSchema.parse(req.body);
            const result = await this.service.create(validatedData);
            res.status(201).json({ success: true, data: result });
        }
        catch (error) {
            res.status(400).json({ success: false, error: error.message });
        }
    };
    findAll = async (req, res) => {
        try {
            const result = await this.service.findAll();
            res.json({ success: true, data: result });
        }
        catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    };
    findById = async (req, res) => {
        try {
            const result = await this.service.findById(Number(req.params.id));
            res.json({ success: true, data: result });
        }
        catch (error) {
            res.status(404).json({ success: false, error: error.message });
        }
    };
    /**
     * Complete Order Traceability & Historical Manufacturing Intelligence
     */
    getTraceability = async (req, res) => {
        try {
            const orderId = Number(req.params.id);
            const filters = {
                startDate: req.query.startDate ? String(req.query.startDate) : undefined,
                endDate: req.query.endDate ? String(req.query.endDate) : undefined,
                shiftId: req.query.shiftId ? Number(req.query.shiftId) : undefined,
                workerId: req.query.workerId ? Number(req.query.workerId) : undefined,
                bundleId: req.query.bundleId ? Number(req.query.bundleId) : undefined,
                qcStaffId: req.query.qcStaffId ? Number(req.query.qcStaffId) : undefined,
                machineId: req.query.machineId ? Number(req.query.machineId) : undefined,
                page: req.query.page ? Number(req.query.page) : undefined,
                limit: req.query.limit ? Number(req.query.limit) : undefined,
            };
            const result = await order_traceability_service_1.orderTraceabilityService.getOrderTraceability(orderId, filters);
            res.json({ success: true, data: result });
        }
        catch (error) {
            res.status(404).json({ success: false, error: error.message });
        }
    };
    /**
     * Dedicated Bundle Deep Traceability & Lifecycle History
     */
    getBundleTraceability = async (req, res) => {
        try {
            const bundleId = Number(req.params.bundleId);
            const result = await order_traceability_service_1.orderTraceabilityService.getBundleTraceability(bundleId);
            res.json({ success: true, data: result });
        }
        catch (error) {
            res.status(404).json({ success: false, error: error.message });
        }
    };
    /**
     * Inline QC: Start or resume an inspection session
     */
    startQCSession = async (req, res) => {
        try {
            const orderId = Number(req.params.id);
            const result = await order_traceability_service_1.orderTraceabilityService.startQCSession(orderId, req.body);
            res.json({ success: true, data: result });
        }
        catch (error) {
            res.status(400).json({ success: false, error: error.message });
        }
    };
    /**
     * Inline QC: Submit inspection results with strict validation
     */
    submitQCInspection = async (req, res) => {
        try {
            const orderId = Number(req.params.id);
            const sessionId = String(req.body.sessionId);
            const result = await order_traceability_service_1.orderTraceabilityService.submitQCInspection(orderId, sessionId, req.body);
            res.json({ success: true, data: result });
        }
        catch (error) {
            res.status(400).json({ success: false, error: error.message });
        }
    };
    /**
     * Inline QC: Close inspection session
     */
    closeQCSession = async (req, res) => {
        try {
            const orderId = Number(req.params.id);
            const sessionId = String(req.body.sessionId);
            const result = await order_traceability_service_1.orderTraceabilityService.closeQCSession(orderId, sessionId);
            res.json({ success: true, data: result });
        }
        catch (error) {
            res.status(400).json({ success: false, error: error.message });
        }
    };
    /**
     * Authorized record correction with audit trail
     */
    applyCorrection = async (req, res) => {
        try {
            const orderId = Number(req.params.id);
            const result = await order_traceability_service_1.orderTraceabilityService.applyCorrection(orderId, req.body);
            res.json({ success: true, data: result });
        }
        catch (error) {
            res.status(400).json({ success: false, error: error.message });
        }
    };
    update = async (req, res) => {
        try {
            const validatedData = production_order_validation_1.updateProductionOrderSchema.parse(req.body);
            const result = await this.service.update(Number(req.params.id), validatedData);
            res.json({ success: true, data: result });
        }
        catch (error) {
            res.status(400).json({ success: false, error: error.message });
        }
    };
    changeStatus = async (req, res) => {
        try {
            const { status } = production_order_validation_1.updateProductionOrderStatusSchema.parse(req.body);
            const result = await this.service.changeStatus(Number(req.params.id), status);
            res.json({ success: true, data: result });
        }
        catch (error) {
            res.status(400).json({ success: false, error: error.message });
        }
    };
    delete = async (req, res) => {
        try {
            const result = await this.service.delete(Number(req.params.id));
            res.json({ success: true, data: result });
        }
        catch (error) {
            res.status(400).json({ success: false, error: error.message });
        }
    };
}
exports.ProductionOrderController = ProductionOrderController;
