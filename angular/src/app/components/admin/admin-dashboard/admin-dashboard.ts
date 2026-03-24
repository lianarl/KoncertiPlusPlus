import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { AnalyticsService, AnalyticsData } from '../../../services/analytics-service';
import { PriceFormatPipe } from '../../../pipes/price-format-pipe';
import { NumberFormatPipe } from '../../../pipes/number-format-pipe';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartData } from 'chart.js';
import { AdminSidebarComponent } from '../shared/admin-sidebar.component';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    RouterLink,
    CommonModule,
    PriceFormatPipe,
    NumberFormatPipe,
    BaseChartDirective,
    AdminSidebarComponent,
  ],
  templateUrl: 'admin-dashboard.html',
})
export class AdminDashboard implements OnInit {
  analytics: AnalyticsData | null = null;
  loading = true;
  error = '';

  // Blockchain state
  contractBalance: any = null;
  loadingBalance = false;
  withdrawing = false;
  withdrawError = '';
  withdrawSuccess = '';

  // NG2-Charts configuration
  public lineChartData: ChartData<'line'> = {
    labels: ['Jun', 'Jul', 'Avg', 'Sep', 'Okt', 'Nov', 'Dec'],
    datasets: [
      {
        data: [1200, 1900, 2100, 1800, 2400, 2100, 2800],
        label: 'Prodaja (€)',
        borderColor: 'rgb(75, 192, 192)',
        backgroundColor: 'rgba(75, 192, 192, 0.2)',
        tension: 0.4,
        fill: true,
        yAxisID: 'y',
      },
      {
        data: [45, 78, 92, 67, 103, 89, 115],
        label: 'Vstopnice',
        borderColor: 'rgb(255, 99, 132)',
        backgroundColor: 'rgba(255, 99, 132, 0.2)',
        tension: 0.4,
        fill: true,
        yAxisID: 'y1',
      },
    ],
  };

  public lineChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: true,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    plugins: {
      legend: {
        display: true,
        position: 'top',
      },
      title: {
        display: true,
        text: 'Prodaja in vstopnice po mesecih',
      },
    },
    scales: {
      y: {
        type: 'linear',
        display: true,
        position: 'left',
        title: {
          display: true,
          text: 'Prihodki (€)',
        },
        ticks: {
          callback: function (value) {
            return value + ' €';
          },
        },
      },
      y1: {
        type: 'linear',
        display: true,
        position: 'right',
        title: {
          display: true,
          text: 'Število vstopnic',
        },
        grid: {
          drawOnChartArea: false,
        },
      },
    },
  };

  constructor(
    private readonly analyticsService: AnalyticsService,
    private readonly http: HttpClient,
  ) {}

  ngOnInit(): void {
    this.loadAnalytics();
    this.loadContractBalance();
  }

  loadAnalytics(): void {
    this.loading = true;
    this.analyticsService.getCumulativeAnalytics().subscribe({
      next: (data) => {
        this.analytics = data;
        this.loading = false;
        // Naloži mesečne podatke za chart
        this.loadMonthlyDataForChart();
      },
      error: (err) => {
        console.error('Error loading analytics:', err);
        this.error = 'Napaka pri nalaganju analytics podatkov';
        this.loading = false;
        // Prikaži mock podatke za demo
        this.loadMockAnalytics();
      },
    });
  }

  loadMonthlyDataForChart(): void {
    this.analyticsService.getAnalyticsByTimeframe('monthly').subscribe({
      next: (monthlyData) => {
        // Pripravi podatke za chart
        const labels = monthlyData.map((d) => {
          const date = new Date(d.date);
          return date.toLocaleDateString('sl-SI', { month: 'short', year: '2-digit' });
        });

        const revenueData = monthlyData.map((d) => d.revenue);
        const ticketsData = monthlyData.map((d) => d.ticketsSold);

        // Posodobi chart podatke
        this.lineChartData = {
          labels: labels,
          datasets: [
            {
              data: revenueData,
              label: 'Prodaja (€)',
              borderColor: 'rgb(75, 192, 192)',
              backgroundColor: 'rgba(75, 192, 192, 0.2)',
              tension: 0.4,
              fill: true,
              yAxisID: 'y',
            },
            {
              data: ticketsData,
              label: 'Vstopnice',
              borderColor: 'rgb(255, 99, 132)',
              backgroundColor: 'rgba(255, 99, 132, 0.2)',
              tension: 0.4,
              fill: true,
              yAxisID: 'y1',
            },
          ],
        };
      },
      error: (err) => {
        console.error('Error loading monthly analytics:', err);
        // Obdrži mock podatke
      },
    });
  }

  loadMockAnalytics(): void {
    this.analytics = {
      _id: 'mock',
      date: new Date(),
      totalUsers: 135,
      activeUsers: 89,
      totalConcerts: 18,
      activeConcerts: 12,
      totalArtists: 45,
      ticketsSold: 842,
      revenue: 12430,
      timeframe: 'cumulative',
      topConcerts: [],
      topArtists: [],
    };
  }

  loadContractBalance(): void {
    this.loadingBalance = true;
    this.http.get(`${environment.apiUrl}/blockchain/contract-balance`).subscribe({
      next: (res: any) => {
        if (res.success) {
          this.contractBalance = res.data;
        }
        this.loadingBalance = false;
      },
      error: (err) => {
        console.error('Error loading contract balance:', err);
        this.loadingBalance = false;
      },
    });
  }

  async withdrawFunds(): Promise<void> {
    if (!confirm('Ali ste prepričani, da želite dvigniti vsa sredstva iz contracta?')) {
      return;
    }

    this.withdrawing = true;
    this.withdrawError = '';
    this.withdrawSuccess = '';

    try {
      // ========================================
      // METAMASK WITHDRAW TRANSACTION
      // ========================================

      // Check MetaMask
      if (!(window as any).ethereum) {
        this.withdrawError = 'MetaMask ni nameščen';
        this.withdrawing = false;
        return;
      }

      const { ethers } = await import('ethers');
      const provider = new ethers.BrowserProvider((window as any).ethereum);
      const signer = await provider.getSigner();

      console.log('Admin wallet:', await signer.getAddress());

      // Get contract info
      const contractInfoRes: any = await this.http
        .get(`${environment.apiUrl}/blockchain/contract-info`)
        .toPromise();

      if (!contractInfoRes.success) {
        this.withdrawError = 'Contract info ni na voljo';
        this.withdrawing = false;
        return;
      }

      const { contractAddress, contractABI } = contractInfoRes.data;
      console.log('Contract address:', contractAddress);

      // Create contract instance
      const contract = new ethers.Contract(contractAddress, contractABI, signer);

      // Check if user is owner
      const owner = await contract['owner']();
      const adminAddress = await signer.getAddress();

      if (owner.toLowerCase() !== adminAddress.toLowerCase()) {
        this.withdrawError = `Samo owner (${owner}) lahko dvigne sredstva. Vaš wallet: ${adminAddress}`;
        this.withdrawing = false;
        return;
      }

      // Get balance before
      const balanceBefore = await contract['getContractBalance']();
      console.log('Contract balance:', ethers.formatEther(balanceBefore), 'ETH');

      if (balanceBefore === 0n) {
        this.withdrawError = 'Contract nima sredstev';
        this.withdrawing = false;
        return;
      }

      // Call withdraw() prek MetaMask
      console.log('Calling contract.withdraw() prek MetaMask...');
      const tx = await contract['withdraw']();

      console.log('Transaction sent:', tx.hash);
      this.withdrawSuccess = `Transaction poslan: ${tx.hash}. Čakam na potrditev...`;

      // Wait for confirmation
      const receipt = await tx.wait();

      if (receipt.status !== 1) {
        throw new Error('Transaction failed');
      }

      console.log('Transaction confirmed in block:', receipt.blockNumber);

      this.withdrawSuccess = `Uspešno dvignjeno ${ethers.formatEther(balanceBefore)} ETH! (Block: ${receipt.blockNumber})`;

      // Refresh balance
      setTimeout(() => {
        this.loadContractBalance();
      }, 2000);

      this.withdrawing = false;
    } catch (error: any) {
      console.error('Error withdrawing funds:', error);

      if (error.code === 4001) {
        this.withdrawError = 'Transakcija zavrnjena v MetaMask';
      } else if (error.code === -32603) {
        this.withdrawError = 'Smart contract error: ' + (error.message || 'Unknown error');
      } else {
        this.withdrawError = error.message || 'Napaka pri dvigu sredstev';
      }

      this.withdrawing = false;
    }
  }
}
