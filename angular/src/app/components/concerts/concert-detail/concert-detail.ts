import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ConcertService } from '../../../services/concert-service';
import { Concert } from '../../../classes/concert';
import { AuthService } from '../../../services/auth-services';

@Component({
  selector: 'app-concert-detail',
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './concert-detail.html',
  styleUrl: './concert-detail.css',
})
export class ConcertDetailComponent implements OnInit {
  private concertService = inject(ConcertService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private sanitizer = inject(DomSanitizer);
  private auth = inject(AuthService);

  concert: Concert | null = null;
  loading = false;
  error: string | null = null;
  selectedTickets: { [key: string]: number } = {};
  selectedTransport: string | null = null;

  ngOnInit() {
    this.route.params.subscribe((params) => {
      const id = params['id'];
      if (id) this.loadConcert(id);
    });
  }

  loadConcert(id: string) {
    this.loading = true;
    this.error = null;

    this.concertService.getConcertById(id).subscribe({
      next: (response) => {
        this.concert = response.concert || null;
        this.loading = false;
      },
      error: (err) => {
        this.error = err;
        this.loading = false;
        console.error('Error loading concert:', err);
      },
    });
  }

  get concertDate(): Date | null {
    return this.concert ? new Date(this.concert.date) : null;
  }

  get mainImage(): string {
    if (this.concert?.image && this.concert.image.length > 0) return this.concert.image[0];
    return '/img/concerts/default.jpg';
  }

  getMapUrl(): SafeResourceUrl {
    if (!this.concert?.venue?.coordinates) {
      return this.sanitizer.bypassSecurityTrustResourceUrl('');
    }
    const { lat, lng } = this.concert.venue.coordinates;
    const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.01},${lat - 0.01},${lng + 0.01},${lat + 0.01}&layer=mapnik&marker=${lat},${lng}`;
    return this.sanitizer.bypassSecurityTrustResourceUrl(mapUrl);
  }

  get statusBadgeClass(): string {
    switch (this.concert?.status) {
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
    switch (this.concert?.status) {
      case 'active':
        return 'Aktiven';
      case 'sold-out':
        return 'Razprodan';
      case 'cancelled':
        return 'Preklican';
      case 'past':
        return 'Pretekli';
      default:
        return this.concert?.status || '';
    }
  }

  getTicketQuantity(ticketType: string): number {
    return this.selectedTickets[ticketType] || 0;
  }

  updateTicketQuantity(ticketType: string, quantity: number) {
    if (!this.concert) return;

    const ticket = this.concert.ticketTypes?.find((t) => t.type === ticketType);
    if (!ticket) return;

    const clampedQuantity = Math.max(0, Math.min(quantity, ticket.available));

    if (clampedQuantity > 0) {
      this.selectedTickets[ticketType] = clampedQuantity;
    } else {
      delete this.selectedTickets[ticketType];
    }
  }

  get totalSelectedTickets(): number {
    return Object.values(this.selectedTickets).reduce((sum, qty) => sum + qty, 0);
  }

  getTransportPrice(): number {
    if (!this.selectedTransport || !this.concert?.transportOptions) return 0;
    const transport = this.concert.transportOptions.find(
      (t) => t.lineName === this.selectedTransport,
    );
    return transport ? transport.price : 0;
  }

  getTotalPrice(): number {
    if (!this.concert) return 0;
    let total = 0;

    for (const [ticketType, quantity] of Object.entries(this.selectedTickets)) {
      const ticket = this.concert.ticketTypes?.find((t) => t.type === ticketType);
      if (ticket) total += ticket.price * quantity;
    }

    const transportPrice = this.getTransportPrice();
    if (transportPrice > 0) {
      const multiplier = this.totalSelectedTickets > 0 ? this.totalSelectedTickets : 1;
      total += transportPrice * multiplier;
    }

    return total;
  }

  selectTransport(transportId: string | null) {
    this.selectedTransport = transportId;
  }

  // ✅ Backend podpira 1 ticketTypeId na order -> zato mora bit izbran natanko 1 tip
  get canProceedToCheckout(): boolean {
    if (!this.concert || this.concert.status !== 'active') return false;

    const picked = Object.entries(this.selectedTickets).filter(([_, qty]) => qty > 0);
    if (picked.length !== 1) return false;

    const [ticketTypeKey, qty] = picked[0];

    const ticket = this.concert.ticketTypes?.find((t) => t.type === ticketTypeKey);
    if (!ticket || ticket.available < qty) return false;

    if (this.selectedTransport) {
      const transport = this.concert.transportOptions?.find(
        (t) => t.lineName === this.selectedTransport,
      );
      if (!transport || transport.available < qty) return false;
    }

    return true;
  }

  proceedToCheckout() {
    if (!this.concert) return;

    const picked = Object.entries(this.selectedTickets).filter(([_, qty]) => qty > 0);
    if (picked.length === 0) return;

    if (picked.length > 1) {
      alert('Zaenkrat lahko kupiš samo en tip vstopnice naenkrat. Izberi samo enega.');
      return;
    }

    const [ticketTypeKey, qty] = picked[0];

    const ticket = this.concert.ticketTypes?.find((t) => t.type === ticketTypeKey);
    const ticketTypeId = ticket ? (ticket as any)._id : null;

    if (!ticketTypeId) {
      alert('Napaka: izbran tip vstopnice nima ID-ja.');
      return;
    }

    // optional transport -> pošljemo transportOptionId (ne lineName)
    let transportOptionId: string | null = null;
    if (this.selectedTransport && this.concert.transportOptions?.length) {
      const tr = this.concert.transportOptions.find((t) => t.lineName === this.selectedTransport);
      transportOptionId = tr ? ((tr as any)._id ?? null) : null;
    }

    const queryParams: any = {
      concertId: this.concert._id,
      ticketTypeId,
      quantity: qty,
      ...(transportOptionId ? { transportOptionId } : {}),
    };

    // ✅ če ni prijavljen -> login + returnUrl nazaj na checkout z enakimi parametri
    if (!this.auth.isLoggedIn()) {
      const returnUrl = `/checkout?${new URLSearchParams(queryParams).toString()}`;
      this.router.navigate(['/login'], { queryParams: { returnUrl } });
      return;
    }

    this.router.navigate(['/checkout'], { queryParams });
  }
}
