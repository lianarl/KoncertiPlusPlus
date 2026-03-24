import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, retry } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { Artist } from '../classes/artist';
import { AuthService } from './auth-services';

@Injectable({
  providedIn: 'root',
})
export class ArtistsService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private apiUrl = `${environment.apiUrl}/artists`;

  /*private readonly apiUrl = `${environment.apiUrl}/artists`;

  constructor(private readonly http: HttpClient) {}*/

  getArtist(id: string): Observable<Artist> {
    const url: string = `${this.apiUrl}/${id}`;
    return this.http.get<Artist>(url).pipe(retry(1), catchError(this.obravnavajNapako));
  }

  getArtistsPaginated(
    page: number = 1,
    limit: number = 9,
    search: string = '',
  ): Observable<{
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    data: Artist[];
  }> {
    const url: string = `${this.apiUrl}/page?page=${page}&limit=${limit}&search=${search}`;
    return this.http.get<any>(url).pipe(retry(1), catchError(this.obravnavajNapako));
  }

  getArtistNames(search: string, sort: string = ''): Observable<{ data: { name: string }[] }> {
    const url = `${this.apiUrl}/names?search=${search}&sort=${sort}`;
    return this.http
      .get<{ data: { name: string }[] }>(url)
      .pipe(retry(1), catchError(this.obravnavajNapako));
  }

  getFollowedArtists(): Observable<{ data: string[] }> {
    const token = this.authService.getToken();
    const url = `${this.apiUrl}/followed`;

    return this.http
      .get<{ data: string[] }>(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      .pipe(retry(1), catchError(this.obravnavajNapako));
  }

  followArtist(id: string): Observable<any> {
    const token = this.authService.getToken();
    const url = `${this.apiUrl}/${id}/follow`;

    return this.http
      .put<any>(
        url,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      )
      .pipe(retry(1), catchError(this.obravnavajNapako));
  }

  unfollowArtist(id: string): Observable<any> {
    const token = this.authService.getToken();
    const url = `${this.apiUrl}/${id}/unfollow`;

    return this.http
      .put<any>(
        url,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      )
      .pipe(retry(1), catchError(this.obravnavajNapako));
  }

  // Admin methods
  getAllArtists(page: number = 1, limit: number = 30, search: string = ''): Observable<any> {
    let params = new HttpParams().set('page', page.toString()).set('limit', limit.toString());

    if (search) {
      params = params.set('search', search);
    }

    return this.http.get(`${this.apiUrl}`, { params });
  }

  createArtist(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}`, data);
  }

  updateArtist(artistId: string, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/${artistId}`, data);
  }

  deleteArtist(artistId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${artistId}`);
  }

  private obravnavajNapako(error: HttpErrorResponse) {
    return throwError(() => error.message || error.statusText);
  }
}
