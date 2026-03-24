# Spletno programiranje 2025/2026

Lastni projekt pri predmetu **Spletno programiranje** v študijskem letu **2025/2026**.

## Koncerti.net Improved

### Opis projekta:

**Koncerti.net Improved** je funkcionalna in stilska nadgradnja obstoječe platforme za iskanje in nakup vstopnic za koncerte ter
organizacijo prevozov na dogodke.
Namen projekta je uporabnikom ponuditi sodobno in interaktivno spletno okolje, ki vključuje
personalizirana priporočila, integracijo z zunanjimi storitvami (Spotify, LLM) in podporo za plačila z uporabo
tehnologije veriženja blokov.

**Zunanja** intergracija poleg LLM in AI je **Spotify API**. Uporabnik posreduje prek povezave s Spotify njegove izvajalce, potem pa na podlagi teh in naših
izvajalcev, ki nastopajo na koncertu dobi predlagane koncerte.

### Dostopno na: www.koncerti.live (produkcija).

### Lokalni pogon in testiranje (angular build ni vključen, ker ga docker pogon sam naredi. Če testiraš lokalno brez dockerja pa sledi navodilom "Možnost 2: Lokalno prek terminala")
### V primeru napake pri povezovanju na spotify pri testiranju "poveži spotify" ali napake pri plačilu s kartico, nas kontaktirajte, da vaše profile dodamo v testno okolje, ker spotify ne dovoli povezovanja, če niste dodani.

#### Možnost 1: Docker

Docker build avtomatsko zgradi Angular aplikacijo in zažene Node.js backend.
Dostop na **http://127.0.0.1:3000** (PAZI: NE 'localhost', ker Spotify zahteva '127.0.0.1')

```bash
git clone https://github.com/SP-2025-2026/LP-08.git
cd LP-08
git checkout main
```

**Zagon z Docker (build Angular + Node.js + MongoDB):**

**Tek v ozadju:**

```bash
docker compose up -d --build
```

**Tek v ospredju:**

```bash
docker compose up --build
```

**Spremljanje logov:**

```bash
docker compose logs -f app
```

**Ustavitev:**

```bash
docker compose down
```

**Development dostop na http://127.0.0.1:3000** (PAZI: NE 'localhost', ker Spotify zahteva '127.0.0.1')

#### Možnost 2: Lokalno prek terminala

```bash
git clone https://github.com/SP-2025-2026/LP-08.git
cd LP-08
git checkout main
npm install
cd angular
npm install
ng build --output-path=build
cd ..
nodemon ./bin/www.js
```

_Opomba: Za lokalni zagon potrebuješ MongoDB, ki teče na `127.0.0.1:27017`_

## Primeri uporabe

**DB v navigaciji, ki pelje na /db je odprta vsem uporabnikom in nonstop, zaradi lažjega testiranja v času developmenta. Zavedamo se, da to ne sme biti sploh v navigaciji, še posebej pa ne sme biti povezava dostopna guestom in userjem, mogoče adminom ampak tudi to je rizično. Vsa gesla uporabnikov so "password123" (Zavedamo se pomembnosti, da je geslo recimo bolj kompleksno npr. vsaj ena velika črka pa vsaj en znak in ena številka, spet namenoma narejeno zaradi lažjega testiranja)**

Vsak direktno vnešen url, ki je napačen ali pa forbiden vodi na stran s kodo 404 ali 403, če je pa napaka serverja npr. ni online pa je koda 500. Če naleti na tako stran ima dva gumba spodaj kaj hoče izvesti iti nazaj ali na domačo stran ali pa na prijavo, če je forbiden.

### Guest

- Po obisku **/** se mu odpre homepage. Klik na levo zgoraj logo "Koncerti-net - Improved" vedno vrača na **/**. Klik na "DB" kot že zgoraj omenjeno dostopen tudi guestu (zaradi potreb testiranja).
- Vodi na **/db**, kjer lahko s klikom na prvi rdeči gumb izbrišemo vse podatke iz baze, s klikom na prvi zeleni gumb izbrišemo vse podatke in na novo uvozimo hard kodirane podatke kot piše pod gumbom in s klikom na drugi zeleni gumb lahko izbrišemo vse podatke in na novo uvozimo neke vrste random generirane podatke (dodano samo zato da se lahko testira tudi uvoz velike količine podatkov, ki pa morda niso smiselni saj se ponavljajo). In še klik na čisto spodaj "Nazaj na HOME" nas vrne nazaj na **/**.
- Ko smo spet na home page gremo dalje in sicer na "Ponudba koncertov", ki nas vodi na **/concerts**. Tukaj so zbrani vsi koncerti. Koncerte lahko iščemo prek iskalnega vnosnega polja glede na naslov, opis, program, žanr, mestu, lokaciji. Koncerte lahko razvirstimo glede na status, po datumu, naslovu in poplurnosti, ter naraščajoče oziroma padajoče po ceni. Na paging sistemu spodaj lahko prehajamo med stranmi. Ob kliku na "več informacij" na kartici koncerta nas ta odpelje na **concerts/concertId**, to so podrobnosti koncerta.
- Na omenjenem trenutnem naslovu imamo pogled na podrobnosti koncerta. Ob pomiku dol pa imamo omogočeno izbiranje vstopnic in prevoza, če koncert ni razporodan seveda. Lahko izberemo vrsto vstopnice in količino, lahko tudi mešano npr. 2 VIP 1 standard. Lahko izberemo tudi prevozno linijo npr. "avtobus 1". Če kot guest stisnemo potem na nadaljuj na plačilo nas preusmeri na login/izpiše da nismo prijavljeni. Čisto zgoraj levo nad naslovom pa je še gumb za nazaj, ki nas preusmeri na **/concerts**.
- Če smo na **/** in kliknemo na "Izvajalci" nas vodi na **/artists**, podobna zgodba kot pri **/concerts**, torej iščemo izvajalce preko iskalnika ali spodaj spreminjamo strani. Ob kateremukoli kliku na follow nas preusmeri nas, ker smo guest obvesti, da se moramo najprej prijaviti, če hočemo slediti izvajalcevm.
- Guestu so v navigaciji skriti linki "priljubljeni izvajalci", "moje vstopnice" in "moj profil".
- Na **/login**, če na **/** stisnemo prijavi se ali pa smo se ob drugi preusmeritvi našli na tej strani vpišemo veljaven (obstaja tak uporabnik v naši bazi) e-naslov in geslo (email: admin@koncert.net geslo: password123). Glede na uspešnost prijave nas preusmeri na **/** neglede na role prijavljenega userja. Ko smo bili še na **/login** lahko spodaj na klik "pozabljeno geslo" gremo na **/forgot-password** od tam pa z vnosom email naslova in klikom na "pošlji" pošljemo zahtevo za ponastavitev gesla sebi na mail. Na mail dobimo sporočilo od onboarding@koncerti.live. Tam ob kliku na "ponastavi geslo" ali pa kopiranjem url naslova v brskalnik gremo na **/reset-password**, kjer dvakrat vnesemo novo geslo in kliknemo na ponastavi geslo. Nato smo preusmerjeni na **/login**. Iz tukaj lahko gremo s klikom na "registriraj se na" **/register** (pod login formo z modro "registriraj se").
- Na tem mestu se registriramo tako, da sledimo navodilom in vnosnih polj. Z \* označena so obvezna polja sicer nam ne pusti registracije. Ob uspešni registraciji spet na mail dobimo potrditev registracije, s klikom na gumb "Potrdi registracijo" jo potrdimo in smo preusmerjeni na **/login** kjer se logiramo. Če nismo potrdili registracije nas ob poskusu prijave o tem obvesti in vrže na **/403**.
- Na **/** imamo iskalnik s katerim lahko iščemo koncerte in si jih spet ogledujemo kot zgoraj opisano (iskanje npr. vpišemo Repetitor in nas preusmeri na **/concerts**). Ob kliku na "prijavi se in poveži spotify" nas preusmeri na **/login** (o prijavi v spotify glej spodaj userja saj je to njegova funkcionalnost). Pod tem pa imamo nekatere ponujene koncerte katere si lahko ogledujemo kot opisano zgoraj nas klik na kartici "več informacij" prusmeri na **/concerts/concertId**.
- V footerju imamo klike na "Pogoji uporabe" **/terms**, "Zasebnost" **/privacy**, "FAQ" **/faq** (uporaba trivialna samo izpišejo se podatki) in "Kontak" **/contacts**. Vsak izmed teh ima direktno povezavo spodaj na mail draft s klikom na "support@koncerti.live".
- Na **/contacts** vnašamo v polja "Ime in priimek", "E-pošto", izberemo "zadevo" in napišemo sporočilo največ 1000 znakov. "Pošlji" in pošlje na onboarding@koncerti.live sporčilo.

### User (enaslov: janez.novak@gmail.com geslo: "password123")

- Ker je to razširjeni guest zanj do sedaj omenjene funkcionalnosti in primeru uporabe tudi delajo, zato so spodaj povzete samo tiste dodatne, ki jih guest nima. Ob uspešni prijavi po zgoraj opisanih navodilih, se za razliko od guesta spremeni desno zgoraj "Prijavi se" v "Odjavi se" in s klikom na tega se odjavimo in preusmeri nas na **/** kjer smo od sedaj naprej spet guest.
- Na **/** lahko sedaj stisne na "prijavi se in poveži spotify" ga preusmeri na **/login**, in po uspešni prijavi ga preusmeri nazaj na **/**, kjer lahko s klikom na "poveži Spotify" poveže svoj spotify. Preusmeri ga na spotify link, nekaj takega "https://accounts.spotify.com/en/login?continue=https%3A%2F%2Faccounts.spotify.com%2Fauthorize%3Fscope%3Duser-read-private%2Buser-read-email%2Buser-top-read%2Buser-library-read%26response_type%3Dcode%26redirect_uri%3Dhttp%253A%252F%252F127.0.0.1%253A3000%252Fspotify%252Fcallback%26state%3D69386412d4c029335749a6b9%26client_id%3D6a8ba9dfea8d413e8ef4989dfaf743f5%26show_dialog%3Dtrue&client_id=6a8ba9dfea8d413e8ef4989dfaf743f", kjer se prijavi v spotify in potem ga še enkrat preusmeri na novo stran od spotify kjer mora klikniti na "agree", če se hoče povezati oziroma na "cancle" če se premisli. V obeh primerih je obveščen o akciji, ki se je zgodila in preusmerjen nazaj na našo stran. Če se je uspešno povezal je to vidno na profilu (glej dol /profile-view).
- Če je na nekem koncertu **/concerts/concertId** in si ga ogleduje ima možnost po izbranih vnosih za vrsto vstopnice (pazi največ eno vrsto vstopnice ampak lahko več vstopnice iste vrste) in prevoza klikniti "nadaljuj na plačilo" in odpelje ga na **/checkout**. Levo na strani ima povzetek in lahko spreminja še količino ter unovči točke zvestobe. Desno pa izbira način plačila, kartica ali blockchain(implementacija v 6.delu). Klik na "strinjam se s pogoji" in klik na "nadaljuj stripe", preusmeri nas na third party stripe in vnesemo email, podatke kartice (4242 4242 4242 4242, 10/27, 123, "ime") in klik na "plačaj s kreditno kartico". V primeru plačila "blockchain", mora uporabnik najprej poskrbeti, da ima povezano denarnico in povezan **MetaMask** v brskalniku(za testiranje so denarnice že hard-kodirane, zato lahko nakup izvedemo takoj). Nato ob kliku na "Strinjam se s pogoji uporabe" ter nato še "plačaj prek blockchaina" se izvede nakup, katerega potrdimo z "Confirm", ko se odpre popup MetaMaska na brskalniku. In ob uspešnem plačilu je preusmerjen na **/payment-success** od koder gre lahko z klikom na "Moje vstopnice" **profile-view#tickets**, kjer so zbrani vsi njegovi dosedanji nakupi (ticketi) in followani izvajalci na klik "moji priljubljeni izvajalci" **/profile-view#artists**.
- Iz **/** ima sedaj s klikom na "Moj profil", ki ga vodi na **/profile-view** dostop do svojega profila. S klikom na "uredi profil" dostopa do **/profile-edit**, levo izbere sliko s klikom na browse in jo naloži, desno pa ima možnost spreminjanja podatkov, Če je vse skladno vnešeno s klikom na "shrani sprmembe" shrani vnešene podatke in ga vrne na **/profile-view** enako ga vrne "prekliči", samo da ne shrani podatkov, ki jih je vnesel. Desno ima možnost povezave na klik "metamask" (6-del) in pa spotify. Ko je enkrat povezan (glej gor kako se poveže), se lahko tudi odklopi s klikom na "odklopi".
- Na **profile-view#tickets** so zbrani vsi njegovi nakupi. Spet je tukaj pagination v primeru, če je teh večje število. S klikom na "pogovor" na določeni kartici vstopa v **/chat/concertId**, kjer lahko pošilja sporočila. Vnese sporočilo v vnosno polje in stisne "pošlji". Ima možnost tudi brisanja svojih sporočil, na sporočilu klikne "🗑️", desno zgoraj v chat oknu ima tudi "osveži", to bo ponovno naložilo chat messages. Če je teh sporočil zelo veliko samo s scrolanjem navzgor nalaga nova sporočila, vrh oziroma prvo sporočilo je vedno sporočilo "Dobrodošli v pogovor o koncertu ..." napisano s strani admina, ki je ustvaril koncert. S klikom levo zgoraj "nazaj" gre nazaj na mesto kjer je bil prej torej **/profile-view#tickets**.
- Spodaj pod ticketi so še followani izvajalci na **profile-view#tickets**. Tudi tukaj je pagination, če jih zelo veliko followa. S klikom na kartici izvajalca "unfollow" se zbriše izvajalečeva kartica iz liste izvajalcev, ki jih followa.

### Admin (enaslov: admin@koncerti.net geslo: "password123")

- Ker je to razširjeni user zanj do sedaj omenjene funkcionalnosti in primeri uporabe tudi delajo, zato so spodaj povzete samo tiste dodatne, ki jih user nima. Ob uspešni prijavi po zgoraj opisanih navodilih, se za razliko od userja doda poleg "DB" še rumeno obarvan "Admin" (klik)
- In preusmeri ga na **/admin**, to je admin dashboard. V navigaciji ima možnost s klikom na ikono "Admin Panel - Koncerti.net" vedno preusmeritev na **/admin**. S klikom na "nazaj na stran" gre na **/** in s klikom na "odjavi" gre na **/** ampak od sedaj naprej je kot guest.
- Na **/admin** ima na levi kot cisto spodaj hitro navigacijo levo so linki spodaj so gumbi. Isto imenski zato opisano samo enkrat ker isto velja tako za levi side bar kot tudi za spodnji bar. Na **/admin** samo desno zgoraj klik "osveži podatke" naredi realod da se nanovo naložijo podatki na **/admin** (reload analytics).
- Klik na "Nakupi " levo spodaj vodi na **/admin/orders**, kjer so vsi nakupi zbrani spet pod pagination sistemom. Lahko iščemo po imenu, e-pošti in zadevi v iskalniku tako po vnosu stisnemo "enter" na tipkovnici in iščemo po imenu, emailu in zadevi. Lahko izberemo status s klikom na dropdown menu, za reset pa stisnemo "X" in nas vrne na prvi page kontaktnih obrazcev. Klik na "kontaktni obrazci" levo spodaj vodi na ...
- **/admin/contacts**, kjer so vsi poslani obrazci zbrani spet pod pagination sistemom. Lahko iščemo po imenu, e-pošti in zadevi v iskalniku tako po vnosu stisnemo "enter" na tipkovnici in iščemo po imenu, emailu in zadevi. Lahko izberemo status s klikom na dropdown menu, za reset pa stisnemo "X" in nas vrne na prvi page kontaktnih obrazcev. Vsak obrazec (vrstica) ima desno akcije. Kljukica in peščen ura spreminjata status na "rešeno" in "v obdelavi", oko omogoči modalno okno in izpiše podatke ter sporočilo. Imamo dva gumba za zapiranje okna to sta "X" zgoraj in "preklici" spodaj. S klikom na "smeti" izbrišemo kontaktni obrazec. Ker imamo vedno dostop do side bara levo gremo kar na klik "uporabniki".
- **/admin/users** je zbir vseh uporabnikov (admini + userji, brez guestov). Lahko jih spet iščemo isto kot kontaktne obrazce, ampak v tem primeru samo uporabniškem imenu in email naslovu, "X" spet pomeni reset na prvi page in reset iskalnega polja. Za vsakega lahko izvedemo desno akcijo "blokiraj" in ga blokiramo s tem se gumb spremeni v "aktiviraj", če status "blokiran" se tak uporabnik ne more prijaviti, to se mu tudi napiše ob poskusu prijave. Če pa klik na "izbriši", ga čisto izbrišemo. Klik na levo "nakupi" nas pelje na
- **/admin/orders** je zbir vseh računov prodanih vstopnic (model orders.js). Lahko jih spet iščemo isto kot uporabnike zgoraj omenjeno, ampak v tem primeru samo uporabniškem imenu in email naslovu in imenu koncerta, "X" spet pomeni reset na prvi page in reset iskalnega polja. Za vsakega lahko izvedemo desno akcijo "potrdi", če je račun "pending", ki onemogoči gumb "potrdi" in status na "plačano". Klik na oko v moderm ozadju je pregled podrobnosti nakupa, in klik na rdeč gumb je izbris nakupa. Klik na "Prodane vstopnice"
- **/admin/tickets** je zbir vseh prodanih vstopnice. Lahko jih spet iščemo isto kot uporabnike zgoraj omenjeno, ampak v tem primeru samo uporabniškem imenu in email naslovu in imenu koncerta, "X" spet pomeni reset na prvi page in reset iskalnega polja. Za vsakega lahko izvedemo desno akcijo "povrni", ki spremeni gumb v "povrnjena" in status na "vrnjeno". Klik na "Izvajalci"
- **/admin/artists** je zbir vseh prodanih izvajalcev. Lahko jih spet iščemo isto kot uporabnike zgoraj omenjeno, ampak v tem primeru samo po imenu, "X" spet pomeni reset na prvi page in reset iskalnega polja. Za vsakega lahko izvedemo desno akcijo "zbriši", ki ga izbriše, to pomeni, da se izbriše tudi iz vseh profilov uporabnikov na **/profile-view**, če so ga le ti followali. S klikom na desno zgoraj "dodaj izvajalca" gremo na...
- **/admin/add-artist** v polje vnesemo izvajalca, dodamo žanr in sliko, potem pa stisnemo na shrani in vrne nas nazaj na **/admin/artists**. Če smo stisnili "nazaj" naredi isto preusmeritev vendar ne naredi nobenih sprememb. "Počisti" klik pa počisti trenutne vnose. Klik na "koncerti".
- **/admin/concerts** je zbir vseh koncertov. Lahko jih spet iščemo isto kot uporabnike zgoraj omenjeno, ampak v tem primeru samo po izvajalcu, naslovu in mestu, "X" spet pomeni reset na prvi page in reset iskalnega polja. Za vsakega lahko izvedemo desno akcijo "zbriši", ki ga izbriše, to pomeni, da se izbriše (označi kot izbrisan in chat ni več dosegljiv oziroma napiše da ne obstaja koncert) tudi iz vseh profilov uporabnikov na **/profile-view**, če so ga le ti kupili. S klikom na "pogovor" pa lahko admin vstopi v pogovor torej gre na **/chat/concertId**, kjer spet lahko kot zgoraj omenjeno pri userju uporablja chat. Vrnemo se nazaj na **/admin/concerts**, klikom na desno zgoraj "dodaj koncert" gremo na.
- **/admin/add-concerts** v polja vnašamo torej naslov koncerta, izberemo status, vnesemo v polje ime in izberemo izvajalca iz ponujenih, dodamo datum in ČAS!!!, izberemo desno še žanre, pa ali je koncert izpostavljen na homepage, vnesemo opis in program, (kasneje to generira llm gumba generiraj ne delata), nato vnašamo še ime prizorišča, naslov, mesto, državo in lokacijske koordinate. Dodamo še vrste vstopnic, določimo ceno in razpoložljivost ter skupno koliko jih je. Nato izberemo še prevoz, ki bo organiziran, izberemo ime linije, ceno prevoza, razpoložljiva mesta in skupna mesta. Spodaj pa dodajamo postaje kjer se bo ta linija ustavljala. Predzadnja dva gumba nam ponujata generiranje opisa in programa koncerta s pomočjo LLM-ja. Pogoj so že prej izpolnjena ostala polja. Po kliku na željen gumb se zgornji tekstvoni polji "opis" in "porgram" zapolnita z odgovorom LLM-ja. Potem stisnemo na shrani in vrne nas nazaj na **/admin/concerts**. Če smo stisnili "nazaj" naredi isto preusmeritev vendar ne naredi nobenih sprememb. "Počisti" klik pa počisti trenutne vnose.
- **/admin/** nad grafi dodan še "withdraw" s klikom na to owner oziroma glavni admin, prenese iz denarnice pogodbe do sedaj zbrana sredstva na svojo denarnico. Torej prijavljen mora biti pravi admin/lastnik in pravilna denarnica mora biti povezana na MetaMask extensionu v brskalniku, sicer zavrnemo prenos sredstev iz pogodbene denarnice na lastnikovo.

## Uporabljeni dodatni knjižnici npmjs:

#### resend:

Uporablja se za pošiljanje mailov med uporabniki in stranjo (onboarding@koncerti.live) ob verifikaciji uporabnika, pošiljanju računa stranki, resetu gesla in pošijanju kontaktnih obrazcev (npr. če ima uporabnik težavo z nakupom ali kaj podobnega).

#### socketi.io

Uporablja se pri chat funkcionalnosti in sicer tako, da se sporočila prikazujejo live (npr. dva uporabnika imata odprt isti chat window, če en pošlje to drugi takoj dobi brez refresha strani ali chata).

#### stripe

Uporablja se kot third party za potrjevanje nakupov s kartico.

## Integracija z velikim jezikovnim modelom

**Ideja** pri uporabi llm-ja je sledeča. Ko admin dodaja nov koncert (glej gor primere uporabe za **/admin/add-concerts**) mu lahko llm generira opis(ni RAG) in program (RAG pristop) koncerta. Pri opisu koncerta, se llm-ju podajo trenutno vnešeni podatki, vrne pa nam opis tega koncerta in ga shrani (cache) za 1 uro. Pri programu koncerta pa dobi poleg trenutno vnešenih podatkov o koncertu še 3 najbolj podobne programe (predhodno vnešeni v Supabase) in lahko glede na njih generira nov program ter ga shrani (cache) za 24 ur.

**Omejitev zahtev** je nastavljeno za 5/min in 20/h za uporabnika (admin).

**Halucinacije** se preprečujejo z:

- rag pristopom, ki omeji odgovore samo na že vnaprej napisane blueprinte.
- validacijo vnosnih polj ko admin kreira nek koncert
- razen že validiranih vhodov, drugih tekstovnih vhodov, ki bi povzročili halucinacije, ni

**SQL ukazi**

```sql
-- Omogoči pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Ustvari blueprints tabelo
CREATE TABLE IF NOT EXISTS blueprints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  genre TEXT NOT NULL,
  destination TEXT NOT NULL,
  description TEXT,
  program TEXT,
  embedding vector(1536),
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ustvari RPC funkcijo za similarity search
CREATE OR REPLACE FUNCTION match_blueprints(
  query_embedding vector(1536),
  match_threshold float DEFAULT 0.7,
  match_count int DEFAULT 3
)
RETURNS TABLE (
  id uuid,
  name TEXT,
  genre TEXT,
  destination TEXT,
  description TEXT,
  program TEXT,
  metadata JSONB,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    blueprints.id,
    blueprints.name,
    blueprints.genre,
    blueprints.destination,
    blueprints.description,
    blueprints.program,
    blueprints.metadata,
    1 - (blueprints.embedding <=> query_embedding) AS similarity
  FROM blueprints
  WHERE 1 - (blueprints.embedding <=> query_embedding) > match_threshold
  ORDER BY blueprints.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
```

**Prenos iz mongodb v vektorsko bazo**

```bash
node data/llm/vectorize-blueprints.js
```

Skripta prenese 30 blueprint programov iz MongoDB, generira embeddings z Azure OpenAI in jih shrani v Supabase.

**Okoljske spremenljivke**

```env
# GPT
AZURE_GPT_API_KEY=your_azure_gpt_api_key
AZURE_GPT_ENDPOINT=https://your-gpt-resource.openai.azure.com

# Embeddings
AZURE_EMBEDDING_API_KEY=your_azure_embedding_api_key
AZURE_OPENAI_ENDPOINT=https://your-embedding-resource.openai.azure.com

# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_API_KEY=your_supabase_anon_or_service_key
```

## Blockchain integracija

**Ideja** pri uporabi verige blokov je sledeča. Ob zaključku plačila je uporabniku dodana možnost plačila v vidu kriptovalute (ETH).

Denarnice **blockchainWallet**(atribut v modelu Users.js) so že pri hardcode-uvozu podatkov vezane na uporabnike, potrebno je le dodati **MetaMask** podatke v brskalniku. (Spodaj so navedena le dva privatna ključa za potrebe testiranja 0-admin in 1-Janez). Če potrebujete za **MetaMask** ostale grejo skladnjo naprej po uporabnikih 2, 3, 4 ...

### Zagon blockchaina

#### Terminal 1: Hardhat Blockchain Node

```bash
cd dapp
npm install
npx hardhat node
```

#### Terminal 2: Zagon pogodbe

```bash
cd dapp
npm run deploy
```

**Potem pa kot do sedaj zagon prek dockerja ali pa prek terminalov (glej gor "Lokalni pogon")**

**MetaMask:**

1. Dodaj network:
   - Network Name: `Koncerti blockchain`
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `31337`
   - Currency: `ETHkoncerti`

2. Uvozi **privatne ključe** admina in uporabnika:
   - **Admin**(Admin: admin@koncerti.net password123): `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80`
   - **Uporabik**(Janez: janez.novak@gmail.com password123): `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d`

**Admin javni ključ**: `0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266`
**Janez javni ključ**: `0x70997970c51812dc3a010c7d01b50e0d17dc79c8`

_Opomba: Ob nakupu torej klik na "plačaj z blockcahin" se morata ujemati denarnici trenutnega prijavljenega uporabnika z denarnico, ki je trenutno "glavna/nastavljena" v MetaMask extensionu v nasprotnem pride ob poskusu plačila ta napaka: "Ta MetaMask denarnica ni povezana z vašim profilom. Najprej povežite denarnico na strani profila.". Če niste spreminjali denarnice prek profila uporabnika je to verjetno napaka, v primeru, da spremenite denarnico v profilu uporabnika, poskrbite, da to isto denarnico pravilno namestite tudi v MetaMask in jo nastavite kot "glavno/trenutno"._

### Dostop do dokumentacije je na **/api/docs/** in **/api/swagger.json/**

## Veljavni vnosi za polja

### login

**Email** mora biti skladen z regularnim izrazom "/^\w+([\.-]?\w+)_@\w+([\.-]?\w+)_(\.\w{2,3})+$/".
**Geslo** pa mora biti dolgo 8 znakov.

### registracija

**Ime** in **priimek** sestavljajo samo črke brez drugih znakov. Dolzina med 2-50.
**Username** glede na "/^[a-zA-Z0-9_]+$/" samo črke, podčrtaj in številke. Dolzina med 2-50.
**Email** mora biti skladen z regularnim izrazom "/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/".
**Geslo** pa mora biti dolgo 8 znakov.
**Potrdi geslo** enako geslu.
**Blockchain naslov** glede na izraz "/^0x[a-fA-F0-9]{40}$/".

### reset password

**Geslo** pa mora biti dolgo 8 znakov.
**Potrdi geslo** enako geslu.

### forgot password

**Email** mora biti skladen z regularnim izrazom "/^\w+([\.-]?\w+)_@\w+([\.-]?\w+)_(\.\w{2,3})+$/".

### chat

Dovoljeno vse do 500 znakov na sporočilo.

### contact form

**Ime** in **priimek** sestavljajo samo črke brez drugih znakov. Dolzina med 2-50.
**Email** mora biti skladen z regularnim izrazom "/^\w+([\.-]?\w+)_@\w+([\.-]?\w+)_(\.\w{2,3})+$/".
**Zadeva** izbira jo kot dropdown nima vnosov.
**Sporočilo** je karkoli dolžine 1-10000.

### profile update

**Slika** velikosti največ 2MB formata .jpg, .png in .gif.
**Ime** in **priimek** sestavljajo samo črke brez drugih znakov. Dolzina med 2-50.
**Username** glede na "/^[a-zA-Z0-9_]+$/" samo črke, podčrtaj in številke. Dolzina med 2-50.
**Email** mora biti skladen z regularnim izrazom "/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/".
**Geslo** pa mora biti dolgo 8 znakov.
**Potrdi geslo** enako geslu.
**Blockchain naslov** glede na izraz "/^0x[a-fA-F0-9]{40}$/".

### concert serch

**Serach bar** poljuben vnos besedila, če ni ujemanj se prikaže kot ni takih koncertov.

### concert add

**Naslov koncerta** je niz znakov, ker admin ni zloben vnese normalno ime.
**Status** je dropdown zato omejeno.
**Izvajalci** samo tisti, ki so že shranjeni.
**Slika koncerta** velikosti največ 10MB formata .jpg, .png in .gif.
**Datum in čas** izberemo na koledarju ali vpišemo, dovoljeno le številke.
**Žanr** izberemo iz dropdowna.
**Izpostavljenost** da/ne dropdown.
**Opis in program koncerta** kasneje generira AI sedaj lahko tudi ročno najmanj 10.
**Ime prizorišča, naslov, mesto, država, kooridnate** vse je niz znakov, pomembno le pri koordiantah da se loči z vejico lng in lat.
**Vrste vstopnic** tip iz dropdowna, cena je številka, razpoložljivo in skupaj je številka.
**Prevozne možnosti** ime linije == ime vozila, cena, razpoložljivost in skupaj pa so številke.
**Postaje** mesto in točen naslov postaje sta niza znakov, čas pa je številka.

### artist search

**Serach bar** poljuben vnos besedila, če ni ujemanj se prikaže kot ni takih izvajalcev.

### artist add

**Ime izvajalca** niz znakov.
**Žanr** izbor iz dropdowna.
**Slika izvajalca** velikosti največ 10MB formata .jpg, .png in .gif.

### ticket search (samo admin)

**Serach bar** poljuben vnos besedila, če ni ujemanj se prikaže kot ni takih ticketov.

### orders serch

**Serach bar** poljuben vnos besedila, če ni ujemanj se prikaže kot ni takih nakupov.

### user search (samo admin)

**Serach bar** poljuben vnos besedila, če ni ujemanj se prikaže kot ni takih ticketov.

### contact form search (samo admin)

**Serach bar** poljuben vnos besedila, če ni ujemanj se prikaže kot ni takih ticketov.

### Nakupi form search (samo admin)

**Serach bar** poljuben vnos besedila, če ni ujemanj se prikaže kot ni takih ticketov.

## Razlike med uporabniki

### Guest

Najbolj omejen dostop, ta lahko dostopa le do homepage strani, lahko išče vse koncerte (si jih ogleduje torej tako master kot detail) in vse izvajalce (samo istanje le teh). Vse ostale akcije ga preusmerijo na login page, od tam pa se lahko tudi registrira s klikom na registriraj se.

### User

Je stopnja višje od "guesta" in poleg njegovih dotopov ima po prijavi in uspešni verifikaciji profila prek emaila še možnost. Nakupa koncerta, dostop do chata tega koncerta, ki ga je kupil, dostop do lastnega profila in spreminjanje podatkov na profilu, lahko tudi sledi izvajalcem s klikom na follow ali jih unfollowa.

### Admin

Najvišja stopnja na strani, poleg vsega kar ima že user lahko admin dostopa do admin dashboarda od tam naprej pa ima pregled nad vsemi userji, koncerti, ticketi, nakupi, izvajalci, kontaktnimi formami, ki so bile poslane. Vse navedene lahko tudi spreminja (glej zgoraj primere uprorabe za posamezno). Kot admin ima dostop do vseh chatov koncertov ne rabi jih kupiti. Kasneje v 5. delu dobi možnost uporabe LLM-ja bodisi za generiranje podrobnosti koncerta ali pa programa koncerta (glej dol opis le teh). Ima tudi dostop do DB ta vodi na /db kjer lahko pobriše in uvozi začetne podatke za potrebe testiranja.

### Povezave na slike zaslonski mask (Firefox) in pripadajočih .html datotek ter opis funkcionalnosti

**Spodnje zaslonske maske ne predstavljajo končne verzije izgleda, služijo vpogledu v približen stilski izgled in postavitev določenih elementov ter opisu funkcionalnosti.**
(Pod vsako sliko je povezava do pripadajoče html datoteke).

Maska za prijavo. Zahtevan je vnos emaila in gesla, ki ga je uporabnik navedel pri registraciji. Ima možnost dostopa do registracije, link pod gumbom "Prijavi se",
ter možnost resetiranja samega gesla, to poteka prek emaila glej spodaj "Maska za zahtevo po spremembi gesla". Ob uspešni prijavi ga preusmeri na / torej začetno
stran in na strani izpiše majhno obvestilo o uspešni prijavi.
![login](docs/img/login.png) [login](docs/login.html)

Maska za registracijo. Uporabnik vnaša zahtevano (vse razen blockchain denarnice to lahko naknadno, če se odloči za nakup s to možnostjo). Lahko tudi direktno nastavi
obvsetila. Spodaj je še link če že ima račun da se kar direktno prijavi, ob uspešni zahtevi registracije dobi o tem obvstilo na strani, saj mora potrditi registracijo
prek email-a (na email prejme link za potrditev), po potrditvi se lahko prijavi.
![register](docs/img/register.png) [register](docs/register.html)

Maska za zahtevo po spremembi gesla v primeru, da ga je uporabnik pozabil. Po vnosu email-a dobi uporabnik na istega link preko katerega dostopa do reset_password
(glej spodaj reset_password).
![forgot_password](docs/img/forgot_password.png) [forgot_password](docs/forgot_password.html)

Maska za resetiranje gesla, uporabnik dvakrat vnese novo geslo. Potem pa ga preusmeri na prijavo.
![reset_password](docs/img/reset_password.png) [reset_password](docs/reset_password.html)

Je stran dostopna na / torej se prva naloži, poleg navigacije, kjer so glavne preusmeritve ("prijavi se" gumb se zamenja z "odjavi se") vsebuje iskanje koncertov,
prikaz enega izmed koncertov, možnost povezave na Spotify. Potem so spodaj še predlogi glede koncertov torej njihove kartice za hiter pregled (priljubljeni koncerti,
AI predlagani koncerti v primeru če si prijavljen in povezan s Spotify, ter nekaj random koncertov spodaj predlaganih). "Index.html bo še nadgrajen kasneje verjetno
1 nadgradnja dodano še par izvajalcev, da jih lahko follow".
![index](docs/img/index.png) [index](docs/index.html)

Maska za seznam vseh koncertov (Master), dostopno prek navigacije "Ponudba aranžmajev/vstopnic". Na stran se dinamično naloži 9 concert_card (glej spodaj concert_card).
Integrirano imamo pametno iskanje z autocomplete, lahko pa hitro iščemo tudi po državi, mesecu in zvrsti. Čisto spodaj je še možnost prehoda na naslednjo stran,
saj s tem razbremenimo server (ne nalagamo vseh koncertov od enkrat ampak samo po recimo 30).
![concert_list](docs/img/concert_list.png) [concert_list](docs/concert_list.html)

Maska za seznam vseh izvajalcev, dostopno prek navigacije Priljubljeni. Na stran se dinamično naloži 9 artist_card (glej spodaj artist_card).
Integrirano imamo pametno iskanje z autocomplete. Seveda follow/unfollow gumba se izmenjujeta odvisno, če uporabnik sledi ali pa ne. Čisto spodaj je še možnost prehoda
na naslednjo stran, saj s tem razbremenimo server (ne nalagamo vseh koncertov od enkrat ampak samo po recimo 30).
![artist_list](docs/img/artist_list.png) [artist_list](docs/artist_list.html)

Omogoča "detail" del torej vstop v podrobnosti koncerta. Nalaga se dinamično odvisno kateri koncert je. Gumb kupi nas pomakne malo bolj dol na stran, kjer imamo možnost
izbire karte torej lahko je samo prevoz samo karta ali pa oboje. Glede na to izbiro se odpirajo še ostala polja torej vrsta karte, pa kraj odhoda ter število kart.
Drugi gumb omogoča dodajanje med priljubljene, kar je uporabljeno za predlaganje koncertov in pošiljanje obsvestil po emailu. Podobno je za "follow" torej, da slediš
izvajalcu (tudi ta del povezan z Spotify API in LLM na način, da dobi predloge koncertov, ter predloge da sledi izvajalcem, katerim še ne sledi na naši strani).
Spodaj so še opis in program koncerta (glej spodaj admin_add_concert -> povezava z LLM) ter prikaz lokacije na mapi -> integracija LLM 5.del (možnost 1). Na dnu so še priporočeni/podobni koncerti v obliki kartic torej concert_card opisani spodaj in nekaj artist_card-ov (če ni bomo še dodali).
![concert_detail](docs/img/concert_detail.png) [concert_detail](docs/concert_detail.html)

Maska za pregled pred nakupom, na levi strani so podrobnosti koncerta ter cena in točke zvestobe, ki jih lahko uporabiš pri nakupu (cel ta del se dinamično naloži).
Desni del pa omogoča izbiro plačila in sam nakup lahko je navadno s kreditno kartico ali pa prek blockchaina (Ethereum) -> (Integracija blockchain 6.del naloge).
Ob uspešnem dobi kupec na email račun.
![checkout](docs/img/checkout.png) [checkout](docs/checkout.html)

Maska za napako ob plačilu. Če poskusi ponovno ga vrne nazaj na "checkout.html", lahko se pa vrne nazaj na /.
![paymenterror](docs/img/payment_error.png) [paymenterror](docs/payment_error.html)

Maska za uspešno plačilo. Ob tem se dinamično izpišejo nekateri podatki (glej sliko), iz tu lahko gre naprej na "moje vstopnice", te so pa na profile.html (glej spodaj profile.html).
Enako kot pri errorju se tudi tukaj lahko vrne na domačo stran.
![paymentsuccess](docs/img/payment_success.png) [paymentsuccess](docs/payment_success.html)

Maska uporabnikovega profila omogoča uporabniku pregled nad profilom. Nekaj njegovih podatkov, naslov blockchain denarnice. Ima možnost povezave s Spotify (zunanji vir integracija).
Spodaj pa so kartice kupljenih koncertov, prek katerih dostopa do pogovora (glej spodaj chat.html) z ostalimi, ki so kupili isti koncert, ima tudi možnost vračila koncerta. Ureja in
ima pregled nad izvajalci katerim sledi. Prek gumba uredi profil dostopa do profile_edit.html (glej naslednji odstavek).
![profile](docs/img/profile.png) [profile](docs/profile.html)

Maska za urejanje uporabnikovega profila. Nalaga se dinamično s trenutnimi podatki potem pa se v primeru sprememb lahko shrani ali pa prekliče in ga vrne nazaj na
njegov profil. Uporabnik lahko tukaj spreminja sliko, ime priimek, uporabniško ime, blockchain denarnico, geslo, nastavlja obvestila.
![profile_edit](docs/img/profile_edit.png) [profile_edit](docs/profile_edit.html)

Maska prikazuje pogovor, preko katerega lahko komunicirajo vsi, ki so kupili karto za ta koncert + admini. Omogočena je zgodovina pogovora (lahko torej scrolajo gor dol),
vidna so imena uporabnikov, njihovo sporočilo in datum. Možno je pošiljanje sporočil (npr. razna vprašanja, ali pa predhodno spoznavanje ljudi). Dinamično se nalaga zgodivina sporočil, podrobnosti koncerta (levo zgoraj) in tvoje ime (desno zgoraj).
![chat](docs/img/chat.png) [chat](docs/chat.html)

Maska je namenjena za sporočila adminom, oziroma tistim, ki skrbijo za support v smislu odgovarjanja uporabnikov v primeru kakšnih tehničnih problemov itd. Uporabnik vpiše nekaj
svojih podatkov vključno z email-om in potem, ko napiše sporočilo pošlje, support ga pa dobi na mail. Uporabniku je spodaj omogočena direktna povezava do emaila drafta, torej
enako gre za pošiljanje direktno prek email-a, samo omogočeno je na dva načina.
![contact](docs/img/contact.png) [contact](docs/contact.html)

Leva stran vsebuje hitre povezave na stran statistike, koncerte, lokacije koncertov na mapi, vstopnice, uporabnike (to so torej samo hyperlinki). Na desni strani (na tej sliki sicer
stoji kar dvoje statistika in aktivni koncerti) pa se prikazuje kar admin klikne na levi torej privzeto se bo naložila statistika seveda dinamično iz baze. (glej spodaj za maske
admin_concert_list, admin_user_list, admin_tickets_sold). V zgornjem desnem kotu so mu omogočeni vrnitev na / in odjava. To ni zgoraj na index.html omenjeno ampak admin ima gumb v
navigaciji da gre direktno na dashboard, seveda če je prijavljen uporabnik in ima pravico admina.
![admin_dashboard](docs/img/admin_dashboard.png) [admin_dashboard](docs/admin_dashboard.html)

Do nje admin vstopa prek admin_dashboarda -> (klik) Koncerti. Na razpolago ima seznam koncertov, preko katerega dostopa s klikom na koncert do podrobnosti (seveda znotraj pravokotnika,
in ne sme zadeti s klikom katerega od gumbov na desni). Gumbi na desni pa funkcionirajo na sledeč način. Izbriši je za izbris koncerta, pogovor je za dostop do pogovora tega koncerta
(torej samo tisti, ki so ga kupili vključno z admini). Uredi gumb pa omogoča urejanje, ki je sicer enako kot admin_add_concert (glej spodaj) le da bo že vneslo vse trenutne podatke,
potem pa jih lahko admin spreminja. Implementirano je tudi iskanje po koncertih in strani, če bo teh koncertov ogromno da se razbremeni server in ne naloži vseh od enkrat.
![admin_concert_list](docs/img/admin_concert_list.png) [admin_concert_list](docs/admin_concert_list.html)

Do nje admin vstopa prek admin_dashboarda -> (klik) Prodane vstopnice. Gre za isto masko kot zgorja samo da so tukaj vse prodane vstopnice uporabnikov. Dinamično se nalagajo podatki
določeni vstopnici. Admin ima možnost pregleda nad vsemi, lahko jih išče prek iskalnika, tudi ti se nalagajo postopoma torej ne vsi odenkrat, samo po potrebi. Admin tukaj lahko tudi
povrne vstopnico.
![admin_tickets_sold](docs/img/admin_tickets_sold.png) [admin_tickets_sold](docs/admin_tickets_sold.html)

Do nje admin vstopa prek admin_dashboarda -> (klik) Uporabniki. Spet podobno kot tista za vstopnice in koncerte le da so tukaj uporabniki, z njihovimi podatki, vlogo na strani,
ter status. Admin lahko uporabnika blokira ali pa mu izbriše račun, če je ta uporabnik prijvljen. (Torej tukaj so vsi uporabniki tako admini, prijavljeni uporabniki in guest).
![admin_user_list](docs/img/admin_user_list.png) [admin_user_list](docs/admin_user_list.html)

Do nje admin vstopa prek admin_dashboarda -> (klik) Izvajalci. Spet podobno kot tista za vstopnice in koncerte le da so tukaj izvajalci, z njihovimi imeni in slikami. Admin lahko izvajalce
ureja ali pa ih briše, če je ta uporabnik prijvljen.
![admin_artist_list](docs/img/admin_artist_list.png) [admin_artist_list](docs/admin_artist_list.html)

Ta omogoča adminu dodajanje in urejanje koncertov, dostopna je prek admin_dashboarda. Vsebuje gumb za vračanje nazaj na dashboard, del "dodaj nov koncert" z osnovnimi
podatki in koordinatami za prikaz na mapi ter slike koncerta. Dodajanje opisa, ki ga generira LLM (ni RAG ker vzame podatke iz tukaj kjer jih vnaša admin) in pa "Program
koncerta" (je RAG, ker vzame nek blueprint programa koncerta iz databaze in skupaj z vnešenimi podatki pošlje LLM-ju) -> Integracija z LLM 5.del(možnost 2). Spodaj je še možnost dodajanja
različnih vrst vstopnic in različnih krajev odhodov. Spodnja dva gumba pa shranita koncert oziroma počistita vnešeno.
Dinamičen del je če admin direktno dodaja nekaj notri in se to spreminja, oziroma če je admin dal "uredi" (glej gor admin_concert_list) potem koncert že obstaja in se dinamično naloži vse,
v placeholderje, potem pa admin spreminja kar želi.
![admin_add_concert](docs/img/admin_add_concert.png) [admin_add_concert](docs/admin_add_concert.html)

Ta omogoča adminu dodajanje in urejanje artista. Njegovo ime in sliko. Podobno kot admin_add_concert. Torej če ga ureja se mu avtomatsko naložijo trenutno ime in slika.
S počisti gumbom pa počisti trenutni vnos, ki je v placeholderjih.
![admin_add_artist](docs/img/admin_add_artist.png) [admin_add_artist](docs/admin_add_artist.html)

Maska za kodo napake na odjemalcu. Dinamično se spreminja koda npr 403, 403 itd.
![400](docs/img/400.png) [400](docs/400.html)

Maska za kodo napake na stržniku. Dinamično se spreminja koda npr 502, 503 itd.
![500](docs/img/500.png) [500](docs/500.html)

Maska za kartico izvajalca. Slika in ime se naložita dinamično, omogoča pa funkcionalnost "follow", na podlagi katere je implementirana funkcionalnost predlaganja koncertov in povezovanja s Spotify API-jem.
![artist_card](docs/img/artist_card.png) [artist_card](docs/partials/artist_card.html)

Maska za kartico koncerta. Slika, ime in ostalo se naloži dinamično, omogoča hiter pregled koncerta s ključnimi podatki (kraj, datum, izvajalec).
Gre za funkcionalnost master, saj prek nje s klikom na gumb dostopamo do podrobnosti koncerta.
![concert_card](docs/img/concert_card.png) [concert_card](docs/partials/concert_card.html)

Maska za kartico vstopnice koncerta. Slika, ime in ostalo se naloži dinamično, omogoča hiter pregled koncerta s ključnimi podatki (kraj, datum, izvajalec).
Gre za funkcionalnost master, saj prek nje s klikom na gumb dostopamo do pogovora za ta koncert (samo tisti, ki se bodo udeležili tega koncert tj. tisti ki so ga kupili).
![ticket_card](docs/img/ticket_card.png) [ticket_card](docs/partials/ticket_card.html)

Noga, ki jo bomo kasneje samo vključili v določene strani, brez da se ponavlja koda. Vključuje funkcionalnosti za preusmerjanje npr na FAQ, kontakt itd.
![footer](docs/img/footer.png) [footer](docs/partials/footer.html)

Glava, ki jo bomo kasneje samo vključili v določene strani, brez da se ponavlja koda. Vključuje navigacijski sistem, katerega glavna vloga je, da omogoča
hiter dostop do glavnih strani aplikacije neglede na strani na kateri se nahajaš. Je vedno vidna, kar pomeni da tudi ko se premikamo po strani gor dol,
ostaja na vrhu. Se spreminja samo v primeru prijava, odjava ali pa če si admin imaš še dodaten gumb, ki vodu v admin_dashboard
![header](docs/img/header.png) [header](docs/partials/header.html)

Maska za čakanje med nalaganjem. V ozadju je maska kartice koncerta.
![loading](docs/img/loading.png) [loading](docs/partials/loading.html)

### Testiranje delovanja in odzivnosti

Delovanje strani smo testirali v treh različnih brskalnikih zadnjih verzij v letu 2025 (Firefox, Chrome in Microsoft Egde).
Zgornje slike zaslonskih mask sicer prikazujejo videz strani v brskalniku Firefox, ampak tudi v ostalih je izgled strani podoben.
Glavne vizualne razlike se namreč pojavijo predvsem s strani brskalnikov. Npr. "scroll bar" je v brskalnikih različen, in
sicer pri Microsoft Edge brskalniku ima bolj zaobljene robove in je tudi bolj ozek, kar povzroči da vzame nekaj manj pixlov samega body
elementa z desne strani. Medtem ko ima pri Firefoxu in Chromu "scroll bar" bolj špičaste robove in je nekoliko bolj širok.
Zaobljenost pri Microsoft Egde brskalniku je moč zaznati tudi v glavnem vsebinskem prostoru (body) kjer se sama stran naloži, prav tako
ima slednji nekakšen "border" približno 2-3 pixla. Medtem pa so robovi v Firefox in Chrome braskalniku okoli glavnega vsebinskega dela
bolj špičasti, tudi samega "borderja" ni, ampak se stran lepo raztegne od levega do desnega roba. Tudi nekater privzete ikone
so malce drugačne npr. pri elementu "input" tipa koledar je pri vseh treh brskalnikih ikona vizualno malce drugačna. Prav tako pri elementu
"input" tipa file je sam napis nekoliko drugačen npr. Microsoft Edge "Choose File", medtem ko Firefox in Chrome "Browse...". Še en tak primer
obstaja za element "input" in sicer tipa number. Microsoft Egde skirje stranska minigumba za povečevanje/zmanjševanje dokler ne gremo z miško
čez ta element ("hover") takrat se pa prikažeta, pri Firefox in Chrome sta vedno vidna.
Še ena vizualna razlika obstaja in sicer v primeru, da se slika ne naloži. Microsoft Edge poleg napisa atributa alt npr. "Koncert slika"
prikaže še majhno ikono, da bi tam naj bila slika, medtem ko Firefox in Chrome samo izpišeta atribut alt.
Mogoče manj zaznavna razlika je tudi v kontrastu, saj sta Firefox in Chrome bolj kontrastna od Microsoft Edge brskalnika.
Kar se tiče funkcionalnosti in postavitve elementov, ti ostajata pri vseh treh brskalnikih popolnoma enaki.

Testirali smo tudi delovanje različnih tipov naprav in sicer namizni računalnik, telefon v pokončnem načinu in telefon v ležečen načinu.
Vsi pogledi so odzivni. Meni se na manjših napravah spremeni v "hamburger" meni, kar omogoča pregledno navigacijo. Kartice koncertov in
samih izvajalcev se na mobilni napravi (pokončno) razporedijo v 1 stolpec, na mobilni napravi (ležeče) pa v dva stolpca, na namiznem
računalniku pa v 4 stolpce. "Hero" sekcija in iskalnik ostajata vidna in delujeta pravilno na vseh treh tipih naprav.

## za razvijalce od tu naprej

## Poganjanje v Dockerju

### 1. Zahteve

- Namesti **Docker Desktop** (Windows/macOS) ali **Docker Engine** (Linux).
- Preveri, da je Docker zagnan.

### 2. Datoteka `.dockerignore`

V korenu projekta ustvari datoteko `.dockerignore` in dodaj naslednje vsebine:

```
.git*
dockerfile
docker-compose*
.dockerignore
.jshintrc
package-lock.json
node_modules
*.md
data
angular/**
!angular/build/browser/**
```

### 3. Datoteka `.env`

Za lokalni razvoj ustvari datoteko `.env` (ta se **ne dodaja v git**) in vanjo zapiši:

```
# osnovne spremenljivke
NODE_ENV=docker
PORT=3000

# lokalna baza (Docker MongoDB)
MONGODB_DOCKER_URI=mongodb://admin:password@mongodb:27017/koncerti?authSource=admin
MONGODB_DBNAME=koncertinet

# primer ključa za zunanje storitve
# RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxxxxxx
```

### 4. Dockerfiles

Docker datoteke so podane v repozitoriju, ni potrebno nič druga.

### 5. Zagon aplikacije

- Zagon z gradnjo:

  ```bash
  docker compose up --build
  ```

- Tek v ozadju:

  ```bash
  docker compose up -d --build
  ```

- Spremljanje logov:

  ```bash
  docker compose logs -f app
  ```

- Ustavitev:

  ```bash
  docker compose down
  ```

### 6. Preverjanje delovanja

- Odpri v brskalniku: [http://localhost:3000/health/alive](http://localhost:3000/health/alive)
  pričakovani odgovor:

  ```json
  { "ok": true, "time": "2025-11-09T12:00:00.000Z" }
  ```

- Če uporabljaš root ruto: [http://localhost:3000/](http://localhost:3000/)
