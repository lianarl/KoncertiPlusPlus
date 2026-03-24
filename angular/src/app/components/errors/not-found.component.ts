import { Component } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="d-flex flex-column min-vh-100 bg-light">
      <main class="flex-grow-1 d-flex align-items-center justify-content-center text-center">
        <div class="container py-5">
          <h1 class="display-4 fw-bold text-danger mb-3">404</h1>
          <h2 class="fw-semibold text-dark mb-3">Stran ne obstaja</h2>
          <p class="text-muted mb-4">Žal iskane strani nismo našli.</p>

          <div class="d-flex justify-content-center gap-3">
            <a routerLink="/" class="btn btn-primary px-4">Nazaj na domačo stran</a>
            <button (click)="goBack()" class="btn btn-outline-secondary px-4">Nazaj</button>
          </div>
        </div>
      </main>
    </div>
  `,
})
export class NotFoundComponent {
  constructor(private readonly location: Location) {}

  goBack(): void {
    this.location.back();
  }
}
