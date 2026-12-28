import { HttpContextToken, type HttpInterceptorFn } from "@angular/common/http";
import { inject } from "@angular/core";
import { defer, finalize } from "rxjs";
import { LoadingService } from "../loading/loading.service";

/** Con true, la petición no activa la barra de carga global. */
export const SKIP_LOADING = new HttpContextToken<boolean>(() => false);

export const loadingInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.context.get(SKIP_LOADING)) {
    return next(req);
  }
  const loading = inject(LoadingService);
  // defer: cada suscripción suma y resta una vez, también en un reintento
  return defer(() => {
    loading.start();
    return next(req).pipe(
      finalize(() => {
        loading.stop();
      }),
    );
  });
};
