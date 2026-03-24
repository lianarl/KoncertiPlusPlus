import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OrderService } from '../../../services/order-service';
import { DateFormatPipe } from '../../../pipes/date-format-pipe';
import { PriceFormatPipe } from '../../../pipes/price-format-pipe';
import { AdminSidebarComponent } from '../shared/admin-sidebar.component';
import { AdminPaginationComponent } from '../shared/admin-pagination.component';

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DateFormatPipe,
    PriceFormatPipe,
    AdminSidebarComponent,
    AdminPaginationComponent,
  ],
  templateUrl: './admin-orders.html',
})
export class AdminOrders implements OnInit {
  orders: any[] = [];
  loading = false;
  error = '';
  searchQuery = '';
  statusFilter = '';
  currentPage = 1;
  totalPages = 1;
  limit = 10;
  totalOrders = 0;

  // Modal state
  showModal = false;
  selectedOrder: any = null;

  constructor(private readonly orderService: OrderService) {}

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    this.loading = true;
    this.error = '';

    this.orderService
      .getAllOrders(this.currentPage, this.limit, this.searchQuery, this.statusFilter)
      .subscribe({
        next: (response) => {
          console.log('Orders loaded:', response);
          this.orders = response.data;
          this.totalPages = response.pagination.totalPages;
          this.totalOrders = response.pagination.total;
          this.loading = false;
        },
        error: (err) => {
          console.error('Error loading orders:', err);
          this.error = 'Napaka pri nalaganju orderjev.';
          this.loading = false;
        },
      });
  }

  searchOrders(): void {
    this.currentPage = 1;
    this.loadOrders();
  }

  clearSearch(): void {
    this.searchQuery = '';
    this.statusFilter = '';
    this.currentPage = 1;
    this.loadOrders();
  }

  updateOrderStatus(orderId: string, newStatus: string): void {
    if (confirm(`Ali ste prepričani, da želite spremeniti status v "${newStatus}"?`)) {
      this.orderService.updateOrderStatus(orderId, newStatus).subscribe({
        next: () => {
          console.log('Order status updated');
          const order = this.orders.find((o) => o._id === orderId);
          if (order) {
            order.status = newStatus;
            if (newStatus === 'paid' && !order.paidAt) {
              order.paidAt = new Date();
            }
          }
          alert(`Status orderja posodobljen na: ${newStatus}`);
        },
        error: (err) => {
          console.error('Error updating order status:', err);
          alert('Napaka pri posodabljanju statusa.');
        },
      });
    }
  }

  deleteOrder(orderId: string): void {
    if (confirm('Ali ste prepričani, da želite izbrisati ta order? To dejanje je nepovratno!')) {
      this.orderService.deleteOrder(orderId).subscribe({
        next: () => {
          console.log('Order deleted');
          this.orders = this.orders.filter((o) => o._id !== orderId);
          this.totalOrders--;
          alert('Order uspešno izbrisan.');
        },
        error: (err) => {
          console.error('Error deleting order:', err);
          alert('Napaka pri brisanju orderja.');
        },
      });
    }
  }

  viewOrderDetails(order: any): void {
    this.selectedOrder = order;
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.selectedOrder = null;
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    this.loadOrders();
  }

  getStatusBadgeClass(status: string): string {
    const classes = {
      pending: 'bg-warning',
      paid: 'bg-success',
      cancelled: 'bg-danger',
      expired: 'bg-secondary',
      failed: 'bg-dark',
    };
    return classes[status as keyof typeof classes] || 'bg-info';
  }

  getStatusText(status: string): string {
    const texts = {
      pending: 'Pending',
      paid: 'Plačano',
      cancelled: 'Preklicano',
      expired: 'Poteklo',
      failed: 'Neuspešno',
    };
    return texts[status as keyof typeof texts] || status;
  }

  getTotalPrice(order: any): number {
    const ticketTotal = (order.unitAmount / 100) * order.quantity;
    const transportTotal = order.transportUnitAmount
      ? (order.transportUnitAmount / 100) * order.quantity
      : 0;
    return ticketTotal + transportTotal;
  }
}
