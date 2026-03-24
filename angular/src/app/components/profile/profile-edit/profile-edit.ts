import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { UserService, UserProfile, UpdateProfileData } from '../../../services/user-service';
import { AuthService } from '../../../services/auth-services';
import { SocketService } from '../../../services/socket-services';
import { UploadService } from '../../../services/upload-services';

@Component({
  selector: 'app-profile-edit',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile-edit.html',
})
export class ProfileEditComponent implements OnInit {
  profile: UserProfile | null = null;
  loading: boolean = true;
  error: string = '';
  successMessage: string = '';
  isSubmitting: boolean = false;

  // Form data
  firstName: string = '';
  lastName: string = '';
  username: string = '';
  email: string = '';
  password: string = '';
  confirmPassword: string = '';
  blockchainWallet: string = '';
  profileImageFile: File | null = null;
  profileImagePreview: string = '';

  // Notifications
  emailNotif: boolean = false;
  favArtistNotif: boolean = false;
  notifOffers: boolean = false;

  constructor(
    private readonly userService: UserService,
    private readonly authService: AuthService,
    private readonly socketService: SocketService,
    private readonly router: Router,
    private readonly uploadService: UploadService,
  ) {}

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    this.loading = true;
    this.error = '';

    this.userService.getUserProfile().subscribe({
      next: (response) => {
        console.log('✅ Profile loaded for editing:', response.data);
        this.profile = response.data;

        // Napolni form fields z fallback vrednostmi
        this.firstName = this.profile.user.firstName || '';
        this.lastName = this.profile.user.lastName || '';
        this.username = this.profile.user.username || '';
        this.email = this.profile.user.email || '';
        this.blockchainWallet = this.profile.user.blockchainWallet || '';
        this.profileImagePreview =
          this.profile.user.profileImage || '/uploads/users/default-avatar.png';

        // Notifications
        this.emailNotif = this.profile.notifications?.concerts ?? false;
        this.favArtistNotif = this.profile.notifications?.artists ?? false;
        this.notifOffers = this.profile.notifications?.promotions ?? false;

        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading profile:', err);
        this.error = 'Napaka pri nalaganju profila.';
        this.loading = false;
      },
    });
  }

  onFileChange(event: any): void {
    const file = event.target.files[0];
    if (file) {
      // Validacija slike
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
      const maxSize = 2 * 1024 * 1024; // 2MB

      if (!validTypes.includes(file.type)) {
        this.error = 'Neveljavna oblika slike! Dovoljene so samo JPG, PNG in GIF slike.';
        return;
      }

      if (file.size > maxSize) {
        this.error = 'Slika je prevelika! Maksimalna velikost je 2MB.';
        return;
      }

      this.profileImageFile = file;
      this.error = '';
      console.log('✅File selected:', file.name);

      // Preview slike
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.profileImagePreview = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  saveProfile(): void {
    // Preveri če je že v procesu oddaje
    if (this.isSubmitting) {
      console.warn('Form is already being submitted. Please wait.');
      return;
    }

    // Reset sporočil
    this.error = '';
    this.successMessage = '';

    // 1. Validacija obveznih polj
    if (!this.firstName || !this.lastName || !this.username || !this.email) {
      this.error = 'Vsa obvezna polja morajo biti izpolnjena!';
      return;
    }

    // 2. Validacija imena in priimka (min. 2 znaka, samo črke in presledki)
    if (this.firstName.trim().length < 2) {
      this.error = 'Ime mora vsebovati vsaj 2 znaka!';
      return;
    }

    if (this.lastName.trim().length < 2) {
      this.error = 'Priimek mora vsebovati vsaj 2 znaka!';
      return;
    }

    // Preveri da ime/priimek vsebujeta samo črke, presledke in pomišljaje
    const nameRegex = /^[a-zA-ZščžćđŠČŽĆĐ\s\-]+$/;
    if (!nameRegex.test(this.firstName)) {
      this.error = 'Ime lahko vsebuje samo črke, presledke in pomišljaje!';
      return;
    }

    if (!nameRegex.test(this.lastName)) {
      this.error = 'Priimek lahko vsebuje samo črke, presledke in pomišljaje!';
      return;
    }

    // 3. Validacija username (min. 3 znake, brez posebnih znakov)
    if (this.username.length < 3) {
      this.error = 'Uporabniško ime mora vsebovati vsaj 3 znake!';
      return;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(this.username)) {
      this.error = 'Uporabniško ime lahko vsebuje samo črke, številke in podčrtaj (_)!';
      return;
    }

    // 4. Validacija email formata
    const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
    if (!emailRegex.test(this.email)) {
      this.error = 'Vpišite veljaven e-mail naslov!';
      return;
    }

    // 5. Validacija gesla (samo če je vneseno)
    if (this.password) {
      if (this.password.length < 8) {
        this.error = 'Geslo mora vsebovati vsaj 8 znakov!';
        return;
      }

      /*// Preveri moč gesla (vsaj 1 velika črka, 1 številka)
      if (!/[A-Z]/.test(this.password)) {
        this.error = 'Geslo mora vsebovati vsaj eno veliko črko!';
        return;
      }

      if (!/[0-9]/.test(this.password)) {
        this.error = 'Geslo mora vsebovati vsaj eno številko!';
        return;
      }*/

      // Preveri ujemanje gesel
      if (this.password !== this.confirmPassword) {
        this.error = 'Gesli se ne ujemata!';
        return;
      }
    }

    // 6. Validacija Ethereum blockchain wallet (opcijsko)
    if (this.blockchainWallet && this.blockchainWallet.trim() !== '') {
      // Ethereum wallet format: 0x + 40 hex znakov
      const ethWalletRegex = /^0x[a-fA-F0-9]{40}$/;

      if (!ethWalletRegex.test(this.blockchainWallet.trim())) {
        this.error = 'Neveljaven Ethereum wallet naslov! Pravilna oblika: 0x + 40 hex znakov.';
        return;
      }
    }

    // Če je validacija uspešna → izvedi update
    this.doUpdateProfile();
  }

  private doUpdateProfile(): void {
    this.isSubmitting = true;

    // 1. Najprej upload slike (če je izbrana)
    if (this.profileImageFile) {
      console.log('📤 Uploading profile image...');

      this.uploadService.uploadUserProfileImage(this.profileImageFile).subscribe({
        next: (uploadResponse) => {
          console.log('Image uploaded:', uploadResponse.data.profileImage);

          // 2. Posodobi profil z novo sliko
          this.updateProfileData(uploadResponse.data.profileImage);
        },
        error: (uploadError) => {
          console.error('❌ Image upload failed:', uploadError);
          this.error = 'Napaka pri nalaganju slike. Poskusite znova.';
          this.isSubmitting = false;
        },
      });
    } else {
      // Brez slike → direct profile update
      this.updateProfileData();
    }
  }

  private updateProfileData(uploadedImageUrl?: string): void {
    const updateData: UpdateProfileData = {
      firstName: this.firstName.trim(),
      lastName: this.lastName.trim(),
      username: this.username.trim(),
      email: this.email.trim().toLowerCase(),
      blockchainWallet: this.blockchainWallet.trim(),
      notifications: {
        concerts: this.emailNotif,
        artists: this.favArtistNotif,
        promotions: this.notifOffers,
      },
    };

    // Dodaj sliko če je bila naložena
    if (uploadedImageUrl) {
      updateData.profileImage = uploadedImageUrl;
    }

    // Dodaj geslo samo če je vneseno
    if (this.password) {
      updateData.password = this.password;
    }

    console.log('Sending update data:', updateData);

    this.userService.updateUserProfile(updateData).subscribe({
      next: (response) => {
        console.log('Profile updated successfully:', response);

        if (response.token) {
          console.log('Updating JWT token...');
          this.authService.saveToken(response.token);
          this.socketService.reconnect();
        }

        this.successMessage = 'Profil uspešno posodobljen! Vračanje nazaj na profil za 3, 2, 1...';
        this.isSubmitting = false;

        setTimeout(() => {
          this.router.navigate(['/profile-view']);
        }, 3000);
      },
      error: (err) => {
        console.error('Error updating profile:', err);

        if (err.status === 400 && err.error?.message) {
          this.error = err.error.message;
        } else if (err.status === 409) {
          this.error = 'Email ali uporabniško ime že obstaja!';
        } else {
          this.error = 'Napaka pri posodabljanju profila. Poskusite znova.';
        }

        this.isSubmitting = false;
      },
    });
  }

  cancel(): void {
    if (
      confirm(
        'Ali ste prepričani, da želite preklicati urejanje? Vse neshranjene spremembe bodo izgubljene.',
      )
    ) {
      this.router.navigate(['/profile-view']);
    }
  }
}
