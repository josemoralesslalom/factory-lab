import { inject, Service, type ErrorHandler } from "@angular/core";
import { toAppError } from "./app-error";
import { ErrorsService } from "./errors.service";

@Service()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly errors = inject(ErrorsService);

  handleError(error: unknown): void {
    // Reemplaza al ErrorHandler de Angular: conserva el error original en consola
    console.error(error);
    this.errors.report(toAppError(error));
  }
}
