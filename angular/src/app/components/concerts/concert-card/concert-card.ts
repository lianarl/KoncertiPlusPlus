import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Concert } from '../../../classes/concert';

@Component({
  selector: 'app-concert-card',
  imports: [CommonModule, RouterModule],
  templateUrl: './concert-card.html',
  styleUrl: './concert-card.css',
})
export class ConcertCardComponent {
  @Input() concert!: Concert;

  get concertDate(): Date {
    return new Date(this.concert.date);
  }

  get imageUrl(): string {
    if (this.concert.image && this.concert.image.length > 0) {
      return this.concert.image[0];
    }
    return '/img/concerts/default.jpg';
  }

  get minPrice(): number {
    if (!this.concert.ticketTypes || this.concert.ticketTypes.length === 0) {
      return 0;
    }
    return Math.min(...this.concert.ticketTypes.map((t) => t.price));
  }

  get statusBadgeClass(): string {
    switch (this.concert.status) {
      case 'active':
        return 'bg-success';
      case 'sold-out':
        return 'bg-danger';
      case 'cancelled':
        return 'bg-secondary';
      case 'past':
        return 'bg-warning';
      default:
        return 'bg-primary';
    }
  }

  get statusText(): string {
    switch (this.concert.status) {
      case 'active':
        return 'Aktiven';
      case 'sold-out':
        return 'Razprodan';
      case 'cancelled':
        return 'Preklican';
      case 'past':
        return 'Pretekli';
      default:
        return this.concert.status;
    }
  }
}
