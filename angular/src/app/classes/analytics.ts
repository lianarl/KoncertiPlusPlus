export class Analytics {
  _id?: string;
  date: Date;
  totalUsers: number;
  activeUsers: number;
  totalConcerts: number;
  activeConcerts: number;
  totalArtists: number;
  ticketsSold: number;
  revenue: number;
  timeframe: 'daily' | 'weekly' | 'monthly' | 'cumulative';

  topConcerts: Array<{
    name: string;
    count: number;
  }>;
  topArtists: Array<{
    name: string;
    count: number;
  }>;

  constructor() {
    this.date = new Date();
    this.totalUsers = 0;
    this.activeUsers = 0;
    this.totalConcerts = 0;
    this.activeConcerts = 0;
    this.totalArtists = 0;
    this.ticketsSold = 0;
    this.revenue = 0;
    this.timeframe = 'cumulative';
    this.topConcerts = [];
    this.topArtists = [];
  }
}
