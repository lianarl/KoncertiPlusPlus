import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TicketService } from '../../../services/ticket-service';
import { DateFormatPipe } from '../../../pipes/date-format-pipe';
import { PriceFormatPipe } from '../../../pipes/price-format-pipe';
import { AdminSidebarComponent } from '../shared/admin-sidebar.component';
import { AdminPaginationComponent } from '../shared/admin-pagination.component';

@Component({
  selector: 'app-admin-tickets',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DateFormatPipe,
    PriceFormatPipe,
    AdminSidebarComponent,
    AdminPaginationComponent,
  ],
  templateUrl: './admin-tickets.html',
})
export class AdminTickets implements OnInit {
  tickets: any[] = [];
  loading = false;
  error = '';
  searchQuery = '';
  statusFilter = '';
  currentPage = 1;
  totalPages = 1;
  limit = 10;
  totalTickets = 0;

  constructor(private readonly ticketService: TicketService) {}

  ngOnInit(): void {
    this.loadTickets();
  }

  loadTickets(): void {
    this.loading = true;
    this.error = '';

    this.ticketService
      .getAllTickets(this.currentPage, this.limit, this.searchQuery, this.statusFilter)
      .subscribe({
        next: (response) => {
          console.log('Tickets loaded:', response);
          this.tickets = response.data;
          this.totalPages = response.pagination.totalPages;
          this.totalTickets = response.pagination.total;
          this.loading = false;
        },
        error: (err) => {
          console.error('Error loading tickets:', err);
          this.error = 'Napaka pri nalaganju vstopnic.';
          this.loading = false;
        },
      });
  }

  searchTickets(): void {
    this.currentPage = 1;
    this.loadTickets();
  }

  clearSearch(): void {
    this.searchQuery = '';
    this.statusFilter = '';
    this.currentPage = 1;
    this.loadTickets();
  }

  refundTicket(ticketId: string): void {
    if (confirm('Ali ste prepričani, da želite povrniti to vstopnico?')) {
      this.ticketService.updateTicketStatus(ticketId, 'refunded').subscribe({
        next: () => {
          console.log('Ticket refunded');
          const ticket = this.tickets.find((t) => t._id === ticketId);
          if (ticket) {
            ticket.status = 'refunded';
            // Update payment status to reflect refund
            if (ticket.paymentDetails) {
              ticket.paymentDetails.paymentStatus = 'refunded';
            }
            // Show success message with amount
            alert(
              `Vstopnica povrnjena! Skupni znesek: €${ticket.totalPrice.toFixed(2)}\n\nAnalytics podatki so bili posodobljeni.`,
            );
          }
        },
        error: (err) => {
          console.error('Error refunding ticket:', err);
          alert('Napaka pri vračilu vstopnice.');
        },
      });
    }
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    this.loadTickets();
  }

  getStatusBadgeClass(status: string): string {
    const classes = {
      active: 'bg-success',
      used: 'bg-secondary',
      cancelled: 'bg-danger',
      refunded: 'bg-warning',
    };
    return classes[status as keyof typeof classes] || 'bg-info';
  }

  getStatusText(status: string): string {
    const texts = {
      active: 'Veljavna',
      used: 'Uporabljena',
      cancelled: 'Preklicana',
      refunded: 'Vrnjena',
    };
    return texts[status as keyof typeof texts] || status;
  }
}
