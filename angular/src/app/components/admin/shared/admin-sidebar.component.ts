import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

/**
 * Admin Sidebar Component
 * Reusable sidebar navigation for all admin pages
 */
@Component({
  selector: 'app-admin-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  // Use :host to apply Bootstrap classes directly to the component element
  host: {
    class: 'col-md-3 col-lg-2 bg-white border-end p-3',
  },
  template: `
    <h5 class="fw-semibold mb-3">Admin Navigacija</h5>
    <ul class="nav flex-column">
      <li class="nav-item mb-2">
        <a
          routerLink="/admin"
          class="nav-link text-dark"
          routerLinkActive="active"
          [routerLinkActiveOptions]="{ exact: true }"
        >
          📊 Dashboard
        </a>
      </li>
      <li class="nav-item mb-2">
        <a routerLink="/admin/concerts" class="nav-link text-dark" routerLinkActive="active">
          🎤 Koncerti
        </a>
      </li>
      <li class="nav-item mb-2">
        <a routerLink="/admin/artists" class="nav-link text-dark" routerLinkActive="active">
          🏟️ Izvajalci
        </a>
      </li>
      <li class="nav-item mb-2">
        <a routerLink="/admin/tickets" class="nav-link text-dark" routerLinkActive="active">
          🎟️ Prodane vstopnice
        </a>
      </li>
      <li class="nav-item mb-2">
        <a routerLink="/admin/orders" class="nav-link text-dark" routerLinkActive="active">
          🛒 Nakupi
        </a>
      </li>
      <li class="nav-item mb-2">
        <a routerLink="/admin/users" class="nav-link text-dark" routerLinkActive="active">
          👥 Uporabniki
        </a>
      </li>
      <li class="nav-item">
        <a routerLink="/admin/contacts" class="nav-link text-dark" routerLinkActive="active">
          ✉️ Kontaktni obrazci
        </a>
      </li>
    </ul>
  `,
})
export class AdminSidebarComponent {}
