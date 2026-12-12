# 📋 Product Requirements Document (PRD)
# DivTask — Multi-Device Division Task Manager

---

| Field | Detail |
|---|---|
| **Nama Produk** | DivTask |
| **Versi PRD** | 1.0 |
| **Tanggal** | 29 September 2026 |
| **Status** | Final |
| **Tech Stack Frontend** | React (via Vite), Tailwind CSS, shadcn/ui, Lucide React Icons |
| **Tech Stack Backend** | Node.js (Express) + SQLite (via Prisma atau Better-SQLite3) |
| **Repository** | `/home/user/Documents/project/DivTask` |

---

## 1. Problem Statement

Tugas perkuliahan mengharuskan mahasiswa membangun sistem berarsitektur *Client-Server* di mana client melakukan *request* penuh ke API server dari mesin/IP yang berbeda. Di sisi fungsionalitas praktis, sebuah kepanitiaan atau divisi organisasi sering kesulitan melacak progres tugas secara interaktif tanpa harus bergantung pada *platform* berat. 

Solusi DivTask berfokus pada Kanban Board berkinerja tinggi namun *lightweight*. Server (Device A) menyimpan *REST API* dan basis data, sementara anggota divisi (Client pada Device B, C, D, dsb.) dapat mengakses dan memperbarui tugas mereka kapan saja, dari perangkat HP, tablet, atau PC apa pun via *browser* secara *real-time*. Frontend dibangun eksklusif menggunakan *shadcn/ui* dan *Lucide* untuk menjamin UI/UX yang modern dan estetis tanpa kompleksitas Next.js.

---

## 2. User Personas

### Persona 1: Ketua Divisi (Project Manager)

| Aspek | Detail |
|---|---|
| **Peran** | Mengatur pembagian tugas divisi |
| **Kebutuhan** | Menambahkan daftar tugas, mengalokasikan anggota, dan memantau kemajuan kerja tim (To Do, In Progress, Done). |
| **Pain Point** | Sistem yang ada sulit diakses lewat HP, atau datanya sering tidak *sync*. |

### Persona 2: Anggota Divisi (Staff)

| Aspek | Detail |
|---|---|
| **Peran** | Eksekutor tugas di lapangan |
| **Kebutuhan** | UI yang sederhana untuk mengubah status tugas mereka dari "In Progress" ke "Done" hanya dengan *tap* atau *click* dari HP mereka sendiri. |
| **Pain Point** | Harus mengabari ketua tiap kali satu tugas selesai, rentan miskomunikasi. |

---

## 3. User Stories

| ID | User Story | Prioritas |
|---|---|---|
| US-01 | Sebagai *user*, saya ingin **melihat Kanban Board (GET)** dari *browser* perangkat saya agar saya tahu progres semua tugas. | P0 |
| US-02 | Sebagai *user*, saya ingin **menambahkan tugas baru (POST)** dengan judul, penanggung jawab, dan deskripsi tugas. | P0 |
| US-03 | Sebagai *user*, saya ingin **mengubah status tugas (PUT)** (misal memindahkannya ke kolom 'Done') agar terpantau. | P0 |
| US-04 | Sebagai *user*, saya ingin **menghapus tugas (DELETE)** yang batal atau salah dibuat. | P0 |

---

## 4. Functional Requirements

### FR-01: Arsitektur Client-Server

| ID | Requirement | Detail |
|---|---|---|
| FR-01.1 | Node Server (Device A) | Satu perangkat didedikasikan murni sebagai *server* yang mem- *hosting* Express.js API dan SQLite Database. |
| FR-01.2 | Multi-Device Client | Perangkat apa pun di jaringan Wi-Fi/LAN yang sama dapat bertindak sebagai *client* yang mengakses IP *server* (misal: `http://192.168.1.10:5173`). |

### FR-02: Operasi REST API (Wajib)

| ID | Requirement | Detail |
|---|---|---|
| FR-02.1 | GET Operation | *Client* memuat halaman, mengirim `GET /tasks` untuk me-render UI Board via antarmuka komponen `shadcn/ui` Card. |
| FR-02.2 | POST Operation | Form dialog (menggunakan `shadcn` Dialog & Form) mengirim `POST /tasks` ke API untuk menambah data ke DB. |
| FR-02.3 | PUT Operation | Memperbarui tabel ketika sebuah elemen digeser/diubah statusnya menggunakan `PUT /tasks/:id`. |
| FR-02.4 | DELETE Operation | Syarat wajib nilai penuh: harus bisa menghapus data. Tombol *trash* (menggunakan ikon Lucide) melakukan hit ke `DELETE /tasks/:id`. |

---

## 5. Non-Functional Requirements

### NFR-01: User Interface & User Experience

| ID | Requirement | Detail |
|---|---|---|
| NFR-01.1 | Styling & Komponen | Seluruh antarmuka **wajib** dikembangkan dengan Vite React, Tailwind CSS, *shadcn/ui* (Button, Input, Dialog, Select, Card, Badge) dan ikon dari *Lucide React*. |
| NFR-01.2 | Responsiveness | Harus bekerja mulus sebagai PWA/SPA di *mobile browser*, mengingat *client* akan membuka dari banyak perangkat berbeda. |

### NFR-02: Kinerja & Reliabilitas

| ID | Requirement | Detail |
|---|---|---|
| NFR-02.1 | Local Area Network (LAN) | Kecepatan respons API dari *server local* (Device A) ke perangkat *client* diestimasikan < 100ms. |

---

## 6. Data Model

```mermaid
erDiagram
    TASKS {
        string id PK "UUID"
        string title "Judul pekerjaan"
        string description "Deskripsi lengkap"
        string assignee "Nama anggota penanggung jawab"
        enum status "TODO | IN_PROGRESS | DONE"
        datetime created_at
        datetime updated_at
    }
```

---

## 7. API Payload Schema (JSON)

Format JSON untuk Pembuatan/Pembaruan Tugas:

```json
{
  "title": "Desain Banner Acara",
  "description": "Desain format IG dan cetak ukuran 3x4.",
  "assignee": "Ahmad",
  "status": "TODO"
}
```

---

## 8. API Endpoint Inventory

| Method | Endpoint | Deskripsi | Status |
|---|---|---|---|
| GET | `/api/tasks` | Mengambil seluruh daftar tugas untuk UI Board. | Terbuka (Publik LAN) |
| POST | `/api/tasks` | Membuat entri tugas baru ke dalam SQLite. | Terbuka (Publik LAN) |
| PUT | `/api/tasks/:id` | Mengubah detail keseluruhan tugas. | Terbuka (Publik LAN) |
| PATCH | `/api/tasks/:id/status` | Mengubah spesifik perpindahan kolom status. | Terbuka (Publik LAN) |
| DELETE | `/api/tasks/:id` | Menghapus tugas dari database secara langsung. | Terbuka (Publik LAN) |

---

## 9. Page/Screen Inventory

| Halaman/Komponen | Deskripsi (shadcn/ui implementasi) |
|---|---|
| Board View | Layout responsif Grid/Flex menampilkan 3 kolom (TODO, IN PROGRESS, DONE) berdasarkan iterasi Card komponen. |
| Add Task Modal | Dialog Component yang berisi Form, Input, dan Button untuk eksekusi API POST. |
| Edit Modal / Sheet | Sheet Component (side-drawer) berisi form untuk eksekusi perintah PUT/DELETE tugas. |

---

## 10. User Flow Diagrams

Flow Multi-Device Request:

```mermaid
flowchart TD
    A[Perangkat B: iPhone] -->|Buka IP Server: GET /tasks| D[Device A: Node.js Express Server]
    B[Perangkat C: Laptop] -->|Buka IP Server: GET /tasks| D
    C[Perangkat D: Tablet] -->|Ubah Status: PUT /tasks/123| D
    D --> E[(SQLite Database)]
    E --> D
    D -->|Kirim JSON Response| A
    D -->|Kirim JSON Response| B
    D -->|200 OK| C
```

---

## 11. Acceptance Criteria

- [ ] Node.js Express backend dan Vite React frontend harus berjalan dan melayani jaringan lokal (host network 0.0.0.0).
- [ ] Client bisa mengakses aplikasi dari perangkat yang memiliki IP terpisah dari IP Node server.
- [ ] Operasi POST, GET, PUT, dan DELETE terbukti masuk ke database dan berfungsi normal dari perangkat eksternal.
- [ ] UI dipastikan rapi, minimalis, dan clean yang di-support penuh oleh shadcn/ui dan ikon Lucide.
- [ ] Aplikasi lulus pengecekan penuh dan bernilai 100/100 karena memiliki kapabilitas modifikasi/hapus data, tidak hanya sebatas fungsi tambah.

---

## 12. Batasan & Risiko

| # | Risiko | Mitigasi |
|---|---|---|
| 1 | IP Server Lokal berubah (Dynamic IP) | Pastikan device Server (Device A) disetel ke Static IP saat presentasi tugas kepada dosen, atau hardcode IP di konfigurasi Vite sebelum di-build. |
| 2 | Polling State antar Perangkat | Tanpa WebSocket, perangkat lain harus melakukan refresh browser atau sistem dapat dipasang implementasi SWR / React Query polling interval per 3 detik untuk merepresentasikan status data real-time. |
| 3 | Firewall menolak koneksi | Matikan Windows Defender Firewall (jika Device A menggunakan Windows) di Private Network agar perangkat di dalam satu Wi-Fi bisa terkoneksi. |

---

## 13. Out of Scope (V1)

- Sistem Autentikasi/Login (Client bebas beroperasi selama terkoneksi jaringan server).
- WebSockets (Pembaruan langsung di layar client lain tanpa me-refresh API disingkirkan untuk menyederhanakan kode dasar tugas ini).
- Implementasi Drag and Drop tingkat lanjut (State dipindah melalui aksi tombol sederhana untuk keandalan API PUT).