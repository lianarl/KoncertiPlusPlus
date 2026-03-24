import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MinimalLayout } from '../layouts/minimal-layout/minimal-layout';
import { AuthService } from '../../services/auth-services';
import { LoadingService } from '../../services/loading-services';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [CommonModule, RouterLink, MinimalLayout],
  templateUrl: './verify-email.html',
})
export class VerifyEmailComponent implements OnInit {
  errorMessage = '';
  successMessage = '';
  isVerifying = true;

  constructor(
    private readonly auth: AuthService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly loadingService: LoadingService,
  ) {}

  ngOnInit(): void {
    this.loadingService.show();

    // Preberi token iz URL query parametrov
    this.route.queryParams.subscribe((params) => {
      const token = params['token'];

      if (!token) {
        this.errorMessage = 'Neveljaven ali manjkajoč verification token.';
        this.isVerifying = false;
        this.loadingService.hide();
        return;
      }

      // Kliči backend za verifikacijo
      this.verifyEmail(token);
    });
  }

  private verifyEmail(token: string): void {
    console.log('Verifying email with token:', token);
    console.log('Calling API endpoint:', `${this.auth['apiUrl']}/verify-email?token=${token}`);

    this.auth.verifyEmail(token).subscribe({
      next: (res) => {
        console.log('Email verification success:', res);

        this.successMessage = res.message || 'Email uspešno potrjen! Preusmeritev na prijavo...';

        this.isVerifying = false;
        this.loadingService.hide();

        // Redirect na login po 3 sekundah
        setTimeout(() => {
          this.loadingService.show();
          window.location.href = '/login';
        }, 3000);
      },
      error: (err) => {
        console.error('Email verification error:', err);
        console.error('Error status:', err.status);
        console.error('Error message:', err.error?.message);

        this.errorMessage =
          err.error?.message || 'Napaka pri potrjevanju emaila. Token je morda potekel.';

        this.isVerifying = false;
        this.loadingService.hide();
      },
    });
  }
}
