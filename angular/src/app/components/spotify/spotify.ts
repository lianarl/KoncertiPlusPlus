import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { SpotifyService } from '../../services/spotify-services';

@Component({
  selector: 'app-spotify-callback',
  standalone: true,
  imports: [CommonModule],
  template: `
    <main class="container mt-5 text-center min-vh-100">
      <div class="p-5">
        @if (loading) {
          <div class="spinner-border text-primary mb-3" role="status">
            <span class="visually-hidden">Povezujem Spotify...</span>
          </div>
          <h4>Povezujem vaš Spotify račun...</h4>
        }

        @if (error) {
          <div class="alert alert-danger">
            <i class="bi bi-exclamation-triangle-fill me-2"></i>
            {{ error }}
          </div>
          <button class="btn btn-primary" (click)="goToProfile()">Nazaj na profil</button>
        }

        @if (success) {
          <div class="alert alert-success">
            <i class="bi bi-check-circle-fill me-2"></i>
            Spotify uspešno povezan!
          </div>
          <p>Preusmeritev na profil 3, 2, 1...</p>
        }
      </div>
    </main>
  `,
})
export class SpotifyCallbackComponent implements OnInit {
  loading = true;
  error = '';
  success = false;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly spotifyService: SpotifyService,
  ) {}

  ngOnInit(): void {
    // Pridobi code in state iz URL
    this.route.queryParams.subscribe((params) => {
      const code = params['code'];
      const state = params['state'];
      const error = params['error'];

      if (error) {
        this.loading = false;
        this.error = 'Spotify avtorizacija preklicana.';
        return;
      }

      if (!code) {
        this.loading = false;
        this.error = 'Manjka authorization code.';
        return;
      }

      // Pošlji code na backend
      this.connectSpotify(code, state);
    });
  }

  connectSpotify(code: string, state: string): void {
    this.spotifyService.connectSpotify(code, state).subscribe({
      next: (response) => {
        console.log('Spotify connected:', response);
        this.loading = false;
        this.success = true;

        // Redirect na profil po 2 sekundah
        setTimeout(() => {
          this.router.navigate(['/profile-view']);
        }, 2000);
      },
      error: (err) => {
        console.error('Error connecting Spotify:', err);
        this.loading = false;
        this.error = err.error?.message || 'Napaka pri povezovanju Spotify računa.';
      },
    });
  }

  goToProfile(): void {
    this.router.navigate(['/profile-view']);
  }
}
