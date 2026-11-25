import { Request, Response } from "express";
import { AttendanceService } from "../service/attendance.service";
import { tapAttendanceSchema, manualAttendanceSchema } from "../validation/attendance.validation";

const attendanceService = new AttendanceService();

export class AttendanceController {
  async tapAttendance(req: Request, res: Response) {
    try {
      const validatedData = tapAttendanceSchema.parse(req.body);
      const attendance = await attendanceService.recordTap(validatedData);
      return res.status(201).json({
        success: true,
        message: "Attendance recorded successfully",
        data: attendance,
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error.message || "Failed to record attendance",
      });
    }
  }

  async recordManualAttendance(req: Request, res: Response) {
    try {
      const validatedData = manualAttendanceSchema.parse(req.body);
      const attendance = await attendanceService.recordManualAttendance(validatedData as any);
      return res.status(201).json({
        success: true,
        message: "Manual attendance recorded successfully",
        data: attendance,
      });
    } catch (error: any) {
      const message = error.issues
        ? error.issues.map((i: any) => i.message).join(", ")
        : error.message || "Failed to record manual attendance";
      return res.status(400).json({
        success: false,
        message,
      });
    }
  }

  async getAllAttendances(req: Request, res: Response) {
    try {
      const result = await attendanceService.getAllAttendances(req.query);
      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: "Failed to fetch attendances",
      });
    }
  }

  async getTodayAttendances(req: Request, res: Response) {
    try {
      const result = await attendanceService.getTodayAttendances();
      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: "Failed to fetch today's attendances",
      });
    }
  }

  async getWorkerAttendances(req: Request, res: Response) {
    try {
      const workerParam = req.params.id as string;
      if (!workerParam) throw new Error("Worker ID or Code required");
      const result = await attendanceService.getWorkerAttendances(workerParam);
      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error.message || "Failed to fetch worker attendances",
      });
    }
  }
}
