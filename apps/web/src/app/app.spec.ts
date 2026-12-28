import { Component, inject, type OnInit } from "@angular/core";
import { TestBed, type ComponentFixture } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { App } from "./app";
import type { AppError } from "./core/errors/app-error";
import { ErrorsService } from "./core/errors/errors.service";
import { LoadingService } from "./core/loading/loading.service";

// Page que inicia una carga y reporta un error durante su propio render
@Component({ selector: "app-test-page", templateUrl: "./app.spec.html" })
class TestPage implements OnInit {
  private readonly loading = inject(LoadingService);
  private readonly errors = inject(ErrorsService);

  ngOnInit(): void {
    this.loading.start();
    this.errors.report(appError("req-1"));
  }
}

async function render(): Promise<ComponentFixture<App>> {
  TestBed.configureTestingModule({
    imports: [App],
    providers: [provideRouter([{ path: "test", component: TestPage }])],
  });
  const fixture = TestBed.createComponent(App);
  await fixture.whenStable();
  return fixture;
}

function find(fixture: ComponentFixture<App>, role: string): Element | null {
  return (fixture.nativeElement as HTMLElement).querySelector(
    `[role="${role}"]`,
  );
}

async function waitForRole(
  fixture: ComponentFixture<App>,
  role: string,
): Promise<Element> {
  return vi.waitUntil(() => find(fixture, role));
}

async function waitForNoRole(
  fixture: ComponentFixture<App>,
  role: string,
): Promise<void> {
  await vi.waitFor(() => {
    expect(find(fixture, role)).toBeNull();
  });
}

function appError(requestId: string | null): AppError {
  return { status: 500, message: "boom", requestId, url: "/api/orders" };
}

describe("App", () => {
  it("crea el shell de la app", async () => {
    const fixture = await render();
    expect(fixture.componentInstance).toBeTruthy();
    expect(find(fixture, "status")).toBeNull();
    expect(find(fixture, "alert")).toBeNull();
  });

  it("muestra la barra de carga mientras hay peticiones activas", async () => {
    const fixture = await render();
    const loading = TestBed.inject(LoadingService);

    loading.start();
    const bar = await waitForRole(fixture, "status");
    expect(bar.textContent).toContain("Cargando");

    loading.stop();
    await waitForNoRole(fixture, "status");
  });

  it("muestra el mensaje y el requestId del error, y permite cerrarlo", async () => {
    const fixture = await render();
    TestBed.inject(ErrorsService).report(appError("req-1"));

    const alert = await waitForRole(fixture, "alert");
    expect(alert.textContent).toContain("boom");
    expect(alert.textContent).toContain("req-1");

    const close = Array.from(alert.querySelectorAll("button")).find(
      (button) => button.textContent.trim() === "Cerrar",
    );
    close?.click();
    await waitForNoRole(fixture, "alert");
  });

  it("no muestra la línea del requestId si el error no lo trae", async () => {
    const fixture = await render();
    TestBed.inject(ErrorsService).report(appError(null));

    const alert = await waitForRole(fixture, "alert");
    expect(alert.textContent).toContain("boom");
    expect(alert.textContent).not.toContain("ID de solicitud");
  });

  it("muestra la carga y el error que surgen durante el render de una page", async () => {
    const fixture = await render();
    await TestBed.inject(Router).navigateByUrl("/test");

    expect(await waitForRole(fixture, "status")).toBeTruthy();
    expect(await waitForRole(fixture, "alert")).toBeTruthy();
  });
});
