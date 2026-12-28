import { TestBed } from "@angular/core/testing";
import { firstValueFrom } from "rxjs";
import type { AppError } from "./app-error";
import { ErrorsService } from "./errors.service";
import { GlobalErrorHandler } from "./global-error-handler";

describe("GlobalErrorHandler", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockReturnValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("publica como AppError un error que no es HTTP y lo deja en consola", async () => {
    const boom = new Error("boom");
    TestBed.inject(GlobalErrorHandler).handleError(boom);

    expect(await firstValueFrom(TestBed.inject(ErrorsService).errors$)).toEqual(
      { status: null, message: "boom", requestId: null, url: null },
    );
    expect(console.error).toHaveBeenCalledWith(boom);
  });

  it("conserva los datos de un AppError que lanzó el interceptor", async () => {
    const error: AppError = {
      status: 500,
      message: "boom",
      requestId: "req-1",
      url: "/api/orders",
    };
    TestBed.inject(GlobalErrorHandler).handleError(error);

    expect(await firstValueFrom(TestBed.inject(ErrorsService).errors$)).toEqual(
      error,
    );
  });
});
