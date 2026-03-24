import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ContactService } from '../../../services/contact-services';
import { DateFormatPipe } from '../../../pipes/date-format-pipe';
import { TruncatePipe } from '../../../pipes/truncate-pipe';
import { AdminSidebarComponent } from '../shared/admin-sidebar.component';
import { AdminPaginationComponent } from '../shared/admin-pagination.component';

@Component({
  selector: 'app-admin-contacts',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DateFormatPipe,
    TruncatePipe,
    AdminSidebarComponent,
    AdminPaginationComponent,
  ],
  templateUrl: './admin-contact.html',
})
export class AdminContacts implements OnInit {
  contacts: any[] = [];
  loading = false;
  error = '';
  searchQuery = '';
  statusFilter = '';
  currentPage = 1;
  totalPages = 1;
  limit = 10;
  totalContacts = 0;
  selectedContact: any = null;

  constructor(private readonly contactService: ContactService) {}

  ngOnInit(): void {
    this.loadContacts();
  }

  loadContacts(): void {
    this.loading = true;
    this.error = '';

    this.contactService
      .getAllContacts(this.currentPage, this.limit, this.searchQuery, this.statusFilter)
      .subscribe({
        next: (response) => {
          console.log('Contacts loaded:', response);
          this.contacts = response.data;
          this.totalPages = response.pagination.totalPages;
          this.totalContacts = response.pagination.total;
          this.loading = false;
        },
        error: (err) => {
          console.error('Error loading contacts:', err);
          this.error = 'Napaka pri nalaganju kontaktnih obrazcev.';
          this.loading = false;
        },
      });
  }

  searchContacts(): void {
    this.currentPage = 1;
    this.loadContacts();
  }

  clearSearch(): void {
    this.searchQuery = '';
    this.statusFilter = '';
    this.currentPage = 1;
    this.loadContacts();
  }

  updateStatus(contactId: string, status: string): void {
    this.contactService.updateContactStatus(contactId, status).subscribe({
      next: () => {
        console.log('Contact status updated');
        const contact = this.contacts.find((c) => c._id === contactId);
        if (contact) {
          contact.status = status;
        }
      },
      error: (err) => {
        console.error('Error updating contact status:', err);
        alert('Napaka pri posodabljanju statusa.');
      },
    });
  }

  viewMessage(contact: any): void {
    this.selectedContact = contact;
  }

  closeModal(): void {
    this.selectedContact = null;
  }

  deleteContact(contactId: string): void {
    if (confirm('Ali ste prepričani, da želite izbrisati ta kontaktni obrazec?')) {
      this.contactService.deleteContact(contactId).subscribe({
        next: () => {
          console.log('Contact deleted');
          this.contacts = this.contacts.filter((c) => c._id !== contactId);
          this.totalContacts--;

          if (this.contacts.length === 0 && this.currentPage > 1) {
            this.currentPage--;
            this.loadContacts();
          }
        },
        error: (err) => {
          console.error('Error deleting contact:', err);
          alert('Napaka pri brisanju kontaktnega obrazca.');
        },
      });
    }
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
    this.loadContacts();
  }

  getStatusBadgeClass(status: string): string {
    const classes = {
      new: 'bg-primary',
      'in-progress': 'bg-warning',
      resolved: 'bg-success',
    };
    return classes[status as keyof typeof classes] || 'bg-secondary';
  }

  getStatusText(status: string): string {
    const texts = {
      new: 'Novo',
      'in-progress': 'V obdelavi',
      resolved: 'Rešeno',
    };
    return texts[status as keyof typeof texts] || status;
  }
}
