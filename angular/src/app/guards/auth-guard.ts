// app/guards/auth.guard.ts
import { inject } from '@angular/core';
import { AuthService } from '../services/auth-services';
import { CanActivateFn, Router } from '@angular/router';

export const AuthGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // 1. Preveri, ali je uporabnik prijavljen
  if (authService.isLoggedIn()) {
    console.log('Auth Guard: Uporabnik je prijavljen, dostop dovoljen');
    return true; // ← Dovoli dostop
  }

  // 2. Če NI prijavljen, preusmeri na login
  console.warn('Auth Guard: Uporabnik NI prijavljen, preusmeritev na /login');
  router.navigate(['/login'], {
    queryParams: { returnUrl: state.url }, // ← Shrani kam je hotel iti
  });
  return false; // ← Zavrni dostop
};
