import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

export const ErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      let errorMessage = 'Prišlo je do napake. Prosimo, poskusite znova.';

      if (error.error instanceof ErrorEvent) {
        // Client-side error
        errorMessage = `Napaka: ${error.error.message}`;
      } else {
        // Server-side error
        if (error.error && error.error.message) {
          errorMessage = error.error.message;
        }

        // Handle specific error codes
        switch (error.status) {
          case 401:
            // Unauthorized - token invalid, expired, or user deleted
            if (error.error?.message === 'Uporabnik s tem tokenom ne obstaja več.') {
              // User was deleted
              localStorage.removeItem('jwt_token');
              alert(errorMessage);
              router.navigate(['/login']);
            } else if (error.error?.message === 'Token je potekel.') {
              // Token expired
              localStorage.removeItem('jwt_token');
              alert('Seja je potekla. Prosimo, prijavite se ponovno.');
              router.navigate(['/login']);
            } else {
              // Other 401 errors
              errorMessage = error.error?.message || 'Niste prijavljeni.';
            }
            break;

          case 403:
            // Forbidden - user blocked or no permission
            if (error.error?.message === 'Vaš račun je blokiran.') {
              // Account blocked
              localStorage.removeItem('jwt_token');
              alert(errorMessage);
              router.navigate(['/login']);
            } else {
              // No permission
              errorMessage = error.error?.message || 'Nimate dovoljenja za dostop.';
              router.navigate(['/403']);
            }
            break;

          case 404:
            errorMessage = error.error?.message || 'Vsebina ni bila najdena.';
            break;

          case 500:
            errorMessage = error.error?.message || 'Napaka strežnika. Prosimo, poskusite kasneje.';
            break;

          default:
            errorMessage = error.error?.message || `Napaka: ${error.status}`;
        }
      }

      console.error('HTTP Error:', {
        status: error.status,
        message: errorMessage,
        error: error.error,
      });

      return throwError(() => ({
        status: error.status,
        message: errorMessage,
        originalError: error,
      }));
    }),
  );
};
