import { getApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const app = getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

let cmsTexts = {};
let cmsStyles = {};
let isAdminUser = false;
let visualEditActive = false;
let previewingLoginGate = false;

const CMS_SELECTORS = [
  ['gate_brand', '#gateBrandName'], ['gate_sub', '#gateBrandSub'],
  ['gate_h1', '#authGateScreen .gate-info h1'], ['gate_p', '#authGateScreen .gate-info p'],
  ['gate_f1', '#authGateScreen .gate-features span:nth-child(1)'],
  ['gate_f2', '#authGateScreen .gate-features span:nth-child(2)'],
  ['gate_f3', '#authGateScreen .gate-features span:nth-child(3)'],
  ['gate_f4', '#authGateScreen .gate-features span:nth-child(4)'],
  ['gate_login_btn', '#gLoginBtn'], ['gate_signup_btn', '#gSignupBtn'], ['gate_reset_btn', '#gResetBtn'],
  ['home_btn1', '#page-home .hero-buttons button:nth-child(1)'],
  ['home_btn2', '#page-home .hero-buttons button:nth-child(2)'],
  ['home_btn3', '#page-home .hero-buttons button:nth-child(3)'],
  ['home_btn4', '#page-home .hero-buttons button:nth-child(4)'],
  ['home_card_title', '#page-home .hero-card-head b'],
  ['home_hero_note', '#page-home .hero-note'],
  ['home_dir_kicker', '#page-home .kicker'], ['home_dir_title', '#page-home h2'],
  ['srv_h1', '#page-services .page-banner h1'], ['srv_p', '#page-services .page-banner p'],
  ['prc_h1', '#page-pricing .page-banner h1'],
  ['prc1_t', '#page-pricing .price-card:nth-child(1) h3'], ['prc1_p', '#page-pricing .price-card:nth-child(1) p'], ['prc1_val', '#page-pricing .price-card:nth-child(1) strong'],
  ['prc2_t', '#page-pricing .price-card:nth-child(2) h3'], ['prc2_p', '#page-pricing .price-card:nth-child(2) p'], ['prc2_val', '#page-pricing .price-card:nth-child(2) strong'],
  ['prc3_t', '#page-pricing .price-card:nth-child(3) h3'], ['prc3_p', '#page-pricing .price-card:nth-child(3) p'], ['prc3_val', '#page-pricing .price-card:nth-child(3) strong'],
  ['ord_h1', '#page-order .page-banner h1'], ['ord_side_h3', '#page-order .order-info h3'], ['ord_form_h3', '#page-order .form-card h3'],
  ['trk_h1', '#page-track .page-banner h1'], ['trk_card_h3', '#page-track .track-card h3'],
  ['footer_copy', '#footerBrandCopy']
];

function applyAllCmsChanges() {
  Object.entries(cmsTexts).forEach(([key, val]) => {
    if (val === undefined || val === null || val === '') return;
    const mapped = CMS_SELECTORS.find(x => x[0] === key);
    if (mapped) {
      const el = $(mapped[1]);
      if (el) el.textContent = val;
    } else if (key.startsWith('dom_')) {
      const el = document.querySelector(`[data-cms-id="${CSS.escape(key)}"]`);
      if (el) el.textContent = val;
    }
  });

  const gate = $('#authGateScreen');
  if (gate) {
    if (cmsStyles.gateBgImage) {
      gate.style.background = `linear-gradient(125deg,rgba(10,15,35,.80),rgba(16,26,53,.78)),url("${cmsStyles.gateBgImage}") center/cover no-repeat`;
    } else if (cmsStyles.gateBgColor) {
      gate.style.background = cmsStyles.gateBgColor;
    }
  }
}

function tagAllEditableElements() {
  let idx = 0;
  const targets = $$('#authGateScreen h1, #authGateScreen p, #authGateScreen .gate-features span, #authGateScreen .gate-brand b, #authGateScreen .gate-brand small, #appShell h1, #appShell h2, #appShell h3, #appShell .page-banner p, #appShell .hero p, #appShell .hub-btn b, #appShell .hub-btn small, #appShell .price-card strong, #appShell .price-card p, #appShell .notice-3d-text p, #appShell .trust span, #appShell footer p');
  targets.forEach(el => {
    if (!el.getAttribute('data-cms-id') && el.children.length === 0) {
      const known = CMS_SELECTORS.find(x => $(x[1]) === el);
      el.setAttribute('data-cms-id', known ? known[0] : 'dom_' + idx++);
    }
  });
}

async function loadCmsFromFirestore() {
  try {
    const cached = localStorage.getItem('dreamit_cms_cache');
    if (cached) {
      const p = JSON.parse(cached);
      cmsTexts = p.cmsTexts || {};
      cmsStyles = p.cmsStyles || {};
      tagAllEditableElements();
      applyAllCmsChanges();
    }
  } catch {}
  try {
    const snap = await getDoc(doc(db, 'settings', 'site'));
    if (snap.exists()) {
      const d = snap.data();
      cmsTexts = d.cmsTexts || {};
      cmsStyles = d.cmsStyles || {};
      localStorage.setItem('dreamit_cms_cache', JSON.stringify({ cmsTexts, cmsStyles }));
      tagAllEditableElements();
      applyAllCmsChanges();
      fillCmsEditorPanel();
    }
  } catch {}
}

function injectCmsStylesAndToolbar() {
  if ($('#cmsDynamicStyle')) return;
  const st = document.createElement('style');
  st.id = 'cmsDynamicStyle';
  st.textContent = `
    .cms-edit-active [data-cms-id] { outline: 2px dashed #f59e0b !important; outline-offset: 2px; cursor: pointer !important; border-radius: 4px; transition: .15s; }
    .cms-edit-active [data-cms-id]:hover { background: rgba(245, 158, 11, 0.18) !important; }
    #cmsFloatingBar { position: fixed; top: 12px; left: 50%; transform: translateX(-50%); z-index: 9999; background: #0f172a; color: #fff; padding: 10px 16px; border-radius: 999px; display: none; align-items: center; gap: 10px; box-shadow: 0 12px 35px rgba(0,0,0,.45); border: 2px solid #f59e0b; flex-wrap: wrap; max-width: 95vw; font-size: 12px; }
    #cmsFloatingBar.show { display: flex; }
  `;
  document.head.appendChild(st);

  const bar = document.createElement('div');
  bar.id = 'cmsFloatingBar';
  bar.innerHTML = `
    <b>✏️ Live Website Edit Mode ON</b>
    <span style="color:#fde68a">যেকোনো লেখায় ক্লিক করে এডিট করুন</span>
    <button type="button" class="btn primary btn-sm" id="cmsToggleGatePreviewBtn">🔐 Login Page এডিট করুন</button>
    <button type="button" class="btn success-btn btn-sm" id="cmsSaveFloatingBtn">💾 Save All</button>
    <button type="button" class="btn danger btn-sm" id="cmsExitVisualBtn">✕ Exit</button>
  `;
  document.body.appendChild(bar);

  $('#cmsToggleGatePreviewBtn').onclick = () => {
    previewingLoginGate = !previewingLoginGate;
    if (previewingLoginGate) {
      $('#appShell').style.display = 'none';
      $('#authGateScreen').style.display = 'flex';
      $('#gateLoadingCard').style.display = 'none';
      $('#gateStaffStatusCard').style.display = 'none';
      $('#gateAuthBox').style.display = 'grid';
      $('#cmsToggleGatePreviewBtn').textContent = '🏠 Main Website এ ফিরুন';
    } else {
      $('#authGateScreen').style.display = 'none';
      $('#appShell').style.display = 'flex';
      $('#cmsToggleGatePreviewBtn').textContent = '🔐 Login Page এডিট করুন';
    }
  };
  $('#cmsSaveFloatingBtn').onclick = () => saveCmsToFirestore();
  $('#cmsExitVisualBtn').onclick = () => toggleVisualEditMode(false);
}

function toggleVisualEditMode(force = null) {
  if (!isAdminUser) return;
  visualEditActive = force !== null ? force : !visualEditActive;
  tagAllEditableElements();
  document.body.classList.toggle('cms-edit-active', visualEditActive);
  $('#cmsFloatingBar').classList.toggle('show', visualEditActive);
  if (!visualEditActive && previewingLoginGate) {
    previewingLoginGate = false;
    $('#authGateScreen').style.display = 'none';
    $('#appShell').style.display = 'flex';
  }
}

document.addEventListener('click', async e => {
  if (!visualEditActive || !isAdminUser) return;
  if (e.target.closest('#cmsFloatingBar')) return;
  const el = e.target.closest('[data-cms-id]');
  if (!el) return;
  e.preventDefault();
  e.stopPropagation();
  const key = el.getAttribute('data-cms-id');
  const next = prompt('নতুন লেখা লিখুন (Edit Text):', el.textContent.trim());
  if (next === null) return;
  el.textContent = next;
  cmsTexts[key] = next;
  await saveCmsToFirestore(false);
}, true);

async function saveCmsToFirestore(showAlert = true) {
  try {
    await setDoc(doc(db, 'settings', 'site'), { cmsTexts, cmsStyles, updatedAt: serverTimestamp() }, { merge: true });
    localStorage.setItem('dreamit_cms_cache', JSON.stringify({ cmsTexts, cmsStyles }));
    fillCmsEditorPanel();
    if (showAlert) alert('✅ পুরো ওয়েবসাইটের পরিবর্তন সেভ হয়েছে!');
  } catch (err) { alert('Save error: ' + err.message); }
}

function injectAdminCmsSection() {
  const settingsTab = $('#adminTab-settings');
  if (!settingsTab || $('#cmsAdminPanelBox')) return;
  const box = document.createElement('div');
  box.id = 'cmsAdminPanelBox';
  box.className = 'admin-box';
  box.style.marginBottom = '18px';
  box.style.borderLeft = '5px solid var(--accent)';
  box.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px">
      <div>
        <span class="job-tag">FULL WEBSITE EDITOR (CMS)</span>
        <h3 style="margin:6px 0 2px">🌐 Login পেজ থেকে পুরো ওয়েবসাইট এডিট করুন</h3>
        <small style="color:var(--muted)">সরাসরি স্ক্রিনে ক্লিক করে অথবা নিচের ফর্ম থেকে Login Page, Home, Pricing ও যেকোনো লেখা/ব্যাকগ্রাউন্ড বদলান।</small>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn primary btn-sm" id="cmsStartVisualBtn">✏️ Live Click-to-Edit Mode চালু করুন</button>
        <button type="button" class="btn outline btn-sm" id="cmsEditLoginVisualBtn">🔐 Login Page এডিট করুন</button>
        <button type="button" class="btn danger btn-sm" id="cmsResetAllBtn">↺ Reset CMS Texts</button>
      </div>
    </div>
    <form id="cmsQuickForm" class="form-grid">
      <div class="settings-divider">Login Gate Page (প্রবেশ পেজ)</div>
      <div class="field"><label>Login Page Heading</label><input id="cms_gate_h1"></div>
      <div class="field"><label>Login Page Subtitle</label><input id="cms_gate_p"></div>
      <div class="field"><label>Feature Line 1</label><input id="cms_gate_f1"></div>
      <div class="field"><label>Feature Line 2</label><input id="cms_gate_f2"></div>
      <div class="field"><label>Feature Line 3</label><input id="cms_gate_f3"></div>
      <div class="field"><label>Feature Line 4</label><input id="cms_gate_f4"></div>
      <div class="field"><label>Login Button Text</label><input id="cms_gate_login_btn"></div>
      <div class="field"><label>Login Page Background Image URL (Optional)</label><input id="cms_gate_bg" type="url" placeholder="https://..."></div>

      <div class="settings-divider">Pricing Packages (মূল্য তালিকা ৩টি কার্ড)</div>
      <div class="field"><label>Card 1 Title / Price</label><div style="display:flex;gap:6px"><input id="cms_prc1_t" placeholder="Basic Work"><input id="cms_prc1_val" placeholder="Custom Quote"></div></div>
      <div class="field"><label>Card 2 Title / Price</label><div style="display:flex;gap:6px"><input id="cms_prc2_t" placeholder="Creative Design"><input id="cms_prc2_val" placeholder="Custom Quote"></div></div>
      <div class="field"><label>Card 3 Title / Price</label><div style="display:flex;gap:6px"><input id="cms_prc3_t" placeholder="Application Support"><input id="cms_prc3_val" placeholder="Custom Quote"></div></div>
      <div class="field"><label>Directory Title</label><input id="cms_home_dir_title"></div>

      <div class="field full"><button type="submit" class="btn success-btn">💾 Save Login & Full Website Texts</button></div>
    </form>
  `;
  settingsTab.prepend(box);

  $('#cmsStartVisualBtn').onclick = () => toggleVisualEditMode(true);
  $('#cmsEditLoginVisualBtn').onclick = () => { toggleVisualEditMode(true); $('#cmsToggleGatePreviewBtn').click(); };
  $('#cmsResetAllBtn').onclick = async () => {
    if (!confirm('সব কাস্টম CMS লেখা রিসেট করবেন?')) return;
    cmsTexts = {}; cmsStyles = {};
    await saveCmsToFirestore(false);
    location.reload();
  };
  $('#cmsQuickForm').addEventListener('submit', async e => {
    e.preventDefault();
    ['gate_h1','gate_p','gate_f1','gate_f2','gate_f3','gate_f4','gate_login_btn','prc1_t','prc1_val','prc2_t','prc2_val','prc3_t','prc3_val','home_dir_title'].forEach(k => {
      const v = $('#cms_' + k)?.value.trim();
      if (v) cmsTexts[k] = v;
    });
    cmsStyles.gateBgImage = $('#cms_gate_bg')?.value.trim() || '';
    applyAllCmsChanges();
    await saveCmsToFirestore(true);
  });
  fillCmsEditorPanel();
}

function fillCmsEditorPanel() {
  if (!$('#cmsQuickForm')) return;
  ['gate_h1','gate_p','gate_f1','gate_f2','gate_f3','gate_f4','gate_login_btn','prc1_t','prc1_val','prc2_t','prc2_val','prc3_t','prc3_val','home_dir_title'].forEach(k => {
    const el = $('#cms_' + k);
    if (!el) return;
    const mapped = CMS_SELECTORS.find(x => x[0] === k);
    el.value = cmsTexts[k] || (mapped && $(mapped[1]) ? $(mapped[1]).textContent.trim() : '');
  });
  if ($('#cms_gate_bg')) $('#cms_gate_bg').value = cmsStyles.gateBgImage || '';
}

$('#langToggle')?.addEventListener('click', () => setTimeout(applyAllCmsChanges, 60));
$('#gateLangToggle')?.addEventListener('click', () => setTimeout(applyAllCmsChanges, 60));

onAuthStateChanged(auth, async user => {
  injectCmsStylesAndToolbar();
  await loadCmsFromFirestore();
  isAdminUser = false;
  if (user) {
    try {
      const a = await getDoc(doc(db, 'admins', user.uid));
      if (a.exists() && ['admin','superadmin'].includes(a.data().role)) {
        isAdminUser = true;
        injectAdminCmsSection();
      }
    } catch {}
  }
});