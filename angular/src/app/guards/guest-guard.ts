import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth-services';

export const GuestGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Če je uporabnik PRIJAVLJEN → redirectaj stran od login/register
  if (authService.isLoggedIn()) {
    console.log('⚠️ Uporabnik je že prijavljen → redirect na homepage');
    router.navigate(['/']); // Ali '/profile-view'
    return false; // ← Blokira dostop do route
  }

  // Če NI prijavljen → dovoli dostop
  return true;
};
