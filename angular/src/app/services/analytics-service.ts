import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface AnalyticsData {
  _id: string;
  date: Date;
  totalUsers: number;
  activeUsers: number;
  totalConcerts: number;
  activeConcerts: number;
  totalArtists: number;
  ticketsSold: number;
  revenue: number;
  timeframe: 'daily' | 'weekly' | 'monthly' | 'cumulative';
  // API vrne preformatiran response z name in count namesto nested objects
  topConcerts: Array<{
    name: string;
    count: number;
  }>;
  topArtists: Array<{
    name: string;
    count: number;
  }>;
}

@Injectable({
  providedIn: 'root',
})
export class AnalyticsService {
  private readonly apiUrl = environment.apiUrl + '/analytics';

  constructor(private readonly http: HttpClient) {}

  // Pridobi kumulativne analytics podatke
  getCumulativeAnalytics(): Observable<AnalyticsData> {
    return this.http.get<AnalyticsData>(`${this.apiUrl}/cumulative`);
  }

  // Pridobi analytics podatke po časovnem obdobju
  getAnalyticsByTimeframe(timeframe: 'daily' | 'weekly' | 'monthly'): Observable<AnalyticsData[]> {
    return this.http.get<AnalyticsData[]>(`${this.apiUrl}/${timeframe}`);
  }
}
