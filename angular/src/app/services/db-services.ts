import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class DbService {
  private readonly apiUrl = environment.apiUrl + '/db';

  constructor(private readonly http: HttpClient) {}

  // Reset database (izbriši vse podatke)
  resetDatabase(): Observable<any> {
    return this.http.post(`${this.apiUrl}/reset`, {}).pipe(catchError(this.handleError));
  }

  // Import data (uvozi začetne podatke - random)
  importData(): Observable<any> {
    return this.http.post(`${this.apiUrl}/import`, {}).pipe(catchError(this.handleError));
  }

  // Import hard-coded data (uvozi hard-coded podatke)
  importHardcodedData(): Observable<any> {
    return this.http.post(`${this.apiUrl}/import-hardcoded`, {}).pipe(catchError(this.handleError));
  }

  // Error handler
  private handleError(error: HttpErrorResponse) {
    let errorMessage = 'Prišlo je do napake';

    if (error.error instanceof ErrorEvent) {
      // Client-side napaka
      errorMessage = `Napaka: ${error.error.message}`;
    } else {
      // Backend napaka
      errorMessage = error.error?.message || `Napaka ${error.status}: ${error.statusText}`;
    }

    console.error('DbService error:', errorMessage);
    return throwError(() => new Error(errorMessage));
  }
}
