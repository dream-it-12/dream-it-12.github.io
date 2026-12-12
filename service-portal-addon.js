// service-portal-addon.js
// Adds Self-Service PDF Studio, 7-Service Smart Panels, Wallet, Promo Codes, Reviews & Analytics
// Non-destructive addon for DREAM IT (Firebase v13.4.0 + Existing CSS Variables)

import { getApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  getFirestore, doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc,
  collection, getDocs, query, where, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const app = getApp();
const auth = getAuth(app);
const db = getFirestore(app);

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => root.querySelectorAll(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

const MAX_TOOL_FILE_MB = 15;
const DAILY_TOOL_LIMIT = 40;

/* ==================== 1. SCOPED CSS ==================== */
function injectAddonStyles() {
  if ($('#spAddonStyles')) return;
  const st = document.createElement('style');
  st.id = 'spAddonStyles';
  st.textContent = `
    .sp-pdf-banner{background:var(--hero-grad);color:#fff;padding:30px 0}
    .sp-tool-grid{display:grid;grid-template-columns:255px 1fr;gap:20px;align-items:start}
    .sp-tool-nav{display:grid;gap:8px}
    .sp-tool-btn{background:var(--surface);border:1px solid var(--line);border-radius:13px;padding:12px 14px;text-align:left;cursor:pointer;display:flex;align-items:center;gap:11px;color:var(--ink);transition:.18s}
    .sp-tool-btn:hover{border-color:var(--accent);transform:translateY(-1px)}
    .sp-tool-btn.active{background:var(--accent-soft);border-color:var(--accent)}
    .sp-tool-btn span{font-size:21px;flex-shrink:0}
    .sp-tool-btn b{display:block;font-size:13px}
    .sp-tool-btn small{display:block;font-size:11px;color:var(--muted)}
    .sp-tool-card{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:24px;box-shadow:var(--shadow)}
    .sp-dropzone{border:2px dashed var(--accent);background:var(--bg-soft);border-radius:14px;padding:22px;text-align:center;cursor:pointer;transition:.2s;margin:12px 0}
    .sp-dropzone:hover,.sp-dropzone.drag{background:var(--accent-soft)}
    .sp-file-list{display:grid;gap:8px;margin:12px 0}
    .sp-file-item{display:flex;justify-content:space-between;align-items:center;gap:10px;background:var(--surface2);border:1px solid var(--line);border-radius:10px;padding:9px 12px;font-size:12.5px}
    .sp-prog-wrap{background:var(--bg-soft);border:1px solid var(--line);border-radius:999px;height:12px;overflow:hidden;margin:12px 0;display:none}
    .sp-prog-bar{height:100%;width:0%;background:linear-gradient(90deg,var(--accent),var(--accent2));transition:width .25s}
    .sp-result-box{background:var(--bg-soft);border:1px solid var(--line);border-left:4px solid var(--green);border-radius:12px;padding:14px;margin-top:14px;display:none}
    .sp-thumb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:12px;margin-top:12px}
    .sp-thumb-card{border:1px solid var(--line);border-radius:12px;padding:8px;background:var(--surface);text-align:center}
    .sp-thumb-card img{width:100%;height:170px;object-fit:contain;background:#fff;border-radius:8px;border:1px solid var(--line)}
    .sp-subchip-wrap{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 14px}
    .sp-subchip{border:1.5px solid var(--line);background:var(--surface2);color:var(--ink);border-radius:999px;padding:6px 13px;font-size:12px;font-weight:700;cursor:pointer}
    .sp-subchip.active{border-color:var(--accent);background:var(--accent-soft);color:var(--accent)}
    .sp-addon-grid{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:22px}
    .sp-wallet-card{background:var(--hero-grad);color:#fff;border-radius:16px;padding:18px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px}
    .sp-star-row{display:flex;gap:6px;margin:6px 0}
    .sp-star-btn{background:var(--surface2);border:1px solid var(--line);border-radius:8px;padding:5px 10px;cursor:pointer;font-size:15px}
    .sp-star-btn.active{background:#fef3c7;border-color:#f59e0b}
    .sp-limit-pill{display:inline-flex;align-items:center;gap:6px;background:var(--accent-soft);color:var(--accent);padding:5px 11px;border-radius:999px;font-size:11.5px;font-weight:800}
    @media(max-width:900px){.sp-tool-grid,.sp-addon-grid{grid-template-columns:1fr}}
  `;
  document.head.appendChild(st);
}

/* ==================== 2. DYNAMIC SCRIPT LOADER (Multi-CDN) ==================== */
const _scriptCache = {};
function loadLib(url) {
  if (_scriptCache[url]) return _scriptCache[url];
  _scriptCache[url] = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = url;
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.onload = () => resolve();
    s.onerror = () => {
      delete _scriptCache[url];
      s.remove();
      reject(new Error('Library load failed: ' + url));
    };
    document.head.appendChild(s);
  });
  return _scriptCache[url];
}

async function loadLibFallback(urls, globalName) {
  if (globalName && window[globalName]) return window[globalName];
  let lastErr;
  for (const url of urls) {
    try {
      await loadLib(url);
      if (!globalName || window[globalName]) return window[globalName];
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('সবগুলো CDN থেকে লাইব্রেরি লোড ব্যর্থ হয়েছে। ইন্টারনেট সংযোগ পরীক্ষা করুন।');
}

async function ensurePdfLib() {
  return loadLibFallback([
    'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js',
    'https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js',
    'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js'
  ], 'PDFLib');
}

async function ensurePdfJs() {
  const lib = await loadLibFallback([
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
    'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.min.js'
  ], 'pdfjsLib');
  lib.GlobalWorkerOptions.workerSrc =
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  return lib;
}

async function ensureTesseract() {
  return loadLibFallback([
    'https://cdnjs.cloudflare.com/ajax/libs/tesseract.js/5.1.1/tesseract.min.js',
    'https://unpkg.com/tesseract.js@5.1.1/dist/tesseract.min.js',
    'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js'
  ], 'Tesseract');
}

/* ==================== 3. FAIR-USE DAILY LIMIT ==================== */
function getDailyUsage() {
  const key = 'dreamit_pdf_usage_' + new Date().toISOString().slice(0, 10);
  return Number(localStorage.getItem(key) || 0);
}
function incrementDailyUsage() {
  const key = 'dreamit_pdf_usage_' + new Date().toISOString().slice(0, 10);
  const next = getDailyUsage() + 1;
  localStorage.setItem(key, String(next));
  const badge = $('#spDailyUsageBadge');
  if (badge) badge.textContent = `আজকের ব্যবহার: ${next} / ${DAILY_TOOL_LIMIT}`;
  return next;
}
function checkToolGuard(files) {
  if (getDailyUsage() >= DAILY_TOOL_LIMIT) {
    throw new Error(`দৈনিক ফ্রি সীমা (${DAILY_TOOL_LIMIT} বার) পূর্ণ হয়েছে। বড় বা জরুরি কাজের জন্য স্টাফ অর্ডার দিন।`);
  }
  for (const f of files) {
    if (f.size > MAX_TOOL_FILE_MB * 1024 * 1024) {
      throw new Error(`"${f.name}" ফাইলটি ${MAX_TOOL_FILE_MB}MB-এর বেশি। বড় ফাইলের জন্য সার্ভিস অর্ডার করুন।`);
    }
  }
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/* ==================== 4. 7-SERVICE METADATA & SMART MODAL ==================== */
const SERVICE_BLUEPRINTS = {
  'Typing & Document': {
    icon: '⌨️',
    mode: 'order',
    tagline: 'বাংলা ও ইংরেজি টাইপিং, হাতে লেখা/ছবি থেকে Word, CV, আবেদনপত্র ও রিপোর্ট।',
    subs: ['বাংলা টাইপিং (Word)', 'ইংরেজি টাইপিং (Word)', 'হাতে লেখা / ছবি থেকে Word', 'CV ও Resume তৈরি', 'আবেদনপত্র / দরখাস্ত / রিপোর্ট'],
    fields: [
      { id: 'sp_f1', label: 'ভাষা (Language)', type: 'select', opts: ['বাংলা (Bangla)', 'English', 'বাংলা + English (Mixed)'] },
      { id: 'sp_f2', label: 'আনুমানিক পৃষ্ঠা সংখ্যা', type: 'text', placeholder: 'যেমন: ৫ পৃষ্ঠা' },
      { id: 'sp_f3', label: 'ডেলিভারি ফরম্যাট', type: 'select', opts: ['MS Word (.docx) + PDF', 'শুধু MS Word (.docx)', 'শুধু PDF'] }
    ]
  },
  'PDF & Document Tools': {
    icon: '📑',
    mode: 'both',
    tagline: 'অনলাইনে নিজেই PDF কনভার্ট, Merge, Split, Compress, OCR করুন অথবা জটিল কাজের জন্য অর্ডার দিন।',
    subs: ['PDF Merge / Split / Rotate', 'JPG / PNG to PDF & PDF to JPG', 'Image to Text (OCR)', 'PDF to Word / Excel / PPT (Staff)', 'Password Protect / Complex Formatting (Staff)'],
    fields: [
      { id: 'sp_f1', label: 'কাজের ধরন', type: 'select', opts: ['PDF to Word (Editable)', 'Word / Excel / PPT to PDF', 'Scanned PDF / Bangla Typing', 'Password Protect / Merge / Formatting'] },
      { id: 'sp_f2', label: 'ফাইল/পৃষ্ঠা বিবরণ', type: 'text', placeholder: 'যেমন: ১০ পৃষ্ঠার স্ক্যান করা PDF' }
    ]
  },
  'Photo Editing': {
    icon: '🖼️',
    mode: 'both',
    tagline: 'Passport Size Photo, Background Remove, Resize/Compress, Retouch ও Signature Resize।',
    subs: ['Passport Size Photo', 'Background Change / White BG', 'Photo & Signature Resize (Job Application)', 'Photo Retouch / Restoration'],
    fields: [
      { id: 'sp_f1', label: 'ছবির মাপ / ধরন', type: 'select', opts: ['Passport Size (300x300 / Print Ready)', 'Job Application (300x300 + Sign 300x80)', 'Custom Size / Banner Retouch'] },
      { id: 'sp_f2', label: 'ব্যাকগ্রাউন্ড রঙ', type: 'select', opts: ['White (সাদা)', 'Sky Blue (আকাশি)', 'Original / Transparent'] }
    ]
  },
  'Graphics Design': {
    icon: '🎨',
    mode: 'order',
    tagline: 'Logo, Banner, Poster, Visiting Card, Flyer, Social Media Post ও YouTube Thumbnail।',
    subs: ['Logo ও Brand Design', 'Banner ও Poster', 'Visiting Card ও Flyer', 'Social Media Post', 'YouTube Thumbnail'],
    fields: [
      { id: 'sp_f1', label: 'ডিজাইনের মাপ (Size)', type: 'text', placeholder: 'যেমন: 1080x1080px বা 3x5 ft' },
      { id: 'sp_f2', label: 'পছন্দের রঙ (Color Theme)', type: 'text', placeholder: 'যেমন: নীল ও সাদা' },
      { id: 'sp_f3', label: 'ডিজাইনে যা লেখা থাকবে', type: 'text', placeholder: 'প্রতিষ্ঠানের নাম, স্লোগান, মোবাইল নং...' }
    ]
  },
  'Microsoft Office': {
    icon: '💻',
    mode: 'order',
    tagline: 'MS Word Document, Excel Sheet ও হিসাব-নিকাশ, PowerPoint Presentation ও Data Entry।',
    subs: ['MS Word Formatting & Report', 'Excel Sheet & Formula', 'PowerPoint Presentation (Slides)', 'Data Entry & Table Creation'],
    fields: [
      { id: 'sp_f1', label: 'প্রোগ্রাম (Software)', type: 'select', opts: ['MS Word', 'MS Excel', 'MS PowerPoint', 'Mixed Office Pack'] },
      { id: 'sp_f2', label: 'কাজের পরিমাণ (Slides / Rows / Pages)', type: 'text', placeholder: 'যেমন: ১৫টি স্লাইড বা ৫০০ রো ডাটা' }
    ]
  },
  'Online Application': {
    icon: '📝',
    mode: 'order',
    tagline: 'চাকরির আবেদন, ভর্তি আবেদন, অনলাইন রেজিস্ট্রেশন, পরীক্ষার আবেদন ও ফর্ম পূরণ সহায়তা।',
    subs: ['সরকারি/বেসরকারি চাকরির আবেদন', 'বিশ্ববিদ্যালয়/কলেজ ভর্তি আবেদন', 'পরীক্ষার আবেদন ও অ্যাডমিট কার্ড', 'অনলাইন রেজিস্ট্রেশন ও ফর্ম পূরণ'],
    fields: [
      { id: 'sp_f1', label: 'প্রতিষ্ঠান / পোর্টালের নাম', type: 'text', placeholder: 'যেমন: Teletalk / Primary / University Admission' },
      { id: 'sp_f2', label: 'আবেদনের শেষ তারিখ (Deadline)', type: 'date' }
    ]
  },
  'Government Service Assistance': {
    icon: '🏛️',
    mode: 'order',
    tagline: 'NID, Passport, জন্ম নিবন্ধন, e-TIN ও সরকারি অনলাইন ফর্ম পূরণে বৈধ সহায়তা ও নির্দেশনা।',
    disclaimer: '⚠️ গুরুত্বপূর্ণ: শুধুমাত্র অনুমোদিত সরকারি পোর্টালে সঠিক তথ্য দিয়ে ফর্ম পূরণে বৈধ সহায়তা দেওয়া হয়। সরকারি অনুমোদন বা সিদ্ধান্তের কোনো নিশ্চয়তা প্রদান করা হয় না।',
    subs: ['NID সংক্রান্ত আবেদন/সংশোধন সহায়তা', 'E-Passport আবেদন সহায়তা', 'জন্ম নিবন্ধন অনলাইন আবেদন সহায়তা', 'e-TIN রেজিস্ট্রেশন ও রিটার্ন সহায়তা', 'পুলিশ ক্লিয়ারেন্স / অন্যান্য সরকারি ফর্ম'],
    fields: [
      { id: 'sp_f1', label: 'সেবার ধরন', type: 'select', opts: ['নতুন আবেদন (New)', 'সংশোধন (Correction)', 'পুনঃমুদ্রণ / ডাউনলোড (Reprint)', 'পরামর্শ ও নির্দেশনা (Guidance)'] },
      { id: 'sp_f2', label: 'অতিরিক্ত নোট (সংবেদনশীল তথ্য শুধু সুরক্ষিতভাবে দিন)', type: 'text', placeholder: 'সংক্ষেপে সমস্যার বিবরণ লিখুন' }
    ]
  }
};

function getBlueprintForService(title) {
  if (SERVICE_BLUEPRINTS[title]) return { key: title, ...SERVICE_BLUEPRINTS[title] };
  const lower = (title || '').toLowerCase();
  for (const [k, v] of Object.entries(SERVICE_BLUEPRINTS)) {
    if (lower.includes(k.toLowerCase().split(' ')[0])) return { key: k, ...v };
  }
  return {
    key: title,
    icon: '⚡',
    mode: 'order',
    tagline: 'আপনার কাজের বিবরণ ও ফাইল দিয়ে সহজে অর্ডার সাবমিট করুন।',
    subs: [title || 'Custom Service'],
    fields: [{ id: 'sp_f1', label: 'কাজের ধরন / নির্দেশনা', type: 'text', placeholder: 'বিস্তারিত লিখুন' }]
  };
}

/* ==================== 5. INJECT PDF STUDIO PAGE & NAVIGATION ==================== */
function setupPdfToolsPage() {
  if ($('#page-pdf-tools')) return;

  const pageBar = $('#pageBar');
  if (pageBar && !pageBar.querySelector('[data-page="pdf-tools"]')) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'page-btn';
    btn.dataset.page = 'pdf-tools';
    btn.textContent = '📑 PDF Tools';
    const srvBtn = pageBar.querySelector('[data-page="services"]');
    if (srvBtn && srvBtn.nextSibling) pageBar.insertBefore(btn, srvBtn.nextSibling);
    else pageBar.appendChild(btn);
    btn.addEventListener('click', () => window.openPage('pdf-tools'));
  }

  const hubGrid = $('#page-home .hub-grid');
  if (hubGrid && !hubGrid.querySelector('[data-sp-hub="pdf"]')) {
    const hb = document.createElement('button');
    hb.type = 'button';
    hb.className = 'hub-btn';
    hb.dataset.spHub = 'pdf';
    hb.style.borderColor = '#3b82f688';
    hb.innerHTML = '<span>📑</span><b>PDF & OCR Tools</b><small>Merge, Split, Rotate, Compress, JPG↔PDF & OCR</small>';
    hb.onclick = () => window.openPage('pdf-tools');
    hubGrid.insertBefore(hb, hubGrid.children[3] || null);
  }

  const main = $('main');
  const pager = $('.page-pager-wrap', main);
  const sec = document.createElement('section');
  sec.className = 'page-view';
  sec.id = 'page-pdf-tools';
  sec.innerHTML = `
    <div class="sp-pdf-banner">
      <div class="container">
        <div class="banner-top">
          <button type="button" class="back-home-btn" onclick="openPage('home')">← Home</button>
          <div class="breadcrumb">Self-Service PDF & Document Tools</div>
        </div>
        <h1 style="margin:0 0 6px;font-size:clamp(22px,3.2vw,34px)">📑 PDF & Document Tools Studio</h1>
        <p style="margin:0;color:#dbeafe;font-size:13.5px;max-width:740px">
          আপনার ব্রাউজারেই নিরাপদে PDF কনভার্ট, Merge, Split, Rotate, Watermark, Image Compress ও OCR করুন — কোনো ফাইল সার্ভারে সংরক্ষণ হয় না।
        </p>
      </div>
    </div>
    <div class="page-section"><div class="container">
      <div class="filter-bar" style="margin-bottom:16px">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <span class="sp-limit-pill">📏 সর্বোচ্চ ফাইল: ${MAX_TOOL_FILE_MB} MB</span>
          <span class="sp-limit-pill" id="spDailyUsageBadge">আজকের ব্যবহার: ${getDailyUsage()} / ${DAILY_TOOL_LIMIT}</span>
        </div>
        <button type="button" class="btn primary btn-sm" onclick="window.spOpenServiceModal('PDF & Document Tools')">📤 জটিল কাজের জন্য Staff অর্ডার দিন →</button>
      </div>

      <div class="sp-tool-grid">
        <div class="sp-tool-nav" id="spPdfToolNav">
          <button type="button" class="sp-tool-btn active" data-pdftool="merge"><span>🔗</span><div><b>Merge PDF</b><small>একাধিক PDF একত্র করুন</small></div></button>
          <button type="button" class="sp-tool-btn" data-pdftool="split"><span>✂️</span><div><b>Split / Extract PDF</b><small>নির্দিষ্ট পৃষ্ঠা আলাদা করুন</small></div></button>
          <button type="button" class="sp-tool-btn" data-pdftool="rotate"><span>🔄</span><div><b>Rotate PDF</b><small>পৃষ্ঠা 90°/180°/270° ঘোরান</small></div></button>
          <button type="button" class="sp-tool-btn" data-pdftool="img2pdf"><span>🖼️</span><div><b>JPG / PNG to PDF</b><small>একাধিক ছবি থেকে PDF</small></div></button>
          <button type="button" class="sp-tool-btn" data-pdftool="pdf2jpg"><span>📸</span><div><b>PDF to JPG</b><small>প্রতিটি পৃষ্ঠা ছবি বানান</small></div></button>
          <button type="button" class="sp-tool-btn" data-pdftool="compress"><span>🗜️</span><div><b>Compress Image / PDF</b><small>ফাইলের আকার কমান</small></div></button>
          <button type="button" class="sp-tool-btn" data-pdftool="ocr"><span>🔤</span><div><b>Image to Text (OCR)</b><small>ছবি থেকে বাংলা/ইংরেজি লেখা</small></div></button>
          <button type="button" class="sp-tool-btn" data-pdftool="watermark"><span>💧</span><div><b>Watermark & Text Extract</b><small>PDF জলছাপ ও লেখা বের করুন</small></div></button>
        </div>

        <div class="sp-tool-card" id="spPdfWorkspace"></div>
      </div>
    </div></div>
  `;
  if (pager) main.insertBefore(sec, pager);
  else main.appendChild(sec);

  $$('#spPdfToolNav .sp-tool-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('#spPdfToolNav .sp-tool-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderPdfToolPane(btn.dataset.pdftool);
    });
  });

  renderPdfToolPane('merge');
}

/* ==================== 6. PDF STUDIO TOOL RENDERER & LOGIC ==================== */
function renderPdfToolPane(tool) {
  const ws = $('#spPdfWorkspace');
  if (!ws) return;

  const panemap = {
    merge: `
      <h2 style="margin-top:0">🔗 Merge PDF (একাধিক PDF একত্র করুন)</h2>
      <p style="color:var(--muted);font-size:13px">একাধিক PDF ফাইল নির্বাচন করুন। প্রয়োজনে উপরে/নিচে সাজিয়ে এক ক্লিকে একটি PDF বানান।</p>
      <div class="sp-dropzone" id="spMergeDropzone">
        <b>📁 PDF ফাইল নির্বাচন করতে এখানে ক্লিক করুন</b><br><small style="color:var(--muted)">একাধিক .pdf ফাইল সমর্থিত (সর্বোচ্চ ${MAX_TOOL_FILE_MB}MB প্রতিটি)</small>
        <input type="file" id="spMergeFiles" accept=".pdf,application/pdf" multiple style="display:none">
      </div>
      <div id="spMergeList" class="sp-file-list"></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn primary" id="spMergeRunBtn">⚡ Merge PDF Now →</button>
        <button type="button" class="btn outline" id="spMergeClearBtn">🗑️ Clear</button>
      </div>`,

    split: `
      <h2 style="margin-top:0">✂️ Split / Extract PDF (পৃষ্ঠা আলাদা করুন)</h2>
      <p style="color:var(--muted);font-size:13px">PDF আপলোড করে নির্দিষ্ট পৃষ্ঠা (যেমন: <code>1-3, 5</code>) বের করুন অথবা সব পৃষ্ঠা আলাদা করুন।</p>
      <div class="field"><label>PDF ফাইল *</label><input type="file" id="spSplitFile" accept=".pdf,application/pdf"></div>
      <div class="form-grid" style="margin-top:10px">
        <div class="field"><label>মোড</label><select id="spSplitMode"><option value="range">নির্দিষ্ট পৃষ্ঠা বের করুন (Extract Range)</option><option value="each">প্রতিটি পৃষ্ঠা আলাদা PDF (প্রথম ১০টি)</option></select></div>
        <div class="field" id="spSplitRangeWrap"><label>পৃষ্ঠা নম্বর (যেমন: 1-2, 4)</label><input id="spSplitRange" placeholder="1-2, 4" value="1"></div>
      </div>
      <div id="spSplitInfo" style="font-size:12px;color:var(--accent);margin:8px 0"></div>
      <button type="button" class="btn primary" id="spSplitRunBtn" style="margin-top:8px">✂️ Split / Extract Now →</button>`,

    rotate: `
      <h2 style="margin-top:0">🔄 Rotate PDF (পৃষ্ঠা ঘোরান)</h2>
      <p style="color:var(--muted);font-size:13px">উল্টো বা বাঁকা হওয়া PDF পৃষ্ঠাগুলো সোজা করুন।</p>
      <div class="form-grid">
        <div class="field"><label>PDF ফাইল *</label><input type="file" id="spRotateFile" accept=".pdf,application/pdf"></div>
        <div class="field"><label>কোণ (Rotation Angle)</label><select id="spRotateAngle"><option value="90">90° Clockwise (ডানে)</option><option value="180">180° (উল্টো)</option><option value="270">270° (বামে)</option></select></div>
      </div>
      <button type="button" class="btn primary" id="spRotateRunBtn" style="margin-top:14px">🔄 Rotate & Download →</button>`,

    img2pdf: `
      <h2 style="margin-top:0">🖼️ JPG / PNG to PDF</h2>
      <p style="color:var(--muted);font-size:13px">একাধিক ছবি (নোট, ডকুমেন্ট, আইডি কার্ড) একত্র করে একটি সুন্দর PDF বানান।</p>
      <div class="field"><label>ছবি নির্বাচন করুন (JPG / PNG) *</label><input type="file" id="spImg2PdfFiles" accept="image/jpeg,image/png,image/webp" multiple></div>
      <div class="form-grid" style="margin-top:10px">
        <div class="field"><label>পৃষ্ঠার মাপ (Page Size)</label><select id="spImg2PdfSize"><option value="a4">A4 (Portrait)</option><option value="fit">ছবির নিজস্ব মাপ অনুযায়ী (Fit)</option></select></div>
        <div class="field"><label>মার্জিন (Margin)</label><select id="spImg2PdfMargin"><option value="12">Normal Margin</option><option value="0">Full Bleed (No Margin)</option></select></div>
      </div>
      <button type="button" class="btn primary" id="spImg2PdfRunBtn" style="margin-top:14px">📄 Convert to PDF →</button>`,

    pdf2jpg: `
      <h2 style="margin-top:0">📸 PDF to JPG</h2>
      <p style="color:var(--muted);font-size:13px">PDF-এর পৃষ্ঠাগুলোকে উচ্চ মানের JPG ছবিতে রূপান্তর করে আলাদাভাবে ডাউনলোড করুন।</p>
      <div class="form-grid">
        <div class="field"><label>PDF ফাইল *</label><input type="file" id="spPdf2JpgFile" accept=".pdf,application/pdf"></div>
        <div class="field"><label>কোয়ালিটি (Scale)</label><select id="spPdf2JpgScale"><option value="2">High (2x - Recommended)</option><option value="1.5">Medium (1.5x)</option><option value="3">Ultra Print (3x)</option></select></div>
      </div>
      <button type="button" class="btn primary" id="spPdf2JpgRunBtn" style="margin-top:14px">📸 Convert to JPG →</button>
      <div id="spPdf2JpgThumbs" class="sp-thumb-grid"></div>`,

    compress: `
      <h2 style="margin-top:0">🗜️ Compress Image & Optimize PDF</h2>
      <p style="color:var(--muted);font-size:13px">অনলাইন আবেদনের জন্য ছবি বা স্ক্যান করা PDF-এর KB/MB সাইজ কমান।</p>
      <div class="form-grid">
        <div class="field"><label>ধরন নির্বাচন করুন</label><select id="spCompType"><option value="img">ছবি (JPG / PNG / WebP Compress)</option><option value="pdf">স্ক্যানড PDF Optimize (সাইজ কমান)</option></select></div>
        <div class="field"><label>ফাইল নির্বাচন করুন *</label><input type="file" id="spCompFile" accept="image/*,.pdf"></div>
        <div class="field"><label>কোয়ালিটি: <b id="spCompQualLbl">70%</b></label><input type="range" id="spCompQuality" min="15" max="95" value="70"></div>
        <div class="field"><label>সর্বোচ্চ প্রস্থ (Max Width px — ছবির জন্য)</label><input type="number" id="spCompMaxW" value="1600" min="200" max="4000"></div>
      </div>
      <button type="button" class="btn primary" id="spCompRunBtn" style="margin-top:14px">🗜️ Compress Now →</button>`,

    ocr: `
      <h2 style="margin-top:0">🔤 Image to Text (OCR — বাংলা ও English)</h2>
      <p style="color:var(--muted);font-size:13px">ছবি বা স্ক্যান থেকে লেখা টেক্সট আকারে বের করুন। <b>নোট:</b> বাংলা OCR-এর ফলাফল ব্যবহারের আগে একবার মিলিয়ে দেখে নিন।</p>
      <div class="form-grid">
        <div class="field"><label>ছবি আপলোড করুন *</label><input type="file" id="spOcrFile" accept="image/*"></div>
        <div class="field"><label>ভাষা (OCR Language)</label><select id="spOcrLang"><option value="eng">English (দ্রুত ও নির্ভুল)</option><option value="ben">বাংলা (Bangla)</option><option value="eng+ben">English + বাংলা</option></select></div>
      </div>
      <button type="button" class="btn primary" id="spOcrRunBtn" style="margin-top:14px">🔍 Extract Text (OCR) →</button>
      <div id="spOcrOutWrap" style="display:none;margin-top:14px">
        <label style="font-size:11.5px;font-weight:800;color:var(--muted)">শনাক্তকৃত লেখা (এখানে এডিট করতে পারবেন):</label>
        <textarea id="spOcrText" style="width:100%;min-height:170px;margin-top:6px;border:1px solid var(--line);border-radius:10px;padding:12px;background:var(--surface2);color:var(--ink)"></textarea>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
          <button type="button" class="btn outline btn-sm" id="spOcrCopyBtn">📋 Copy Text</button>
          <button type="button" class="btn success-btn btn-sm" id="spOcrTxtBtn">⬇️ Download .TXT</button>
          <button type="button" class="btn primary btn-sm" id="spOcrDocBtn">📄 Download .DOC (Word)</button>
        </div>
      </div>`,

    watermark: `
      <h2 style="margin-top:0">💧 PDF Watermark & Text Extract (Word Draft)</h2>
      <p style="color:var(--muted);font-size:13px">PDF-এ আপনার প্রতিষ্ঠান/নামের জলছাপ দিন অথবা PDF থেকে টেক্সট বের করে Word ড্রাফট বানান। (জটিল PDF to Word বা পাসওয়ার্ড সুরক্ষার জন্য Staff অর্ডার দিন)</p>
      <div class="form-grid">
        <div class="field"><label>PDF ফাইল *</label><input type="file" id="spWmFile" accept=".pdf,application/pdf"></div>
        <div class="field"><label>জলছাপের লেখা (Watermark Text)</label><input id="spWmText" value="DREAM IT" placeholder="যেমন: CONFIDENTIAL"></div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
        <button type="button" class="btn primary" id="spWmRunBtn">💧 Add Watermark PDF →</button>
        <button type="button" class="btn outline" id="spPdfTextRunBtn">📝 Extract Text (.DOC Draft)</button>
        <button type="button" class="btn warn-btn" onclick="window.spOpenServiceModal('PDF & Document Tools')">🔒 Password / Exact Word Order</button>
      </div>`
  };

  ws.innerHTML = (panemap[tool] || '') + `
    <div class="sp-prog-wrap" id="spToolProgWrap"><div class="sp-prog-bar" id="spToolProgBar"></div></div>
    <div id="spToolStatusText" style="font-size:12px;color:var(--muted);margin-top:6px"></div>
    <div class="sp-result-box" id="spToolResult"></div>
    <div class="msg-box msg-error" id="spToolError"></div>
  `;

  bindPdfToolEvents(tool);
}

function setToolProgress(pct, msg = '') {
  const pw = $('#spToolProgWrap'), pb = $('#spToolProgBar'), st = $('#spToolStatusText');
  if (pw) pw.style.display = pct > 0 ? 'block' : 'none';
  if (pb) pb.style.width = Math.min(100, Math.max(0, pct)) + '%';
  if (st) st.textContent = msg;
}
function showToolResult(html) {
  const r = $('#spToolResult'), e = $('#spToolError');
  if (e) e.style.display = 'none';
  if (r) { r.style.display = 'block'; r.innerHTML = html; }
}
function showToolError(msg) {
  const r = $('#spToolResult'), e = $('#spToolError');
  if (r) r.style.display = 'none';
  if (e) { e.style.display = 'block'; e.textContent = '⚠️ ' + msg; }
  setToolProgress(0, '');
}

let mergeFilesQueue = [];
function bindPdfToolEvents(tool) {
  if (tool === 'merge') {
    const renderMergeList = () => {
      $('#spMergeList').innerHTML = mergeFilesQueue.map((f, i) => `
        <div class="sp-file-item">
          <span>📄 <b>${esc(f.name)}</b> (${(f.size / 1024).toFixed(1)} KB)</span>
          <div style="display:flex;gap:5px">
            ${i > 0 ? `<button type="button" class="btn outline btn-sm" onclick="window._spMoveMerge(${i},-1)">↑</button>` : ''}
            ${i < mergeFilesQueue.length - 1 ? `<button type="button" class="btn outline btn-sm" onclick="window._spMoveMerge(${i},1)">↓</button>` : ''}
            <button type="button" class="btn danger btn-sm" onclick="window._spDelMerge(${i})">✕</button>
          </div>
        </div>`).join('');
    };
    window._spMoveMerge = (i, d) => { const [x] = mergeFilesQueue.splice(i, 1); mergeFilesQueue.splice(i + d, 0, x); renderMergeList(); };
    window._spDelMerge = (i) => { mergeFilesQueue.splice(i, 1); renderMergeList(); };
    renderMergeList();

    const dz = $('#spMergeDropzone');
    const fi = $('#spMergeFiles');
    dz?.addEventListener('click', () => fi.click());
    dz?.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('drag'); });
    dz?.addEventListener('dragleave', () => dz.classList.remove('drag'));
    dz?.addEventListener('drop', (e) => {
      e.preventDefault(); dz.classList.remove('drag');
      const dropped = [...(e.dataTransfer?.files || [])].filter(f => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
      mergeFilesQueue.push(...dropped);
      renderMergeList();
    });

    fi.addEventListener('change', (e) => {
      mergeFilesQueue.push(...[...e.target.files]);
      e.target.value = '';
      renderMergeList();
    });
    $('#spMergeClearBtn').addEventListener('click', () => { mergeFilesQueue = []; renderMergeList(); $('#spToolResult').style.display = 'none'; });
    $('#spMergeRunBtn').addEventListener('click', async () => {
      try {
        if (mergeFilesQueue.length < 2) throw new Error('কমপক্ষে ২টি PDF ফাইল নির্বাচন করুন।');
        checkToolGuard(mergeFilesQueue);
        setToolProgress(15, 'PDF লাইব্রেরি লোড হচ্ছে...');
        const { PDFDocument } = await ensurePdfLib();
        const merged = await PDFDocument.create();
        for (let i = 0; i < mergeFilesQueue.length; i++) {
          setToolProgress(20 + ((i + 1) / mergeFilesQueue.length) * 70, `ফাইল যুক্ত হচ্ছে (${i + 1}/${mergeFilesQueue.length})...`);
          const bytes = await mergeFilesQueue[i].arrayBuffer();
          const src = await PDFDocument.load(bytes);
          const pages = await merged.copyPages(src, src.getPageIndices());
          pages.forEach(p => merged.addPage(p));
        }
        const outBytes = await merged.save();
        const blob = new Blob([outBytes], { type: 'application/pdf' });
        const fname = `Merged_${Date.now()}.pdf`;
        downloadBlob(blob, fname);
        incrementDailyUsage();
        setToolProgress(100, 'সম্পন্ন!');
        showToolResult(`<b>✅ সফলভাবে Merge হয়েছে!</b> (${merged.getPageCount()} পৃষ্ঠা) — <code>${esc(fname)}</code> ডাউনলোড শুরু হয়েছে।`);
      } catch (err) { showToolError(err.message); }
    });
  }

  if (tool === 'split') {
    $('#spSplitMode').addEventListener('change', (e) => {
      $('#spSplitRangeWrap').style.display = e.target.value === 'range' ? 'flex' : 'none';
    });
    $('#spSplitFile').addEventListener('change', async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      try {
        const { PDFDocument } = await ensurePdfLib();
        const docPdf = await PDFDocument.load(await f.arrayBuffer());
        $('#spSplitInfo').textContent = `মোট পৃষ্ঠা: ${docPdf.getPageCount()}টি`;
      } catch {}
    });
    $('#spSplitRunBtn').addEventListener('click', async () => {
      try {
        const f = $('#spSplitFile').files?.[0];
        if (!f) throw new Error('একটি PDF ফাইল নির্বাচন করুন।');
        checkToolGuard([f]);
        setToolProgress(25, 'PDF প্রসেস হচ্ছে...');
        const { PDFDocument } = await ensurePdfLib();
        const src = await PDFDocument.load(await f.arrayBuffer());
        const total = src.getPageCount();
        const mode = $('#spSplitMode').value;

        if (mode === 'each') {
          const limit = Math.min(total, 10);
          for (let i = 0; i < limit; i++) {
            const out = await PDFDocument.create();
            const [p] = await out.copyPages(src, [i]);
            out.addPage(p);
            downloadBlob(new Blob([await out.save()], { type: 'application/pdf' }), `Page_${i + 1}_${f.name}`);
            setToolProgress(30 + ((i + 1) / limit) * 65, `পৃষ্ঠা ${i + 1}/${limit} তৈরি হচ্ছে...`);
          }
          incrementDailyUsage();
          setToolProgress(100, 'সম্পন্ন!');
          showToolResult(`✅ ${limit}টি আলাদা PDF ফাইল ডাউনলোড হয়েছে।`);
        } else {
          const raw = $('#spSplitRange').value.trim();
          const indices = new Set();
          raw.split(',').forEach(part => {
            const m = part.trim().match(/^(\d+)(?:-(\d+))?$/);
            if (m) {
              const a = Math.max(1, Number(m[1])), b = Math.min(total, Number(m[2] || m[1]));
              for (let k = a; k <= b; k++) indices.add(k - 1);
            }
          });
          if (!indices.size) throw new Error('সঠিক পৃষ্ঠা নম্বর লিখুন (যেমন: 1-2, 4)।');
          const out = await PDFDocument.create();
          const pages = await out.copyPages(src, [...indices].sort((a, b) => a - b));
          pages.forEach(p => out.addPage(p));
          const fname = `Extracted_${f.name}`;
          downloadBlob(new Blob([await out.save()], { type: 'application/pdf' }), fname);
          incrementDailyUsage();
          setToolProgress(100, 'সম্পন্ন!');
          showToolResult(`✅ ${indices.size}টি পৃষ্ঠা আলাদা করে <code>${esc(fname)}</code> ডাউনলোড হয়েছে।`);
        }
      } catch (err) { showToolError(err.message); }
    });
  }

  if (tool === 'rotate') {
    $('#spRotateRunBtn').addEventListener('click', async () => {
      try {
        const f = $('#spRotateFile').files?.[0];
        if (!f) throw new Error('একটি PDF ফাইল নির্বাচন করুন।');
        checkToolGuard([f]);
        setToolProgress(30, 'পৃষ্ঠা ঘোরানো হচ্ছে...');
        const { PDFDocument, degrees } = await ensurePdfLib();
        const pdf = await PDFDocument.load(await f.arrayBuffer());
        const ang = Number($('#spRotateAngle').value || 90);
        pdf.getPages().forEach(p => p.setRotation(degrees((p.getRotation().angle + ang) % 360)));
        const fname = `Rotated_${ang}_${f.name}`;
        downloadBlob(new Blob([await pdf.save()], { type: 'application/pdf' }), fname);
        incrementDailyUsage();
        setToolProgress(100, 'সম্পন্ন!');
        showToolResult(`✅ সব পৃষ্ঠা ${ang}° ঘুরিয়ে <code>${esc(fname)}</code> ডাউনলোড হয়েছে।`);
      } catch (err) { showToolError(err.message); }
    });
  }

  if (tool === 'img2pdf') {
    $('#spImg2PdfRunBtn').addEventListener('click', async () => {
      try {
        const files = [...($('#spImg2PdfFiles').files || [])];
        if (!files.length) throw new Error('কমপক্ষে ১টি ছবি নির্বাচন করুন।');
        checkToolGuard(files);
        setToolProgress(20, 'ছবিগুলো PDF-এ রূপান্তর হচ্ছে...');
        const { PDFDocument } = await ensurePdfLib();
        const pdf = await PDFDocument.create();
        const sizeMode = $('#spImg2PdfSize').value;
        const margin = Number($('#spImg2PdfMargin').value || 0);

        for (let i = 0; i < files.length; i++) {
          setToolProgress(20 + ((i + 1) / files.length) * 70, `ছবি যোগ হচ্ছে (${i + 1}/${files.length})...`);
          let bytes = await files[i].arrayBuffer();
          let img;
          if (files[i].type === 'image/png') img = await pdf.embedPng(bytes);
          else if (files[i].type === 'image/jpeg') img = await pdf.embedJpg(bytes);
          else {
            const bmp = await createImageBitmap(files[i]);
            const c = document.createElement('canvas');
            c.width = bmp.width; c.height = bmp.height;
            c.getContext('2d').drawImage(bmp, 0, 0);
            const jpgBlob = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.92));
            img = await pdf.embedJpg(await jpgBlob.arrayBuffer());
          }
          if (sizeMode === 'fit') {
            const page = pdf.addPage([img.width + margin * 2, img.height + margin * 2]);
            page.drawImage(img, { x: margin, y: margin, width: img.width, height: img.height });
          } else {
            const a4W = 595.28, a4H = 841.89;
            const page = pdf.addPage([a4W, a4H]);
            const maxW = a4W - margin * 2, maxH = a4H - margin * 2;
            const ratio = Math.min(maxW / img.width, maxH / img.height);
            const w = img.width * ratio, h = img.height * ratio;
            page.drawImage(img, { x: (a4W - w) / 2, y: (a4H - h) / 2, width: w, height: h });
          }
        }
        const fname = `Images_to_PDF_${Date.now()}.pdf`;
        downloadBlob(new Blob([await pdf.save()], { type: 'application/pdf' }), fname);
        incrementDailyUsage();
        setToolProgress(100, 'সম্পন্ন!');
        showToolResult(`✅ ${files.length}টি ছবি দিয়ে <code>${esc(fname)}</code> তৈরি ও ডাউনলোড হয়েছে।`);
      } catch (err) { showToolError(err.message); }
    });
  }

  if (tool === 'pdf2jpg') {
    $('#spPdf2JpgRunBtn').addEventListener('click', async () => {
      try {
        const f = $('#spPdf2JpgFile').files?.[0];
        if (!f) throw new Error('একটি PDF ফাইল নির্বাচন করুন।');
        checkToolGuard([f]);
        setToolProgress(15, 'PDF রেন্ডার ইঞ্জিন লোড হচ্ছে...');
        const pdfjsLib = await ensurePdfJs();
        const docPdf = await pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise;
        const scale = Number($('#spPdf2JpgScale').value || 2);
        const grid = $('#spPdf2JpgThumbs');
        grid.innerHTML = '';
        const limit = Math.min(docPdf.numPages, 20);
        for (let i = 1; i <= limit; i++) {
          setToolProgress(15 + (i / limit) * 80, `পৃষ্ঠা ${i}/${limit} রেন্ডার হচ্ছে...`);
          const page = await docPdf.getPage(i);
          const vp = page.getViewport({ scale });
          const c = document.createElement('canvas');
          c.width = vp.width; c.height = vp.height;
          await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
          const url = c.toDataURL('image/jpeg', 0.92);
          const card = document.createElement('div');
          card.className = 'sp-thumb-card';
          card.innerHTML = `<img src="${url}" alt="Page ${i}"><div style="margin-top:6px"><a class="btn primary btn-sm" href="${url}" download="Page_${i}.jpg">⬇️ Page ${i}.jpg</a></div>`;
          grid.appendChild(card);
        }
        incrementDailyUsage();
        setToolProgress(100, 'সম্পন্ন!');
        showToolResult(`✅ ${limit}টি পৃষ্ঠা JPG-এ রূপান্তর হয়েছে। নিচ থেকে ডাউনলোড করুন।`);
      } catch (err) { showToolError(err.message); }
    });
  }

  if (tool === 'compress') {
    $('#spCompQuality').addEventListener('input', (e) => {
      $('#spCompQualLbl').textContent = e.target.value + '%';
    });
    $('#spCompRunBtn').addEventListener('click', async () => {
      try {
        const type = $('#spCompType').value;
        const f = $('#spCompFile').files?.[0];
        if (!f) throw new Error('একটি ফাইল নির্বাচন করুন।');
        checkToolGuard([f]);
        const qual = Number($('#spCompQuality').value || 70) / 100;
        const maxW = Number($('#spCompMaxW').value || 1600);

        if (type === 'img') {
          if (!f.type.startsWith('image/')) throw new Error('ছবি (JPG/PNG) নির্বাচন করুন।');
          setToolProgress(40, 'ছবি কমপ্রেস হচ্ছে...');
          const bmp = await createImageBitmap(f);
          const ratio = bmp.width > maxW ? maxW / bmp.width : 1;
          const c = document.createElement('canvas');
          c.width = Math.round(bmp.width * ratio);
          c.height = Math.round(bmp.height * ratio);
          c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
          const outBlob = await new Promise(res => c.toBlob(res, 'image/jpeg', qual));
          const fname = `Compressed_${f.name.replace(/\.[^.]+$/, '')}.jpg`;
          downloadBlob(outBlob, fname);
          incrementDailyUsage();
          setToolProgress(100, 'সম্পন্ন!');
          showToolResult(`✅ মূল সাইজ: <b>${(f.size / 1024).toFixed(1)} KB</b> → নতুন সাইজ: <b>${(outBlob.size / 1024).toFixed(1)} KB</b>`);
        } else {
          if (!f.name.toLowerCase().endsWith('.pdf')) throw new Error('একটি PDF ফাইল নির্বাচন করুন।');
          setToolProgress(15, 'PDF অপ্টিমাইজ শুরু হচ্ছে...');
          const pdfjsLib = await ensurePdfJs();
          const { PDFDocument } = await ensurePdfLib();
          const src = await pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise;
          const outPdf = await PDFDocument.create();
          for (let i = 1; i <= src.numPages; i++) {
            setToolProgress(15 + (i / src.numPages) * 80, `পৃষ্ঠা ${i}/${src.numPages} কমপ্রেস হচ্ছে...`);
            const p = await src.getPage(i);
            const vp = p.getViewport({ scale: 1.35 });
            const c = document.createElement('canvas');
            c.width = vp.width; c.height = vp.height;
            await p.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
            const jpgBlob = await new Promise(res => c.toBlob(res, 'image/jpeg', qual));
            const img = await outPdf.embedJpg(await jpgBlob.arrayBuffer());
            const page = outPdf.addPage([vp.width * 0.75, vp.height * 0.75]);
            page.drawImage(img, { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() });
          }
          const outBlob = new Blob([await outPdf.save()], { type: 'application/pdf' });
          downloadBlob(outBlob, `Compressed_${f.name}`);
          incrementDailyUsage();
          setToolProgress(100, 'সম্পন্ন!');
          showToolResult(`✅ মূল: <b>${(f.size / 1024).toFixed(1)} KB</b> → নতুন: <b>${(outBlob.size / 1024).toFixed(1)} KB</b>`);
        }
      } catch (err) { showToolError(err.message); }
    });
  }

  if (tool === 'ocr') {
    $('#spOcrRunBtn').addEventListener('click', async () => {
      try {
        const f = $('#spOcrFile').files?.[0];
        if (!f) throw new Error('একটি ছবি নির্বাচন করুন।');
        checkToolGuard([f]);
        const lang = $('#spOcrLang').value;
        setToolProgress(10, 'OCR ইঞ্জিন ও ভাষার মডেল লোড হচ্ছে...');
        const Tesseract = await ensureTesseract();
        const logger = (m) => {
          if (m.status === 'recognizing text') {
            setToolProgress(20 + Math.round((m.progress || 0) * 75), `লেখা পড়া হচ্ছে... ${Math.round((m.progress || 0) * 100)}%`);
          }
        };
        let res;
        try {
          res = await Tesseract.recognize(f, lang, { logger });
        } catch {
          const worker = await Tesseract.createWorker(lang, 1, {
            workerPath: 'https://unpkg.com/tesseract.js@5.1.1/dist/worker.min.js',
            corePath: 'https://unpkg.com/tesseract.js-core@5.1.0/tesseract-core.wasm.js',
            logger
          });
          res = await worker.recognize(f);
          await worker.terminate();
        }
        $('#spOcrOutWrap').style.display = 'block';
        $('#spOcrText').value = res.data?.text || '';
        incrementDailyUsage();
        setToolProgress(100, 'সম্পন্ন!');
        showToolResult('✅ লেখা শনাক্ত করা সম্পন্ন হয়েছে। প্রয়োজন হলে নিচের বক্সে সংশোধন করে Copy বা Download করুন।');
      } catch (err) { showToolError(err.message); }
    });
    $('#spOcrCopyBtn').addEventListener('click', () => {
      const ta = $('#spOcrText');
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(ta.value || '').catch(() => { ta.select(); document.execCommand('copy'); });
      } else {
        ta.select(); document.execCommand('copy');
      }
      alert('Text copied!');
    });
    $('#spOcrTxtBtn').addEventListener('click', () => {
      downloadBlob(new Blob([$('#spOcrText').value || ''], { type: 'text/plain;charset=utf-8' }), `OCR_${Date.now()}.txt`);
    });
    $('#spOcrDocBtn').addEventListener('click', () => {
      const html = `<html><meta charset="utf-8"><body><pre style="font-family:Arial,'Hind Siliguri',sans-serif;white-space:pre-wrap">${esc($('#spOcrText').value || '')}</pre></body></html>`;
      downloadBlob(new Blob([html], { type: 'application/msword' }), `OCR_Document_${Date.now()}.doc`);
    });
  }

  if (tool === 'watermark') {
    $('#spWmRunBtn').addEventListener('click', async () => {
      try {
        const f = $('#spWmFile').files?.[0];
        const text = $('#spWmText').value.trim() || 'DREAM IT';
        if (!f) throw new Error('একটি PDF ফাইল নির্বাচন করুন।');
        checkToolGuard([f]);
        setToolProgress(35, 'জলছাপ যুক্ত হচ্ছে...');
        const { PDFDocument, rgb, degrees, StandardFonts } = await ensurePdfLib();
        const pdf = await PDFDocument.load(await f.arrayBuffer());
        const font = await pdf.embedFont(StandardFonts.HelveticaBold);
        pdf.getPages().forEach(p => {
          const { width, height } = p.getSize();
          p.drawText(text, {
            x: width * 0.22,
            y: height * 0.45,
            size: Math.min(48, Math.max(24, width / 12)),
            font,
            color: rgb(0.55, 0.55, 0.62),
            opacity: 0.28,
            rotate: degrees(35)
          });
        });
        downloadBlob(new Blob([await pdf.save()], { type: 'application/pdf' }), `Watermarked_${f.name}`);
        incrementDailyUsage();
        setToolProgress(100, 'সম্পন্ন!');
        showToolResult(`✅ "${esc(text)}" জলছাপসহ PDF ডাউনলোড হয়েছে।`);
      } catch (err) { showToolError(err.message); }
    });

    $('#spPdfTextRunBtn').addEventListener('click', async () => {
      try {
        const f = $('#spWmFile').files?.[0];
        if (!f) throw new Error('একটি PDF ফাইল নির্বাচন করুন।');
        checkToolGuard([f]);
        setToolProgress(20, 'PDF থেকে লেখা বের করা হচ্ছে...');
        const pdfjsLib = await ensurePdfJs();
        const docPdf = await pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise;
        let fullText = '';
        for (let i = 1; i <= docPdf.numPages; i++) {
          setToolProgress(20 + (i / docPdf.numPages) * 75, `পৃষ্ঠা ${i}/${docPdf.numPages}...`);
          const page = await docPdf.getPage(i);
          const content = await page.getTextContent();
          fullText += `\n--- Page ${i} ---\n` + content.items.map(it => it.str).join(' ') + '\n';
        }
        const html = `<html><meta charset="utf-8"><body><pre style="font-family:Arial,'Hind Siliguri',sans-serif;white-space:pre-wrap">${esc(fullText.trim())}</pre></body></html>`;
        downloadBlob(new Blob([html], { type: 'application/msword' }), `${f.name.replace(/\.pdf$/i, '')}_Draft.doc`);
        incrementDailyUsage();
        setToolProgress(100, 'সম্পন্ন!');
        showToolResult('✅ টেক্সট বের করে Word Draft (.doc) ডাউনলোড করা হয়েছে। (স্ক্যান করা PDF হলে Image to Text OCR ব্যবহার করুন)');
      } catch (err) { showToolError(err.message); }
    });
  }
}

/* ==================== 7. 7-SERVICE SMART HUB MODAL ==================== */
function openServiceInteractiveModal(serviceTitle) {
  const bp = getBlueprintForService(serviceTitle);
  const modal = $('#bcDetailModal');
  if (!modal) return;

  $('#bcModalTitle').textContent = `${bp.icon} ${serviceTitle}`;
  const fieldsHtml = (bp.fields || []).map(f => {
    if (f.type === 'select') {
      return `<div class="field"><label>${esc(f.label)}</label><select id="${f.id}">${f.opts.map(o => `<option>${esc(o)}</option>`).join('')}</select></div>`;
    }
    return `<div class="field"><label>${esc(f.label)}</label><input id="${f.id}" type="${f.type || 'text'}" placeholder="${esc(f.placeholder || '')}"></div>`;
  }).join('');

  $('#bcModalBody').innerHTML = `
    <p style="margin-top:0;font-size:13px;color:var(--muted)">${esc(bp.tagline)}</p>
    ${bp.disclaimer ? `<div class="msg-box msg-error" style="display:block;margin-bottom:12px">${esc(bp.disclaimer)}</div>` : ''}
    ${bp.key === 'PDF & Document Tools' ? `
      <div style="background:var(--accent-soft);border:1px solid var(--accent);border-radius:12px;padding:12px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
        <div><b>⚡ নিজেই অনলাইনে কাজ করুন (ফ্রি)</b><small style="display:block;color:var(--muted)">Merge, Split, Rotate, Compress, JPG↔PDF, OCR</small></div>
        <button type="button" class="btn primary btn-sm" onclick="closeBcModal();openPage('pdf-tools')">📑 Open PDF Studio →</button>
      </div>` : ''}
    ${bp.key === 'Photo Editing' ? `
      <div style="background:var(--accent-soft);border:1px solid var(--accent);border-radius:12px;padding:12px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
        <div><b>🎨 অনলাইন স্টুডিও</b><small style="display:block;color:var(--muted)">রিসাইজ বা ডিজাইনের কাজ নিজে করতে পারেন অথবা নিচ থেকে অর্ডার দিন</small></div>
        <button type="button" class="btn primary btn-sm" onclick="closeBcModal();openPage('design-studio')">🎨 Open Design Studio →</button>
      </div>` : ''}

    <div><b style="font-size:12px;color:var(--muted)">সাব-সার্ভিস নির্বাচন করুন:</b>
      <div class="sp-subchip-wrap" id="spSubChips">
        ${bp.subs.map((s, idx) => `<button type="button" class="sp-subchip ${idx === 0 ? 'active' : ''}" data-sub="${esc(s)}">${esc(s)}</button>`).join('')}
      </div>
    </div>

    <div class="form-grid" id="spExtraSpecGrid">${fieldsHtml}
      <div class="field full"><label>অতিরিক্ত বিবরণ (Optional)</label><textarea id="spExtraNote" placeholder="কাজ সম্পর্কে বিশেষ কোনো নির্দেশনা থাকলে লিখুন..."></textarea></div>
    </div>

    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px">
      <button type="button" class="btn primary" id="spProceedOrderBtn">📝 অর্ডার ফর্মে যান →</button>
      <button type="button" class="btn outline" onclick="closeBcModal()">বন্ধ করুন</button>
    </div>
  `;

  $$('#spSubChips .sp-subchip').forEach(ch => {
    ch.addEventListener('click', () => {
      $$('#spSubChips .sp-subchip').forEach(x => x.classList.remove('active'));
      ch.classList.add('active');
    });
  });

  $('#spProceedOrderBtn').addEventListener('click', () => {
    const sub = $('#spSubChips .sp-subchip.active')?.dataset.sub || serviceTitle;
    const specs = (bp.fields || []).map(f => {
      const val = $('#' + f.id)?.value?.trim();
      return val ? `- ${f.label}: ${val}` : '';
    }).filter(Boolean).join('\n');
    const note = $('#spExtraNote')?.value?.trim();
    const summary = `[Sub-Service: ${sub}]\n${specs}${note ? '\n- Note: ' + note : ''}`.trim();

    window.closeBcModal?.();
    if (_origOrderService) _origOrderService(serviceTitle);
    const det = $('#orderForm textarea[name="details"]');
    if (det) det.value = summary;
  });

  modal.classList.add('open');
}
window.spOpenServiceModal = openServiceInteractiveModal;

/* ==================== 8. PROMO CODE ON ORDER FORM ==================== */
let activeAppliedPromo = null;
function injectPromoBoxToOrderForm() {
  const form = $('#orderForm');
  if (!form || $('#spPromoRow')) return;
  const submitBtn = $('#orderSubmitBtn');
  if (!submitBtn) return;

  const box = document.createElement('div');
  box.id = 'spPromoRow';
  box.className = 'pay-inline-box';
  box.style.margin = '12px 0';
  box.innerHTML = `
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      <input type="text" id="spPromoInput" placeholder="🏷️ Promo / Coupon Code (থাকলে দিন)" style="flex:1;min-width:180px;border:1px solid var(--line);border-radius:9px;padding:8px 11px;background:var(--surface2);color:var(--ink);font-size:12.5px">
      <button type="button" class="btn outline btn-sm" id="spPromoApplyBtn">Apply Code</button>
    </div>
    <div id="spPromoStatus" style="font-size:12px;margin-top:6px"></div>
  `;
  submitBtn.parentNode.insertBefore(box, submitBtn);

  $('#spPromoApplyBtn').addEventListener('click', async () => {
    const code = ($('#spPromoInput').value || '').trim().toUpperCase();
    const st = $('#spPromoStatus');
    if (!code) { st.textContent = ''; activeAppliedPromo = null; return; }
    st.style.color = 'var(--muted)';
    st.textContent = 'যাচাই হচ্ছে...';
    try {
      const snap = await getDoc(doc(db, 'promos', code));
      if (!snap.exists() || snap.data().active === false) {
        activeAppliedPromo = null;
        st.style.color = 'var(--danger)';
        st.textContent = '❌ কুপন কোডটি সঠিক নয় বা মেয়াদোত্তীর্ণ।';
        return;
      }
      const p = snap.data();
      activeAppliedPromo = p;
      const lbl = p.type === 'percent' ? `${p.value}% ছাড়` : `৳${p.value} ছাড়`;
      st.style.color = 'var(--green)';
      st.innerHTML = `✅ কুপন <b>${esc(code)}</b> যুক্ত হয়েছে (${esc(lbl)})! অর্ডার সাবমিট করলে ডিসকাউন্ট নোট যুক্ত হবে।`;
      const det = $('#orderForm textarea[name="details"]');
      if (det && !det.value.includes(`[Promo: ${code}]`)) {
        det.value = (det.value ? det.value + '\n' : '') + `[Promo: ${code} - ${lbl}]`;
      }
    } catch (err) {
      st.style.color = 'var(--danger)';
      st.textContent = 'যাচাই করা যায়নি: ' + err.message;
    }
  });
}

/* ==================== 9. CUSTOMER WALLET, REVIEWS & INVOICE (#page-track) ==================== */
function injectCustomerDashboardAddons() {
  const trackContainer = $('#page-track .container');
  if (!trackContainer || $('#spCustomerAddonGrid')) return;

  const wrap = document.createElement('div');
  wrap.id = 'spCustomerAddonGrid';
  wrap.className = 'sp-addon-grid';
  wrap.innerHTML = `
    <div class="auth-card">
      <div class="sp-wallet-card">
        <div>
          <small style="opacity:.85;display:block">💳 MY WALLET BALANCE</small>
          <b id="spWalletBal" style="font-size:26px">৳ 0</b>
        </div>
        <button type="button" class="btn outline btn-sm" style="background:#ffffff20;color:#fff;border-color:#ffffff40" onclick="window.spLoadWalletAndReviews()">↻ Refresh</button>
      </div>
      <h4 style="margin:0 0 8px">লেনদেনের ইতিহাস (Wallet History)</h4>
      <div id="spWalletTxList" style="max-height:240px;overflow-y:auto"><p style="font-size:12.5px;color:var(--muted)">লোড হচ্ছে...</p></div>
    </div>

    <div class="auth-card">
      <h3 style="margin-top:0">⭐ রেটিং ও মতামত (Customer Reviews)</h3>
      <form id="spReviewForm" class="form-grid">
        <div class="field"><label>সার্ভিস নির্বাচন করুন</label>
          <select id="spRevService">
            <option>Typing & Document</option><option>PDF & Document Tools</option><option>Photo Editing</option>
            <option>Graphics Design</option><option>Microsoft Office</option><option>Online Application</option><option>Government Service Assistance</option>
          </select>
        </div>
        <div class="field"><label>রেটিং দিন</label>
          <div class="sp-star-row" id="spStarRow">
            ${[1, 2, 3, 4, 5].map(n => `<button type="button" class="sp-star-btn ${n === 5 ? 'active' : ''}" data-star="${n}">${n}★</button>`).join('')}
          </div>
        </div>
        <div class="field full"><label>আপনার অভিজ্ঞতা লিখুন *</label><textarea id="spRevComment" required placeholder="সার্ভিসটি কেমন লাগল লিখুন..."></textarea></div>
        <div class="field full"><button type="submit" class="btn primary btn-sm" id="spRevSubmitBtn">⭐ মতামত জমা দিন →</button></div>
      </form>
      <div id="spPublicReviewsList" style="margin-top:14px;max-height:200px;overflow-y:auto"></div>
    </div>
  `;
  trackContainer.appendChild(wrap);

  let selectedRating = 5;
  $$('#spStarRow .sp-star-btn').forEach(b => {
    b.addEventListener('click', () => {
      selectedRating = Number(b.dataset.star);
      $$('#spStarRow .sp-star-btn').forEach(x => x.classList.toggle('active', Number(x.dataset.star) <= selectedRating));
    });
  });

  $('#spReviewForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const u = auth.currentUser;
    if (!u) return;
    const btn = $('#spRevSubmitBtn');
    btn.disabled = true;
    try {
      await addDoc(collection(db, 'reviews'), {
        uid: u.uid,
        name: u.displayName || u.email || 'Customer',
        service: $('#spRevService').value,
        rating: selectedRating,
        comment: $('#spRevComment').value.trim(),
        approved: true,
        createdAtMs: Date.now(),
        createdAtText: new Date().toLocaleDateString(),
        createdAt: serverTimestamp()
      });
      e.target.reset();
      await loadWalletAndReviews();
      alert('✅ আপনার মতামত সফলভাবে সংরক্ষিত হয়েছে!');
    } catch (err) {
      alert('Review error: ' + err.message);
    } finally { btn.disabled = false; }
  });
}

async function loadWalletAndReviews() {
  const u = auth.currentUser;
  if (!u) return;
  try {
    const wSnap = await getDoc(doc(db, 'wallets', u.uid));
    const bal = wSnap.exists() ? Number(wSnap.data().balance || 0) : 0;
    if ($('#spWalletBal')) $('#spWalletBal').textContent = `৳ ${bal}`;

    const txSnap = await getDocs(query(collection(db, 'walletTransactions'), where('uid', '==', u.uid)));
    const txs = txSnap.docs.map(d => d.data()).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    if ($('#spWalletTxList')) {
      $('#spWalletTxList').innerHTML = txs.length
        ? txs.map(x => `<div class="order-row" style="padding:10px;margin-top:6px"><div class="order-row-top"><b>${x.type === 'credit' ? '➕ জমা' : '➖ খরচ'}: ৳${esc(x.amount)}</b><small>${esc(x.createdAtText || '')}</small></div><div style="color:var(--muted)">${esc(x.note || '')}</div></div>`).join('')
        : '<p style="font-size:12px;color:var(--muted)">কোনো ওয়ালেট লেনদেন নেই।</p>';
    }
  } catch {}

  try {
    const rSnap = await getDocs(collection(db, 'reviews'));
    const revs = rSnap.docs.map(d => ({ id: d.id, ...d.data() })).filter(r => r.approved !== false).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    if ($('#spPublicReviewsList')) {
      $('#spPublicReviewsList').innerHTML = revs.slice(0, 10).map(r => `
        <div class="order-row" style="padding:10px;margin-top:6px">
          <div class="order-row-top"><b>${esc(r.name)}</b><span>${'★'.repeat(r.rating || 5)}</span></div>
          <small style="color:var(--accent)">${esc(r.service)}</small>
          <p style="margin:4px 0 0;font-size:12px">${esc(r.comment)}</p>
        </div>`).join('') || '<p style="font-size:12px;color:var(--muted)">এখনো কোনো রিভিউ নেই।</p>';
    }
  } catch {}
}
window.spLoadWalletAndReviews = loadWalletAndReviews;

/* ==================== 10. ADMIN PORTAL ADD-ONS TAB (#page-admin) ==================== */
function injectAdminPortalAddonTab() {
  const tabs = $('#adminSectionTabs');
  const dash = $('#adminDashboard');
  if (!tabs || !dash || $('#adminTab-portalplus')) return;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'tab-btn admin-only-tab';
  btn.dataset.atab = 'portalplus';
  btn.textContent = '🚀 Portal Add-ons';
  btn.onclick = () => window.switchAdminTab?.('portalplus', btn);
  tabs.appendChild(btn);

  const pane = document.createElement('div');
  pane.id = 'adminTab-portalplus';
  pane.style.display = 'none';
  pane.innerHTML = `
    <div class="sp-addon-grid" style="margin-top:0">
      <div class="admin-box" style="margin-top:0">
        <h3 style="margin-top:0">💳 Customer Wallet Management</h3>
        <form id="spAdmWalletForm" class="form-grid">
          <div class="field full"><label>Customer Email অথবা UID *</label><input id="spAdmWTarget" required placeholder="customer@example.com বা UID"></div>
          <div class="field"><label>ধরন</label><select id="spAdmWType"><option value="credit">➕ Add Balance (Credit)</option><option value="debit">➖ Deduct Balance (Debit)</option></select></div>
          <div class="field"><label>পরিমাণ (BDT) *</label><input id="spAdmWAmount" type="number" min="1" required></div>
          <div class="field full"><label>কারণ / নোট</label><input id="spAdmWNote" placeholder="যেমন: Advance Deposit / Refund"></div>
          <div class="field full"><button type="submit" class="btn primary btn-sm" id="spAdmWBtn">💾 Update Wallet Balance</button></div>
        </form>
      </div>

      <div class="admin-box" style="margin-top:0">
        <h3 style="margin-top:0">🏷️ Promo / Coupon Code Manager</h3>
        <form id="spAdmPromoForm" class="form-grid">
          <div class="field"><label>Coupon Code *</label><input id="spAdmPCode" required placeholder="DREAM10" style="text-transform:uppercase"></div>
          <div class="field"><label>ছাড়ের ধরন</label><select id="spAdmPType"><option value="percent">শতাংশ (%)</option><option value="fixed">নির্দিষ্ট টাকা (৳)</option></select></div>
          <div class="field"><label>ছাড়ের পরিমাণ *</label><input id="spAdmPVal" type="number" min="1" required></div>
          <div class="field" style="justify-content:end"><button type="submit" class="btn primary btn-sm">➕ Create Promo</button></div>
        </form>
        <div id="spAdmPromoList" style="margin-top:12px"></div>
      </div>
    </div>

    <div class="admin-box">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
        <h3 style="margin:0">📊 Service Reports & Reviews Moderation</h3>
        <button type="button" class="btn outline btn-sm" onclick="window.spLoadAdminAddons()">↻ Refresh Reports</button>
      </div>
      <div id="spAdmReportBox" style="margin-top:12px"></div>
      <div id="spAdmReviewsList" style="margin-top:14px"></div>
    </div>
  `;
  dash.appendChild(pane);

  const origSwitch = window.switchAdminTab;
  if (origSwitch) {
    window.switchAdminTab = function (tab, b) {
      origSwitch(tab, b);
      const p = $('#adminTab-portalplus');
      if (p) p.style.display = tab === 'portalplus' ? 'block' : 'none';
      if (tab === 'portalplus') loadAdminAddons();
    };
  }

  $('#spAdmWalletForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const target = $('#spAdmWTarget').value.trim();
    const type = $('#spAdmWType').value;
    const amount = Number($('#spAdmWAmount').value || 0);
    const note = $('#spAdmWNote').value.trim() || 'Admin Adjustment';
    const b = $('#spAdmWBtn'); b.disabled = true;
    try {
      let uid = target;
      if (target.includes('@')) {
        const uq = await getDocs(query(collection(db, 'users'), where('email', '==', target)));
        if (uq.empty) throw new Error('এই ইমেইলে কোনো কাস্টমার পাওয়া যায়নি।');
        uid = uq.docs[0].id;
      }
      const wRef = doc(db, 'wallets', uid);
      const wSnap = await getDoc(wRef);
      const cur = wSnap.exists() ? Number(wSnap.data().balance || 0) : 0;
      const next = type === 'credit' ? cur + amount : Math.max(0, cur - amount);
      await setDoc(wRef, { uid, balance: next, updatedAtMs: Date.now() }, { merge: true });
      await addDoc(collection(db, 'walletTransactions'), {
        uid, type, amount, note, by: auth.currentUser?.email || 'Admin',
        createdAtMs: Date.now(), createdAtText: new Date().toLocaleString()
      });
      e.target.reset();
      alert(`✅ Wallet Updated! নতুন ব্যালেন্স: ৳${next}`);
    } catch (err) { alert(err.message); } finally { b.disabled = false; }
  });

  $('#spAdmPromoForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = $('#spAdmPCode').value.trim().toUpperCase();
    await setDoc(doc(db, 'promos', code), {
      code, type: $('#spAdmPType').value, value: Number($('#spAdmPVal').value || 0),
      active: true, createdAtMs: Date.now()
    });
    e.target.reset();
    loadAdminAddons();
  });
}

async function loadAdminAddons() {
  try {
    const pSnap = await getDocs(collection(db, 'promos'));
    const promos = pSnap.docs.map(d => d.data());
    $('#spAdmPromoList').innerHTML = promos.map(p => `
      <div class="order-row" style="padding:9px 12px">
        <div class="order-row-top">
          <span><b>${esc(p.code)}</b> (${p.type === 'percent' ? p.value + '%' : '৳' + p.value})</span>
          <div style="display:flex;gap:6px">
            <button type="button" class="btn outline btn-sm" onclick="window._spTogglePromo('${esc(p.code)}',${!p.active})">${p.active ? 'Disable' : 'Enable'}</button>
            <button type="button" class="btn danger btn-sm" onclick="window._spDelPromo('${esc(p.code)}')">✕</button>
          </div>
        </div>
      </div>`).join('') || '<small style="color:var(--muted)">কোনো প্রোমো কোড নেই।</small>';

    const oSnap = await getDocs(collection(db, 'orders'));
    const orders = oSnap.docs.map(d => d.data());
    const bySrv = {};
    orders.forEach(o => { bySrv[o.service || 'Other'] = (bySrv[o.service || 'Other'] || 0) + 1; });
    const paidSum = orders.filter(o => (o.paymentStatus || '').toLowerCase().includes('paid')).reduce((s, o) => s + (Number(o.paymentAmount) || 0), 0);
    $('#spAdmReportBox').innerHTML = `
      <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:10px">
        <span class="job-tag">মোট অর্ডার: ${orders.length}</span>
        <span class="job-tag">ভেরিফাইড অর্ডার আয়: ৳${paidSum}</span>
      </div>
      <div style="font-size:12.5px;color:var(--muted)"><b>সার্ভিসভিত্তিক অর্ডার:</b> ${Object.entries(bySrv).map(([k, v]) => `${esc(k)} (${v})`).join(' · ') || 'No data'}</div>`;

    const rSnap = await getDocs(collection(db, 'reviews'));
    const revs = rSnap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    $('#spAdmReviewsList').innerHTML = revs.map(r => `
      <div class="order-row">
        <div class="order-row-top"><span><b>${esc(r.name)}</b> · ${esc(r.service)} (${'★'.repeat(r.rating || 5)})</span>
        <button type="button" class="btn danger btn-sm" onclick="window._spDelReview('${esc(r.id)}')">Delete</button></div>
        <div>${esc(r.comment)}</div>
      </div>`).join('') || '<small style="color:var(--muted)">কোনো রিভিউ নেই।</small>';
  } catch {}
}
window.spLoadAdminAddons = loadAdminAddons;
window._spTogglePromo = async (code, active) => { await updateDoc(doc(db, 'promos', code), { active }); loadAdminAddons(); };
window._spDelPromo = async (code) => { await deleteDoc(doc(db, 'promos', code)); loadAdminAddons(); };
window._spDelReview = async (id) => { await deleteDoc(doc(db, 'reviews', id)); loadAdminAddons(); };

/* ==================== 11. SAFE HOOKS INTO EXISTING FUNCTIONS ==================== */
let _origOpenPage = null;
let _origOrderService = null;

function installHooks() {
  injectAddonStyles();
  setupPdfToolsPage();
  injectPromoBoxToOrderForm();
  injectCustomerDashboardAddons();
  injectAdminPortalAddonTab();

  if (typeof window.openPage === 'function' && !window.openPage._spHooked) {
    _origOpenPage = window.openPage;
    const wrappedOpenPage = function (id, scroll = true) {
      if (id === 'pdf-tools') {
        $$('.page-view').forEach(p => p.classList.remove('active'));
        $('#page-pdf-tools')?.classList.add('active');
        $$('#pageBar .page-btn').forEach(b => b.classList.toggle('active', b.dataset.page === 'pdf-tools'));
        if ($('#pagePager')) {
          $('#pagePager').innerHTML = `
            <div><button type="button" class="btn outline btn-sm" onclick="openPage('services')">← Services</button></div>
            <div class="pager-info">📑 PDF & Document Tools Studio</div>
            <div><button type="button" class="btn primary btn-sm" onclick="openPage('order')">Order Form →</button></div>`;
        }
        try { history.replaceState(null, '', '#pdf-tools'); } catch {}
        if (scroll) window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const res = _origOpenPage(id, scroll);
      if (id === 'track') loadWalletAndReviews();
      return res;
    };
    wrappedOpenPage._spHooked = true;
    window.openPage = wrappedOpenPage;
  }

  if (typeof window.orderService === 'function' && !window.orderService._spHooked) {
    _origOrderService = window.orderService;
    const wrappedOrderService = function (serviceName) {
      const onServicesPage = $('#page-services')?.classList.contains('active');
      if (onServicesPage) {
        openServiceInteractiveModal(serviceName);
        return;
      }
      return _origOrderService(serviceName);
    };
    wrappedOrderService._spHooked = true;
    window.orderService = wrappedOrderService;
  }
}

installHooks();
onAuthStateChanged(auth, (u) => {
  if (u) {
    setTimeout(() => {
      installHooks();
      loadWalletAndReviews();
      if (location.hash === '#pdf-tools') window.openPage?.('pdf-tools', false);
    }, 350);
  }
});