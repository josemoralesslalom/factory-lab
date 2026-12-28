import { HttpErrorResponse } from "@angular/common/http";
import { statusMessage } from "./status-message";

export interface AppError {
  readonly status: number | null;
  readonly message: string;
  readonly requestId: string | null;
  readonly url: string | null;
}

const REQUEST_ID_HEADER = "x-amzn-requestid";
const UNEXPECTED_MESSAGE = "Error inesperado";

/** Convierte cualquier error en AppError. Un AppError se devuelve sin cambios. */
export function toAppError(error: unknown): AppError {
  if (isAppError(error)) {
    return error;
  }
  if (error instanceof HttpErrorResponse) {
    return {
      status: error.status,
      message: bodyMessage(error.error) ?? statusMessage(error.status),
      requestId: error.headers.get(REQUEST_ID_HEADER),
      url: error.url,
    };
  }
  return {
    status: null,
    message: plainMessage(error),
    requestId: null,
    url: null,
  };
}

function isAppError(error: unknown): error is AppError {
  return (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    "message" in error &&
    "requestId" in error &&
    "url" in error
  );
}

function bodyMessage(body: unknown): string | null {
  // Sin respuesta del servidor, Angular pone aquí el error de red, no un body
  if (typeof body !== "object" || body === null || body instanceof Error) {
    return null;
  }
  return "message" in body && typeof body.message === "string" && body.message
    ? body.message
    : null;
}

function plainMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : error;
  return typeof message === "string" && message ? message : UNEXPECTED_MESSAGE;
}
