import { Component } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../services/auth-services';
import { MinimalLayout } from '../../layouts/minimal-layout/minimal-layout';
import { LoadingService } from '../../../services/loading-services';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MinimalLayout],
  templateUrl: './register.html',
})
export class RegisterComponent {
  // Form fields (glede na authController.js)
  email = '';
  username = '';
  password = '';
  confirmPassword = '';
  firstName = '';
  lastName = '';
  walletAddress = '';

  // Notifications (optional checkboxes)
  notifications = {
    concerts: false,
    artists: false,
    promotions: false,
  };

  // Error/Success messages
  errorMessage = '';
  successMessage = '';
  isSubmitting = false;

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
    private readonly loadingService: LoadingService,
  ) {}

  submitForm(event: Event): void {
    event.preventDefault();

    if (this.isSubmitting) {
      console.warn('Form is already being submitted. Please wait.');
      return;
    }
    // Reset sporočil
    this.errorMessage = '';
    this.successMessage = '';
    this.isSubmitting = false;

    // 1. Validacija obveznih polj
    if (!this.email || !this.username || !this.password || !this.firstName || !this.lastName) {
      this.errorMessage = 'Vsa obvezna polja morajo biti izpolnjena!';
      return;
    }

    // 2. Validacija email formata
    const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
    if (!emailRegex.test(this.email)) {
      this.errorMessage = 'Vpišite veljaven e-mail naslov!';
      return;
    }

    // 3. Validacija username (min. 3 znake, brez posebnih znakov)
    if (this.username.length < 3) {
      this.errorMessage = 'Uporabniško ime mora vsebovati vsaj 3 znake!';
      return;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(this.username)) {
      this.errorMessage = 'Uporabniško ime lahko vsebuje samo črke, številke in podčrtaj!';
      return;
    }

    // 4. Validacija gesla (min. 6 znakov)
    if (this.password.length < 6) {
      this.errorMessage = 'Geslo mora vsebovati vsaj 6 znakov!';
      return;
    }

    // 5. Validacija ujemanja gesel
    if (this.password !== this.confirmPassword) {
      this.errorMessage = 'Gesli se ne ujemata!';
      return;
    }

    // 6. Validacija imena in priimka (min. 2 znaka)
    if (this.firstName.length < 2 || this.lastName.length < 2) {
      this.errorMessage = 'Ime in priimek morata vsebovati vsaj 2 znaka!';
      return;
    }

    // 7. Validacija blockchain wallet (opcijsko - če je izpolnjeno, mora biti veljavno)
    if (this.walletAddress && this.walletAddress.length < 10) {
      this.errorMessage = 'Neveljaven blockchain wallet naslov!';
      return;
    }

    // Če je validacija uspešna → izvedi registracijo
    this.doRegister();
  }

  private doRegister(): void {
    this.isSubmitting = true;
    this.loadingService.show();

    // Pripravi podatke (glede na authController.js)
    const registerData = {
      email: this.email,
      username: this.username,
      password: this.password,
      firstName: this.firstName,
      lastName: this.lastName,
      walletAddress: this.walletAddress || null,
      notifications: this.notifications,
    };

    this.auth.register(registerData).subscribe({
      next: (res) => {
        console.log('Registration successful:', res);

        //  Backend NE vrne tokena → redirect na login
        this.successMessage =
          res.message || 'Registracija uspešna! Preverite svoj email za potrditev računa.';
        this.loadingService.hide();

        // Redirect na login po 3 sekundah
        setTimeout(() => {
          this.loadingService.show();
          window.location.href = '/login';
        }, 3000);
      },
      error: (err) => {
        console.error('Registration error:', err);

        this.errorMessage =
          err.error?.message || 'Napaka pri registraciji. Preverite vnesene podatke.';

        this.isSubmitting = false;
        this.loadingService.hide();
      },
    });
  }
}
