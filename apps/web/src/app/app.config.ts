import { provideHttpClient, withInterceptors } from "@angular/common/http";
import {
  ApplicationConfig,
  ErrorHandler,
  provideBrowserGlobalErrorListeners,
} from "@angular/core";
import { provideRouter } from "@angular/router";
import { routes } from "./app.routes";
import { GlobalErrorHandler } from "./core/errors/global-error-handler";
import { errorInterceptor } from "./core/http/error.interceptor";
import { loadingInterceptor } from "./core/http/loading.interceptor";

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([loadingInterceptor, errorInterceptor])),
    { provide: ErrorHandler, useExisting: GlobalErrorHandler },
  ],
};
