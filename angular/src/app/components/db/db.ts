import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { DbService } from '../../services/db-services';

@Component({
  selector: 'app-db',
  standalone: true,
  imports: [RouterLink, CommonModule],
  templateUrl: './db.html',
  styleUrls: ['./db.css'],
})
export class DbComponent {
  loading = false;
  message = '';
  messageType: 'success' | 'error' = 'success';

  constructor(private dbService: DbService) {}

  // Izbriši vse podatke
  resetDatabase(): void {
    if (
      !confirm('Ali ste prepričani, da želite izbrisati VSE podatke? Ta operacija je nepovratna!')
    ) {
      return;
    }

    this.loading = true;
    this.dbService.resetDatabase().subscribe({
      next: (res) => {
        this.showMessage('✅ ' + res.message, 'success');
        this.loading = false;
      },
      error: (err) => {
        this.showMessage('❌ ' + (err.error?.message || 'Napaka pri brisanju'), 'error');
        this.loading = false;
      },
    });
  }

  // Uvozi začetne podatke (random)
  importData(): void {
    if (
      !confirm(
        'Ali želite uvoziti RANDOM generirane podatke? Vsi obstoječi podatki bodo izbrisani!',
      )
    ) {
      return;
    }

    this.loading = true;
    this.dbService.importData().subscribe({
      next: (res) => {
        this.showMessage('✅ ' + res.message, 'success');
        this.loading = false;
      },
      error: (err) => {
        this.showMessage('❌ ' + (err.error?.message || 'Napaka pri uvozu'), 'error');
        this.loading = false;
      },
    });
  }

  // Uvozi hard-coded podatke
  importHardcodedData(): void {
    if (!confirm('Ali želite uvoziti HARD-CODED podatke? Vsi obstoječi podatki bodo izbrisani!')) {
      return;
    }

    this.loading = true;
    this.dbService.importHardcodedData().subscribe({
      next: (res) => {
        this.showMessage('✅ ' + res.message, 'success');
        this.loading = false;
      },
      error: (err) => {
        this.showMessage(
          '❌ ' + (err.error?.message || 'Napaka pri uvozu hard-coded podatkov'),
          'error',
        );
        this.loading = false;
      },
    });
  }

  // Prikaži sporočilo
  private showMessage(text: string, type: 'success' | 'error'): void {
    this.message = text;
    this.messageType = type;

    // Skrij sporočilo po 5 sekundah
    setTimeout(() => {
      this.message = '';
    }, 5000);
  }
}
