import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { MinimalLayout } from '../../layouts/minimal-layout/minimal-layout';
import { AuthService } from '../../../services/auth-services';
import { LoadingService } from '../../../services/loading-services';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MinimalLayout],
  templateUrl: './reset-password.html',
})
export class ResetPasswordComponent implements OnInit {
  token = '';
  newPassword = '';
  confirmPassword = '';
  errorMessage = '';
  successMessage = '';
  isSubmitting = false;
  invalidToken = false;

  constructor(
    private readonly auth: AuthService,
    private readonly loadingService: LoadingService,
    private readonly route: ActivatedRoute,
  ) {}

  ngOnInit(): void {
    // Preberi token iz URL query parametrov
    this.route.queryParams.subscribe((params) => {
      this.token = params['token'];

      if (!this.token) {
        this.invalidToken = true;
        this.errorMessage = 'Neveljaven ali manjkajoč reset token. Preverite povezavo v emailu.';
      }
    });
  }

  submitForm(event: Event): void {
    event.preventDefault();

    // Prepreči double submit
    if (this.isSubmitting) {
      console.warn('Form is already submitting');
      return;
    }

    // Reset sporočil
    this.errorMessage = '';
    this.successMessage = '';

    // Validacija token
    if (!this.token) {
      this.errorMessage = 'Neveljaven reset token!';
      return;
    }

    // Validacija obveznih polj
    if (!this.newPassword || !this.confirmPassword) {
      this.errorMessage = 'Vsa polja morajo biti izpolnjena!';
      return;
    }

    // Validacija gesla (min. 6 znakov)
    if (this.newPassword.length < 6) {
      this.errorMessage = 'Geslo mora vsebovati vsaj 6 znakov!';
      return;
    }

    // Validacija ujemanja gesel
    if (this.newPassword !== this.confirmPassword) {
      this.errorMessage = 'Gesli se ne ujemata!';
      return;
    }

    this.doResetPassword();
  }

  private doResetPassword(): void {
    this.isSubmitting = true;
    this.loadingService.show();

    this.auth.resetPassword(this.token, this.newPassword).subscribe({
      next: (res) => {
        console.log('Reset password success:', res);

        this.successMessage =
          res.message || 'Geslo uspešno ponastavljeno! Preusmeritev na prijavo...';

        this.loadingService.hide();

        // Redirect na login po 3 sekundah
        setTimeout(() => {
          this.loadingService.show();
          window.location.href = '/login';
        }, 3000);
      },
      error: (err) => {
        console.error('Reset password error:', err);

        this.errorMessage =
          err.error?.message || 'Napaka pri ponastavitvi gesla. Token je morda potekel.';

        this.isSubmitting = false;
        this.loadingService.hide();
      },
    });
  }
}
