import { Response } from "express";
import { StandardResponse, PaginatedResponse } from "../types";

export class ApiError extends Error {
  public statusCode: number;
  public details?: any;

  constructor(message: string, statusCode = 500, details?: any) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }

  static badRequest(message = "Bad Request", details?: any): ApiError {
    return new ApiError(message, 400, details);
  }

  static unauthorized(message = "Unauthorized", details?: any): ApiError {
    return new ApiError(message, 401, details);
  }

  static forbidden(message = "Forbidden", details?: any): ApiError {
    return new ApiError(message, 403, details);
  }

  static notFound(message = "Resource Not Found", details?: any): ApiError {
    return new ApiError(message, 404, details);
  }

  static conflict(message = "Resource Conflict", details?: any): ApiError {
    return new ApiError(message, 409, details);
  }

  static internal(message = "Internal Server Error", details?: any): ApiError {
    return new ApiError(message, 500, details);
  }
}

export class ApiResponse {
  static success<T>(
    res: Response,
    data: T,
    message = "Success",
    statusCode = 200
  ): Response {
    const payload: StandardResponse<T> = {
      success: true,
      message,
      data,
      timestamp: new Date().toISOString(),
    };
    return res.status(statusCode).json(payload);
  }

  static paginated<T>(
    res: Response,
    items: T[],
    page: number,
    limit: number,
    total: number,
    message = "Success"
  ): Response {
    const totalPages = Math.ceil(total / limit) || 1;
    const payload: PaginatedResponse<T> = {
      success: true,
      message,
      data: items,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
      timestamp: new Date().toISOString(),
    };
    return res.status(200).json(payload);
  }

  static error(
    res: Response,
    message = "An error occurred",
    statusCode = 500,
    details?: any
  ): Response {
    return res.status(statusCode).json({
      success: false,
      error: message,
      details,
      timestamp: new Date().toISOString(),
    });
  }
}
