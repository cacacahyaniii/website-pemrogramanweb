/* ==========================================================
   app.js — Logika bersama dipakai di semua halaman:
   1. Toggle sidebar (mobile)
   2. Modal konfirmasi
   3. Toast notifikasi
   4. Helper format & keamanan
   5. Pencarian header
   6. Menu profil (dropdown Keluar)

   Data disimpan di Supabase (lihat db.js).
   ========================================================== */

/* ---------- 1. SIDEBAR TOGGLE ---------- */
function initSidebarToggle() {
  const sidebar = document.getElementById('sidebar');
  const toggleBtn = document.getElementById('sidebarToggle');
  if (!sidebar || !toggleBtn) return;

  toggleBtn.addEventListener('click', () => {
    sidebar.classList.toggle('is-open');
  });

  // Tutup sidebar kalau klik di luar area sidebar (khusus mobile)
  document.addEventListener('click', (e) => {
    if (window.innerWidth > 900) return;
    if (!sidebar.contains(e.target) && !toggleBtn.contains(e.target)) {
      sidebar.classList.remove('is-open');
    }
  });
}

/* ---------- 2. MODAL KONFIRMASI ---------- */
/**
 * @param {Object} opts
 * @param {string} opts.title
 * @param {string} opts.message
 * @param {string} opts.confirmLabel
 * @param {Function} opts.onConfirm - dipanggil saat user menekan tombol konfirmasi
 */
function showConfirmModal({ title, message, confirmLabel = 'Hapus', onConfirm }) {
  const overlay = document.getElementById('confirmModal');
  if (!overlay) return;

  overlay.querySelector('.modal__title').textContent = title;
  overlay.querySelector('.modal__message').textContent = message;

  const confirmBtn = overlay.querySelector('.modal__confirm-btn');
  confirmBtn.textContent = confirmLabel;

  // Ganti tombol dengan salinannya supaya listener lama tidak menumpuk
  const newConfirmBtn = confirmBtn.cloneNode(true);
  confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);

  newConfirmBtn.addEventListener('click', () => {
    onConfirm();
    closeModal('confirmModal');
  });

  overlay.classList.add('is-open');
}

function closeModal(modalId) {
  const overlay = document.getElementById(modalId);
  if (overlay) overlay.classList.remove('is-open');
}

function initModalDismiss() {
  document.querySelectorAll('.modal-overlay').forEach((overlay) => {
    // Aksesibilitas: tandai kotak modal sebagai dialog
    const box = overlay.querySelector('.modal');
    if (box) {
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      const title = box.querySelector('.modal__title, h3');
      if (title) {
        if (!title.id) title.id = overlay.id + 'Title';
        box.setAttribute('aria-labelledby', title.id);
      }
    }

    // Klik di area gelap -> tutup
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.classList.remove('is-open');
    });

    // Tombol [data-close-modal] -> tutup
    overlay.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => overlay.classList.remove('is-open'));
    });
  });

  // Tombol Escape menutup modal yang terbuka
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay.is-open').forEach((o) => o.classList.remove('is-open'));
    }
  });
}

/* ---------- 3. TOAST NOTIFIKASI ---------- */
let toastTimeout;
function showToast(message) {
  let toast = document.getElementById('appToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'appToast';
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('is-visible');

  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.remove('is-visible');
  }, 2500);
}

/* ---------- 4. HELPER FORMAT & KEAMANAN ---------- */
function formatRupiah(angka) {
  return 'Rp ' + Number(angka).toLocaleString('id-ID');
}

function badgeClassForKondisi(kondisi) {
  if (kondisi === 'Baik') return 'badge-success';
  if (kondisi === 'Rusak') return 'badge-danger';
  return 'badge-warning'; // Sedang Diperbaiki
}

function badgeClassForVendorStatus(status) {
  return status === 'Aktif' ? 'badge-success' : 'badge-warning';
}

/** Status stok BHP: Habis / Perlu Restock / Stok Aman */
function statusBhp(b) {
  if (b.stok <= 0) return { label: 'Habis', cls: 'badge-danger' };
  if (b.stok < b.stokMin) return { label: 'Perlu Restock', cls: 'badge-warning' };
  return { label: 'Stok Aman', cls: 'badge-success' };
}

/** Escape teks sebelum dimasukkan ke innerHTML (cegah XSS) */
function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

/* ---------- 5. PENCARIAN HEADER ---------- */
// Tekan Enter -> buka Data Aset dengan kata kunci terisi
function initGlobalSearch() {
  const input = document.querySelector('.header__search input');
  if (!input) return;

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && input.value.trim()) {
      window.location.href = 'data-aset.html?q=' + encodeURIComponent(input.value.trim());
    }
  });
}

/* ---------- 6. MENU PROFIL (dropdown Keluar) ---------- */
// Dibuat otomatis dari elemen .header__profile yang sudah ada.
// Nama & peran diisi oleh setProfileInfo() di db.js setelah login terverifikasi.
function initProfileMenu() {
  const profile = document.querySelector('.header__profile');
  if (!profile) return;

  const name = profile.querySelector('.header__profile-text p:first-child')?.textContent.trim() || 'Pengguna';
  const role = profile.querySelector('.header__profile-text p:last-child')?.textContent.trim() || '';
  const initials = profile.querySelector('.header__avatar')?.textContent.trim() || '?';

  profile.setAttribute('role', 'button');
  profile.setAttribute('tabindex', '0');
  profile.setAttribute('aria-haspopup', 'menu');
  profile.setAttribute('aria-expanded', 'false');

  const menu = document.createElement('div');
  menu.className = 'profile-menu';
  menu.setAttribute('role', 'menu');

  const info = document.createElement('div');
  info.className = 'profile-menu__info';

  const avatar = document.createElement('div');
  avatar.className = 'profile-menu__avatar';
  avatar.textContent = initials;

  const infoText = document.createElement('div');
  const nameEl = document.createElement('p');
  nameEl.className = 'profile-menu__name';
  nameEl.textContent = name;
  const roleEl = document.createElement('p');
  roleEl.className = 'profile-menu__role';
  roleEl.textContent = role;
  infoText.append(nameEl, roleEl);

  info.append(avatar, infoText);

  const logoutBtn = document.createElement('button');
  logoutBtn.type = 'button';
  logoutBtn.className = 'profile-menu__item danger';
  logoutBtn.setAttribute('role', 'menuitem');
  logoutBtn.textContent = '↪  Keluar';

  menu.append(info, logoutBtn);
  profile.appendChild(menu);

  function setOpen(open) {
    menu.classList.toggle('is-open', open);
    profile.setAttribute('aria-expanded', String(open));
  }

  profile.addEventListener('click', () => setOpen(!menu.classList.contains('is-open')));
  profile.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setOpen(!menu.classList.contains('is-open'));
    }
  });

  // Klik di dalam menu jangan ikut membuka/menutup lewat profile
  menu.addEventListener('click', (e) => e.stopPropagation());

  document.addEventListener('click', (e) => {
    if (!profile.contains(e.target)) setOpen(false);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setOpen(false);
  });

  // logout() ada di db.js: keluar dari Supabase lalu ke login.html
  logoutBtn.addEventListener('click', () => logout());
}

/* ---------- INIT ---------- */
document.addEventListener('DOMContentLoaded', () => {
  initSidebarToggle();
  initModalDismiss();
  initGlobalSearch();
  initProfileMenu();
});