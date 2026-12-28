import { HttpErrorResponse, HttpHeaders } from "@angular/common/http";
import { toAppError, type AppError } from "./app-error";

describe("toAppError", () => {
  it("convierte un HttpErrorResponse", () => {
    const error = new HttpErrorResponse({
      status: 409,
      url: "/api/orders",
      headers: new HttpHeaders({ "x-amzn-requestid": "req-1" }),
      error: { message: "Pedido duplicado" },
    });
    expect(toAppError(error)).toEqual({
      status: 409,
      message: "Pedido duplicado",
      requestId: "req-1",
      url: "/api/orders",
    });
  });

  it.each([
    ["sin body", null],
    ["body de texto", "<html></html>"],
    ["body sin message", { code: "E1" }],
    ["message que no es texto", { message: 42 }],
    ["message vacío", { message: "" }],
  ])("usa el mensaje del status: %s", (_case, body) => {
    const error = new HttpErrorResponse({ status: 500, error: body });
    expect(toAppError(error).message).toBe("Error del servidor (500)");
  });

  it("no muestra el error técnico de red como si fuera un body", () => {
    const error = new HttpErrorResponse({
      status: 0,
      error: new TypeError("Failed to fetch"),
    });
    expect(toAppError(error)).toEqual({
      status: 0,
      message: "Sin conexión con el servidor",
      requestId: null,
      url: null,
    });
  });

  it("devuelve sin cambios un AppError", () => {
    const error: AppError = {
      status: 500,
      message: "boom",
      requestId: "req-1",
      url: "/api/orders",
    };
    expect(toAppError(error)).toBe(error);
  });

  it.each([
    ["un Error", new Error("boom"), "boom"],
    ["un Error sin mensaje", new Error(), "Error inesperado"],
    ["un texto", "boom", "boom"],
    ["un objeto cualquiera", { code: 1 }, "Error inesperado"],
    ["null", null, "Error inesperado"],
    ["undefined", undefined, "Error inesperado"],
  ])("convierte un error que no es HTTP: %s", (_case, error, message) => {
    expect(toAppError(error)).toEqual({
      status: null,
      message,
      requestId: null,
      url: null,
    });
  });
});
