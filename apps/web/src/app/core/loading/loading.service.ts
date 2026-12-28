import { Service } from "@angular/core";
import {
  asapScheduler,
  BehaviorSubject,
  distinctUntilChanged,
  map,
  observeOn,
  type Observable,
} from "rxjs";

@Service()
export class LoadingService {
  private readonly active$ = new BehaviorSubject(0);

  /**
   * true mientras haya al menos una petición activa.
   *
   * Una page puede iniciar una petición durante su render, cuando el shell ya se
   * revisó. asapScheduler entrega el cambio al terminar ese render; sin él,
   * Angular no vuelve a pintar a quien lo muestra.
   */
  readonly loading$: Observable<boolean> = this.active$.pipe(
    map((active) => active > 0),
    distinctUntilChanged(),
    observeOn(asapScheduler),
  );

  start(): void {
    this.active$.next(this.active$.value + 1);
  }

  stop(): void {
    this.active$.next(this.active$.value - 1);
  }
}
