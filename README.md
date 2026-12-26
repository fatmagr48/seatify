# Seatify: otobüs bileti simülasyonu

Kullanıcıların sefer arayıp 2+1 düzenli bir otobüste koltuk seçtiği ve bilet aldığı bir web uygulaması.
Koltuklar, başka biri satın aldığında WebSocket üzerinden anında güncellenir. Arka planda çalışan bir
simülasyon da 10–20 saniyede bir rastgele koltuk satar.

Sayfalar: kaydırdıkça ilerleyen tanıtım sayfası (`/`), giriş ve kayıt, sefer arama (`/trips`),
koltuk seçimi (`/trips/:id`), ödeme simülasyonu (`/payment`) ve canlı bilet akışı olan yönetim paneli (`/admin`).

| Katman | Teknoloji | Port |
|---|---|---|
| Frontend | React 19 + Vite | 5173 |
| Backend | Python 3.11, FastAPI, SQLAlchemy (async) | 8000 |
| Veritabanı | PostgreSQL 15 | 5432 |
| Mesajlaşma | Redis (Pub/Sub) | 6379 |

```
.
├── docker-compose.yml          # geliştirme için bunu kullanın
├── .env.example                # .env için örnek (gizli değerler .env'de, repoya girmez)
└── bus-ticket-app/
    ├── docker-compose.yml      # alternatif (farklı portlar: 5433, 6380)
    ├── backend/
    │   ├── app/
    │   │   ├── models/         # veritabanı tabloları
    │   │   ├── schemas/        # istek/cevap doğrulama (Pydantic)
    │   │   ├── routes/         # API adresleri ve WebSocket uçları
    │   │   ├── services/       # şifreleme, JWT, yetki kontrolü
    │   │   ├── simulation/     # arka planda otomatik koltuk satışı
    │   │   └── websocket/      # bağlantı yönetimi, Redis dinleyicisi
    │   ├── tests/              # pytest testleri (ayrı test veritabanında)
    │   ├── seed.py             # örnek veri (DİKKAT: tabloları siler)
    │   ├── set_admin_password.py # admin şifresini gizli girişle değiştirir
    │   ├── clear_db.py         # tüm tabloları siler
    │   └── check_db.py         # tablo sayılarını yazdırır
    └── frontend/
        └── src/
            ├── pages/          # sayfalar
            ├── components/     # başlık, menü, yükleme ekranı, koltuk haritası
            │   └── ui/         # ortak Button, Input, Select, TextLink, Alert, ikonlar
            ├── styles/
            │   ├── seatify.css # renk/font değişkenleri (tek yer) ve ortak stiller
            │   └── pages/      # sayfaya özel stiller
            ├── utils/          # tarih, saat, fiyat ve şehir adı biçimlendirme
            └── services/api.js # backend istemcisi
```

## Gereksinimler

- Docker Engine ve Docker Compose v2 (`docker --version`, `docker compose version`)
- Başka bir şey kurmanız gerekmez. Python ve Node paketleri container'ların içine kurulur.

## Kurulum

```bash
git clone https://github.com/fatmagr48/seatify.git
cd seatify
cp .env.example .env      # sonra .env'i doldurun (aşağıdaki "Ortam değişkenleri" tablosu)
docker compose up --build -d
```

En az `SECRET_KEY` ve `POSTGRES_PASSWORD` dolu olmalı; ikisi de koda yazılı değildir. `SECRET_KEY` boşsa ya da
32 karakterden kısaysa backend başlamaz. Rastgele değer üretmek için:
`python3 -c "import secrets; print(secrets.token_urlsafe(48))"`

### Build sırasında "Could not resolve" hatası alırsanız

Bazı kurum ağlarında Docker container'ları DNS sunucularına ulaşamaz ve `apt-get` veya `npm install`
adımları başarısız olur. Sistem ayarlarına dokunmadan image'ları bilgisayarın ağını kullanarak kurabilirsiniz:

```bash
docker build --network host -t bus-ticket-app-backend  ./bus-ticket-app/backend
docker build --network host -t bus-ticket-app-frontend ./bus-ticket-app/frontend
docker compose up -d --renew-anon-volumes
```

`--renew-anon-volumes`, frontend'in eski `node_modules` volume'ünü kullanmasını engeller.
Veritabanının bulunduğu isimli `pgdata` volume'ü bundan etkilenmez.

## Örnek veri

Backend açılışta 8 seferi, `.env`'de `ADMIN_EMAIL` ve `ADMIN_PASSWORD` varsa admin kullanıcısını da kendisi
oluşturur (bu e-postayla hesap zaten varsa şifresine dokunmaz). İkisi de boşsa ve hiç admin yoksa varsayılan
şifreyle hesap **açılmaz**, log'a bir uyarı yazılır. Örnek rezervasyonlarla birlikte
dolu bir başlangıç isterseniz **boş bir veritabanında bir kez** çalıştırın:

```bash
docker compose run --rm backend python seed.py
```

> ⚠️ `seed.py` önce **bütün tabloları siler**. Veri girdikten sonra çalıştırmayın.

Örnek biletler `ornek-yolcu-xxxx@example.com` adlı uydurma bir hesaba yazılır; şifresi her çalıştırmada rastgele
üretilir ve hiçbir yerde saklanmaz.

### Admin şifresini değiştirmek / admin oluşturmak

Şifreyi terminalde gizli olarak (ekranda görünmeden) girersiniz; dosyaya ya da komut geçmişine yazılmaz:

```bash
docker compose exec backend python set_admin_password.py
```

## Ortam değişkenleri (.env)

Gizli değerler kök klasördeki `.env` dosyasından okunur (`docker compose` bu dosyayı kendisi yükler).
Örnek ve açıklamalar `.env.example` içinde. Alternatif `bus-ticket-app/docker-compose.yml` kullanılıyorsa
`.env` dosyası `bus-ticket-app/` klasörüne konmalıdır.

| Değişken | Kullanan | Açıklama |
|---|---|---|
| `SECRET_KEY` | backend | **Zorunlu**, en az 32 karakter: JWT imza anahtarı |
| `POSTGRES_PASSWORD` | db, backend | **Zorunlu**: veritabanı şifresi. Yalnızca veritabanı volume'ü ilk oluşturulurken uygulanır; var olan veritabanının şifresini değiştirmez |
| `POSTGRES_USER` / `POSTGRES_DB` | db, backend | Boşsa `postgres` / `busticket` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | backend | İsteğe bağlı: ilk admin hesabı |
| `CORS_ORIGINS` | backend | Boşsa `http://localhost:5173` (virgülle birden fazla adres). `*` verilirse backend başlamaz |
| `DOCS_ENABLED` | backend | Boşsa `true`. `false` olunca `/docs`, `/redoc` ve `/openapi.json` kapanır |

Compose bunlardan `DATABASE_URL`'i kendisi kurar; `REDIS_URL` (`redis://redis:6379`) ve `VITE_API_URL`
(`http://localhost:8000`) gizli olmadığı için compose dosyasında yazılıdır.

> ⚠️ Portlar bütün ağ arayüzlerine açık: bu kurulum **yalnızca yerel geliştirme içindir**.
> Uygulamayı paylaşılan bir ağda açık bırakmayın.

`.env`, `*.env` ve `*.bak` dosyaları `.gitignore` içinde; commit'e girmez.

## Çalıştırma

| Komut | Ne yapar |
|---|---|
| `docker compose up -d` | Dört servisi arka planda başlatır |
| `docker compose ps` | Servislerin durumunu gösterir |
| `docker compose logs -f backend` | Backend log'larını canlı izler (`frontend`, `db`, `redis` de olur) |
| `docker compose stop` | Durdurur (container'lar silinmez) |
| `docker compose down` | Durdurur ve container'ları siler, **veritabanı verisi kalır** |
| `docker compose down -v` | ⚠️ Veritabanı volume'ünü de siler, tüm veri gider |

Adresler:

- Uygulama: http://localhost:5173
- Yönetici girişi: http://localhost:5173/admin-login (`.env`'deki `ADMIN_EMAIL` / `ADMIN_PASSWORD`)
- API belgesi: http://localhost:8000/docs (`DOCS_ENABLED=false` ile kapatılabilir)
- Veritabanı (5432) ve Redis (6379) yalnızca bu bilgisayardan (127.0.0.1) erişilebilir; ağdaki diğer cihazlara açık değildir.

Backend `--reload` ile, frontend Vite ile çalışır; kod değişiklikleri yeniden kurulum gerekmeden yansır.
Yalnızca `requirements.txt` veya `package.json` değişirse image'ları yeniden kurun.

## Testler ve kontroller

### Backend testleri (pytest)

Testler **ayrı bir veritabanında** çalışır ve adı `_test` ile bitmeyen bir veritabanına bağlanmayı reddeder.
Redis yayınları sahteyle değiştirilir; çalışan uygulamaya mesaj gitmez. Test veritabanını bir kez oluşturun,
sonra testleri geçici bir container'da çalıştırın (pytest projeye ya da bilgisayarınıza kurulmaz):

```bash
set -a; . ./.env; set +a          # POSTGRES_* değerlerini .env'den okur (ekrana yazmaz)
docker compose exec db createdb -U "${POSTGRES_USER:-postgres}" busticket_test

docker run --rm --network host -v "$PWD/bus-ticket-app/backend":/app -w /app \
  -e TEST_DATABASE_URL="postgresql+asyncpg://${POSTGRES_USER:-postgres}:${POSTGRES_PASSWORD}@localhost:5432/busticket_test" \
  bus-ticket-app-backend sh -c "pip install -q -r requirements-dev.txt && python -m pytest -q -p no:cacheprovider"
```

Testler kendi geçici hesaplarını rastgele e-posta ve şifreyle oluşturur; kodda sabit şifre yoktur.
Kapsam: kayıt, giriş, yanlış şifre, süresi dolmuş ve bozulmuş token, giriş deneme sınırı, yolcunun admin
uç noktalarına ve başkasının bilet bilgisine erişememesi, bilet alma, dolu koltuk, geçersiz TC ve aynı koltuğa
aynı anda iki istek.

### Diğer kontroller

```bash
# Frontend lint
docker compose exec frontend npx eslint .

# Frontend production build (dosyaları klasörünüze yazmaz)
docker run --rm -v "$PWD/bus-ticket-app/frontend":/app -v /app/node_modules \
  bus-ticket-app-frontend npx vite build --outDir /tmp/dist

# Backend sözdizimi kontrolü
docker compose exec backend python -m compileall -q app
```

Bilinen durum: ESLint 2 hata ve 1 uyarı veriyor (`react-hooks/set-state-in-effect` ve
`exhaustive-deps`, `Trips.jsx` ve `SeatSelection.jsx` içinde). Hepsi verinin sayfa açılırken
`useEffect` içinde çekilmesinden geliyor. Veri çekme mantığına dokunmamak için bilerek bırakıldı.

## Bilinen sorunlar

- Yanlış şifreyle girişte hata mesajı görünmüyor: `services/api.js`, her 401 cevabında sayfayı `/login`'e yeniden yüklüyor.
- Arayüz İngilizcedir (`lang="en"`). Şehirler ekranda "İstanbul" ve "İzmir" yazılır; veritabanında ve aramada "Istanbul" ve "Izmir" olarak kalır.
- Kullanıcının kendi biletlerini listeleyen bir sayfa yok: backend'de bunun için bir uç nokta bulunmuyor.
- Giriş deneme sınırı backend sürecinin hafızasında tutulur: tek süreç için yeterli, birden fazla sunucuda Redis'e taşınmalı.

## Lisanslar

TikTok Sans fontu SIL Open Font License 1.1 ile dağıtılır; lisans metni
`bus-ticket-app/frontend/src/assets/fonts/` içindedir.
