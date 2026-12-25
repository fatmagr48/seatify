# Seatify: otobüs bileti simülasyonu

Kullanıcıların sefer arayıp 2+1 düzenli bir otobüste koltuk seçtiği ve bilet aldığı bir web uygulaması.
Koltuklar, başka biri satın aldığında WebSocket üzerinden anında güncellenir. Arka planda çalışan bir
simülasyon da 10–20 saniyede bir rastgele koltuk satar.

| Katman | Teknoloji | Port |
|---|---|---|
| Frontend | React 19 + Vite | 5173 |
| Backend | Python 3.11, FastAPI, SQLAlchemy (async) | 8000 |
| Veritabanı | PostgreSQL 15 | 5432 |
| Mesajlaşma | Redis (Pub/Sub) | 6379 |

```
.
├── docker-compose.yml          # geliştirme için bunu kullanın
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
    │   ├── seed.py             # örnek veri (DİKKAT: tabloları siler)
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
docker compose up --build -d
```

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

Backend açılışta admin kullanıcısını ve 8 seferi kendisi oluşturur. Örnek rezervasyonlarla birlikte
dolu bir başlangıç isterseniz **boş bir veritabanında bir kez** çalıştırın:

```bash
docker compose run --rm backend python seed.py
```

> ⚠️ `seed.py` önce **bütün tabloları siler**. Veri girdikten sonra çalıştırmayın.

## Ortam değişkenleri (.env)

Proje şu an bir `.env` dosyası **okumuyor**. Değerler `docker-compose.yml` içinde yazılı ve yerel
geliştirme için başka bir ayar gerekmez:

| Değişken | Kullanan | Değer (compose) |
|---|---|---|
| `DATABASE_URL` | backend | `postgresql+asyncpg://postgres:postgres@db:5432/busticket` |
| `REDIS_URL` | backend | `redis://redis:6379` |
| `VITE_API_URL` | frontend | `http://localhost:8000` |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | db | `postgres` / `postgres` / `busticket` |

> ⚠️ **Yalnızca yerel geliştirme içindir.** JWT imza anahtarı (`SECRET_KEY`,
> `backend/app/services/auth_service.py`), varsayılan admin hesabı ve veritabanı şifresi kodda sabit
> yazılı. Bu değerlerin `.env` dosyasına taşınması ve portların yalnızca `127.0.0.1`'e açılması
> planlanan güvenlik çalışmasının parçası. O zamana kadar uygulamayı paylaşılan bir ağda açık bırakmayın.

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
- Yönetici girişi: http://localhost:5173/admin-login (varsayılan: `admin@admin.com` / `admin`)
- API belgesi: http://localhost:8000/docs

Backend `--reload` ile, frontend Vite ile çalışır; kod değişiklikleri yeniden kurulum gerekmeden yansır.
Yalnızca `requirements.txt` veya `package.json` değişirse image'ları yeniden kurun.

## Testler ve kontroller

Henüz otomatik test paketi (pytest / Vitest) yok; eklenmesi planlanıyor. Şu an çalıştırılabilen kontroller:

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
- Yönetim panelindeki canlı log, gerçek kullanıcı rezervasyonlarını göstermiyor: `messaging_utils.py` içindeki arka plan görevi bir değişkende saklanmadığı için Python tarafından siliniyor.
- Arayüz İngilizcedir (`lang="en"`). Şehirler ekranda "İstanbul" ve "İzmir" yazılır; veritabanında ve aramada "Istanbul" ve "Izmir" olarak kalır.
- Kullanıcının kendi biletlerini listeleyen bir sayfa yok: backend'de bunun için bir uç nokta bulunmuyor.
- Yönetim paneli WebSocket'i (`/ws/admin`) kimlik doğrulaması istemiyor.

## Lisanslar

Fontlar (Instrument Serif, Hanken Grotesk) SIL Open Font License 1.1 ile dağıtılır; lisans metinleri
`bus-ticket-app/frontend/src/assets/fonts/` içindedir.
