import { Component, OnInit, inject } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ConcertService } from '../../../services/concert-service';
import { ArtistsService } from '../../../services/artist-service';
import { AuthService } from '../../../services/auth-services';
import { BlueprintService } from '../../../services/blueprint-service';
import { Artist } from '../../../classes/artist';

interface TicketType {
  type: string;
  price: number;
  available: number;
  total: number;
}

interface TransportStop {
  city: string;
  address: string;
  departureTime: string;
  order: number;
}

interface TransportOption {
  lineName: string;
  price: number;
  available: number;
  total: number;
  stops: TransportStop[];
}

@Component({
  selector: 'app-admin-add-concert',
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-add-concert.html',
  styles: [
    `
      .ticket-type-row,
      .transport-line {
        background-color: #f8f9fa;
        padding: 1rem;
        border-radius: 0.5rem;
        margin-bottom: 1rem;
      }
    `,
  ],
})
export class AdminAddConcertComponent implements OnInit {
  private concertService = inject(ConcertService);
  private router = inject(Router);
  private artistService = inject(ArtistsService);
  private authService = inject(AuthService);
  private blueprintService = inject(BlueprintService);

  constructor(private location: Location) {}

  goBack() {
    this.location.back();
  }

  // Form data
  concert = {
    title: '',
    description: '',
    program: '',
    date: '',
    status: 'active',
    featured: false,
    genre: [] as string[],
    venue: {
      name: '',
      address: '',
      city: '',
      country: 'Slovenia',
      coordinates: {
        lat: 0,
        lng: 0,
      },
    },
    artists: [] as string[],
    ticketTypes: [] as TicketType[],
    transportOptions: [] as TransportOption[],
  };

  imageFile: File | null = null;
  imagePreview: string | null = null;
  artistInput = '';
  artistSuggestions: Artist[] = [];
  selectedArtistObjects: Artist[] = [];
  coordinatesInput = '';
  loading = false;
  aiGeneratingDescription = false;
  aiGeneratingProgram = false;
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

  ticketTypeOptions = ['standard', 'vip', 'standing', 'seated'];

  ngOnInit() {
    this.addTicketType();
  }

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

  onArtistInputChange() {
    const searchTerm = this.artistInput.trim();
    if (searchTerm.length < 2) {
      this.artistSuggestions = [];
      return;
    }

    this.artistService.getArtistsPaginated(1, 20, searchTerm).subscribe({
      next: (response) => {
        this.artistSuggestions = response.data || [];
        console.log('Artist suggestions:', this.artistSuggestions);
      },
      error: (err) => {
        console.error('Error searching artists:', err);
        this.artistSuggestions = [];
      },
    });
  }

  selectArtist(artist: Artist) {
    if (!this.concert.artists.includes(artist._id)) {
      this.concert.artists.push(artist._id);
      this.selectedArtistObjects.push(artist);
    }
    this.artistInput = '';
    this.artistSuggestions = [];
  }

  removeArtist(index: number) {
    this.concert.artists.splice(index, 1);
    this.selectedArtistObjects.splice(index, 1);
  }

  getArtistName(artistId: string): string {
    const artist = this.selectedArtistObjects.find((a) => a._id === artistId);
    return artist ? artist.name : artistId;
  }

  addTicketType() {
    this.concert.ticketTypes.push({
      type: '',
      price: 0,
      available: 0,
      total: 0,
    });
  }

  removeTicketType(index: number) {
    this.concert.ticketTypes.splice(index, 1);
  }

  addTransportLine() {
    this.concert.transportOptions.push({
      lineName: '',
      price: 0,
      available: 50,
      total: 50,
      stops: [{ city: '', address: '', departureTime: '18:00', order: 1 }],
    });
  }

  removeTransportLine(index: number) {
    this.concert.transportOptions.splice(index, 1);
  }

  addStop(transportIndex: number) {
    const transport = this.concert.transportOptions[transportIndex];
    const newOrder = transport.stops.length + 1;
    transport.stops.push({
      city: '',
      address: '',
      departureTime: '18:00',
      order: newOrder,
    });
  }

  removeStop(transportIndex: number, stopIndex: number) {
    const transport = this.concert.transportOptions[transportIndex];
    transport.stops.splice(stopIndex, 1);
    // Reorder remaining stops
    transport.stops.forEach((stop, idx) => {
      stop.order = idx + 1;
    });
  }

  parseCoordinates() {
    if (!this.coordinatesInput) return;

    const coords = this.coordinatesInput.split(',').map((c) => parseFloat(c.trim()));
    if (coords.length === 2 && !isNaN(coords[0]) && !isNaN(coords[1])) {
      this.concert.venue.coordinates.lat = coords[0];
      this.concert.venue.coordinates.lng = coords[1];
    }
  }

  convertTimeToDateTime(time: string): string {
    if (!this.concert.date || !time) return time;

    // Get the concert date
    const concertDate = new Date(this.concert.date);

    // Parse the time (HH:MM format)
    const [hours, minutes] = time.split(':').map((t) => parseInt(t, 10));

    // Set the time on the concert date
    concertDate.setHours(hours, minutes, 0, 0);

    // Return ISO string
    return concertDate.toISOString();
  }

  onGenreChange(event: Event) {
    const select = event.target as HTMLSelectElement;
    this.concert.genre = Array.from(select.selectedOptions).map((option) => option.value);
  }

  async onSubmit() {
    this.error = null;
    this.success = null;
    this.parseCoordinates();

    // Validation
    if (!this.concert.title || !this.concert.description || !this.concert.program) {
      this.error = 'Prosim izpolnite vsa obvezna polja.';
      return;
    }

    if (!this.concert.date) {
      this.error = 'Prosim izberite datum koncerta.';
      return;
    }

    if (this.concert.ticketTypes.length === 0) {
      this.error = 'Dodajte vsaj eno vrsto vstopnice.';
      return;
    }

    if (this.concert.genre.length === 0) {
      this.error = 'Izberite vsaj en žanr.';
      return;
    }

    // Validate ticket types
    for (const ticket of this.concert.ticketTypes) {
      if (!ticket.type || ticket.price <= 0 || ticket.total <= 0) {
        this.error = 'Vsi podatki o vstopnicah morajo biti izpolnjeni.';
        return;
      }
      if (ticket.available > ticket.total) {
        this.error = 'Razpoložljive vstopnice ne smejo presegati skupnega števila.';
        return;
      }
    }

    this.loading = true;

    try {
      const formData = new FormData();

      // Get current user ID
      const currentUser = this.authService.getCurrentUser();
      if (!currentUser) {
        this.error = 'Niste prijavljeni.';
        this.loading = false;
        return;
      }

      // Add basic fields
      formData.append('title', this.concert.title);
      formData.append('description', this.concert.description);
      formData.append('program', this.concert.program);
      formData.append('date', this.concert.date);
      formData.append('status', this.concert.status);
      formData.append('featured', this.concert.featured.toString());
      formData.append('createdBy', currentUser.id);

      // Add complex fields as JSON
      formData.append('venue', JSON.stringify(this.concert.venue));
      formData.append('genre', JSON.stringify(this.concert.genre));
      formData.append('artists', JSON.stringify(this.concert.artists));
      formData.append('ticketTypes', JSON.stringify(this.concert.ticketTypes));

      // Convert transport stop times to full datetime
      if (this.concert.transportOptions.length > 0) {
        const transportWithDates = this.concert.transportOptions.map((transport) => ({
          ...transport,
          stops: transport.stops.map((stop) => ({
            ...stop,
            departureTime: this.convertTimeToDateTime(stop.departureTime),
          })),
        }));
        formData.append('transportOptions', JSON.stringify(transportWithDates));
      }

      // Add image if selected
      if (this.imageFile) {
        formData.append('image', this.imageFile);
      }

      this.concertService.createConcert(formData).subscribe({
        next: (response) => {
          this.success = 'Koncert je bil uspešno ustvarjen!';
          setTimeout(() => {
            if (response.concert?._id) {
              this.router.navigate(['/concerts', response.concert._id]);
            } else {
              this.router.navigate(['/concerts']);
            }
          }, 1500);
        },
        error: (err) => {
          this.error = err.message || 'Napaka pri ustvarjanju koncerta.';
          this.loading = false;
        },
      });
    } catch (err: any) {
      this.error = err.message || 'Napaka pri ustvarjanju koncerta.';
      this.loading = false;
    }
  }

  generateDescription() {
    this.error = null;

    // Validacija obveznih polj
    if (!this.concert.title) {
      this.error = 'Najprej vnesite naslov koncerta.';
      return;
    }
    if (this.concert.artists.length === 0) {
      this.error = 'Najprej izberite vsaj enega izvajalca.';
      return;
    }
    if (this.concert.genre.length === 0) {
      this.error = 'Najprej izberite žanr.';
      return;
    }
    if (!this.concert.venue.name) {
      this.error = 'Najprej vnesite lokacijo koncerta.';
      return;
    }
    if (!this.concert.date) {
      this.error = 'Najprej izberite datum koncerta.';
      return;
    }

    this.aiGeneratingDescription = true;

    // Priprava podatkov
    const artistNames = this.selectedArtistObjects.map((a) => a.name);

    const requestData = {
      title: this.concert.title,
      artists: artistNames,
      genre: this.concert.genre[0],
      venue: this.concert.venue.name,
      date: this.concert.date,
    };

    this.blueprintService.generateDescription(requestData).subscribe({
      next: (response) => {
        this.concert.description = response.data.description;
        this.success = 'Opis uspešno generiran z AI!';
        this.aiGeneratingDescription = false;
        // Pobrišemo success sporočilo po 3 sekundah
        setTimeout(() => {
          this.success = null;
        }, 3000);
      },
      error: (err) => {
        this.error = err.error?.message || 'Napaka pri generiranju opisa. Poskusite ponovno.';
        this.aiGeneratingDescription = false;
      },
    });
  }

  generateProgram() {
    this.error = null;

    // Validacija obveznih polj
    if (this.concert.genre.length === 0) {
      this.error = 'Najprej izberite žanr koncerta.';
      return;
    }
    if (!this.concert.venue.name) {
      this.error = 'Najprej vnesite lokacijo koncerta.';
      return;
    }

    // Preveri transport
    if (this.concert.transportOptions.length === 0) {
      this.error =
        'Najprej dodajte vsaj eno prevozno možnost (ali vnesite "lastni prevoz" če prevoz ni organiziran).';
      return;
    }

    this.aiGeneratingProgram = true;

    // Pripravimo transportOptions in stops
    const transportTypes = this.concert.transportOptions.map((t) => t.lineName || 'avtobus');

    // Zberi vse postaje z lokacijami in časi
    const allStops = this.concert.transportOptions.flatMap((transport) =>
      transport.stops.map((stop) => ({
        city: stop.city,
        address: stop.address,
        time: stop.departureTime,
      })),
    );

    const requestData = {
      genre: this.concert.genre[0],
      venue: `${this.concert.venue.name}, ${this.concert.venue.city}`,
      transportOptions: transportTypes,
      stops: allStops,
    };

    this.blueprintService.generateProgram(requestData).subscribe({
      next: (response) => {
        this.concert.program = response.data.program;
        this.success = `Program uspešno generiran z AI! (Uporabili podobni programi: ${response.data.similarBlueprints
          .map((b) => b.name)
          .slice(0, 2)
          .join(', ')})`;
        this.aiGeneratingProgram = false;
        setTimeout(() => {
          this.success = null;
        }, 5000);
      },
      error: (err) => {
        this.error = err.error?.message || 'Napaka pri generiranju programa. Poskusite ponovno.';
        this.aiGeneratingProgram = false;
      },
    });
  }

  resetForm() {
    this.concert = {
      title: '',
      description: '',
      program: '',
      date: '',
      status: 'active',
      featured: false,
      genre: [],
      venue: {
        name: '',
        address: '',
        city: '',
        country: '',
        coordinates: { lat: 0, lng: 0 },
      },
      artists: [],
      ticketTypes: [],
      transportOptions: [],
    };
    this.imageFile = null;
    this.imagePreview = null;
    this.coordinatesInput = '';
    this.error = null;
    this.success = null;
    this.addTicketType();
  }
}
