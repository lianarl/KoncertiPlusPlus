import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class SocketService {
  private socket: Socket | null = null;
  // Socket.IO se mora povezati na backend server (3000)
  private readonly SOCKET_URL = environment.socketUrl || 'https://koncerti.live';

  constructor() {}

  // Poveži se na Socket.IO server
  connect(): void {
    if (this.socket?.connected) {
      console.log('Already connected to Socket.IO');
      return;
    }

    console.log('Connecting to Socket.IO server:', this.SOCKET_URL);
    const token = localStorage.getItem('jwt_token');

    this.socket = io(this.SOCKET_URL, {
      transports: ['websocket', 'polling'], // Pomembno: poskusi websocket first
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      auth: { token: token },
    });

    this.socket.on('connect', () => {
      console.log('Connected to Socket.IO server:', this.socket?.id);
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket.IO connection error:', error);
    });

    this.socket.on('disconnect', (reason) => {
      console.log('Disconnected from Socket.IO:', reason);
    });
  }

  reconnect(): void {
    console.log('Reconnecting Socket.IO with new JWT token...');
    this.disconnect();

    // Počakaj 500ms pred reconnect (da se socket pravilno zapre)
    setTimeout(() => {
      this.connect();
    }, 500);
  }

  disconnect(): void {
    if (this.socket) {
      console.log('Disconnecting from Socket.IO');
      this.socket.disconnect();
      this.socket = null;
    }
  }

  // spremeba za socket service
  // Dodali smo /vip route in potem bi naredili novo chat komponento in imeli dva locena chata

  joinConcertRoom(concertId: string, vip: boolean): void {
    if (!this.socket) {
      console.error('Socket not connected, cannot join room');
      return;
    }
    if (vip) {
      console.log('Joining concert room:', concertId);
      this.socket.emit('joinConcertRoomVip', concertId + 'VIP');
    }

    console.log('Joining concert room:', concertId);
    this.socket.emit('joinConcertRoom', concertId);
  }

  leaveConcertRoom(concertId: string, vip: boolean): void {
    if (!this.socket) {
      console.error('Socket not connected, cannot leave room');
      return;
    }

    if (vip) {
      console.log('Joining concert room:', concertId);
      this.socket.emit('joinConcertRoomVip', concertId + 'VIP');
    }

    console.log('Leaving concert room:', concertId);
    this.socket.emit('leaveConcertRoom', concertId);
  }

  // Poslušaj nova sporočila
  onNewMessage(): Observable<any> {
    return new Observable((observer) => {
      if (!this.socket) {
        observer.error('Socket not connected');
        return;
      }

      this.socket.on('newConcertMessage', (data) => {
        console.log('📨 Socket.IO received newConcertMessage:', data);
        observer.next(data);
      });

      // Cleanup
      return () => {
        this.socket?.off('newConcertMessage');
      };
    });
  }

  // Poslušaj izbrisana sporočila
  onDeleteMessage(): Observable<any> {
    return new Observable((observer) => {
      if (!this.socket) {
        observer.error('Socket not connected');
        return;
      }

      this.socket.on('deleteConcertMessage', (data) => {
        console.log('🗑️ Socket.IO received deleteConcertMessage:', data);
        observer.next(data);
      });

      // Cleanup
      return () => {
        this.socket?.off('deleteConcertMessage');
      };
    });
  }
}
