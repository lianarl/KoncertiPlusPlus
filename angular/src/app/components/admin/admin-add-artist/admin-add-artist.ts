import { Component, inject } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ArtistsService } from '../../../services/artist-service';
import { AuthService } from '../../../services/auth-services';

@Component({
  selector: 'app-admin-add-artist',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-add-artist.html',
  styles: [
    `
      .preview-image {
        max-width: 300px;
        max-height: 300px;
        object-fit: cover;
      }
    `,
  ],
})
export class AdminAddArtistComponent {
  private artistService = inject(ArtistsService);
  private router = inject(Router);
  private authService = inject(AuthService);

  constructor(private location: Location) {}

  goBack() {
    this.location.back();
  }

  artist = {
    name: '',
    genre: [] as string[],
  };

  imageFile: File | null = null;
  imagePreview: string | null = null;
  loading = false;
  error: string | null = null;
  success: string | null = null;

  genreOptions = [
    'rock',
    'pop',
    'metal',
    'electronic',
    'jazz',
    'classical',
    'hip-hop',
    'folk',
    'indie',
    'other',
  ];

  onImageSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];

      // Validate file size (10MB)
      if (file.size > 10 * 1024 * 1024) {
        this.error = 'Slika je prevelika. Največja velikost je 10MB.';
        return;
      }

      this.imageFile = file;

      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        this.imagePreview = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  onGenreChange(event: Event) {
    const select = event.target as HTMLSelectElement;
    this.artist.genre = Array.from(select.selectedOptions).map((option) => option.value);
  }

  async onSubmit() {
    this.error = null;
    this.success = null;

    // Validation
    if (!this.artist.name.trim()) {
      this.error = 'Prosim vnesite ime izvajalca.';
      return;
    }

    if (this.artist.genre.length === 0) {
      this.error = 'Prosim izberite vsaj en žanr.';
      return;
    }

    this.loading = true;

    try {
      // Get current user ID
      const currentUser = this.authService.getCurrentUser();
      if (!currentUser) {
        this.error = 'Niste prijavljeni.';
        this.loading = false;
        return;
      }

      const formData = new FormData();
      formData.append('name', this.artist.name);
      formData.append('genre', JSON.stringify(this.artist.genre));
      formData.append('createdBy', currentUser.id);

      // Add image if selected
      if (this.imageFile) {
        formData.append('image', this.imageFile);
      }

      this.artistService.createArtist(formData).subscribe({
        next: (response) => {
          this.success = 'Izvajalec je bil uspešno dodan!';
          setTimeout(() => {
            this.router.navigate(['/admin/artists']);
          }, 1500);
        },
        error: (err) => {
          this.error = err.message || 'Napaka pri dodajanju izvajalca.';
          this.loading = false;
        },
      });
    } catch (err: any) {
      this.error = err.message || 'Napaka pri dodajanju izvajalca.';
      this.loading = false;
    }
  }

  resetForm() {
    this.artist = {
      name: '',
      genre: [],
    };
    this.imageFile = null;
    this.imagePreview = null;
    this.error = null;
    this.success = null;
  }
}
