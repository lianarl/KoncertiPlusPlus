// app/guards/admin.guard.ts
import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth-services';

export const AdminGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // 1. Preveri, ali je uporabnik admin
  if (authService.isAdmin()) {
    console.log('Admin Guard: Uporabnik je admin, dostop dovoljen');
    return true; // ← Dovoli dostop
  }

  // 2. Če NI admin, preusmeri na 403 forbidden
  console.warn('Admin Guard: Uporabnik NI admin, preusmeritev na /403');
  router.navigate(['/403']);
  return false; // ← Zavrni dostop
};
