import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'numberFormat',
  standalone: true,
})
export class NumberFormatPipe implements PipeTransform {
  transform(value: number | null | undefined, locale: string = 'sl-SI'): string {
    if (value === null || value === undefined) return '0';
    return value.toLocaleString(locale);
  }
}
