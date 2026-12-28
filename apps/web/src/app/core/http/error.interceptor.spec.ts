import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from "@angular/common/http";
import {
  HttpTestingController,
  provideHttpClientTesting,
} from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { lastValueFrom } from "rxjs";
import { toViewState, type ViewState } from "../../shared/state/view-state";
import { errorInterceptor } from "./error.interceptor";

const URL = "/api/orders";

function request(): {
  http: HttpTestingController;
  result: Promise<ViewState<unknown>>;
} {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors([errorInterceptor])),
      provideHttpClientTesting(),
    ],
  });
  return {
    http: TestBed.inject(HttpTestingController),
    result: lastValueFrom(
      TestBed.inject(HttpClient).get<unknown>(URL).pipe(toViewState()),
    ),
  };
}

describe("errorInterceptor", () => {
  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
  });

  it("lanza un AppError que toViewState() recibe como error", async () => {
    const { http, result } = request();
    http.expectOne(URL).flush(
      { message: "Pedido duplicado" },
      {
        status: 409,
        statusText: "Conflict",
        headers: { "x-amzn-requestid": "req-1" },
      },
    );
    expect(await result).toEqual({
      status: "error",
      error: {
        status: 409,
        message: "Pedido duplicado",
        requestId: "req-1",
        url: URL,
      },
    });
  });

  it("deja requestId en null si la respuesta no trae el header", async () => {
    const { http, result } = request();
    http
      .expectOne(URL)
      .flush({ message: "boom" }, { status: 500, statusText: "Error" });
    expect(await result).toEqual({
      status: "error",
      error: { status: 500, message: "boom", requestId: null, url: URL },
    });
  });

  it("usa el mensaje del status si el body no trae message", async () => {
    const { http, result } = request();
    http.expectOne(URL).flush(
      { code: "E1" },
      {
        status: 503,
        statusText: "OK",
        headers: { "x-amzn-requestid": "req-2" },
      },
    );
    expect(await result).toEqual({
      status: "error",
      error: {
        status: 503,
        message: "Error del servidor (503)",
        requestId: "req-2",
        url: URL,
      },
    });
  });

  it("convierte un fallo de red", async () => {
    const { http, result } = request();
    http.expectOne(URL).error(new ProgressEvent("error"));
    expect(await result).toEqual({
      status: "error",
      error: {
        status: 0,
        message: "Sin conexión con el servidor",
        requestId: null,
        url: URL,
      },
    });
  });

  it("no cambia una respuesta correcta", async () => {
    const { http, result } = request();
    http.expectOne(URL).flush([1]);
    expect(await result).toEqual({ status: "ready", data: [1] });
  });
});
