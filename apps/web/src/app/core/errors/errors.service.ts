import { Service } from "@angular/core";
import {
  asapScheduler,
  BehaviorSubject,
  observeOn,
  type Observable,
} from "rxjs";
import type { AppError } from "./app-error";

@Service()
export class ErrorsService {
  private readonly lastError$ = new BehaviorSubject<AppError | null>(null);

  /**
   * Último error no capturado, o null si no hay o ya se cerró.
   *
   * Se entrega con asapScheduler por la misma razón que LoadingService.loading$:
   * una page puede fallar durante su render, cuando el shell ya se revisó.
   */
  readonly errors$: Observable<AppError | null> = this.lastError$.pipe(
    observeOn(asapScheduler),
  );

  report(error: AppError): void {
    this.lastError$.next(error);
  }

  dismiss(): void {
    this.lastError$.next(null);
  }
}
