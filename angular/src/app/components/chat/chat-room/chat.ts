import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from '../../../services/message-services';
import { AuthService } from '../../../services/auth-services';
import { Message } from '../../../classes/message';
import { SocketService } from '../../../services/socket-services';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chat.html',
})
export class ChatComponent implements OnInit, OnDestroy {
  messages: Message[] = [];
  newMessage: string = '';
  concertId: string = '';
  currentUserId: string = '';
  currentUsername: string = '';
  concertTitle: string = 'Klepet';
  loading: boolean = false;
  error: string = '';
  loadingOlder: boolean = false;
  noMoreMessages: boolean = false;
  //concertDate: Date | null = null;

  private newMessageSub?: Subscription;
  private deleteMessageSub?: Subscription;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly messageService: MessageService,
    private readonly authService: AuthService,
    private readonly socketService: SocketService,
    private readonly location: Location,
  ) {}

  ngOnInit(): void {
    // 1. NAJPREJ nastavi currentUserId (iz JWT)
    const user = this.authService.getCurrentUser();

    if (!user || !user.id) {
      console.error('❌ User not authenticated');
      this.router.navigate(['/login']);
      return;
    }

    this.currentUserId = user.id;
    this.currentUsername = user.username || user.email || 'Unknown';

    console.log('Current User ID:', this.currentUserId);
    console.log('Current Username:', this.currentUsername);
    this.concertId = this.route.snapshot.params['concertId'];

    if (!this.concertId) {
      console.error('Concert ID missing');
      this.error = 'Neveljaven concert ID';
      return;
    }

    console.log('Concert ID:', this.concertId);

    /*
    this.loadConcertInfo();
   */

    // 3. Socket.IO connect
    this.socketService.connect();
    this.socketService.joinConcertRoom(this.concertId, false);

    // 4. Setup listeners
    this.setupSocketListeners();

    // 5. Load messages (currentUserId je že nastavljen!)
    this.loadMessages();
  }

  ngOnDestroy(): void {
    // Cleanup
    this.socketService.leaveConcertRoom(this.concertId, false);
    this.socketService.disconnect();

    // Unsubscribe
    this.newMessageSub?.unsubscribe();
    this.deleteMessageSub?.unsubscribe();
  }

  onScroll(event: any): void {
    const element = event.target;

    if (element.scrollTop === 0 && !this.loadingOlder && !this.noMoreMessages) {
      this.loadOlderMessages();
    }
  }

  private setupSocketListeners(): void {
    // Poslušaj nova sporočila v real-time
    this.newMessageSub = this.socketService.onNewMessage().subscribe({
      next: (data: any) => {
        console.log('Real-time new message:', data);

        // Pretvori v Message objekt
        const newMsg: Message = {
          _id: data._id,
          concert: data.concert,
          user: data.user,
          concertTitle: data.concertTitle || 'Unknown Concert',
          username: data.username || 'Anonymous',
          userImage: data.userImage,
          message: data.message,
          timestamp: new Date(data.timestamp),
        };

        console.log('Converted message:', newMsg);

        // Dodaj sporočilo v seznam (samo če ga še ni)
        if (!this.messages.find((m) => m._id === newMsg._id)) {
          this.messages.push(newMsg);
          setTimeout(() => this.scrollToBottom(), 100);
        }
      },
      error: (err) => console.error('Socket error (new message):', err),
    });

    // Poslušaj izbrisana sporočila
    this.deleteMessageSub = this.socketService.onDeleteMessage().subscribe({
      next: (data: { messageId: string }) => {
        console.log('Real-time delete message:', data.messageId);

        // Odstrani sporočilo iz seznama
        this.messages = this.messages.filter((m) => m._id !== data.messageId);
      },
      error: (err) => console.error('Socket error (delete message):', err),
    });
  }

  loadMessages(silent: boolean = false): void {
    console.log('🔍 Loading messages for concert:', this.concertId);
    if (!silent) {
      this.loading = true;
    }
    this.error = '';

    this.messageService.getMessages(this.concertId).subscribe({
      next: (data) => {
        console.log('API Response:', data);

        // Preveri prvo sporočilo
        if (data.length > 0) {
          console.log('First message:', data[0]);
          console.log('First message user:', data[0].user);
        }
        // Nastavis iz prvega message, ker itak prvega generiras hardcoded ko se ustvari koncert, glej admin add concert
        if (data.length > 0 && data[0].concertTitle) {
          this.concertTitle = data[0].concertTitle;
          //this.concertDate = new Date(data[0].concertDate);
          console.log('Concert title from messages:', this.concertTitle);
        }

        this.messages = data.map((msg: any) => ({
          _id: msg._id,
          concert: msg.concert,
          concertTitle: msg.concertTitle,
          user: msg.user,
          username: msg.username,
          userImage: msg.userImage,
          message: msg.message,
          timestamp: new Date(msg.timestamp),
        }));

        console.log('Normalized messages:', this.messages);

        this.loading = false;
        setTimeout(() => this.scrollToBottom(), 100);
      },
      error: (err) => {
        console.error('Load messages error:', err);
        this.loading = false;

        // Če uporabnik nima dostopa (403), preusmeri na profile
        if (err.message?.includes('Nimate dostopa')) {
          this.error = 'Nimate dostopa do tega klepeta. Kupite vstopnico za ta koncert. 😉😉😉';
          setTimeout(() => {
            this.router.navigate(['/profile']);
          }, 2000);
        } else {
          this.error = 'Napaka pri nalaganju sporočil: ' + err.message;
        }
      },
    });
  }

  loadOlderMessages(): void {
    if (this.messages.length === 0 || this.noMoreMessages || this.loadingOlder) {
      return;
    }

    const chatWindow = document.querySelector('.chat-window') as HTMLElement;
    if (!chatWindow) return;

    const oldScrollHeight = chatWindow.scrollHeight;
    const oldestTimestamp = this.messages[0].timestamp;

    this.loadingOlder = true;

    this.messageService.getMessages(this.concertId, oldestTimestamp).subscribe({
      next: (olderMsgs) => {
        // Ni več sporočil v bazi
        if (!olderMsgs || olderMsgs.length === 0) {
          this.noMoreMessages = true;
          this.loadingOlder = false;
          return;
        }

        // Prepend sporočila
        this.messages = [...olderMsgs, ...this.messages];
        this.loadingOlder = false;

        // Ohranjaj isto pozicijo
        setTimeout(() => {
          const newScrollHeight = chatWindow.scrollHeight;
          chatWindow.scrollTop = newScrollHeight - oldScrollHeight;
        }, 50);
      },
      error: (err) => {
        console.error('Error loading older messages:', err);
        this.loadingOlder = false;
      },
    });
  }

  sendMessage(): void {
    if (!this.newMessage.trim()) {
      return;
    }

    const message: Partial<Message> = {
      concert: this.concertId,
      user: this.currentUserId,
      message: this.newMessage.trim(),
    };

    this.messageService.createMessage(message).subscribe({
      next: (createdMessage) => {
        console.log('✅ Message sent to server:', createdMessage);

        // Počisti input
        this.newMessage = '';

        // Socket.IO bo avtomatsko dodal sporočilo prek newConcertMessage eventa
      },
      error: (err) => {
        console.error('Send message error:', err);

        // Če uporabnik nima dostopa (403), preusmeri na profile
        if (err.message?.includes('Nimate dostopa')) {
          this.error = 'Nimate dostopa do tega klepeta. Kupite vstopnico za ta koncert.';
          setTimeout(() => {
            this.router.navigate(['/profile']);
          }, 2000);
        } else {
          this.error = 'Napaka pri pošiljanju: ' + err.message;
        }
      },
    });
  }

  deleteMessage(messageId: string): void {
    if (!confirm('Ali ste prepričani, da želite izbrisati to sporočilo?')) {
      return;
    }

    this.messageService.deleteMessage(messageId).subscribe({
      next: () => {
        console.log('✅ Message deleted successfully');
        // Socket.IO bo avtomatsko odstranil sporočilo prek deleteConcertMessage eventa
      },
      error: (err) => {
        this.error = 'Napaka pri brisanju: ' + err.message;
        console.error('Delete message error:', err);
      },
    });
  }

  isMyMessage(message: Message): boolean {
    const isMine = message.user === this.currentUserId;

    // Debug log
    console.log('isMyMessage:', {
      messageUser: message.user,
      currentUserId: this.currentUserId,
      isMine: isMine,
    });

    return isMine;
  }

  goBack(): void {
    // Uporabi Location storitev za premik nazaj v zgodovini brskalnika
    this.location.back();
  }
  private scrollToBottom(): void {
    const chatWindow = document.querySelector('.chat-window') as HTMLElement;
    if (chatWindow) {
      chatWindow.scrollTop = chatWindow.scrollHeight;
    }
  }
}
