// services/spotify.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface SpotifyArtist {
  spotifyId: string;
  name: string;
  genres: string[];
  popularity?: number;
  image?: string;
}

@Injectable({
  providedIn: 'root',
})
export class SpotifyService {
  private apiUrl = `${environment.apiUrl}/spotify`;

  constructor(private readonly http: HttpClient) {}

  /**
   * Pridobi URL za Spotify OAuth
   */
  getAuthUrl(): Observable<{ success: boolean; authUrl: string }> {
    return this.http.get<{ success: boolean; authUrl: string }>(`${this.apiUrl}/auth`);
  }

  /**
   * Pošlji authorization code na backend
   */
  connectSpotify(code: string, state: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/callback`, { code, state });
  }

  /**
   * Odklopi Spotify račun
   */
  disconnectSpotify(): Observable<any> {
    return this.http.delete(`${this.apiUrl}/disconnect`);
  }

  /**
   * Pridobi priporočila za koncerte
   */
  getRecommendations(): Observable<any> {
    return this.http.get(`${this.apiUrl}/recommendations`);
  }

  getSpotifyData(): Observable<any> {
    return this.http.get(`${this.apiUrl}/data`);
  }

  /**
   * Odpri Spotify OAuth v popup oknu
   */
  openSpotifyAuthPopup(authUrl: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const width = 600;
      const height = 700;
      const left = window.screen.width / 2 - width / 2;
      const top = window.screen.height / 2 - height / 2;

      const popup = window.open(
        authUrl,
        'Spotify Login',
        `width=${width},height=${height},left=${left},top=${top}`,
      );

      if (!popup) {
        reject(new Error('Popup blokiran. Dovoli popup okna za to stran.'));
        return;
      }

      // Poslušaj URL spremembe v popup oknu
      const interval = setInterval(() => {
        try {
          if (popup.closed) {
            clearInterval(interval);
            reject(new Error('Popup zaprt brez avtorizacije.'));
            return;
          }

          // Preveri če je popup preusmerjeno na callback URL
          const popupUrl = popup.location.href;

          if (popupUrl.includes('/spotify/callback')) {
            const urlParams = new URLSearchParams(popup.location.search);
            const code = urlParams.get('code');
            const state = urlParams.get('state');

            clearInterval(interval);
            popup.close();

            if (code) {
              resolve(code);
            } else {
              reject(new Error('Authorization code ni bil prejet.'));
            }
          }
        } catch (e) {
          // Cross-origin error - še nismo na callback URL-ju
        }
      }, 500);
    });
  }
}
