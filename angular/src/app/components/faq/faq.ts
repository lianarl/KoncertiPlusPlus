import { Component } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-faq',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './faq.html',
})
export class FaqComponent {
  constructor(private readonly location: Location) {}
  faqs = [
    {
      question: 'Kako kupim vstopnico?',
      answer:
        'Poiščite koncert, ki vas zanima, kliknite na gumb "Kupi vstopnico" in sledite navodilom za plačilo. Po uspešnem nakupu boste prejeli potrditev na e-pošto.',
      open: false,
    },
    {
      question: 'Ali lahko vrnem ali zamenjam vstopnico?',
      answer:
        'Vstopnice je možno vrniti do 7 dni pred dogodkom. Za vračilo kontaktirajte našo podporo preko kontaktnega obrazca.',
      open: false,
    },
    {
      question: 'Kako lahko spremljam svoje najljubše izvajalce?',
      answer:
        'Po prijavi v svoj profil lahko dodate izvajalce med priljubljene tako da jim sledite. Tako boste obveščeni o novih koncertih vaših najljubših izvajalcev.',
      open: false,
    },
    {
      question: 'Kakšne so možnosti plačila?',
      answer:
        'Sprejemamo plačila s kreditnimi karticami (Visa, Mastercard), PayPal in bankovna nakazila ter Ethereuma. Vsa plačila so varna in šifrirana.',
      open: false,
    },
    {
      question: 'Ali potrebujem račun za nakup vstopnic?',
      answer:
        'Da, za nakup vstopnic je potrebna registracija. To nam omogoča, da varno shranjujemo vaše vstopnice in vam pošljemo potrditve.',
      open: false,
    },
    {
      question: 'Kaj je Spotify integracija?',
      answer:
        'Z povezavo Spotify računa lahko odkrijete koncerte izvajalcev, ki jih poslušate. Sistem vam priporoča koncerte glede na vaš glasbeni okus.',
      open: false,
    },
    {
      question: 'Kako lahko kontaktiram podporo?',
      answer:
        'Našo podporo lahko kontaktirate preko kontaktnega obrazca, ki je na voljo na strani Kontakt. Odgovorili vam bomo v najkrajšem možnem času.',
      open: false,
    },
    {
      question: 'Ali lahko kupim več vstopnic hkrati?',
      answer:
        'Da, pri nakupu lahko izberete število vstopnic. Na voljo so različne vrste vstopnic (običajne, VIP, stoja) glede na razpoložljivost.',
      open: false,
    },
  ];

  toggleFaq(index: number): void {
    this.faqs[index].open = !this.faqs[index].open;
  }

  goBack(): void {
    this.location.back();
  }
}
