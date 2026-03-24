import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserService } from '../../../services/user-service';
import { DateFormatPipe } from '../../../pipes/date-format-pipe';
import { ImageUrlPipe } from '../../../pipes/upload-pipe';
import { AdminSidebarComponent } from '../shared/admin-sidebar.component';
import { AdminPaginationComponent } from '../shared/admin-pagination.component';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DateFormatPipe,
    ImageUrlPipe,
    AdminSidebarComponent,
    AdminPaginationComponent,
  ],
  templateUrl: './admin-users.html',
})
export class AdminUsers implements OnInit {
  users: any[] = [];
  loading = false;
  error = '';
  searchQuery = '';
  statusFilter = '';
  currentPage = 1;
  totalPages = 1;
  limit = 10;
  totalUsers = 0;

  constructor(private readonly userService: UserService) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading = true;
    this.error = '';

    this.userService
      .getAllUsers(this.currentPage, this.limit, this.searchQuery, this.statusFilter)
      .subscribe({
        next: (response) => {
          console.log('Users loaded:', response);
          this.users = response.data;
          this.totalPages = response.pagination.totalPages;
          this.totalUsers = response.pagination.total;
          this.loading = false;
        },
        error: (err) => {
          console.error('Error loading users:', err);
          this.error = 'Napaka pri nalaganju uporabnikov.';
          this.loading = false;
        },
      });
  }

  searchUsers(): void {
    this.currentPage = 1; // Reset to first page on new search
    this.loadUsers();
  }

  clearSearch(): void {
    this.searchQuery = '';
    this.statusFilter = '';
    this.currentPage = 1;
    this.loadUsers();
  }

  toggleUserStatus(userId: string, currentStatus: string): void {
    const newStatus = currentStatus === 'active' ? 'blocked' : 'active';
    if (
      confirm(`Ali želite ${newStatus === 'blocked' ? 'blokirati' : 'aktivirati'} tega uporabnika?`)
    ) {
      this.userService.updateUserStatus(userId, newStatus).subscribe({
        next: () => {
          console.log('User status updated');
          // Update local data
          const user = this.users.find((u) => u._id === userId);
          if (user) {
            user.status = newStatus;
          }
        },
        error: (err) => {
          console.error('Error updating user status:', err);
          alert('Napaka pri posodabljanju statusa uporabnika.');
        },
      });
    }
  }

  deleteUser(userId: string): void {
    if (confirm('Ali ste prepričani, da želite izbrisati tega uporabnika?')) {
      this.userService.deleteUser(userId).subscribe({
        next: () => {
          console.log('User deleted');
          this.users = this.users.filter((u) => u._id !== userId);
          this.totalUsers--;

          // If current page is empty after deletion, go to previous page
          if (this.users.length === 0 && this.currentPage > 1) {
            this.currentPage--;
            this.loadUsers();
          }
        },
        error: (err) => {
          console.error('Error deleting user:', err);
          alert('Napaka pri brisanju uporabnika.');
        },
      });
    }
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    this.loadUsers();
  }

  getStatusBadgeClass(status: string): string {
    return status === 'active' ? 'bg-success' : 'bg-secondary';
  }

  getStatusText(status: string): string {
    return status === 'active' ? 'Aktiven' : 'Blokiran';
  }

  getRoleBadgeClass(role: string): string {
    return role === 'admin' ? 'bg-primary' : 'bg-info';
  }

  getRoleText(role: string): string {
    return role === 'admin' ? 'Admin' : 'Uporabnik';
  }
}
