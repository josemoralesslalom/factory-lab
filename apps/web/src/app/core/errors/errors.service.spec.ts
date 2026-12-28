import { TestBed } from "@angular/core/testing";
import type { AppError } from "./app-error";
import { ErrorsService } from "./errors.service";

function appError(message: string): AppError {
  return { status: null, message, requestId: null, url: null };
}

// Espera a que asapScheduler entregue los valores pendientes
function delivered(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve));
}

describe("ErrorsService", () => {
  it("emite null, cada error reportado y null al cerrarlo", async () => {
    const service = TestBed.inject(ErrorsService);
    const emitted: (AppError | null)[] = [];
    service.errors$.subscribe((error) => emitted.push(error));

    service.report(appError("uno"));
    service.report(appError("dos"));
    service.dismiss();
    await delivered();

    expect(emitted).toEqual([null, appError("uno"), appError("dos"), null]);
  });

  it("entrega el error después del código en curso, no de forma síncrona", async () => {
    const service = TestBed.inject(ErrorsService);
    const emitted: (AppError | null)[] = [];
    service.errors$.subscribe((error) => emitted.push(error));
    await delivered();
    expect(emitted).toEqual([null]);

    service.report(appError("uno"));
    expect(emitted).toEqual([null]);

    await delivered();
    expect(emitted).toEqual([null, appError("uno")]);
  });
});
