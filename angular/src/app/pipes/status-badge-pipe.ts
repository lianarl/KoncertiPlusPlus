import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'statusBadge',
  standalone: true,
})
export class StatusBadgePipe implements PipeTransform {
  transform(status: string | null | undefined): string {
    const statusMap: { [key: string]: string } = {
      active: 'bg-success',
      inactive: 'bg-secondary',
      blocked: 'bg-danger',
      pending: 'bg-warning',
      valid: 'bg-success',
      used: 'bg-secondary',
      cancelled: 'bg-danger',
      expired: 'bg-warning',
    };
    return statusMap[status || ''] || 'bg-secondary';
  }
}
