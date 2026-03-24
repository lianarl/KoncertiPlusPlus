export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Venue {
  name: string;
  address: string;
  city: string;
  country: string;
  coordinates: Coordinates;
}

export interface TicketType {
  _id: string;
  type: 'standard' | 'vip' | 'standing' | 'seated';
  price: number;
  available: number;
  total: number;
}

export interface TransportStop {
  city: string;
  departureTime: string;
  address: string;
  order: number;
}

export interface TransportOption {
  _id: string;
  lineName: string;
  stops: TransportStop[];
  price: number;
  available: number;
  total: number;
}

export interface Concert {
  _id: string;
  title: string;
  description: string;
  program: string;
  image: string[];
  artists: any[];
  date: string;
  venue: Venue;
  genre: string[];
  ticketTypes: TicketType[];
  transportOptions: TransportOption[];
  status: 'active' | 'cancelled' | 'sold-out' | 'past';
  featured: boolean;
  concertTicketsSold: number;
  viewCount: number;
  createdBy?: any;
  favoritedBy?: any[];
  createdAt?: string;
  updatedAt?: string;
}

export class Concert {}
