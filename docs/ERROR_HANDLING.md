# Error Handling Implementation

## Pregled

Implementiran je celovit sistem za obravnavo napak v aplikaciji, ki zajema:

- HTTP Interceptor na Angular strani
- Specifične error komponente (403, 404)
- Izboljšan backend error handling
- Uporabniku prijazna sporočila

## Backend (app.js)

### Zaporedje obdelave zahtevkov:

```
1. API rute (/api/*)
2. 404 handler za neobstoječe API endpointe
3. Angular SPA fallback (vrne index.html za vse ostale poti)
4. Globalni error handler
```

### API 404 Handler

```javascript
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint ne obstaja.',
  });
});
```

### Globalni Error Handler

```javascript
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  const statusCode = err.status || 500;
  const message = err.message || 'Napaka strežnika.';
  res.status(statusCode).json({
    success: false,
    message: message,
  });
});
```

## Middleware (api/middleware/auth.js)

### Preverjanje brisanih uporabnikov

```javascript
const user = await User.findById(decoded.id).select('-password');
if (!user) {
  return res.status(401).json({
    success: false,
    message: 'Uporabnik s tem tokenom ne obstaja več.',
  });
}
```

### Preverjanje blokiranih uporabnikov

```javascript
if (user.status === 'blocked') {
  return res.status(403).json({
    success: false,
    message: 'Vaš račun je blokiran.',
  });
}
```

## Frontend - HTTP Interceptor

### Lokacija

`angular/src/app/interceptors/error.interceptor.ts`

### Funkcionalnost

#### 401 Unauthorized

- **Uporabnik izbrisan**: Odstrani token, prikaže sporočilo, preusmeri na /login
- **Token potekel**: Odstrani token, prikaže sporočilo, preusmeri na /login
- **Ostale 401 napake**: Prikaže generično sporočilo

#### 403 Forbidden

- **Račun blokiran**: Odstrani token, prikaže "Vaš račun je blokiran", preusmeri na /login
- **Ni pravice**: Preusmeri na /403 stran

#### 404 Not Found

- Prikaže "Vsebina ni bila najdena"

#### 500 Server Error

- Prikaže "Napaka strežnika. Prosimo, poskusite kasneje."

### Primer kode

```typescript
case 401:
  if (error.error?.message === 'Uporabnik s tem tokenom ne obstaja več.') {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    alert(errorMessage);
    router.navigate(['/login']);
  }
  break;

case 403:
  if (error.error?.message === 'Vaš račun je blokiran.') {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    alert(errorMessage);
    router.navigate(['/login']);
  }
  break;
```

## Error Komponente

### 403 Forbidden Component

- **Lokacija**: `angular/src/app/components/errors/forbidden.component.ts`
- **Prikaz**: Rumena 403 številka, "Dostop zavrnjen"
- **Akcije**:
  - Gumb "Nazaj na domačo stran" → /
  - Gumb "Prijava" → /login

### 404 Not Found Component

- **Lokacija**: `angular/src/app/components/errors/not-found.component.ts`
- **Prikaz**: Rdeča 404 številka, "Stran ne obstaja"
- **Akcije**:
  - Gumb "Nazaj na domačo stran" → /
  - Gumb "Nazaj" → history.back()

## Guards

### AdminGuard

- Preveri, ali je uporabnik admin
- Če NI admin: preusmeri na **/403** (prej je šlo na /)
- Prikaže console.warn sporočilo

```typescript
if (!authService.isAdmin()) {
  console.warn('Admin Guard: Uporabnik NI admin, preusmeritev na /403');
  router.navigate(['/403']);
  return false;
}
```

## Routing (app.routes.ts)

### Error Routes

```typescript
{ path: '403', component: ForbiddenComponent },
{ path: '404', component: NotFoundComponent },
{ path: '**', component: NotFoundComponent }, // Wildcard route
```

### Wildcard Route

- Prej: `{ path: '**', redirectTo: '' }` → preusmeritev na domačo stran
- Zdaj: `{ path: '**', component: NotFoundComponent }` → prikaže 404 stran

## Registracija Interceptorja (app.config.ts)

```typescript
import { ErrorInterceptor } from './interceptors/error.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient(withInterceptors([ErrorInterceptor]))],
};
```

## Testni scenariji

### 1. Admin blokira uporabnika med sejo

**Koraki**:

1. Uporabnik se prijavi normalno
2. Admin gre na Admin → Users → izbere uporabnika → spremeni status na "blocked"
3. Blokirani uporabnik poskuša naložiti /profile-view

**Rezultat**:

- Backend vrne: `403 { success: false, message: "Vaš račun je blokiran." }`
- Interceptor zazna sporočilo
- Prikaže `alert("Vaš račun je blokiran.")`
- Odstrani token in user iz localStorage
- Preusmeri na /login

### 2. Admin izbriše uporabnika

**Koraki**:

1. Uporabnik se prijavi normalno
2. Admin izbriše uporabnika iz baze
3. Uporabnik poskuša naložiti katerokoli zaščiteno stran

**Rezultat**:

- Backend vrne: `401 { success: false, message: "Uporabnik s tem tokenom ne obstaja več." }`
- Interceptor zazna sporočilo
- Prikaže `alert("Uporabnik s tem tokenom ne obstaja več.")`
- Odstrani token in user
- Preusmeri na /login

### 3. Navaden uporabnik poskusi dostopati do /admin

**Koraki**:

1. Navaden uporabnik (ne admin) se prijavi
2. V URL vnese /admin

**Rezultat**:

- AdminGuard preveri `authService.isAdmin()` → false
- Preusmeri na `/403`
- Prikaže ForbiddenComponent z gumboma za prijavo ali domov

### 4. Neobstoječa Angular ruta

**Koraki**:

1. V URL vnese /neobstojeca-stran

**Rezultat**:

- Angular router ujame wildcard route `**`
- Prikaže NotFoundComponent (404 stran)
- Gumb "Nazaj" deluje z history.back()

### 5. Neobstoječ API endpoint

**Koraki**:

1. Frontend pošlje zahtevek na /api/neobstojec-endpoint

**Rezultat**:

- app.js ujame z `/api/*` handler
- Vrne `404 { success: false, message: "API endpoint ne obstaja." }`
- Interceptor zajame napako in vrže error z message
- Komponenta prikaže error sporočilo

## HTML Error Pages (za nejavne strežnike)

Za primere, ko Express ne deluje:

- **docs/403.html**: Statična HTML stran za dostop zavrnjen
- **docs/404.html**: Statična HTML stran za stran ne obstaja
- **docs/400.html**: Že obstaja (client error)
- **docs/500.html**: Že obstaja (server error)

Te strani se ne uporabljajo v SPA načinu, ampak so namenjene kot fallback.

## Povzetek tokov napak

```
USER ACTION → BACKEND RESPONSE → INTERCEPTOR → USER EXPERIENCE
─────────────────────────────────────────────────────────────

Blokirani račun:
Profile load → 403 "Vaš račun je blokiran." → Interceptor detects →
alert() + logout + redirect /login

Izbrisani račun:
Profile load → 401 "Uporabnik ne obstaja več." → Interceptor detects →
alert() + logout + redirect /login

Ni admin pravice:
/admin access → AdminGuard checks → isAdmin() = false →
navigate(['/403']) → ForbiddenComponent

Neobstoječa stran:
/unknown → Router wildcard ** → NotFoundComponent

Neobstoječ API:
GET /api/unknown → 404 handler → 404 JSON → Interceptor → error.message
```

## Prednosti implementacije

1. **Centralizirano**: Ena točka za obravnavo vseh HTTP napak
2. **Uporabniku prijazno**: Specifična sporočila namesto generičnih
3. **Varnost**: Avtomatski logout pri brisanih/blokiranih računih
4. **Konsistentno**: Vsi API-ji vračajo isti format { success, message }
5. **Debuggable**: console.error logira vse napake
6. **SEO friendly**: 404 komponenta namesto redirecta
