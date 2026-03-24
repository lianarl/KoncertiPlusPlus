import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MinimalLayout } from '../../layouts/minimal-layout/minimal-layout';
import { AuthService } from '../../../services/auth-services';
import { LoadingService } from '../../../services/loading-services';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MinimalLayout],
  templateUrl: './forgot-password.html',
})
export class ForgotPasswordComponent {
  email = '';
  errorMessage = '';
  successMessage = '';
  isSubmitting = false;

  constructor(
    private readonly auth: AuthService,
    private readonly loadingService: LoadingService,
  ) {}

  submitForm(event: Event): void {
    event.preventDefault();

    // Prepreči double submit
    if (this.isSubmitting) {
      console.warn('⚠️ Form is already submitting');
      return;
    }

    // Reset sporočil
    this.errorMessage = '';
    this.successMessage = '';

    // Validacija email polja
    if (!this.email) {
      this.errorMessage = 'E-mail naslov je obvezen!';
      return;
    }

    // Validacija email formata
    const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
    if (!emailRegex.test(this.email)) {
      this.errorMessage = 'Vpišite veljaven e-mail naslov!';
      return;
    }

    this.doForgotPassword();
  }

  private doForgotPassword(): void {
    this.isSubmitting = true;
    this.loadingService.show();

    this.auth.forgotPassword(this.email).subscribe({
      next: (res) => {
        console.log('✅ Forgot password success:', res);

        this.successMessage =
          res.message ||
          'Email za ponastavitev gesla je bil poslan. Preverite svojo pošto (tudi spam mapo).';

        this.loadingService.hide();

        // Počisti form
        this.email = '';

        // Redirect na login po 5 sekundah
        setTimeout(() => {
          window.location.href = '/login';
        }, 5000);
      },
      error: (err) => {
        console.error('❌ Forgot password error:', err);

        this.errorMessage =
          err.error?.message ||
          'Napaka pri zahtevi za ponastavitev gesla. Preverite e-mail naslov.';

        this.isSubmitting = false;
        this.loadingService.hide();
      },
    });
  }
}
