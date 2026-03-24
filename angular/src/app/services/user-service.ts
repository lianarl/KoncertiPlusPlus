import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface TicketInProfile {
  _id: string;
  concert: {
    _id: string;
    title: string;
    date: string;
    venue: {
      name: string;
      city: string;
      address: string;
    };
    image: string;
    artists: Array<{
      _id: string;
      name: string;
      image: string;
    }>;
  };
  quantity: number;
  ticketDetails?: {
    ticketType: string;
    ticketPrice: number;
  };
  transportDetails?: {
    lineName: string;
    boardingStop: {
      city: string;
      departureTime: string;
      address: string;
    };
    transportPrice: number;
  };
  totalPrice: number;
  purchasedAt: string;
  status: string;
}

export interface ArtistInProfile {
  _id: string;
  name: string;
  image: string;
  genre: string[] | string;
}

export interface UserProfile {
  user: {
    _id: string;
    username: string;
    email: string;
    firstName: string;
    lastName: string;
    profileImage: string;
    role: string;
    status: string;
    createdAt: string;
    blockchainWallet?: string;
  };
  blockchain: {
    domain: string;
    verified: boolean;
  };
  stats: {
    totalTickets: number;
    activeTickets: number;
    followingArtists: number;
  };
  tickets: TicketInProfile[];
  favoriteArtists: ArtistInProfile[];
  notifications: {
    concerts: boolean;
    artists: boolean;
    promotions: boolean;
  };
  loyaltyPoints: number;
  spotifyIntegration: {
    spotifyConnected: boolean;
    spotifyUserId?: string;
  };
}

export interface UpdateProfileData {
  firstName?: string;
  lastName?: string;
  username?: string;
  email?: string;
  password?: string;
  profileImage?: string;
  blockchainWallet?: string;
  notifications?: {
    concerts: boolean;
    artists: boolean;
    promotions: boolean;
  };
}

@Injectable({
  providedIn: 'root',
})
export class UserService {
  private readonly apiUrl = `${environment.apiUrl}/users`;

  constructor(private readonly http: HttpClient) {}

  getUserProfile(): Observable<{ success: boolean; data: UserProfile }> {
    return this.http.get<{ success: boolean; data: UserProfile }>(`${this.apiUrl}/me`);
  }

  updateUserProfile(data: UpdateProfileData): Observable<any> {
    return this.http.put(`${this.apiUrl}/me`, data);
  }

  addFavoriteArtist(artistId: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/me/${artistId}`, {});
  }

  removeFavoriteArtist(artistId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/me/${artistId}`);
  }

  getUserTickets(page: number = 1, limit: number = 9): Observable<any> {
    const params = new HttpParams().set('page', page.toString()).set('limit', limit.toString());
    return this.http.get(`${this.apiUrl}/me/tickets`, { params });
  }

  getFavoriteArtists(page: number = 1, limit: number = 9): Observable<any> {
    const params = new HttpParams().set('page', page.toString()).set('limit', limit.toString());
    return this.http.get(`${this.apiUrl}/me/artists`, { params });
  }

  // Admin methods
  getAllUsers(
    page: number = 1,
    limit: number = 30,
    search: string = '',
    status: string = '',
  ): Observable<any> {
    let params = new HttpParams().set('page', page.toString()).set('limit', limit.toString());

    if (search) {
      params = params.set('search', search);
    }
    if (status) {
      params = params.set('status', status);
    }

    return this.http.get(`${this.apiUrl}`, { params });
  }

  updateUserStatus(userId: string, status: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/${userId}/status`, { status });
  }

  deleteUser(userId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${userId}`);
  }

  updateBlockchainWallet(walletAddress: string | null): Observable<any> {
    return this.http.put(`${this.apiUrl}/me/wallet`, { blockchainWallet: walletAddress });
  }
}
