import { Component } from '@angular/core';
import { CommonModule, UpperCasePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { MinimalLayout } from '../../layouts/minimal-layout/minimal-layout';
import { AuthService } from '../../../services/auth-services';
import { ethers } from 'ethers';

type Concert = any;

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MinimalLayout, UpperCasePipe],
  templateUrl: 'checkout.html',
})
export class Checkout {
  // IDs iz URL
  concertId = '';
  ticketTypeId = '';
  transportOptionId: string | null = null;

  // data
  loading = true;
  paying = false;
  error = '';

  concert: Concert | null = null;
  ticketType: any | null = null;
  transportOption: any | null = null;

  quantity = 1;

  // UI state
  stripeTermsAccepted = false;
  blockchainTermsAccepted = false;
  useLoyalty = false;

  // Blockchain state
  blockchainProcessing = false;
  ethPrice: number | null = null;
  ethAmount: number | null = null;

  // Loyalty state
  loyaltyPoints = 0; // vse točke userja
  loyaltyPointsToUse = 0; // koliko jih bo porabil (slider/input)
  loyaltyLoading = false;
  isLoggedIn = false;

  // Minimalno plačilo (da Stripe ne dobi 0€)
  readonly MIN_PAYABLE_CENTS = 50; // 0.50 €

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly http: HttpClient,
    private readonly auth: AuthService,
  ) {
    this.readQueryParams();
    this.loadConcert();
    this.loadLoyaltyPoints();
    this.loadEthPrice();
  }

  private readQueryParams(): void {
    const qp = this.route.snapshot.queryParamMap;

    this.concertId = qp.get('concertId') || '';
    this.ticketTypeId = qp.get('ticketTypeId') || '';
    this.transportOptionId = qp.get('transportOptionId'); // lahko null
    const q = Number(qp.get('quantity') || '1');
    this.quantity = Number.isInteger(q) ? Math.max(1, Math.min(10, q)) : 1;

    if (!this.concertId || !this.ticketTypeId) {
      this.error = 'Manjkajo parametri v URL (concertId, ticketTypeId).';
      this.loading = false;
    }
  }

  private loadConcert(): void {
    if (this.error) return;

    this.loading = true;
    this.http.get(`${environment.apiUrl}/concerts/${this.concertId}`).subscribe({
      next: (res: any) => {
        const c = res?.concert ?? res;
        this.concert = c;

        this.ticketType =
          (c?.ticketTypes || []).find((t: any) => String(t._id) === String(this.ticketTypeId)) ||
          null;

        this.transportOption = this.transportOptionId
          ? (c?.transportOptions || []).find(
              (t: any) => String(t._id) === String(this.transportOptionId),
            ) || null
          : null;

        if (!this.ticketType) {
          this.error = 'Izbrani tip vstopnice ne obstaja.';
        }

        this.loading = false;

        // če se cene spremenijo, prilagodi max točk
        this.clampLoyaltyToUse();
      },
      error: (err) => {
        this.error = err?.error?.message || 'Napaka pri nalaganju koncerta.';
        this.loading = false;
      },
    });
  }

  private loadLoyaltyPoints(): void {
    const token = this.auth.getToken() || localStorage.getItem('jwt_token');
    if (!token) {
      this.isLoggedIn = false;
      this.loyaltyPoints = 0;
      this.useLoyalty = false;
      this.loyaltyPointsToUse = 0;
      return;
    }

    this.isLoggedIn = true;
    this.loyaltyLoading = true;

    const headers = new HttpHeaders({ Authorization: `Bearer ${token}` });

    // ✅ tvoj endpoint vrača { success: true, data: { ..., loyaltyPoints: X } }
    this.http.get(`${environment.apiUrl}/users/me`, { headers }).subscribe({
      next: (res: any) => {
        this.loyaltyPoints = Number(res?.data?.loyaltyPoints || 0);
        this.loyaltyLoading = false;

        if (this.loyaltyPoints <= 0) {
          this.useLoyalty = false;
          this.loyaltyPointsToUse = 0;
        }

        this.clampLoyaltyToUse();
      },
      error: () => {
        this.loyaltyPoints = 0;
        this.useLoyalty = false;
        this.loyaltyPointsToUse = 0;
        this.loyaltyLoading = false;
      },
    });
  }

  clampQty(): void {
    const q = Number(this.quantity);
    if (!Number.isFinite(q)) this.quantity = 1;
    this.quantity = Math.max(1, Math.min(10, Math.trunc(this.quantity)));
    this.calculateEthAmount(); // Preračunaj ETH vrednost
  }

  // Cene iz DB (centi)
  get unitTicketCents(): number {
    const price = Number(this.ticketType?.price ?? 0);
    return Math.round(price * 100);
  }

  get unitTransportCents(): number {
    if (!this.transportOption) return 0;
    const price = Number(this.transportOption?.price ?? 0);
    return Math.round(price * 100);
  }

  get subtotalCents(): number {
    return (this.unitTicketCents + this.unitTransportCents) * this.quantity;
  }

  // ✅ max točk, ki jih lahko uporabiš (1 točka = 1 cent), da ostane vsaj MIN_PAYABLE_CENTS
  get maxUsableLoyaltyPoints(): number {
    if (!this.isLoggedIn) return 0;
    const maxByPrice = Math.max(0, this.subtotalCents - this.MIN_PAYABLE_CENTS);
    return Math.max(0, Math.min(this.loyaltyPoints, maxByPrice));
  }

  // ✅ dejanski popust v centih
  get loyaltyDiscountCents(): number {
    if (!this.useLoyalty) return 0;
    if (!this.isLoggedIn) return 0;
    return Math.max(0, Math.min(this.loyaltyPointsToUse, this.maxUsableLoyaltyPoints));
  }

  get totalAfterDiscountCents(): number {
    // maxUsableLoyaltyPoints že poskrbi, da ne pade pod MIN_PAYABLE_CENTS
    return Math.max(0, this.subtotalCents - this.loyaltyDiscountCents);
  }

  // kličemo iz template-a
  onToggleLoyalty(): void {
    if (!this.useLoyalty) {
      this.loyaltyPointsToUse = 0;
      return;
    }

    // če prižge in je 0, default nastavi na max (da user takoj vidi efekt)
    if (this.loyaltyPointsToUse <= 0) {
      this.loyaltyPointsToUse = this.maxUsableLoyaltyPoints;
    }

    this.clampLoyaltyToUse();
  }

  // kličemo iz template-a
  clampLoyaltyToUse(): void {
    // če ni prijavljen ali nima točk → reset
    if (!this.isLoggedIn || this.loyaltyPoints <= 0 || this.maxUsableLoyaltyPoints <= 0) {
      this.useLoyalty = false;
      this.loyaltyPointsToUse = 0;
      this.calculateEthAmount(); // Preračunaj ETH vrednost
      return;
    }

    if (!this.useLoyalty) {
      this.loyaltyPointsToUse = 0;
      this.calculateEthAmount(); // Preračunaj ETH vrednost
      return;
    }

    const v = Number(this.loyaltyPointsToUse);
    if (!Number.isFinite(v)) this.loyaltyPointsToUse = 0;

    this.loyaltyPointsToUse = Math.trunc(this.loyaltyPointsToUse);
    this.loyaltyPointsToUse = Math.max(
      0,
      Math.min(this.maxUsableLoyaltyPoints, this.loyaltyPointsToUse),
    );

    this.calculateEthAmount(); // Preračunaj ETH vrednost
  }

  formatEurFromCents(cents: number): string {
    return new Intl.NumberFormat('sl-SI', { style: 'currency', currency: 'EUR' }).format(
      (cents || 0) / 100,
    );
  }

  payWithStripe(): void {
    this.error = '';
    this.clampQty();
    this.clampLoyaltyToUse();

    if (!this.stripeTermsAccepted) {
      this.error = 'Najprej potrdi pogoje uporabe.';
      return;
    }

    const token = this.auth.getToken() || localStorage.getItem('jwt_token');
    if (!token) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }

    this.paying = true;

    const headers = new HttpHeaders({ Authorization: `Bearer ${token}` });

    const body: any = {
      concertId: this.concertId,
      ticketTypeId: this.ticketTypeId,
      quantity: this.quantity,

      // ✅ loyalty
      useLoyalty: !!this.useLoyalty,
      loyaltyPointsToUse: this.useLoyalty ? this.loyaltyPointsToUse : 0,
    };

    // optional transport
    if (this.transportOptionId) body.transportOptionId = this.transportOptionId;

    this.http.post(`${environment.apiUrl}/payments/checkout`, body, { headers }).subscribe({
      next: (res: any) => {
        const url = res?.url;
        if (!url) {
          this.error = 'Ni Stripe URL-ja v odgovoru.';
          this.paying = false;
          return;
        }
        window.location.href = url;
      },
      error: (err) => {
        this.error = err?.error?.message || 'Napaka pri ustvarjanju Stripe checkout seje.';
        this.paying = false;
      },
    });
  }

  // ========================================
  // BLOCKCHAIN PAYMENT IMPLEMENTATION
  // ========================================

  private loadEthPrice(): void {
    this.http.get(`${environment.apiUrl}/blockchain/eth-price`).subscribe({
      next: (res: any) => {
        this.ethPrice = res?.data?.ethPrice || null;
        this.calculateEthAmount();
      },
      error: (err) => {
        console.error('Error loading ETH price:', err);
        // Fallback cena za testiranje
        this.ethPrice = 2500;
        this.calculateEthAmount();
      },
    });
  }

  private calculateEthAmount(): void {
    if (!this.ethPrice || this.totalAfterDiscountCents <= 0) {
      this.ethAmount = null;
      return;
    }

    const eurAmount = this.totalAfterDiscountCents / 100; // centi → EUR
    this.ethAmount = eurAmount / this.ethPrice;
  }

  async payWithBlockchain(): Promise<void> {
    this.error = '';
    this.clampQty();
    this.clampLoyaltyToUse();

    if (!this.blockchainTermsAccepted) {
      this.error = 'Najprej potrdi pogoje uporabe.';
      return;
    }

    const token = this.auth.getToken() || localStorage.getItem('jwt_token');
    if (!token) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      return;
    }

    this.blockchainProcessing = true;

    try {
      // 1. Preveri če je MetaMask nameščen
      if (typeof (window as any).ethereum === 'undefined') {
        throw new Error('MetaMask ni nameščen! Namestite MetaMask extension.');
      }

      const ethereum = (window as any).ethereum;

      // 2. Pridobi contract info iz backend-a
      const contractInfoRes: any = await this.http
        .get(`${environment.apiUrl}/blockchain/contract-info`)
        .toPromise();

      if (!contractInfoRes?.success) {
        throw new Error('Smart contract še ni nameščen. Najprej deploy-ajte contract.');
      }

      const { contractAddress, contractABI } = contractInfoRes.data;

      // 3. Zahtevaj povezavo z MetaMask in ustvari ethers provider
      await ethereum.request({ method: 'eth_requestAccounts' });

      const provider = new ethers.BrowserProvider(ethereum);
      const signer = await provider.getSigner();
      const userAddress = await signer.getAddress();

      console.log('🦊 Connected wallet:', userAddress);

      // 3b. Preveri in preklopi na Hardhat Localhost network
      const hardhatChainId = '0x7a69'; // 31337 v hex

      try {
        await ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: hardhatChainId }],
        });
      } catch (switchError: any) {
        // Če network ne obstaja (error code 4902), ga dodaj
        if (switchError.code === 4902) {
          await ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: hardhatChainId,
                chainName: 'Hardhat Local',
                nativeCurrency: {
                  name: 'Ether',
                  symbol: 'ETH',
                  decimals: 18,
                },
                rpcUrls: ['http://127.0.0.1:8545'],
                blockExplorerUrls: null,
              },
            ],
          });
        } else {
          throw switchError;
        }
      }

      console.log('✅ MetaMask switched to Hardhat localhost');

      // 4. Preveri če je uporabnik povezal ta wallet v profilu
      const headers = new HttpHeaders({ Authorization: `Bearer ${token}` });
      const userProfileRes: any = await this.http
        .get(`${environment.apiUrl}/users/me`, { headers })
        .toPromise();

      const profileWallet = userProfileRes?.data?.user?.blockchainWallet;
      if (!profileWallet || profileWallet.toLowerCase() !== userAddress.toLowerCase()) {
        throw new Error(
          'Ta MetaMask denarnica ni povezana z vašim profilom. Najprej povežite denarnico na strani profila.',
        );
      }

      // 5. Izračunaj ETH vrednost
      if (!this.ethAmount) {
        throw new Error('Ni mogoče izračunati ETH vrednosti.');
      }

      const ethAmountStr = this.ethAmount.toFixed(6);
      console.log(
        `💰 Total: €${(this.totalAfterDiscountCents / 100).toFixed(2)} = ${ethAmountStr} ETH`,
      );

      // 6. Potrdi transakcijo z uporabnikom
      const confirmed = confirm(
        `Plačilo z MetaMask:\n\n` +
          `Skupaj: ${ethAmountStr} ETH (€${(this.totalAfterDiscountCents / 100).toFixed(2)})\n` +
          `Koncert: ${this.concert?.title}\n` +
          `Količina: ${this.quantity}x ${this.ticketType?.type}\n\n` +
          `Ali želite nadaljevati?`,
      );

      if (!confirmed) {
        this.blockchainProcessing = false;
        return;
      }

      // 7. Ustvari ethers contract instance
      const contract = new ethers.Contract(contractAddress, contractABI, signer);

      // 8. Pošlji transakcijo na contract
      console.log('📤 Sending transaction to contract:', contractAddress);

      const tx = await contract['purchaseTicket'](this.concertId, BigInt(this.quantity), {
        value: ethers.parseEther(ethAmountStr),
      });

      console.log('✅ Transaction sent:', tx.hash);
      alert(`Transakcija poslana!\n\nTX Hash: ${tx.hash}\n\nPočakajte potrditev...`);

      // 9. Počakaj na potrditev transakcije
      const receipt = await tx.wait();
      console.log('✅ Transaction confirmed in block:', receipt?.blockNumber);

      if (receipt.status !== 1) {
        throw new Error('Transakcija ni bila uspešna na blockchain-u.');
      }

      // 10. Poslušaj za TicketPurchased event
      console.log('👂 Listening for TicketPurchased event...');
      const ticketPurchasedEvent = receipt.logs.find((log: any) => {
        try {
          const parsedLog = contract.interface.parseLog(log);
          return parsedLog?.name === 'TicketPurchased';
        } catch {
          return false;
        }
      });

      if (ticketPurchasedEvent) {
        const parsedEvent = contract.interface.parseLog(ticketPurchasedEvent);
        console.log('🎫 TicketPurchased Event:', {
          ticketId: parsedEvent?.args[0]?.toString(),
          buyer: parsedEvent?.args[1],
          concertId: parsedEvent?.args[2],
          quantity: parsedEvent?.args[3]?.toString(),
          amountPaid: ethers.formatEther(parsedEvent?.args[4]),
        });
      }

      // 11. Backend verifikacija in ustvarjanje ticketa
      console.log('🔍 Verifying transaction on backend...');

      const verifyRes: any = await this.http
        .post(
          `${environment.apiUrl}/blockchain/verify-transaction`,
          {
            txHash: tx.hash,
            concertId: this.concertId,
            quantity: this.quantity,
            ticketType: this.ticketTypeId,
            useLoyalty: this.useLoyalty,
            loyaltyPointsToUse: this.useLoyalty ? this.loyaltyPointsToUse : 0,
          },
          { headers },
        )
        .toPromise();

      if (!verifyRes?.success) {
        throw new Error(verifyRes?.message || 'Napaka pri verifikaciji transakcije.');
      }

      console.log('✅ Ticket created:', verifyRes.data);

      // 12. Redirect na profile page z tickets tab
      alert('🎉 Plačilo uspešno! Vstopnica je bila ustvarjena.');
      this.router.navigate(['/profile-view'], {
        fragment: 'tickets',
      });
    } catch (error: any) {
      console.error('❌ Blockchain payment error:', error);

      if (error.code === 4001 || error.code === 'ACTION_REJECTED') {
        this.error = 'Transakcija zavrnjena v MetaMask.';
      } else if (error.message) {
        this.error = error.message;
      } else {
        this.error = 'Napaka pri blockchain plačilu. Preverite konzolo za več informacij.';
      }

      this.blockchainProcessing = false;
    }
  }

  get arrangementText(): string {
    if (this.transportOption) return 'Vstopnica + prevoz';
    return 'Samo vstopnica';
  }

  get departureCity(): string {
    const stops = this.transportOption?.stops || [];
    const first = stops.find((s: any) => s?.order === 1) || stops[0];
    return first?.city || '-';
  }
}
