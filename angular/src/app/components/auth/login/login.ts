import { Component } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../services/auth-services';
import { MinimalLayout } from '../../layouts/minimal-layout/minimal-layout';
import { LoadingService } from '../../../services/loading-services';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MinimalLayout],
  templateUrl: './login.html',
})
export class LoginComponent {
  email = '';
  password = '';
  errorMessage = '';
  successMessage = '';
  isSubmitting = false;
  showResendButton = false;

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
    private readonly route: ActivatedRoute,
    private readonly loadingService: LoadingService,
  ) {}

  submitForm(event: Event): void {
    event.preventDefault();

    if (this.isSubmitting) return;

    this.errorMessage = '';
    this.successMessage = '';

    if (!this.email || !this.password) {
      this.errorMessage = 'Vsa polja so obvezna!';
      return;
    }

    const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
    if (!emailRegex.test(this.email)) {
      this.errorMessage = 'Vpišite veljaven e-mail naslov!';
      return;
    }

    if (this.password.length < 6) {
      this.errorMessage = 'Geslo mora vsebovati vsaj 6 znakov!';
      return;
    }

    this.doLogin();
  }

  private doLogin(): void {
    this.isSubmitting = true;
    this.loadingService.show();

    // ✅ kam se vrnemo po loginu (če ni, gre na /)
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/';

    this.auth.login({ email: this.email, password: this.password }).subscribe({
      next: (res) => {
        console.log('Login successful:', res);

        this.auth.saveToken(res.token);
        this.successMessage = 'Prijava uspešna! Preusmeritev...';

        // ✅ Hide loading spinner before navigation
        this.loadingService.hide();

        setTimeout(() => {
          // ✅ ne uporabljaj window.location.href, ker izgubiš SPA routing in state
          this.router.navigateByUrl(returnUrl);
        }, 500);
      },
      error: (err) => {
        console.error('Login error:', err);
        this.isSubmitting = false;

        if (err.error?.requireEmailVerification) {
          this.errorMessage =
            'Vaš račun še ni potrjen. Preverite svoj email (tudi spam mapo) in kliknite na povezavo za potrditev.';
          this.showResendButton = true;
        } else {
          this.errorMessage = err.error?.message || 'Napaka pri prijavi. Preverite email in geslo.';
        }

        this.loadingService.hide();
      },
      complete: () => {
        // če hočeš, lahko tukaj hide-aš loader ob uspehu, ampak ker redirectamo, ni nujno
      },
    });
  }

  resendVerificationEmail(): void {
    this.loadingService.show();

    this.auth.resendVerificationEmail(this.email).subscribe({
      next: (res) => {
        this.successMessage = res.message;
        this.errorMessage = '';
        this.showResendButton = false;
        this.loadingService.hide();
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Napaka pri pošiljanju emaila';
        this.loadingService.hide();
      },
    });
  }
}
