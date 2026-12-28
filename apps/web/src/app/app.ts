import { AsyncPipe } from "@angular/common";
import { Component, inject } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { ErrorsService } from "./core/errors/errors.service";
import { LoadingService } from "./core/loading/loading.service";

@Component({
  imports: [AsyncPipe, RouterOutlet],
  selector: "app-root",
  styleUrl: "./app.scss",
  templateUrl: "./app.html",
})
export class App {
  private readonly errors = inject(ErrorsService);

  protected readonly loading$ = inject(LoadingService).loading$;
  protected readonly errors$ = this.errors.errors$;

  protected dismissError(): void {
    this.errors.dismiss();
  }
}
