/**
 * main.js — Frontend logic DocVault Organisasi
 */

/* ── State ───────────────────────────────────────────────────────────────────── */
const state = {
  files:       [],
  activeTab:   'all',
  searchQuery: '',
  deleteToken: '',
  token:       localStorage.getItem('token') || null,
  user:        JSON.parse(localStorage.getItem('user')) || null,
};

/* ── DOM refs ────────────────────────────────────────────────────────────────── */
const $ = id => document.getElementById(id);

const els = {
  fileInput:    $('fileInput'),
  dropZone:     $('dropZone'),
  dropSelected: $('dropSelected'),
  namaDok:      $('namaDok'),
  kategoriSel:  $('kategoriSel'),
  uploadBtn:    $('uploadBtn'),
  progressWrap: $('progressWrap'),
  progressFill: $('progressFill'),
  alertBox:     $('alertBox'),
  alertMsg:     $('alertMsg'),
  fileGrid:     $('fileGrid'),
  fileCount:    $('fileCount'),
  searchInput:  $('searchInput'),
  tokenInput:   $('tokenInput'),
  clock:        $('clock'),
  pdfModal:     $('pdfModal'),
  pdfFrame:     $('pdfFrame'),
  pdfTitle:     $('pdfTitle'),
  loginForm:    $('loginForm'),
  username:     $('username'),
  password:     $('password'),
};

/* ── Auth Functions ────────────────────────────────────────────────────────── */
function showLanding() {
  document.getElementById('landing').style.display = 'flex';
  document.getElementById('login').style.display = 'none';
  document.getElementById('dashboard').style.display = 'none';
}

function showLogin() {
  document.getElementById('landing').style.display = 'none';
  document.getElementById('login').style.display = 'flex';
  document.getElementById('dashboard').style.display = 'none';
}

function showDashboard() {
  document.getElementById('landing').style.display = 'none';
  document.getElementById('login').style.display = 'none';
  document.getElementById('dashboard').style.display = 'block';
  document.getElementById('userInfo').textContent = `Welcome, ${state.user.username}`;
  loadFiles();
  loadStats();
}

function checkAuth() {
  if (state.token && state.user) {
    showDashboard();
  } else {
    showLanding();
  }
}

async function login(username, password) {
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await response.json();
    if (data.success) {
      state.token = data.token;
      state.user = data.user;
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      showDashboard();
    } else {
      showLoginAlert(data.message, 'error');
    }
  } catch (err) {
    showLoginAlert('Login failed', 'error');
  }
}

function logout() {
  state.token = null;
  state.user = null;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  showLanding();
}

function showLoginAlert(message, type = 'info') {
  const alertBox = document.getElementById('loginAlert');
  alertBox.textContent = message;
  alertBox.style.display = 'block';
  alertBox.className = `alert-box ${type}`;
  setTimeout(() => alertBox.style.display = 'none', 3000);
}

/* ── Clock ───────────────────────────────────────────────────────────────────── */
function updateClock() {
  const now = new Date();
  els.clock.textContent =
    now.toLocaleDateString('id-ID', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) +
    ' · ' + now.toLocaleTimeString('id-ID');
}
setInterval(updateClock, 1000);
updateClock();

/* ── Alert ───────────────────────────────────────────────────────────────────── */
let alertTimer;
function showAlert(msg, type = 'info', duration = 5000) {
  els.alertBox.className = `alert-box ${type} show`;
  els.alertMsg.textContent = msg;
  clearTimeout(alertTimer);
  alertTimer = setTimeout(() => els.alertBox.classList.remove('show'), duration);
}

/* ── Progress ────────────────────────────────────────────────────────────────── */
function startProgress() {
  els.progressWrap.style.display = 'block';
  let w = 0;
  const iv = setInterval(() => {
    w += Math.random() * 12;
    if (w > 88) { clearInterval(iv); return; }
    els.progressFill.style.width = w + '%';
  }, 150);
  return iv;
}
function endProgress(iv) {
  clearInterval(iv);
  els.progressFill.style.width = '100%';
  setTimeout(() => {
    els.progressWrap.style.display = 'none';
    els.progressFill.style.width = '0%';
  }, 500);
}

/* ── Drop Zone ───────────────────────────────────────────────────────────────── */
els.dropZone.addEventListener('dragover', e => { e.preventDefault(); els.dropZone.classList.add('dragover'); });
els.dropZone.addEventListener('dragleave', () => els.dropZone.classList.remove('dragover'));
els.dropZone.addEventListener('drop', e => {
  e.preventDefault();
  els.dropZone.classList.remove('dragover');
  if (e.dataTransfer.files.length) {
    els.fileInput.files = e.dataTransfer.files;
    onFileSelected();
  }
});
els.fileInput.addEventListener('change', onFileSelected);

function onFileSelected() {
  const f = els.fileInput.files[0];
  if (f) {
    els.dropSelected.textContent = `✓ ${f.name}`;
    // Auto-fill nama dokumen jika kosong
    if (!els.namaDok.value.trim()) {
      const base = f.name.replace(/\.[^.]+$/, '').replace(/[_\-]/g, ' ');
      els.namaDok.value = base.charAt(0).toUpperCase() + base.slice(1);
    }
  }
}

/* ── Upload ──────────────────────────────────────────────────────────────────── */
async function doUpload() {
  const file = els.fileInput.files[0];
  const nama = els.namaDok.value.trim();
  const kat  = els.kategoriSel.value;

  if (!nama)  { showAlert('Nama dokumen wajib diisi.', 'error'); return; }
  if (!file)  { showAlert('Pilih file terlebih dahulu.', 'error'); return; }

  const ext = file.name.split('.').pop().toLowerCase();
  if (!['pdf','doc','docx','xls','xlsx'].includes(ext)) {
    showAlert('Format tidak didukung. Gunakan PDF, Word, atau Excel.', 'error'); return;
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('nama_dokumen', nama);
  formData.append('kategori', kat);

  els.uploadBtn.disabled = true;
  els.uploadBtn.innerHTML = '<span class="spinner"></span> Mengupload...';
  const iv = startProgress();

  try {
    const res  = await fetch('/api/upload', { 
      method: 'POST', 
      headers: { 'Authorization': `Bearer ${state.token}` },
      body: formData 
    });
    const data = await res.json();
    endProgress(iv);

    if (data.success) {
      showAlert(`✓ ${data.message}`, 'success');
      els.fileInput.value = '';
      els.dropSelected.textContent = '';
      els.namaDok.value = '';
      await loadFiles();
      await loadStats();
    } else {
      showAlert(data.message || 'Upload gagal.', 'error');
    }
  } catch (err) {
    endProgress(iv);
    showAlert('Koneksi ke server gagal. Pastikan server berjalan.', 'error');
  } finally {
    els.uploadBtn.disabled = false;
    els.uploadBtn.innerHTML = '<i class="bi bi-cloud-arrow-up"></i> Upload Dokumen';
  }
}

/* ── Load Files ──────────────────────────────────────────────────────────────── */
async function loadFiles() {
  const params = new URLSearchParams();
  if (state.activeTab !== 'all') params.set('kategori', state.activeTab);
  if (state.searchQuery)         params.set('q', state.searchQuery);

  try {
    const res  = await fetch('/api/files?' + params.toString(), {
      headers: { 'Authorization': `Bearer ${state.token}` }
    });
    const data = await res.json();
    if (data.success) {
      state.files = data.data;
      renderTable();
    }
  } catch {
    renderEmpty('Gagal memuat data. Pastikan server berjalan.');
  }
}

/* ── Stats ───────────────────────────────────────────────────────────────────── */
async function loadStats() {
  try {
    const res  = await fetch('/api/files/stats', {
      headers: { 'Authorization': `Bearer ${state.token}` }
    });
    const data = await res.json();
    if (data.success) {
      KATEGORI.forEach(k => {
        const s = data.data[k] || { count: 0, total_size_display: '0 B' };
        const el = document.getElementById('stat_' + k);
        if (el) {
          el.querySelector('.stat-count').textContent = s.count;
          el.querySelector('.stat-size').textContent  = s.total_size_display;
        }
      });
    }
  } catch {}
}

/* ── Render Table ────────────────────────────────────────────────────────────── */
function renderTable() {
  const files = state.files;
  els.fileCount.textContent = files.length;

  if (files.length === 0) {
    renderEmpty('Belum ada dokumen' + (state.activeTab !== 'all' ? ` pada kategori ${state.activeTab}` : '') + '.');
    return;
  }

  const rows = files.map(f => {
    const ext  = f.original_name.split('.').pop().toLowerCase();
    const date = new Date(f.uploaded_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const isPdf = ext === 'pdf';
    return `
      <tr>
        <td>
          <div class="cell-name">
            <span class="file-type type-${ext}">${ext.toUpperCase()}</span>
            <div style="min-width:0">
              <div class="doc-title" title="${esc(f.nama_dokumen)}">${esc(f.nama_dokumen)}</div>
              <div class="doc-orig"  title="${esc(f.original_name)}">${esc(f.original_name)}</div>
            </div>
          </div>
        </td>
        <td><span class="badge-kat kat-${f.kategori}">${f.kategori}</span></td>
        <td class="cell-size">${f.size_display}</td>
        <td class="cell-date">${date}</td>
        <td>
          <div style="display:flex;gap:.35rem;align-items:center">
            ${isPdf ? `<button class="btn-action preview" title="Preview PDF" onclick="openPreview('${esc(f.id)}','${esc(f.nama_dokumen)}')"><i class="bi bi-eye"></i></button>` : ''}
            <a class="btn-action download" href="${f.download_url}" download title="Download"><i class="bi bi-download"></i></a>
            <button class="btn-action delete" title="Hapus" onclick="doDelete('${esc(f.id)}','${esc(f.nama_dokumen)}')"><i class="bi bi-trash3"></i></button>
          </div>
        </td>
      </tr>`;
  }).join('');

  els.fileGrid.innerHTML = `
    <div class="table-wrap">
      <table class="file-table">
        <thead>
          <tr>
            <th>Dokumen</th>
            <th>Kategori</th>
            <th class="cell-size">Ukuran</th>
            <th class="cell-date">Tanggal Upload</th>
            <th>Aksi</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

function renderEmpty(msg) {
  els.fileCount.textContent = '0';
  els.fileGrid.innerHTML = `
    <div class="table-wrap">
      <div class="empty-state">
        <span class="empty-icon">📭</span>
        <p>${msg}</p>
      </div>
    </div>`;
}

/* ── Delete ──────────────────────────────────────────────────────────────────── */
async function doDelete(id, nama) {
  const token = els.tokenInput ? els.tokenInput.value.trim() : '';
  if (!token) {
    showAlert('Masukkan Delete Token untuk menghapus file.', 'error'); return;
  }
  if (!confirm(`Hapus dokumen "${nama}"? Tindakan ini tidak dapat dibatalkan.`)) return;

  try {
    const res  = await fetch(`/api/files/${id}`, {
      method: 'DELETE',
      headers: { 
        'Authorization': `Bearer ${state.token}`,
        'X-Delete-Token': token 
      },
    });
    const data = await res.json();
    if (data.success) {
      showAlert(`✓ ${data.message}`, 'success');
      await loadFiles();
      await loadStats();
    } else {
      showAlert(data.message || 'Gagal menghapus.', 'error');
    }
  } catch {
    showAlert('Koneksi gagal saat menghapus file.', 'error');
  }
}

/* ── PDF Preview ─────────────────────────────────────────────────────────────── */
function openPreview(id, nama) {
  els.pdfTitle.textContent = nama;
  els.pdfFrame.src = `/api/files/${id}/download`;
  els.pdfModal.classList.remove('hidden');
}
function closePreview() {
  els.pdfModal.classList.add('hidden');
  els.pdfFrame.src = '';
}
// Tutup modal dengan ESC
document.addEventListener('keydown', e => { if (e.key === 'Escape') closePreview(); });

/* ── Tabs ────────────────────────────────────────────────────────────────────── */
function setTab(k, el) {
  state.activeTab = k;
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
  loadFiles();
}

/* ── Init ────────────────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  checkAuth();

  // Login form
  els.loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = els.username.value.trim();
    const password = els.password.value;
    if (username && password) {
      await login(username, password);
    }
  });

  updateClock();
  setInterval(updateClock, 1000);
});

/* ── Search ──────────────────────────────────────────────────────────────────── */
let searchTimer;
els.searchInput.addEventListener('input', e => {
  state.searchQuery = e.target.value.trim();
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadFiles, 350);
});

/* ── Token input ─────────────────────────────────────────────────────────────── */
// Simpan token di sessionStorage agar tidak perlu isi ulang
const savedToken = sessionStorage.getItem('deleteToken');
if (savedToken && els.tokenInput) els.tokenInput.value = savedToken;
els.tokenInput && els.tokenInput.addEventListener('input', () => {
  sessionStorage.setItem('deleteToken', els.tokenInput.value);
});

/* ── Expose globals ───────────────────────────────────────────────────────────── */
window.doUpload    = doUpload;
window.doDelete    = doDelete;
window.openPreview = openPreview;
window.closePreview = closePreview;
window.setTab      = setTab;
window.loadFiles   = loadFiles;

/* ── Helper ──────────────────────────────────────────────────────────────────── */
function esc(str) {
  return String(str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
