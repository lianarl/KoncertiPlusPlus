import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ConcertService, ConcertFilters } from '../../services/concert-service';
import { AuthService } from '../../services/auth-services';
import { SpotifyService } from '../../services/spotify-services';

import { ConcertCardComponent } from '../concerts/concert-card/concert-card';

@Component({
  selector: 'app-homepage',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ConcertCardComponent],
  templateUrl: 'homepage.html',
})
export class Homepage implements OnInit {
  private concertService = inject(ConcertService);
  private authService = inject(AuthService);
  private spotifyService = inject(SpotifyService);
  private router = inject(Router);

  isLoading = false;
  error: string | null = null;

  searchQuery = '';

  concerts: any[] = [];
  featuredConcert: any | null = null;

  // GLOBAL (po ogledih, brez hero + brez aranžmajev)
  popularConcerts: any[] = [];

  // ARANŽMAJI (po datumu)
  packageConcerts: any[] = [];

  // Spotify block state
  spotifyLoading = false;
  spotifyError: string | null = null;
  spotifyConcerts: any[] = [];

  isLoggedIn = false;
  isSpotifyConnected = false;

  ngOnInit(): void {
    this.loadConcerts();

    this.isLoggedIn = this.authService.isLoggedIn();
    if (this.isLoggedIn) {
      this.loadSpotifyRecommendations();
    }

    this.authService.loggedIn$.subscribe((status) => {
      this.isLoggedIn = status;

      if (status) {
        this.loadSpotifyRecommendations();
      } else {
        this.isSpotifyConnected = false;
        this.spotifyConcerts = [];
        this.spotifyError = null;
      }
    });
  }

  loadConcerts(search?: string): void {
    this.isLoading = true;
    this.error = null;

    const filters: ConcertFilters = {
      status: 'active',
      limit: 50, // malo več, da imaš dovolj materiala za 1 + 4 + 8
      sortBy: 'date',
      order: 'asc',
    };

    if (search && search.trim().length > 0) {
      filters.search = search.trim();
    }

    this.concertService.getAllConcerts(filters).subscribe({
      next: (response) => {
        this.concerts = response.concerts || [];
        this.buildSections();
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Napaka pri nalaganju koncertov', err);
        this.error = typeof err === 'string' ? err : 'Prišlo je do napake pri nalaganju koncertov.';
        this.isLoading = false;
      },
    });
  }

  onSearch(): void {
    const term = this.searchQuery.trim();

    if (!term) {
      this.router.navigate(['/concerts']);
      return;
    }

    this.router.navigate(['/concerts'], { queryParams: { search: term } });
  }

  private getViewCount(c: any): number {
    const v = c?.viewCount;
    if (typeof v === 'number') return v;
    const parsed = Number.parseInt(v, 10);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  private getDateMs(c: any): number {
    const ms = c?.date ? new Date(c.date).getTime() : Number.POSITIVE_INFINITY;
    return Number.isFinite(ms) ? ms : Number.POSITIVE_INFINITY;
  }

  private buildSections(): void {
    const list = (this.concerts || []).filter(Boolean);

    if (list.length === 0) {
      this.featuredConcert = null;
      this.popularConcerts = [];
      this.packageConcerts = [];
      return;
    }

    // 1) HERO = max viewCount (tie-breaker: prej po datumu)
    const byViewsDesc = [...list].sort(
      (a, b) =>
        this.getViewCount(b) - this.getViewCount(a) || this.getDateMs(a) - this.getDateMs(b),
    );

    this.featuredConcert = byViewsDesc[0] || null;

    const usedIds = new Set<string>();
    if (this.featuredConcert?._id) usedIds.add(this.featuredConcert._id);

    const remainingAfterHero = list.filter((c) => !usedIds.has(c?._id));

    // 2) ARANŽMAJI = najbližji po datumu (npr. 4), brez hero
    this.packageConcerts = [...remainingAfterHero]
      .sort((a, b) => this.getDateMs(a) - this.getDateMs(b))
      .slice(0, 4);

    for (const c of this.packageConcerts) {
      if (c?._id) usedIds.add(c._id);
    }

    // 3) GLOBALNO = preostali po viewCount (npr. 8), brez hero + brez aranžmajev
    this.popularConcerts = [...remainingAfterHero]
      .filter((c) => !usedIds.has(c?._id))
      .sort(
        (a, b) =>
          this.getViewCount(b) - this.getViewCount(a) || this.getDateMs(a) - this.getDateMs(b),
      )
      .slice(0, 8);
  }

  connectSpotify(): void {
    this.spotifyService.getAuthUrl().subscribe({
      next: (response) => {
        if (response.success && response.authUrl) {
          window.location.href = response.authUrl;
        }
      },
      error: (err) => {
        console.error('Error getting Spotify auth URL:', err);
        alert('Napaka pri povezovanju Spotify računa.');
      },
    });
  }

  private loadSpotifyRecommendations(): void {
    this.spotifyLoading = true;
    this.spotifyError = null;

    this.spotifyService.getRecommendations().subscribe({
      next: (res) => {
        this.isSpotifyConnected = true;
        this.spotifyConcerts = res?.data || [];
        this.spotifyLoading = false;
      },
      error: (err) => {
        this.spotifyLoading = false;

        if (err?.status === 400) {
          this.isSpotifyConnected = false;
          this.spotifyConcerts = [];
          return;
        }

        this.spotifyError = err?.error?.message || 'Napaka pri pridobivanju Spotify priporočil.';
        this.isSpotifyConnected = false;
        this.spotifyConcerts = [];
      },
    });
  }
}
