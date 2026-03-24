import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ConcertService } from '../../../services/concert-service';
import { DateFormatPipe } from '../../../pipes/date-format-pipe';
import { PriceFormatPipe } from '../../../pipes/price-format-pipe';
import { NumberFormatPipe } from '../../../pipes/number-format-pipe';
import { PercentagePipe } from '../../../pipes/percentage-pipe';
import { AdminSidebarComponent } from '../shared/admin-sidebar.component';
import { AdminPaginationComponent } from '../shared/admin-pagination.component';

@Component({
  selector: 'app-admin-concerts',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    DateFormatPipe,
    PriceFormatPipe,
    NumberFormatPipe,
    PercentagePipe,
    AdminSidebarComponent,
    AdminPaginationComponent,
  ],
  templateUrl: './admin-concerts.html',
})
export class AdminConcerts implements OnInit {
  concerts: any[] = [];
  loading = false;
  error = '';
  searchQuery = '';
  statusFilter = '';
  currentPage = 1;
  totalPages = 1;
  limit = 10;
  totalConcerts = 0;

  constructor(private readonly concertService: ConcertService) {}

  ngOnInit(): void {
    this.loadConcerts();
  }

  loadConcerts(): void {
    this.loading = true;
    this.error = '';

    const filters: any = {
      page: this.currentPage,
      limit: this.limit,
    };

    if (this.searchQuery) {
      filters.search = this.searchQuery;
    }
    if (this.statusFilter) {
      filters.status = this.statusFilter;
    }

    this.concertService.getAllConcerts(filters).subscribe({
      next: (response) => {
        console.log('Concerts loaded:', response);
        this.concerts = response.concerts || [];
        if (response.pagination) {
          this.totalPages = response.pagination.pages;
          this.totalConcerts = response.pagination.total;
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading concerts:', err);
        this.error = 'Napaka pri nalaganju koncertov.';
        this.loading = false;
      },
    });
  }

  searchConcerts(): void {
    this.currentPage = 1;
    this.loadConcerts();
  }

  clearSearch(): void {
    this.searchQuery = '';
    this.statusFilter = '';
    this.currentPage = 1;
    this.loadConcerts();
  }

  deleteConcert(concertId: string): void {
    if (confirm('Ali ste prepričani, da želite izbrisati ta koncert?')) {
      this.concertService.deleteConcert(concertId).subscribe({
        next: () => {
          console.log('Concert deleted - reloading list');
          // Ponovno naloži koncerte da dobi posodobljen totalConcerts iz baze
          this.loadConcerts();
        },
        error: (err) => {
          console.error('Error deleting concert:', err);
          alert('Napaka pri brisanju koncerta.');
        },
      });
    }
  }

  // Keep the old pagination logic
  deleteConcertOld(concertId: string): void {
    if (confirm('Ali ste prepričani, da želite izbrisati ta koncert?')) {
      this.concertService.deleteConcert(concertId).subscribe({
        next: () => {
          console.log('Concert deleted');
          this.concerts = this.concerts.filter((c) => c._id !== concertId);
          this.totalConcerts--;

          if (this.concerts.length === 0 && this.currentPage > 1) {
            this.currentPage--;
            this.loadConcerts();
          }
        },
        error: (err) => {
          console.error('Error deleting concert:', err);
          alert('Napaka pri brisanju koncerta.');
        },
      });
    }
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    this.loadConcerts();
  }

  getMinPrice(concert: any): number {
    return Math.min(...concert.ticketTypes.map((t: any) => t.price));
  }

  getMaxPrice(concert: any): number {
    return Math.max(...concert.ticketTypes.map((t: any) => t.price));
  }

  getStatusBadgeClass(status: string): string {
    const classes = {
      active: 'bg-success',
      cancelled: 'bg-danger',
      'sold-out': 'bg-warning',
      past: 'bg-secondary',
    };
    return classes[status as keyof typeof classes] || 'bg-info';
  }
}
