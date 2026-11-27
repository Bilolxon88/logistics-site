# Logistics & Mobility

**Muammo.** Hududlararo yuk tashuvchi kichik korxonada buyurtmalar turli chatlarda yuritilsa, dispetcher qaysi mashina bo‘shligini va yuk unga sig‘ishini qo‘lda tekshiradi. Bir mashinaga ikki faol reys berilishi mumkin.

**Kim uchun.** O‘zbekistonda shaharlararo yuklarni rejalashtiradigan dispetcher va kichik avtopark boshqaruvchisi uchun.

**Yechim.** Dispetcher yukning yo‘nalishi va og‘irligini kiritadi. Ilova bo‘sh mashinalardan sig‘imi yetadiganlarini saralaydi, eng kichik yetarli sig‘imni tavsiya qiladi va bandlik foizini ko‘rsatadi. Dispetcher reysni yo‘lga chiqaradi. Yuk yetkazilganda mashina yana bo‘sh transport ro‘yxatiga qaytadi.

[Ochiq demo](https://yukyon-dispetcher.loftyhoneydew8.chatgpt.site) · [GitHub repozitoriy](https://github.com/Bilolxon88/logistics-site)

## Ishga tushirish

Node.js 22.16 yoki undan yangi versiya kerak. Lokal rejim Node.js tarkibidagi SQLite va HTTP serverdan foydalanadi. Paket o‘rnatish shart emas.

```bash
npm start
```

Brauzerda [bosh sahifani](http://127.0.0.1:4178) yoki [dispetcher panelini](http://127.0.0.1:4178/panel) oching. Birinchi API so‘rovida 6 ta namunaviy mashina va 12 ta yuk yozuvi yaratiladi. Keyingi ishga tushirishda o‘zgarishlar saqlanadi. Lokal sozlamalarni o‘zgartirish uchun `.env.example` faylini `.env` nomi bilan nusxalang. `PORT` portni, `DATABASE_PATH` SQLite fayli manzilini belgilaydi. Git lokal baza va `.env` faylini e’tiborsiz qoldiradi.

## Demo ssenariysi

1. **Yuklar → Yangi yuk** orqali Toshkentdan Samarqandga 9 000 kg yuk kiriting.
2. Mos transport tavsiyasini ko‘ring va **Tanlash** tugmasini bosing. Holatni **Yo‘lda** qilib saqlang.
3. **Reyslar xaritasi**da yangi reysni tanlang. **3D** tugmasi qiya va tekis ko‘rinishlar o‘rtasida almashtiradi. O‘ng panelda tanlangan reysning yuk nomi va transport sig‘imi bandligini ko‘ring. Transport belgisi reys yo‘nalishini ko‘rsatadi, xarita sxematik.
4. **Avtopark**da mashina reysda ekanini tekshiring. Yuk tafsilotidan **Tahrirlash → Yetkazildi** qilib saqlang. Mashina bo‘shaydi.
5. Yuk nomi yoki raqami bo‘yicha qidiring, holat bo‘yicha filtrlang. Tafsilot oynasidan yozuvni tahrirlash va o‘chirish mumkin.
6. **Tahlil** sahifasida faol avtopark sig‘imi, yetkazmalar va yo‘nalish yuklamasini ko‘ring. **CSV yuklash** tugmasi yuk yozuvlarini eksport qiladi. Yuqori paneldagi rejim tugmasi tanlovni brauzerda saqlaydi.

## Baza va biznes qoidalari

Bitta transport ko‘p yuk yozuviga bog‘lanadi. `shipments.vehicle_id` tashqi kaliti `vehicles.id` ga ishora qiladi. Kutilayotgan yukda transport tanlash ixtiyoriy.

- Server yukni saqlashning o‘zida uning og‘irligini transport sig‘imi bilan solishtiradi.
- SQLite’dagi shartli yagona indeks bir mashinaga bir vaqtda faqat bitta **Yo‘lda** reysini ruxsat etadi.
- Bog‘langan yukdan kichik sig‘im belgilash va yuk tarixi bog‘langan mashinani o‘chirish bloklanadi.
- Jo‘natish va yetkazish shaharlari turlicha bo‘lishi kerak. Og‘irlik va sig‘im musbat butun kilogrammlarda kiritiladi.

## REST API

Barcha javoblar JSON formatida. `POST` va `PUT` uchun `Content-Type: application/json` yuboring. `PUT` yozuvning barcha tahrirlanadigan maydonlarini qabul qiladi.

| Amal               | Yuklar                    | Transport                | Natija                  |
| ------------------ | ------------------------- | ------------------------ | ----------------------- |
| Ro‘yxat va qidiruv | GET /api/shipments        | GET /api/vehicles        | 200, massiv             |
| Bitta yozuv        | GET /api/shipments/:id    | GET /api/vehicles/:id    | 200, obyekt             |
| Yaratish           | POST /api/shipments       | POST /api/vehicles       | 201, obyekt va Location |
| Tahrirlash         | PUT /api/shipments/:id    | PUT /api/vehicles/:id    | 200, yangilangan obyekt |
| O‘chirish          | DELETE /api/shipments/:id | DELETE /api/vehicles/:id | 200, o‘chirilgan ID     |

**Filtrlar.** Ikkala ro‘yxat ham `q` va `status` parametrlarini qabul qiladi. Yuk uchun `waiting`, `transit`, `delivered`; transport uchun `free`, `busy`. Masalan, `GET /api/shipments?q=Toshkent&status=transit`.

**Yuk yaratish namunasi**

```json
{
  "cargo": "Qurilish materiallari",
  "origin": "Toshkent",
  "destination": "Jizzax",
  "weight": 4500,
  "status": "waiting",
  "vehicle_id": null
}
```

**Transport yaratish namunasi**

```json
{
  "model": "Isuzu NPR",
  "driver": "Demo haydovchi",
  "plate": "01 T 555 TT",
  "capacity": 5000
}
```

Xato namunasi — `409 Conflict` va `{"error":"Bu transport boshqa faol reysda."}`. API noto‘g‘ri JSON yoki filtr uchun 400, ruxsat etilmagan boshqa saytdan yozishda 403, topilmagan resursga 404, noto‘g‘ri HTTP usuliga 405, biznes ziddiyatiga 409, katta so‘rovga 413, noto‘g‘ri kontent turiga 415 va maydon validatsiyasiga 422 qaytaradi.

## Texnologiyalar va tekshiruv

Frontend o‘zbekcha JavaScript modullari, CSS va interaktiv SVG xaritadan iborat. Loyiha oltita sahifa va bitta REST backenddan iborat. Lokal rejimda Node.js va SQLite, hostingda Vinext, Cloudflare Worker va D1 ishlatiladi. Drizzle sxemasi va SQL migratsiyasi repoda saqlanadi. Namunaviy yozuvlar ochiq demo uchun mo‘ljallangan.

```bash
npm test
```

Test vaqtinchalik bazada HTTP orqali CRUD, qidiruv, ziddiyatlar, tashqi kalit, bo‘sh javob va server qayta ishga tushgandan keyingi saqlanishni tekshiradi.

Hosting buildi uchun:

```bash
npm ci
npm run build
```

D1 ulanishi `DB` binding orqali beriladi. Bazaga kirish kalitini frontendga qo‘yish talab etilmaydi.

## Cloudflare’ga deploy

Avval Cloudflare CLI’ga kiring va D1 bazasini yarating:

```bash
npx wrangler login
npx wrangler d1 create logistics-mobility
```

Yaratilgan bazaning `database_id` qiymatini `.env` fayliga `CLOUDFLARE_D1_DATABASE_ID` nomi bilan kiriting. Yangi bazaga sxemani bir marta qo‘llang:

```bash
npm run build
npx wrangler d1 execute logistics-mobility --remote --file=drizzle/0000_initial_logistics.sql
```

Keyin build va deployni ishga tushiring:

```bash
npm run deploy
```
