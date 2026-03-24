import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Admin Pagination Component
 * Reusable pagination for all admin tables
 */
@Component({
  selector: 'app-admin-pagination',
  standalone: true,
  imports: [CommonModule],
  template: `
    <nav [attr.aria-label]="ariaLabel" class="mt-4 mb-3">
      <ul class="pagination justify-content-center flex-wrap">
        <!-- Prejšnja stran -->
        <li class="page-item" [class.disabled]="currentPage === 1">
          <a class="page-link" (click)="onPageChange(currentPage - 1)" style="cursor: pointer">
            Prejšnja
          </a>
        </li>

        <!-- Prva stran -->
        @if (showFirstPage) {
          <li class="page-item" [class.active]="currentPage === 1">
            <a class="page-link" (click)="onPageChange(1)" style="cursor: pointer"> 1 </a>
          </li>
        }

        <!-- Ellipsis na začetku -->
        @if (showLeftEllipsis) {
          <li class="page-item disabled">
            <span class="page-link">...</span>
          </li>
        }

        <!-- Srednje strani -->
        @for (page of middlePages; track page) {
          <li class="page-item" [class.active]="currentPage === page">
            <a class="page-link" (click)="onPageChange(page)" style="cursor: pointer">
              {{ page }}
            </a>
          </li>
        }

        <!-- Ellipsis na koncu -->
        @if (showRightEllipsis) {
          <li class="page-item disabled">
            <span class="page-link">...</span>
          </li>
        }

        <!-- Zadnja stran -->
        @if (showLastPage) {
          <li class="page-item" [class.active]="currentPage === totalPages">
            <a class="page-link" (click)="onPageChange(totalPages)" style="cursor: pointer">
              {{ totalPages }}
            </a>
          </li>
        }

        <!-- Naslednja stran -->
        <li class="page-item" [class.disabled]="currentPage === totalPages">
          <a class="page-link" (click)="onPageChange(currentPage + 1)" style="cursor: pointer">
            Naslednja
          </a>
        </li>
      </ul>
      <p class="text-center text-muted small">Skupaj: {{ totalItems }} {{ itemLabel }}</p>
    </nav>
  `,
})
export class AdminPaginationComponent {
  @Input() currentPage: number = 1;
  @Input() totalPages: number = 1;
  @Input() totalItems: number = 0;
  @Input() itemLabel: string = 'zapisov'; // "koncertov", "vstopnic", "uporabnikov", etc.
  @Input() ariaLabel: string = 'Strani';

  @Output() pageChange = new EventEmitter<number>();

  // Koliko sosednjih strani prikazujemo okoli trenutne
  private readonly siblingCount = 1;

  get showFirstPage(): boolean {
    return this.totalPages > 0;
  }

  get showLastPage(): boolean {
    return this.totalPages > 1;
  }

  get showLeftEllipsis(): boolean {
    // Prikaži "..." če je trenutna stran več kot siblingCount+2 stran od začetka
    return this.currentPage > this.siblingCount + 2;
  }

  get showRightEllipsis(): boolean {
    // Prikaži "..." če je trenutna stran več kot siblingCount+2 stran od konca
    return this.currentPage < this.totalPages - this.siblingCount - 1;
  }

  get middlePages(): number[] {
    if (this.totalPages <= 1) return [];

    const pages: number[] = [];
    let start: number;
    let end: number;

    // Če je malo strani (<=7), prikaži vse
    if (this.totalPages <= 7) {
      start = 2;
      end = this.totalPages - 1;
    } else {
      // Izračunaj razpon okoli trenutne strani
      start = Math.max(2, this.currentPage - this.siblingCount);
      end = Math.min(this.totalPages - 1, this.currentPage + this.siblingCount);

      // Če smo blizu začetka
      if (this.currentPage <= this.siblingCount + 2) {
        start = 2;
        end = Math.min(5, this.totalPages - 1);
      }

      // Če smo blizu konca
      if (this.currentPage >= this.totalPages - this.siblingCount - 1) {
        start = Math.max(2, this.totalPages - 4);
        end = this.totalPages - 1;
      }
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    return pages;
  }

  onPageChange(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.pageChange.emit(page);
  }
}
