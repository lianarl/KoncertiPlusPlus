// app/components/chat/chat.component.ts
import { Component } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { ContactService } from '../../services/contact-services';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './contact.html',
})
export class ContactComponent {
  name: string = '';
  email: string = '';
  subject: string = '';
  message: string = '';
  loading: boolean = false;
  success: boolean = false;
  error: string = '';

  constructor(
    private readonly contactService: ContactService,
    private readonly location: Location,
  ) {}

  submitForm(): void {
    if (!this.name || !this.email || !this.subject || !this.message) {
      this.error = 'Prosim izpolnite vsa polja.';
      return;
    }
    console.log({
      name: this.name,
      email: this.email,
      subject: this.subject,
      message: this.message,
    });

    this.loading = true;
    this.error = '';
    this.success = false;

    this.contactService
      .sendContactMessage({
        name: this.name,
        email: this.email,
        subject: this.subject,
        message: this.message,
      })
      .subscribe({
        next: () => {
          this.success = true;
          this.loading = false;
          // počisti polja
          this.name = '';
          this.email = '';
          this.subject = '';
          this.message = '';
        },
        error: (err) => {
          this.error = 'Napaka pri pošiljanju sporočila: ' + err.message;
          this.loading = false;
        },
      });
  }

  goBack(): void {
    this.location.back();
  }
}
