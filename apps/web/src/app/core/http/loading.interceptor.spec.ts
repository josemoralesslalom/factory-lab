import {
  HttpClient,
  HttpContext,
  provideHttpClient,
  withInterceptors,
} from "@angular/common/http";
import {
  HttpTestingController,
  provideHttpClientTesting,
} from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { EMPTY, catchError } from "rxjs";
import { LoadingService } from "../loading/loading.service";
import { loadingInterceptor, SKIP_LOADING } from "./loading.interceptor";

function setup(): {
  client: HttpClient;
  http: HttpTestingController;
  emitted: boolean[];
} {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors([loadingInterceptor])),
      provideHttpClientTesting(),
    ],
  });
  const emitted: boolean[] = [];
  TestBed.inject(LoadingService).loading$.subscribe((loading) =>
    emitted.push(loading),
  );
  return {
    client: TestBed.inject(HttpClient),
    http: TestBed.inject(HttpTestingController),
    emitted,
  };
}

// Espera a que asapScheduler entregue los valores pendientes
function delivered(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve));
}

describe("loadingInterceptor", () => {
  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  it("con dos peticiones concurrentes y una fallida, termina al acabar las dos", async () => {
    const { client, http, emitted } = setup();
    client
      .get("/api/a")
      .pipe(catchError(() => EMPTY))
      .subscribe();
    client.get("/api/b").subscribe();
    await delivered();
    expect(emitted).toEqual([false, true]);

    http.expectOne("/api/a").flush(null, { status: 500, statusText: "Error" });
    await delivered();
    expect(emitted).toEqual([false, true]);

    http.expectOne("/api/b").flush([]);
    await delivered();
    expect(emitted).toEqual([false, true, false]);
  });

  it("deja de contar una petición cancelada", async () => {
    const { client, http, emitted } = setup();
    const subscription = client.get("/api/a").subscribe();
    http.expectOne("/api/a");
    subscription.unsubscribe();
    await delivered();
    expect(emitted).toEqual([false, true, false]);
  });

  it("no cuenta una petición con SKIP_LOADING", async () => {
    const { client, http, emitted } = setup();
    client
      .get("/api/a", { context: new HttpContext().set(SKIP_LOADING, true) })
      .subscribe();
    http.expectOne("/api/a").flush([]);
    await delivered();
    expect(emitted).toEqual([false]);
  });
});
