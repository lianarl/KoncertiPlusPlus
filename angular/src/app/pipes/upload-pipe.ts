import { Pipe, PipeTransform } from '@angular/core';
import { environment } from '../../environments/environment';

@Pipe({
  name: 'imageUrl',
  standalone: true,
})
export class ImageUrlPipe implements PipeTransform {
  transform(relativePath: string | undefined): string {
    if (!relativePath) {
      return '/img/default-avatar.png';
    }

    // Če je že polni URL, vrni direktno
    if (relativePath.startsWith('http://') || relativePath.startsWith('https://')) {
      return relativePath;
    }

    // Pretvori relativno pot v polni URL
    return `${environment.apiUrl}${relativePath}`;
  }
}
