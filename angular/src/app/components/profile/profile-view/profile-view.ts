import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { UserService, UserProfile } from '../../../services/user-service';
import { AuthService } from '../../../services/auth-services';
import { SpotifyService } from '../../../services/spotify-services';
import { ImageUrlPipe } from '../../../pipes/upload-pipe';
import { PriceFormatPipe } from '../../../pipes/price-format-pipe';

@Component({
  selector: 'app-profile-view',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ImageUrlPipe, PriceFormatPipe],
  templateUrl: './profile-view.html',
})
export class ProfileViewComponent implements OnInit {
  profile: UserProfile | null = null;
  loading: boolean = true;
  error: string = '';

  // Pagination
  ticketsPage: number = 1;
  ticketsLimit: number = 9;
  ticketsTotalPages: number = 0;

  artistsPage: number = 1;
  artistsLimit: number = 9;
  artistsTotalPages: number = 0;

  constructor(
    private readonly userService: UserService,
    private readonly authService: AuthService,
    private readonly spotifyService: SpotifyService,
    private readonly route: ActivatedRoute,
  ) {}

  ngOnInit(): void {
    // Poskusi restore pagination iz session storage
    const savedTicketsPage = sessionStorage.getItem('profile_tickets_page');
    const savedArtistsPage = sessionStorage.getItem('profile_artists_page');

    if (savedTicketsPage) {
      this.ticketsPage = Number.parseInt(savedTicketsPage, 10);
    }
    if (savedArtistsPage) {
      this.artistsPage = Number.parseInt(savedArtistsPage, 10);
    }

    this.loadProfile();

    // Scroll na fragment po nalaganju
    this.route.fragment.subscribe((fragment) => {
      if (fragment) {
        // Počakaj, da se DOM naloži
        setTimeout(() => {
          const element = document.getElementById(fragment);
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 300); // 300ms delay za loading
      }
    });
  }

  loadProfile(): void {
    this.loading = true;
    this.error = '';

    this.userService.getUserProfile().subscribe({
      next: (response) => {
        console.log('Profile loaded:', response.data);
        this.profile = response.data;

        // Izračunaj total pages za pagination - samo če je več kot 0 ticketov/artistov
        this.ticketsTotalPages =
          this.profile.tickets.length > 0
            ? Math.ceil(this.profile.tickets.length / this.ticketsLimit)
            : 0;
        this.artistsTotalPages =
          this.profile.favoriteArtists.length > 0
            ? Math.ceil(this.profile.favoriteArtists.length / this.artistsLimit)
            : 0;

        // Reset na prvo stran če je trenutna stran večja od total pages
        if (this.ticketsPage > this.ticketsTotalPages && this.ticketsTotalPages > 0) {
          this.ticketsPage = 1;
          sessionStorage.setItem('profile_tickets_page', '1');
        }
        if (this.artistsPage > this.artistsTotalPages && this.artistsTotalPages > 0) {
          this.artistsPage = 1;
          sessionStorage.setItem('profile_artists_page', '1');
        }

        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading profile:', err);
        // Interceptor že obravnava 401/403, tukaj samo prikaži sporočilo
        this.error = err.message || 'Napaka pri nalaganju profila.';
        this.loading = false;
      },
    });
  }

  connectSpotify(): void {
    this.spotifyService.getAuthUrl().subscribe({
      next: (response) => {
        if (response.success && response.authUrl) {
          console.log('Spotify Auth URL:', response.authUrl);
          // Odpri Spotify OAuth v novem oknu
          window.location.href = response.authUrl;
        }
      },
      error: (err) => {
        console.error('Error getting Spotify auth URL:', err);
        alert('Napaka pri povezovanju Spotify računa.');
      },
    });
  }

  disconnectSpotify(): void {
    if (!confirm('Ali ste prepričani, da želite odklopiti Spotify račun?')) {
      return;
    }

    this.spotifyService.disconnectSpotify().subscribe({
      next: (response) => {
        console.log('Spotify disconnected:', response);
        alert('Spotify račun odklopljen.');
        this.loadProfile(); // Reload profile
      },
      error: (err) => {
        console.error('Error disconnecting Spotify:', err);
        alert('Napaka pri odklapljanju Spotify računa.');
      },
    });
  }

  unfollowArtist(artistId: string): void {
    /*if (!confirm('Ali ste prepričani, da želite prenehati slediti temu izvajalcu?')) {
      return;
    }*/

    this.userService.removeFavoriteArtist(artistId).subscribe({
      next: () => {
        console.log('Artist unfollowed');

        // Odstrani artista iz seznama brez reloada celotnega profila
        if (this.profile) {
          this.profile.favoriteArtists = this.profile.favoriteArtists.filter(
            (artist) => artist._id !== artistId,
          );

          // Posodobi stats
          this.profile.stats.followingArtists = this.profile.favoriteArtists.length;

          // Posodobi total pages
          this.artistsTotalPages =
            this.profile.favoriteArtists.length > 0
              ? Math.ceil(this.profile.favoriteArtists.length / this.artistsLimit)
              : 0;

          // Če je trenutna stran prazna, pojdi na prejšnjo
          if (this.paginatedArtists.length === 0 && this.artistsPage > 1) {
            this.artistsPage--;
          }
        }
      },
      error: (err) => {
        console.error('Error unfollowing artist:', err);
        alert('Napaka pri odstranjevanju izvajalca.');
      },
    });
  }

  isConcertUpcoming(concertDate: string): boolean {
    return new Date(concertDate) > new Date();
  }

  // Pagination za tickets
  goToTicketsPage(page: number): void {
    if (page < 1 || page > this.ticketsTotalPages) return;
    this.ticketsPage = page;

    // Shrani v session storage
    sessionStorage.setItem('profile_tickets_page', page.toString());

    // Scroll na tickets sekcijo
    setTimeout(() => {
      const element = document.getElementById('tickets');
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  }

  // Pagination za artists
  goToArtistsPage(page: number): void {
    if (page < 1 || page > this.artistsTotalPages) return;
    this.artistsPage = page;

    // Shrani v session storage
    sessionStorage.setItem('profile_artists_page', page.toString());

    // Scroll na artists sekcijo
    setTimeout(() => {
      const element = document.getElementById('artists');
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  }

  get paginatedTickets(): any[] {
    if (!this.profile) return [];
    const start = (this.ticketsPage - 1) * this.ticketsLimit;
    return this.profile.tickets.slice(start, start + this.ticketsLimit);
  }

  get paginatedArtists(): any[] {
    if (!this.profile) return [];
    const start = (this.artistsPage - 1) * this.artistsLimit;
    return this.profile.favoriteArtists.slice(start, start + this.artistsLimit);
  }

  get ticketPages(): number[] {
    return Array.from({ length: this.ticketsTotalPages }, (_, i) => i + 1);
  }

  get artistPages(): number[] {
    return Array.from({ length: this.artistsTotalPages }, (_, i) => i + 1);
  }

  formatGenre(genre: string[] | string): string {
    if (Array.isArray(genre)) {
      return genre.join(', ');
    }
    return genre || 'N/A';
  }

  // ========================================
  // METAMASK INTEGRATION
  // ========================================

  async connectMetaMask(): Promise<void> {
    try {
      // Preveri če je MetaMask nameščen
      if (typeof (window as any).ethereum === 'undefined') {
        alert('MetaMask ni nameščen! Namestite MetaMask extension.');
        window.open('https://metamask.io/download/', '_blank');
        return;
      }

      const ethereum = (window as any).ethereum;

      // Počisti obstoječe permissions (da uporabnik lahko izbere drug account)
      try {
        await ethereum.request({
          method: 'wallet_requestPermissions',
          params: [{ eth_accounts: {} }],
        });
      } catch (permError: any) {
        if (permError.code === 4001) {
          // Uporabnik je zavrnil
          return;
        }
        // Če permission request ne deluje, nadaljuj z običajnim postopkom
        console.warn('Permission request failed, continuing with standard flow:', permError);
      }

      // Zahtevaj povezavo z MetaMask
      const accounts = await ethereum.request({
        method: 'eth_requestAccounts',
      });

      if (accounts.length === 0) {
        alert('Nobena denarnica ni bila izbrana.');
        return;
      }

      const walletAddress = accounts[0];
      console.log('Connected wallet:', walletAddress);

      // Posodobi uporabnika na backend
      this.userService.updateBlockchainWallet(walletAddress).subscribe({
        next: (response) => {
          console.log('Wallet connected:', response);
          alert(`MetaMask uspešno povezan!\n\nNaslov: ${walletAddress}`);
          this.loadProfile(); // Reload profile
        },
        error: (err) => {
          console.error('Error connecting wallet:', err);
          alert('Napaka pri povezovanju MetaMask denarnice.');
        },
      });
    } catch (error: any) {
      console.error('MetaMask connection error:', error);
      if (error.code === 4001) {
        alert('Povezava zavrnjena. Potrdite povezavo v MetaMask.');
      } else {
        alert('Napaka pri povezovanju z MetaMask: ' + error.message);
      }
    }
  }

  disconnectMetaMask(): void {
    if (!confirm('Ali ste prepričani, da želite odklopiti MetaMask denarnico?')) {
      return;
    }

    this.userService.updateBlockchainWallet(null).subscribe({
      next: () => {
        console.log('Wallet disconnected');
        alert('MetaMask denarnica odklopljena.');
        this.loadProfile(); // Reload profile
      },
      error: (err) => {
        console.error('Error disconnecting wallet:', err);
        alert('Napaka pri odklapljanju denarnice.');
      },
    });
  }

  copyToClipboard(text: string): void {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        alert('Naslov denarnice kopiran v odložišče!');
      })
      .catch((err) => {
        console.error('Copy failed:', err);
      });
  }
}
