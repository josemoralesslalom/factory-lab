/** Mensaje para el usuario cuando la respuesta de error no trae uno propio. */
export function statusMessage(status: number): string {
  if (status === 0) {
    return "Sin conexión con el servidor";
  }
  if (status >= 400 && status < 500) {
    return `La solicitud no es válida (${String(status)})`;
  }
  if (status >= 500) {
    return `Error del servidor (${String(status)})`;
  }
  // Por ejemplo, un 200 cuyo body no se pudo leer como JSON
  return `Error inesperado (${String(status)})`;
}
