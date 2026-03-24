import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../services/auth-services';
import { Artist } from '../../classes/artist';
import { ArtistsService } from '../../services/artist-service';

@Component({
  selector: 'app-artist-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './artist_list.html',
})
export class ArtistList implements OnInit {
  private readonly artistsService = inject(ArtistsService);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);

  artist: Artist | null = null;
  artistsPage: Artist[] = [];
  currentPage!: number;
  prevPage: number | null = null;
  nextPage: number | null = null;
  totalPages!: number;
  limit: number = 9;

  user: { id: string; email: string; role: string } | null = null;
  following: string[] = [];

  searchText: string = '';
  autocompleteResults: string[] = [];
  showAutocomplete: boolean = false;

  alert: boolean = false;

  ngOnInit(): void {
    if (this.authService.isLoggedIn()) {
      this.user = this.authService.getCurrentUser();
      this.getFollowedArtists();
    }

    this.loadArtistsPaginated(1);
  }

  protected loadArtistsPaginated(page: number, search: string = ''): void {
    this.artistsService.getArtistsPaginated(page, this.limit, search).subscribe({
      next: (response) => {
        this.artistsPage = response.data;
        this.currentPage = response.page;
        this.totalPages = response.totalPages;
      },
      error: (err) => {
        console.error('Failed to load artists page:', err);
      },
    });
  }

  protected goToPage(page: number, search: string = ''): void {
    if (!(page < 1) || !(page > this.totalPages)) {
      this.loadArtistsPaginated(page, search);
    }
  }

  protected getFollowedArtists(): void {
    this.artistsService.getFollowedArtists().subscribe({
      next: (response) => {
        this.following = response.data;
      },
      error: (err) => {
        console.error('Failed to load followed artists:', err);
      },
    });
  }

  protected userFollows(artist: Artist): boolean {
    if (!this.following || !artist || !artist._id) {
      return false;
    }

    return this.following.includes(artist._id);
  }

  protected onSearchInput(): void {
    const query = this.searchText.trim();

    if (query.length < 2) {
      this.autocompleteResults = [];
    }

    this.artistsService.getArtistNames(query).subscribe({
      next: (response) => {
        this.autocompleteResults = response.data.map((a) => a.name);
      },
      error: (err) => {
        console.error('Failed to load artists names:', err);
      },
    });
  }

  protected search(): void {
    const query = this.searchText.trim();

    if (!query) {
      this.loadArtistsPaginated(1);
    }

    this.loadArtistsPaginated(1, query);
  }

  protected hideAutocomplete(): void {
    setTimeout(() => {
      this.showAutocomplete = false;
    }, 200);
  }

  protected autocompleteSearch(name: string): void {
    this.loadArtistsPaginated(1, name);
  }

  protected followArtist(id: string): void {
    this.artistsService.followArtist(id).subscribe({
      next: (response) => {
        this.following.push(id);
      },
      error: (err) => {
        console.log('Failed to follow artist:', err);
      },
    });
  }

  protected unfollowArtist(id: string): void {
    this.artistsService.unfollowArtist(id).subscribe({
      next: (response) => {
        this.following = this.following.filter((artist) => artist !== id);
      },
      error: (err) => {
        console.log('Failed to follow artist:', err);
      },
    });
  }

  protected showAlert(): void {
    this.alert = true;

    setTimeout(() => {
      this.alert = false;
    }, 5000);
  }
}
