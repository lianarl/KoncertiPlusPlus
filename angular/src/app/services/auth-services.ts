// app/services/auth.service.ts
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly apiUrl = environment.apiUrl + '/auth';
  private readonly TOKEN_KEY = 'jwt_token';

  private readonly loggedInSubject = new BehaviorSubject<boolean>(this.hasValidToken());
  public loggedIn$ = this.loggedInSubject.asObservable();

  constructor(
    private readonly http: HttpClient,
    private readonly router: Router,
  ) {}

  // Preveri, ali ima uporabnik veljaven token (brez side effects)
  private hasValidToken(): boolean {
    const token = this.getToken();
    return token ? !this.isTokenExpired(token) : false;
  }

  // Preveri, ali uporabnik ima veljaven JWT token
  isLoggedIn(): boolean {
    const token = this.getToken();

    if (!token) {
      return false; // Ni tokena
    }

    // Preveri, ali je token potekel
    if (this.isTokenExpired(token)) {
      this.logout(); // Token je potekel, odjavi uporabnika
      return false;
    }

    return true; // Token je veljaven
  }

  // Pridobi JWT token iz localStorage
  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  // Shrani JWT token
  setToken(token: string): void {
    localStorage.setItem(this.TOKEN_KEY, token);
  }

  // Preveri, ali je JWT token potekel
  private isTokenExpired(token: string): boolean {
    try {
      const payload = JSON.parse(atob(token.split('.')[1])); // Decode JWT
      const expiry = payload.exp * 1000; // Pretvori v millisekunde
      return Date.now() > expiry; // Če je trenutni čas > expiry, je potekel
    } catch (error) {
      return true; // Če ne moraš razbrati, predvidiš da je potekel
    }
  }

  // Pridobi podatke uporabnika iz JWT tokena
  getCurrentUser(): { id: string; email: string; username?: string; role: string } | null {
    const token = this.getToken();

    if (!token) {
      return null;
    }

    try {
      // Decode JWT payload (srednji del tokena)
      const payload = JSON.parse(atob(token.split('.')[1]));
      return {
        id: payload.id,
        email: payload.email,
        username: payload.username,
        role: payload.role,
      };
    } catch (error) {
      console.error('Failed to decode JWT:', error);
      return null;
    }
  }

  // Preveri, ali je uporabnik admin
  isAdmin(): boolean {
    const user = this.getCurrentUser();
    return user?.role === 'admin';
  }

  saveToken(token: string): void {
    console.log('💾 Saving JWT token...');
    localStorage.setItem(this.TOKEN_KEY, token);

    // Samo nastavi na true (ne spremeni če je že true)
    if (!this.loggedInSubject.value) {
      this.loggedInSubject.next(true);
    }

    console.log('✅ JWT token saved successfully');
  }

  // Odjava
  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    this.loggedInSubject.next(false);
    window.location.href = '/';
  }

  // Prijava (pokliče API in shrani token)
  login(data: { email: string; password: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, data);
  }

  // Registracija (pokliče API)
  register(data: {
    email: string;
    username: string;
    password: string;
    firstName: string;
    lastName: string;
    walletAddress?: string | null;
    notifications?: {
      concerts: boolean;
      artists: boolean;
      promotions: boolean;
    };
  }): Observable<any> {
    return this.http.post(`${this.apiUrl}/register`, data);
  }

  resendVerificationEmail(email: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/resend-verification`, { email });
  }

  forgotPassword(email: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/forgot-password`, { email });
  }

  resetPassword(token: string, newPassword: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/reset-password`, { token, newPassword });
  }

  verifyEmail(token: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/verify-email?token=${token}`);
  }
}
