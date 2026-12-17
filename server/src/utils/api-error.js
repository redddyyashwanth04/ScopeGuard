export class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export const badRequest = (code, message, fields) =>
  new ApiError(400, code, message, fields);

export const unauthorized = (message = "Please sign in to continue.") =>
  new ApiError(401, "UNAUTHENTICATED", message);

export const notFound = (message = "The requested resource was not found.") =>
  new ApiError(404, "NOT_FOUND", message);

export const conflict = (code, message) => new ApiError(409, code, message);
