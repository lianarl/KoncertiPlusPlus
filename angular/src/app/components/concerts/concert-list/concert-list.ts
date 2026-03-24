import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { ConcertService, ConcertFilters } from '../../../services/concert-service';
import { Concert } from '../../../classes/concert';
import { ConcertCardComponent } from '../concert-card/concert-card';

@Component({
  selector: 'app-concert-list',
  // če uporabljaš standalone komponente, priporočam da dodaš tudi:
  // standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, ConcertCardComponent],
  templateUrl: './concert-list.html',
  styles: [
    `
      .input-group:focus-within {
        box-shadow: none;
      }
      .input-group .form-control:focus {
        box-shadow: none;
        border-color: #dee2e6;
      }
      .input-group:focus-within .form-control {
        border-color: #86b7fe;
      }
    `,
  ],
})
export class ConcertListComponent implements OnInit, OnDestroy {
  private concertService = inject(ConcertService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  private qpSub?: Subscription;

  concerts: Concert[] = [];
  loading = false;
  error: string | null = null;

  filters: ConcertFilters = {
    page: 1,
    limit: 12,
    sortBy: 'date',
    order: 'asc',
  };

  totalPages = 0;
  currentPage = 1;

  searchTerm = '';

  ngOnInit() {
    this.qpSub = this.route.queryParamMap.subscribe((params) => {
      const search = (params.get('search') || '').trim();
      const pageParam = params.get('page');

      this.searchTerm = search;

      if (search) this.filters.search = search;
      else delete this.filters.search;

      const page = pageParam ? Number(pageParam) : 1;
      this.filters.page = Number.isFinite(page) && page > 0 ? page : 1;

      this.loadConcerts();
    });
  }

  ngOnDestroy() {
    this.qpSub?.unsubscribe();
  }

  loadConcerts() {
    this.loading = true;
    this.error = null;

    this.concertService.getAllConcerts(this.filters).subscribe({
      next: (response) => {
        this.concerts = response.concerts || [];
        if (response.pagination) {
          this.totalPages = response.pagination.pages;
          this.currentPage = response.pagination.page;
        }
        this.loading = false;
      },
      error: (err) => {
        this.error = err;
        this.loading = false;
        console.error('Error loading concerts:', err);
      },
    });
  }

  onSearch() {
    const term = this.searchTerm.trim();

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { search: term || null, page: 1 },
      queryParamsHandling: 'merge',
    });
  }

  onPageChange(page: number) {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page },
      queryParamsHandling: 'merge',
    });
    window.scrollTo(0, 0);
  }

  clearFilters() {
    this.searchTerm = '';
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { search: null, page: 1 },
      queryParamsHandling: 'merge',
    });
  }

  onFilterChange() {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: 1 },
      queryParamsHandling: 'merge',
    });
  }
}
