import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-forbidden',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="d-flex flex-column min-vh-100 bg-light">
      <main class="flex-grow-1 d-flex align-items-center justify-content-center text-center">
        <div class="container py-5">
          <h1 class="display-4 fw-bold text-warning mb-3">403</h1>
          <h2 class="fw-semibold text-dark mb-3">Dostop zavrnjen</h2>
          <p class="text-muted mb-4">Nimate dovoljenja za dostop do te strani.</p>
          <p class="text-muted mb-4">
            Če ste se ravno registrirali, potrdite svoj račun prek povezave, ki ste jo prejeli v
            e-pošti.
          </p>
          <p class="text-muted mb-4">Če menite, da gre za napako, nas kontaktirajte.</p>

          <div class="d-flex justify-content-center gap-3">
            <a routerLink="/" class="btn btn-primary px-4">Nazaj na domačo stran</a>
            <a routerLink="/login" class="btn btn-outline-secondary px-4">Prijava</a>
          </div>
        </div>
      </main>
    </div>
  `,
})
export class ForbiddenComponent {}
