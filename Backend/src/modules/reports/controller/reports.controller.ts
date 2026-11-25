import { Request, Response, NextFunction } from "express";
import { reportsService } from "../service/reports.service";
import { reportQuerySchema } from "../dto/reports.dto";
import { exportToExcel } from "../utils/excel.export";
import { exportToPdf } from "../utils/pdf.export";

export class ReportsController {
  
  private getFilters(req: Request) {
    const result = reportQuerySchema.safeParse(req.query);
    if (!result.success) {
      throw new Error("Invalid query parameters");
    }
    return result.data;
  }

  async getAttendance(req: Request, res: Response, next: NextFunction) {
    try {
      const filters = this.getFilters(req);
      const data = await reportsService.getAttendanceAnalytics(filters);
      res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  }

  async getProduction(req: Request, res: Response, next: NextFunction) {
    try {
      const filters = this.getFilters(req);
      const data = await reportsService.getProductionAnalytics(filters);
      res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  }

  async getWorkers(req: Request, res: Response, next: NextFunction) {
    try {
      const filters = this.getFilters(req);
      const data = await reportsService.getWorkerAnalytics(filters);
      res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  }

  async getMachines(req: Request, res: Response, next: NextFunction) {
    try {
      const filters = this.getFilters(req);
      const data = await reportsService.getMachineAnalytics(filters);
      res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  }

  async getQC(req: Request, res: Response, next: NextFunction) {
    try {
      const filters = this.getFilters(req);
      const data = await reportsService.getQCAnalytics(filters);
      res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  }

  async getBundles(req: Request, res: Response, next: NextFunction) {
    try {
      const filters = this.getFilters(req);
      const data = await reportsService.getBundleAnalytics(filters);
      res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  }

  async getDashboard(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await reportsService.getDashboardAnalytics();
      res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  }

  async getProjects(req: Request, res: Response, next: NextFunction) {
    try {
      const filters = this.getFilters(req);
      const orderId = req.query.orderId ? Number(req.query.orderId) : undefined;
      const status = req.query.status as string;
      const search = req.query.search as string;
      const data = await reportsService.getProjectWiseAnalytics({
        ...filters,
        orderId,
        status,
        search
      });
      res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  }

  async exportReport(req: Request, res: Response, next: NextFunction) {
    try {
      const filters = this.getFilters(req);
      const reportType = req.query.type as string;
      const format = (req.query.format as string) || 'excel';

      if (!reportType) throw new Error("Report type is required for export");

      let title = "Report";
      let columns: { header: string, key: string, width?: number }[] = [];
      let data: any[] = [];
      let headersPdf: string[] = [];
      let rowsPdf: any[][] = [];

      if (reportType === 'projects') {
        title = "Project-Wise Production & QC Master Report";
        const analytics = await reportsService.getProjectWiseAnalytics(filters);

        columns = [
          { header: 'Order Number', key: 'orderNumber', width: 22 },
          { header: 'Buyer / Customer', key: 'buyerName', width: 24 },
          { header: 'Style', key: 'styleNumber', width: 20 },
          { header: 'Target Qty', key: 'plannedQuantity', width: 14 },
          { header: 'Completed', key: 'completedQuantity', width: 14 },
          { header: 'Balance', key: 'remainingQuantity', width: 14 },
          { header: 'Progress %', key: 'completionRate', width: 14 },
          { header: 'Status', key: 'status', width: 14 },
          { header: 'Pass Rate %', key: 'passRate', width: 14 },
          { header: 'Defects', key: 'defects', width: 12 },
        ];
        headersPdf = columns.map(c => c.header);
        data = analytics.data.map(p => ({
          ...p,
          passRate: `${p.qcStats.passRate}%`,
          defects: p.qcStats.totalDefects,
          completionRate: `${p.completionRate}%`
        }));
        rowsPdf = analytics.data.map(item => [
          item.orderNumber,
          item.buyerName,
          item.styleNumber,
          item.plannedQuantity.toString(),
          item.completedQuantity.toString(),
          item.remainingQuantity.toString(),
          `${item.completionRate}%`,
          item.status,
          `${item.qcStats.passRate}%`,
          item.qcStats.totalDefects.toString()
        ]);
      } else if (reportType === 'workers') {
        title = "Worker Productivity Report";
        const analytics = await reportsService.getWorkerAnalytics(filters);
        
        columns = [
          { header: 'Worker ID', key: 'workerId', width: 10 },
          { header: 'Name', key: 'workerName', width: 25 },
          { header: 'Department', key: 'department', width: 20 },
          { header: 'Total Produced', key: 'totalProduced', width: 15 },
          { header: 'Transactions', key: 'transactionsCount', width: 15 },
        ];
        headersPdf = columns.map(c => c.header);
        
        data = analytics.data;
        rowsPdf = data.map(item => [
          item.workerId?.toString() || '',
          item.workerName,
          item.department,
          item.totalProduced.toString(),
          item.transactionsCount.toString()
        ]);
      } else {
        title = `${reportType.toUpperCase()} Report`;
        const analytics = await reportsService.getProjectWiseAnalytics(filters);
        columns = [
          { header: 'Order #', key: 'orderNumber', width: 20 },
          { header: 'Buyer', key: 'buyerName', width: 20 },
          { header: 'Target', key: 'plannedQuantity', width: 12 },
          { header: 'Completed', key: 'completedQuantity', width: 12 },
          { header: 'Status', key: 'status', width: 15 }
        ];
        headersPdf = columns.map(c => c.header);
        data = analytics.data;
        rowsPdf = data.map(i => [i.orderNumber, i.buyerName, i.plannedQuantity.toString(), i.completedQuantity.toString(), i.status]);
      }

      if (format === 'excel' || format === 'csv') {
        const buffer = await exportToExcel(title, columns, data);
        const contentType = format === 'excel' 
          ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          : 'text/csv';
        const extension = format === 'excel' ? 'xlsx' : 'csv';

        res.setHeader('Content-Type', contentType);
        res.setHeader('Content-Disposition', `attachment; filename=${reportType}_report.${extension}`);
        res.send(buffer);
      } else if (format === 'pdf') {
        const buffer = await exportToPdf(title, headersPdf, rowsPdf);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=${reportType}_report.pdf`);
        res.send(buffer);
      } else {
        throw new Error("Unsupported format");
      }
    } catch (error) {
      next(error);
    }
  }
}

export const reportsController = new ReportsController();
