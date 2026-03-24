import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth-services';

/**
 * Auth Interceptor
 * Avtomatsko doda JWT token v Authorization header za vse HTTP requeste
 * Deluje za ng serve in ng build
 */
export const AuthInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.getToken();

  // Če token obstaja in ni potekel, dodaj Authorization header
  if (token && !isTokenExpired(token)) {
    const clonedReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    });
    return next(clonedReq);
  }

  // Če ni tokena, pošlji request brez Authorization headerja
  return next(req);
};

/**
 * Preveri, ali je JWT token potekel
 */
function isTokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const expiry = payload.exp * 1000; // Pretvori v millisekunde
    return Date.now() > expiry;
  } catch (error) {
    return true; // Če ne moreš razčleniti, predvidiš da je potekel
  }
}
