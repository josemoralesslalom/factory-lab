import { statusMessage } from "./status-message";

describe("statusMessage", () => {
  it.each([
    [0, "Sin conexión con el servidor"],
    [400, "La solicitud no es válida (400)"],
    [499, "La solicitud no es válida (499)"],
    [500, "Error del servidor (500)"],
    [503, "Error del servidor (503)"],
    [200, "Error inesperado (200)"],
  ])("traduce el status %i", (status, message) => {
    expect(statusMessage(status)).toBe(message);
  });
});
