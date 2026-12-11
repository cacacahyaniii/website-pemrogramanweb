/* ==========================================================
   db.js — Koneksi ke database Supabase
   Dimuat SETELAH library supabase-js dan app.js.
   ========================================================== */
const SUPABASE_URL = 'https://mpbxktckahtnfshwugfb.supabase.co';
const SUPABASE_KEY = 'sb_publishable_334BAed3QwmweKfoC-EWbA_mMqjSQ-L';

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

/* ---------- Pesan error ---------- */
function dbErrorMessage(error) {
  if (!error) return 'Terjadi kesalahan.';
  if (error.code === '42501') return 'Akun kamu tidak punya izin untuk tindakan ini.';
  if (error.code === '23505') return 'Data dengan kode atau nama tersebut sudah ada.';
  if (error.code === '23503') return 'Tidak bisa diproses: data ini masih terhubung dengan data lain (misalnya ruangan yang masih berisi aset, atau lokasi yang tidak terdaftar).';
  if (error.code === '23514') return 'Ada nilai yang tidak sesuai aturan database.';
  if (/api key/i.test(error.message || '')) return 'API key Supabase salah atau belum diisi di js/db.js.';
  if (/failed to fetch|network/i.test(error.message || '')) return 'Tidak bisa terhubung ke database. Cek koneksi internet.';
  return error.message || 'Terjadi kesalahan pada database.';
}

/* ---------- Ubah / hapus yang mendeteksi penolakan izin ---------- */
// Database menolak UPDATE/DELETE tanpa izin secara "diam-diam" (0 baris terpengaruh, tanpa error).
// Dua fungsi bantu ini mengubah kondisi itu jadi pesan yang jelas.
async function dbUbahBaris(tabel, id, fields) {
  const { data, error } = await sb.from(tabel).update(fields).eq('id', Number(id)).select();
  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error('Perubahan tidak tersimpan. Kemungkinan akun kamu tidak punya izin, atau data sudah tidak ada.');
  }
}

async function dbHapusBaris(tabel, id) {
  const { data, error } = await sb.from(tabel).delete().eq('id', Number(id)).select();
  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error('Data tidak terhapus. Kemungkinan akun kamu tidak punya izin, atau data sudah tidak ada.');
  }
}

/* ---------- ASET ---------- */
async function dbGetAset() {
  const { data, error } = await sb.from('aset').select('*').order('id', { ascending: true });
  if (error) throw error;
  return data;
}

async function dbGetAsetById(id) {
  const { data, error } = await sb.from('aset').select('*').eq('id', Number(id)).maybeSingle();
  if (error) throw error;
  return data;
}

async function dbAddAset(aset) {
  const { error } = await sb.from('aset').insert(aset);
  if (error) throw error;
}

async function dbUpdateAset(id, fields) { return dbUbahBaris('aset', id, fields); }
async function dbDeleteAset(id) { return dbHapusBaris('aset', id); }

/* ---------- BARANG HABIS PAKAI ---------- */
// Di database kolomnya stok_min, di kode aplikasi stokMin. Dua fungsi ini menerjemahkannya.
function bhpFromDb(row) {
  return { ...row, stokMin: row.stok_min };
}

function bhpToDb(b) {
  return {
    kode: b.kode,
    nama: b.nama,
    kategori: b.kategori,
    satuan: b.satuan,
    stok: b.stok,
    stok_min: b.stokMin,
    harga: b.harga,
  };
}

async function dbGetBhp() {
  const { data, error } = await sb.from('bhp').select('*').order('id', { ascending: true });
  if (error) throw error;
  return data.map(bhpFromDb);
}

async function dbGetBhpById(id) {
  const { data, error } = await sb.from('bhp').select('*').eq('id', Number(id)).maybeSingle();
  if (error) throw error;
  return data ? bhpFromDb(data) : null;
}

async function dbAddBhp(barang) {
  const { error } = await sb.from('bhp').insert(bhpToDb(barang));
  if (error) throw error;
}

async function dbUpdateBhp(id, barang) { return dbUbahBaris('bhp', id, bhpToDb(barang)); }
async function dbDeleteBhp(id) { return dbHapusBaris('bhp', id); }

/** Ubah stok lewat fungsi database ubah_stok (atomik: stok + riwayat sekaligus). tipe: 'masuk' / 'keluar' */
async function dbAdjustStok(id, tipe, jumlah, keterangan = '') {
  const qty = Number(jumlah);
  if (!Number.isInteger(qty) || qty < 1) {
    throw new Error('Jumlah harus bilangan bulat minimal 1.');
  }
  const { error } = await sb.rpc('ubah_stok', {
    p_id: Number(id),
    p_tipe: tipe,
    p_jumlah: qty,
    p_keterangan: keterangan,
  });
  if (error) throw error;
}

async function dbGetBhpLog(limit = 10) {
  const { data, error } = await sb.from('bhp_log').select('*').order('waktu', { ascending: false }).limit(limit);
  if (error) throw error;
  return data;
}

/* ---------- LOKASI / RUANGAN ---------- */
async function dbGetLokasi() {
  const { data, error } = await sb.from('lokasi').select('*').order('id', { ascending: true });
  if (error) throw error;
  return data;
}

async function dbAddLokasi(lokasi) {
  const { error } = await sb.from('lokasi').insert(lokasi);
  if (error) throw error;
}

async function dbUpdateLokasi(id, fields) { return dbUbahBaris('lokasi', id, fields); }
async function dbDeleteLokasi(id) { return dbHapusBaris('lokasi', id); }

/** Hitung jumlah aset per ruangan -> { 'Lab Komputer 1': 2, ... } */
async function dbCountAsetPerLokasi() {
  const { data, error } = await sb.from('aset').select('lokasi');
  if (error) throw error;
  const hitung = {};
  data.forEach(a => { hitung[a.lokasi] = (hitung[a.lokasi] || 0) + 1; });
  return hitung;
}

/* ---------- VENDOR / SUPPLIER ---------- */
async function dbGetVendor() {
  const { data, error } = await sb.from('vendor').select('*').order('id', { ascending: true });
  if (error) throw error;
  return data;
}

async function dbAddVendor(vendor) {
  const { error } = await sb.from('vendor').insert(vendor);
  if (error) throw error;
}

async function dbUpdateVendor(id, fields) { return dbUbahBaris('vendor', id, fields); }
async function dbDeleteVendor(id) { return dbHapusBaris('vendor', id); }

/* ==========================================================
   AUTENTIKASI (Supabase Auth)
   Semua halaman yang memuat db.js otomatis dijaga:
   tanpa login -> dilempar ke login.html.
   Halaman publik (login.html) menandai <body data-public>.
   ========================================================== */
const ROLE_LABEL = { admin: 'Admin', petugas: 'Petugas' };

async function getSession() {
  const { data } = await sb.auth.getSession();
  return data.session;
}

async function getProfile(userId) {
  const { data, error } = await sb.from('profiles').select('nama, role').eq('id', userId).maybeSingle();
  if (error) throw error;
  return data;
}

async function logout() {
  await sb.auth.signOut();
  window.location.replace('login.html?logout=1');
}

/** Peran user yang sedang login: 'admin' / 'petugas' / null */
let _rolePromise = null;
function getRole() {
  if (!_rolePromise) {
    _rolePromise = (async () => {
      const session = await getSession();
      if (!session) return null;
      try {
        const profil = await getProfile(session.user.id);
        return profil ? profil.role : null;
      } catch (e) {
        return null;
      }
    })();
  }
  return _rolePromise;
}

/** Tampilkan nama & peran user di header dan menu profil */
function setProfileInfo(nama, role) {
  const label = ROLE_LABEL[role] || role || '';
  const initials = nama.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';
  const set = (selector, text) => document.querySelectorAll(selector).forEach(el => { el.textContent = text; });

  set('.header__profile-text p:first-child', nama);
  set('.header__profile-text p:last-child', label);
  set('.header__avatar', initials);
  set('.profile-menu__name', nama);
  set('.profile-menu__role', label);
  set('.profile-menu__avatar', initials);
}

/** Penjaga halaman: jalan otomatis di setiap halaman kecuali yang bertanda data-public */
(async function guardHalaman() {
  if (document.body.hasAttribute('data-public')) return;

  // Sembunyikan halaman sampai status login dipastikan (mencegah isi halaman sempat terlihat)
  document.documentElement.style.visibility = 'hidden';

  try {
    const session = await getSession();
    if (!session) {
      window.location.replace('login.html');
      return;
    }

    document.documentElement.style.visibility = '';

    let nama = session.user.email;
    let role = '';
    try {
      const profil = await getProfile(session.user.id);
      if (profil) { nama = profil.nama; role = profil.role; }
    } catch (e) { /* pakai email kalau profil gagal dimuat */ }

    // Menu Laporan hanya untuk admin
    if (role !== 'admin') {
      document.querySelectorAll('a[href="laporan.html"]').forEach(a => { a.style.display = 'none'; });
    }

    const terapkan = () => setProfileInfo(nama, role);
    if (document.readyState === 'complete') terapkan();
    else window.addEventListener('load', terapkan);
  } catch (err) {
    document.documentElement.style.visibility = '';
  }
})();