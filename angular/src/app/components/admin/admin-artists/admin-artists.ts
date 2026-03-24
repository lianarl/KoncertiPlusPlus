import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ArtistsService } from '../../../services/artist-service';
import { NumberFormatPipe } from '../../../pipes/number-format-pipe';
import { AdminSidebarComponent } from '../shared/admin-sidebar.component';
import { AdminPaginationComponent } from '../shared/admin-pagination.component';

@Component({
  selector: 'app-admin-artists',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    NumberFormatPipe,
    AdminSidebarComponent,
    AdminPaginationComponent,
  ],
  templateUrl: './admin-artists.html',
})
export class AdminArtists implements OnInit {
  artists: any[] = [];
  loading = false;
  error = '';
  searchQuery = '';
  currentPage = 1;
  totalPages = 1;
  limit = 10;
  totalArtists = 0;

  constructor(private readonly artistService: ArtistsService) {}

  ngOnInit(): void {
    this.loadArtists();
  }

  loadArtists(): void {
    this.loading = true;
    this.error = '';

    this.artistService.getAllArtists(this.currentPage, this.limit, this.searchQuery).subscribe({
      next: (response) => {
        console.log('Artists loaded:', response);
        this.artists = response.data;
        this.totalPages = response.pagination.totalPages;
        this.totalArtists = response.pagination.total;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading artists:', err);
        this.error = 'Napaka pri nalaganju izvajalcev.';
        this.loading = false;
      },
    });
  }

  searchArtists(): void {
    this.currentPage = 1;
    this.loadArtists();
  }

  clearSearch(): void {
    this.searchQuery = '';
    this.currentPage = 1;
    this.loadArtists();
  }

  deleteArtist(artistId: string): void {
    if (confirm('Ali ste prepričani, da želite izbrisati tega izvajalca?')) {
      this.artistService.deleteArtist(artistId).subscribe({
        next: () => {
          console.log('Artist deleted - reloading list');
          // Ponovno naloži artiste da dobi posodobljen totalArtists iz baze
          this.loadArtists();
        },
        error: (err) => {
          console.error('Error deleting artist:', err);
          alert('Napaka pri brisanju izvajalca.');
        },
      });
    }
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    this.loadArtists();
  }

  formatGenre(genre: string[] | string): string {
    if (Array.isArray(genre)) {
      return genre.join(', ');
    }
    return genre || 'N/A';
  }
}
