import { TestBed } from "@angular/core/testing";
import { LoadingService } from "./loading.service";

// Espera a que asapScheduler entregue los valores pendientes
function delivered(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve));
}

describe("LoadingService", () => {
  it("emite true mientras haya al menos una petición activa", async () => {
    const service = TestBed.inject(LoadingService);
    const emitted: boolean[] = [];
    service.loading$.subscribe((loading) => emitted.push(loading));

    service.start();
    service.start();
    service.stop();
    await delivered();
    expect(emitted).toEqual([false, true]);

    service.stop();
    await delivered();
    expect(emitted).toEqual([false, true, false]);
  });

  it("entrega el cambio después del código en curso, no de forma síncrona", async () => {
    const service = TestBed.inject(LoadingService);
    const emitted: boolean[] = [];
    service.loading$.subscribe((loading) => emitted.push(loading));
    await delivered();
    expect(emitted).toEqual([false]);

    service.start();
    expect(emitted).toEqual([false]);

    await delivered();
    expect(emitted).toEqual([false, true]);
  });
});
