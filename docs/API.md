# API Documentation

**Base URL:** `http://localhost:3000/api`

**Autentikasi:** Sebagian besar endpoint membutuhkan token JWT. Kirim pada header:

```
Authorization: Bearer <accessToken>
```

Token didapat dari `POST /api/auth/register` atau `POST /api/auth/login`. Endpoint yang membutuhkan role `ADMIN` akan menolak akses role `STAFF` dengan status `403`.

---

## Auth

### `POST /api/auth/register` — Registrasi User

Membuat akun user baru. Role default: `STAFF`.

**Request Body:**

```json
{
  "name": "Rifaa Fikri",
  "email": "rifaa@example.com",
  "password": "rahasia123"
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | ✅ | Min 3 karakter |
| `email` | string | ✅ | Format email valid |
| `password` | string | ✅ | Min 6 karakter |

**Response (201):**

```json
{
  "success": true,
  "message": "Registrasi berhasil",
  "data": {
    "user": {
      "id": "a1b2c3d4-...",
      "name": "Rifaa Fikri",
      "email": "rifaa@example.com",
      "role": "STAFF",
      "isActive": true,
      "createdAt": "2026-08-04T10:00:00.000Z"
    },
    "accessToken": "<jwt>",
    "refreshToken": "<jwt>"
  }
}
```

**Error (409):** Email sudah terdaftar.

---

### `POST /api/auth/login` — Login

**Request Body:**

```json
{
  "email": "rifaa@example.com",
  "password": "rahasia123"
}
```

**Response (200):** Sama seperti response register, berisi `user`, `accessToken`, dan `refreshToken`.

**Error (401):** Email atau password salah.

---

### `GET /api/auth/me` — Profil User Saat Ini

**Auth:** Bearer token.

**Response (200):**

```json
{
  "success": true,
  "message": "Data user berhasil diambil",
  "data": {
    "id": "a1b2c3d4-...",
    "name": "Rifaa Fikri",
    "email": "rifaa@example.com",
    "role": "STAFF",
    "isActive": true,
    "createdAt": "2026-08-04T10:00:00.000Z"
  }
}
```

---

## Categories

### `GET /api/categories` — Daftar Kategori

**Auth:** Bearer token.

**Query Parameters:**

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | integer | `1` | Halaman |
| `limit` | integer | `10` | Data per halaman (max 100) |
| `search` | string | — | Cari berdasarkan nama (case-insensitive) |
| `sort` | `asc` / `desc` | `asc` | Urutkan berdasarkan nama |

**Response (200):**

```json
{
  "success": true,
  "message": "Kategori berhasil diambil",
  "data": [
    {
      "id": "a1b2c3d4-...",
      "name": "Elektronik",
      "description": "Barang elektronik",
      "isActive": true,
      "createdAt": "2026-08-01T08:00:00.000Z",
      "updatedAt": "2026-08-01T08:00:00.000Z"
    }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 }
}
```

### `POST /api/categories` — Buat Kategori

**Auth:** Bearer token, role `ADMIN`.

**Request Body:**

```json
{
  "name": "Elektronik",
  "description": "Barang elektronik"
}
```

**Response (201):** Data kategori yang dibuat.

**Error (409):** Nama kategori sudah ada.

### `GET /api/categories/{id}` — Detail Kategori

**Auth:** Bearer token. Response menyertakan `_count.products` (jumlah produk dalam kategori).

**Error (404):** Kategori tidak ditemukan.

### `PUT /api/categories/{id}` — Update Kategori

**Auth:** Bearer token, role `ADMIN`.

**Request Body:** `name` (wajib), `description`, `isActive`.

**Error (404 / 409):** Tidak ditemukan / nama dipakai kategori lain.

### `DELETE /api/categories/{id}` — Hapus Kategori

**Auth:** Bearer token, role `ADMIN`.

**Error (400):** Kategori masih digunakan oleh produk.

---

## Locations

### `GET /api/locations` — Daftar Lokasi

**Auth:** Bearer token. Query sama dengan categories. `search` mencari berdasarkan `name` atau `code`.

### `POST /api/locations` — Buat Lokasi

**Auth:** Bearer token, role `ADMIN`.

**Request Body:**

```json
{
  "name": "Rak A1",
  "code": "RAK-A1"
}
```

`code` maksimal 10 karakter.

**Error (409):** Nama atau kode sudah dipakai.

### `GET /api/locations/{id}` — Detail Lokasi

**Auth:** Bearer token. Response menyertakan `_count.products`.

### `PUT /api/locations/{id}` — Update Lokasi

**Auth:** Bearer token, role `ADMIN`. Body: `name`, `code`, `isActive` (opsional).

### `DELETE /api/locations/{id}` — Hapus Lokasi

**Auth:** Bearer token, role `ADMIN`.

**Error (400):** Lokasi masih digunakan oleh produk.

---

## Products

### `GET /api/products` — Daftar Produk

**Auth:** Bearer token.

**Query Parameters:**

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | integer | `1` | Halaman |
| `limit` | integer | `10` | Data per halaman (max 100) |
| `search` | string | — | Cari berdasarkan nama atau SKU |
| `sort` | `asc` / `desc` | `asc` | Urutkan berdasarkan nama |
| `categoryId` | UUID | — | Filter kategori |
| `locationId` | UUID | — | Filter lokasi |

### `POST /api/products` — Buat Produk

**Auth:** Bearer token, role `ADMIN`.

**Request Body:**

```json
{
  "name": "Laptop Gaming",
  "sku": "LPT-001",
  "description": "Laptop untuk gaming",
  "stock": 10,
  "minimumStock": 5,
  "categoryId": "a1b2c3d4-...",
  "locationId": "a1b2c3d4-..."
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | ✅ | Min 3 karakter |
| `sku` | string | ✅ | Harus unik |
| `description` | string | ❌ | |
| `stock` | integer | ❌ | Default: `0`, min 0 |
| `minimumStock` | integer | ❌ | Default: `10`, min 0 |
| `categoryId` | UUID | ✅ | Kategori harus ada |
| `locationId` | UUID | ✅ | Lokasi harus ada |

**Error (400 / 409):** Kategori/lokasi tidak ditemukan / SKU sudah ada.

### `GET /api/products/{id}` — Detail Produk

**Auth:** Bearer token. Response menyertakan objek `category` dan `location`.

### `GET /api/products/{id}/stock` — Info Stok Produk

**Auth:** Bearer token.

**Response (200):**

```json
{
  "success": true,
  "message": "Info stok produk berhasil diambil",
  "data": {
    "productId": "a1b2c3d4-...",
    "name": "Laptop Gaming",
    "sku": "LPT-001",
    "currentStock": 10,
    "minimumStock": 5,
    "status": "safe"
  }
}
```

`status`: `safe` (stok >= minimum), `low` (0 < stok < minimum), `out` (stok = 0).

### `PUT /api/products/{id}` — Update Produk

**Auth:** Bearer token, role `ADMIN`.

**Request Body:** `name`, `sku`, `minimumStock`, `categoryId`, `locationId` (wajib); `description`, `isActive` (opsional).

### `DELETE /api/products/{id}` — Hapus Produk

**Auth:** Bearer token, role `ADMIN`.

**Error (400):** Produk memiliki riwayat stock movement.

---

## Stock Movements

### `POST /api/movements/inbound` — Barang Masuk

**Auth:** Bearer token. Menambah stok produk.

**Request Body:**

```json
{
  "productId": "a1b2c3d4-...",
  "quantity": 5,
  "notes": "Restok mingguan"
}
```

`quantity` harus lebih dari 0.

**Response (201):** Berisi `movement` dan `updatedProduct` (stok setelah update).

### `POST /api/movements/outbound` — Barang Keluar

**Auth:** Bearer token. Mengurangi stok produk.

**Request Body:** Sama seperti inbound.

**Error (400):** Stok tidak mencukupi.

### `GET /api/movements/history` — Riwayat Movement

**Auth:** Bearer token.

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `page` | integer | Default `1` |
| `limit` | integer | Default `10`, max 100 |
| `productId` | UUID | Filter produk |
| `type` | `INBOUND` / `OUTBOUND` | Filter tipe |
| `startDate` | date-time | Filter sejak (inklusif) |
| `endDate` | date-time | Filter hingga (inklusif) |

Response item menyertakan `product` (`id`, `name`, `sku`) dan `user` (`id`, `name`).

---

## Reports

### `GET /api/reports/summary` — Rekap Gudang

**Auth:** Bearer token.

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `date` | date (`YYYY-MM-DD`) | Default: hari ini |

**Response (200):**

```json
{
  "success": true,
  "message": "Rekap gudang berhasil diambil",
  "data": {
    "totalProducts": 100,
    "totalCategories": 5,
    "totalLocations": 3,
    "totalStockInboundToday": 20,
    "totalStockOutboundToday": 8,
    "totalUsers": 4
  }
}
```

**Error (400):** Format tanggal tidak valid.

### `GET /api/reports/low-stock` — Produk Stok Rendah

**Auth:** Bearer token.

**Query Parameters:** `threshold` (default `10`), `page`, `limit` (max 100).

**Response (200):** Paginasi berisi produk dengan `stock < threshold`, menyertakan `categoryName` dan `locationName`.

---

## Dashboard

### `GET /api/dashboard/stats` — Statistik Dashboard

**Auth:** Bearer token.

**Query Parameters:**

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `period` | `today` / `week` / `month` | `week` | Periode agregasi movement |

**Response (200):**

```json
{
  "success": true,
  "message": "Statistik dashboard berhasil diambil",
  "data": {
    "overview": {
      "totalProducts": 100,
      "totalStock": 500,
      "lowStockCount": 3,
      "outOfStockCount": 1
    },
    "movements": {
      "totalInbound": 20,
      "totalOutbound": 8,
      "netMovement": 12
    },
    "topProducts": [
      { "id": "a1b2c3d4-...", "name": "Laptop", "sku": "LPT-001", "totalMovement": 10 }
    ],
    "categoryDistribution": [
      { "categoryName": "Elektronik", "productCount": 40, "totalStock": 200 }
    ]
  }
}
```

### `GET /api/dashboard/recent-movements` — Movement Terbaru

**Auth:** Bearer token.

**Query Parameters:** `page`, `limit` (default `10`, max 50).

**Response (200):** Paginasi movement terbaru dengan relasi `product` dan `user`.

---

## Activity Logs

### `GET /api/activity-logs` — Log Aktivitas

**Auth:** Bearer token.

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `page` | integer | Default `1` |
| `limit` | integer | Default `10`, max 100 |
| `userId` | UUID | Filter user |
| `action` | `CREATE` / `UPDATE` / `DELETE` / `LOGIN` / `LOGOUT` | Filter aksi |
| `entity` | string | Filter entitas (contoh: `Products`, `Categories`) |
| `startDate` | date-time | Filter sejak (inklusif) |
| `endDate` | date-time | Filter hingga (inklusif) |

**Response (200):**

```json
{
  "success": true,
  "message": "Activity logs berhasil diambil",
  "data": [
    {
      "id": "a1b2c3d4-...",
      "action": "CREATE",
      "entity": "Products",
      "entityId": "a1b2c3d4-...",
      "detail": { "name": "Laptop Gaming", "sku": "LPT-001" },
      "userName": "Rifaa Fikri",
      "createdAt": "2026-08-04T10:00:00.000Z"
    }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 }
}
```

---

## Format Respons Umum

| Amplop | Penggunaan |
|--------|-----------|
| `{ success, message, data? }` | Create, Update, Get By ID, Delete |
| `{ success, message, data[], pagination }` | Get All / List |

**Error (validation):**

```json
{
  "success": false,
  "message": "Validasi gagal",
  "errors": {
    "name": ["Nama minimal 3 karakter"]
  }
}
```
