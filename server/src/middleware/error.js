import { ZodError } from "zod";
import mongoose from "mongoose";
import { ApiError } from "../utils/api-error.js";
import { env } from "../config/env.js";

function zodFields(error) {
  const fields = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!fields[key]) {
      fields[key] = issue.message;
    }
  }
  return fields;
}

export function notFoundHandler(req, _res, next) {
  next(new ApiError(404, "ROUTE_NOT_FOUND", `No route matches ${req.method} ${req.path}.`));
}

// Express recognizes the error middleware by its four arguments.
export function errorHandler(error, _req, res, _next) {
  if (error instanceof ZodError) {
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Please correct the highlighted fields.",
        fields: zodFields(error)
      }
    });
    return;
  }

  if (error instanceof ApiError) {
    const body = {
      error: {
        code: error.code,
        message: error.message
      }
    };
    if (error.fields) {
      body.error.fields = error.fields;
    }
    res.status(error.status).json(body);
    return;
  }

  if (error instanceof mongoose.Error.CastError) {
    res.status(404).json({
      error: { code: "NOT_FOUND", message: "The requested resource was not found." }
    });
    return;
  }

  if (error?.code === 11000) {
    res.status(409).json({
      error: {
        code: "DUPLICATE_RESOURCE",
        message: "A record with those details already exists."
      }
    });
    return;
  }

  if (error instanceof mongoose.Error.ValidationError) {
    const fields = Object.fromEntries(
      Object.entries(error.errors).map(([key, value]) => [key, value.message])
    );
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "The submitted data is invalid.",
        fields
      }
    });
    return;
  }

  if (!env.isTest) {
    console.error(error);
  }

  res.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "Something went wrong on the server. Please try again."
    }
  });
}
