import { getApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const app = getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const EC = () => window.DREAM_ECHALLAN;

const DIVISIONS = ['ঢাকা (Dhaka)','চট্টগ্রাম (Chattogram)','রাজশাহী (Rajshahi)','খুলনা (Khulna)','বরিশাল (Barishal)','সিলেট (Sylhet)','রংপুর (Rangpur)','ময়মনসিংহ (Mymensingh)'];
const DIST_MAP = {
  'ঢাকা (Dhaka)': ['ঢাকা (Dhaka)','গাজীপুর (Gazipur)','নারায়ণগঞ্জ (Narayanganj)','টাঙ্গাইল (Tangail)','নরসিংদী (Narsingdi)','মুন্সিগঞ্জ (Munshiganj)','মানিকগঞ্জ (Manikganj)','ফরিদপুর (Faridpur)','গোপালগঞ্জ (Gopalganj)','মাদারীপুর (Madaripur)','শরীয়তপুর (Shariatpur)','রাজবাড়ী (Rajbari)','কিশোরগঞ্জ (Kishoreganj)'],
  'চট্টগ্রাম (Chattogram)': ['চট্টগ্রাম (Chattogram)','কক্সবাজার (Coxs Bazar)','কুমিল্লা (Cumilla)','ব্রাহ্মণবাড়িয়া (Brahmanbaria)','চাঁদপুর (Chandpur)','লক্ষ্মীপুর (Lakshmipur)','নোয়াখালী (Noakhali)','ফেনী (Feni)','খাগড়াছড়ি (Khagrachhari)','রাঙ্গামাটি (Rangamati)','বান্দরবান (Bandarban)'],
  'রাজশাহী (Rajshahi)': ['রাজশাহী (Rajshahi)','বগুড়া (Bogura)','পাবনা (Pabna)','সিরাজগঞ্জ (Sirajganj)','নাটোর (Natore)','নওগাঁ (Naogaon)','চাঁপাইনবাবগঞ্জ (Chapainawabganj)','জয়পুরহাট (Joypurhat)'],
  'খুলনা (Khulna)': ['খুলনা (Khulna)','যশোর (Jashore)','সাতক্ষীরা (Satkhira)','বাগেরহাট (Bagerhat)','ঝিনাইদহ (Jhenaidah)','মাগুরা (Magura)','নড়াইল (Narail)','কুষ্টিয়া (Kushtia)','চুয়াডাঙ্গা (Chuadanga)','মেহেরপুর (Meherpur)'],
  'বরিশাল (Barishal)': ['বরিশাল (Barishal)','ভোলা (Bhola)','পটুয়াখালী (Patuakhali)','পিরোজপুর (Pirojpur)','ঝালকাঠি (Jhalokati)','বরগুনা (Barguna)'],
  'সিলেট (Sylhet)': ['সিলেট (Sylhet)','মৌলভীবাজার (Moulvibazar)','হবিগঞ্জ (Habiganj)','সুনামগঞ্জ (Sunamganj)'],
  'রংপুর (Rangpur)': ['রংপুর (Rangpur)','দিনাজপুর (Dinajpur)','গাইবান্ধা (Gaibandha)','কুড়িগ্রাম (Kurigram)','লালমনিরহাট (Lalmonirhat)','নীলফামারী (Nilphamari)','পঞ্চগড় (Panchagarh)','ঠাকুরগাঁও (Thakurgaon)'],
  'ময়মনসিংহ (Mymensingh)': ['ময়মনসিংহ (Mymensingh)','জামালপুর (Jamalpur)','নেত্রকোণা (Netrokona)','শেরপুর (Sherpur)']
};
const ADDR_SUBFIELDS = ['division','district','upazila','union','ward','postBn','postEn','villageBn','villageEn','holdingBn','holdingEn'];
const CORR_TOPICS = ['নিজ নাম (বাংলা)','নিজ নাম (ইংরেজি)','জন্ম তারিখ','লিঙ্গ','পিতার নাম (বাংলা)','পিতার নাম (ইংরেজি)','পিতার জাতীয়তা','পিতার জন্ম নিবন্ধন নং','পিতার NID নং','মাতার নাম (বাংলা)','মাতার নাম (ইংরেজি)','মাতার জাতীয়তা','মাতার জন্ম নিবন্ধন নং','মাতার NID নং','জন্মস্থান','স্থায়ী ঠিকানা','বর্তমান ঠিকানা'];

let feesCfg = { birthNewFee: 0, birthCorrectionFee: 0 };
let custApps = [], admApps = [], currentRole = 'customer';
let activeMainTab = 'new', newFormStep = 1, adminTypeFilter = 'all', adminStatusFilter = 'all';
let newUploadedDocs = [], newPhotoUrl = '', corrUploadedDocs = [];

function addrBlockHtml(prefix, title) {
  const divOpts = DIVISIONS.map(d => `<option value="${EC().esc(d)}">${EC().esc(d)}</option>`).join('');
  return `<div class="bc-section-box" id="${prefix}_box">
    <h4 class="bc-section-title">${title}</h4>
    <div class="form-grid">
      <div class="field"><label>বিভাগ (Division) *</label><select id="${prefix}_division"><option value="">নির্বাচন করুন</option>${divOpts}</select></div>
      <div class="field"><label>জেলা (District) *</label><select id="${prefix}_district"><option value="">প্রথমে বিভাগ নির্বাচন করুন</option></select></div>
      <div class="field"><label>সিটি কর্পোরেশন / উপজেলা *</label><input id="${prefix}_upazila" placeholder="উদাহরণ: সাভার / ঢাকা উত্তর সিটি"></div>
      <div class="field"><label>ইউনিয়ন / পৌরসভা / ওয়ার্ড *</label><input id="${prefix}_union" placeholder="উদাহরণ: সাভার পৌরসভা"></div>
      <div class="field"><label>ওয়ার্ড নং *</label><input id="${prefix}_ward" placeholder="০৫"></div>
      <div class="field"><label>ডাকঘর (বাংলায়) *</label><input id="${prefix}_postBn"></div>
      <div class="field"><label>Post Office (English) *</label><input id="${prefix}_postEn"></div>
      <div class="field"><label>গ্রাম / রাস্তা (বাংলায়) *</label><input id="${prefix}_villageBn"></div>
      <div class="field"><label>Village / Road (English) *</label><input id="${prefix}_villageEn"></div>
      <div class="field"><label>বাসা / হোল্ডিং (বাংলায়)</label><input id="${prefix}_holdingBn"></div>
      <div class="field"><label>House / Holding (English)</label><input id="${prefix}_holdingEn"></div>
    </div>
  </div>`;
}

function bindAddrCascading(prefix) {
  const divEl = $(`#${prefix}_division`), distEl = $(`#${prefix}_district`);
  if (!divEl || !distEl) return;
  divEl.addEventListener('change', () => {
    const arr = DIST_MAP[divEl.value] || [];
    distEl.innerHTML = arr.length ? `<option value="">জেলা নির্বাচন করুন</option>` + arr.map(x => `<option value="${EC().esc(x)}">${EC().esc(x)}</option>`).join('') : `<option value="">প্রথমে বিভাগ নির্বাচন করুন</option>`;
  });
}

function readAddr(prefix) {
  const o = {};
  ADDR_SUBFIELDS.forEach(k => { o[k] = ($(`#${prefix}_${k}`)?.value || '').trim(); });
  return o;
}

function writeAddr(prefix, data = {}) {
  const divEl = $(`#${prefix}_division`), distEl = $(`#${prefix}_district`);
  if (divEl) {
    divEl.value = data.division || '';
    const arr = DIST_MAP[divEl.value] || [];
    if (distEl) distEl.innerHTML = arr.length ? `<option value="">জেলা নির্বাচন করুন</option>` + arr.map(x => `<option value="${EC().esc(x)}">${EC().esc(x)}</option>`).join('') : `<option value="">প্রথমে বিভাগ নির্বাচন করুন</option>`;
  }
  ADDR_SUBFIELDS.forEach(k => { if ($(`#${prefix}_${k}`)) $(`#${prefix}_${k}`).value = data[k] || ''; });
}

function formatAddrText(a = {}) {
  return [a.holdingBn ? 'বাসা: ' + a.holdingBn : '', a.villageBn, a.postBn ? 'ডাকঘর: ' + a.postBn : '', a.ward ? 'ওয়ার্ড: ' + a.ward : '', a.union, a.upazila, a.district, a.division].filter(Boolean).join(', ') || '-';
}

function renderBirthPageShell() {
  const sec = $('#page-birth'); if (!sec) return;
  sec.innerHTML = `
    <div style="display:none"><span id="bcStatAll"></span><span id="bcStatDraft"></span><span id="bcStatPending"></span><span id="bcStatReview"></span><span id="bcStatApproved"></span><span id="bcStatRejected"></span><div id="bcCustomerAppsList"></div></div>
    <div class="gov-portal-banner">
      <div class="container">
        <div class="banner-top"><button type="button" class="back-home-btn" onclick="openPage('home')">← Home</button><div class="breadcrumb">BDRIS Birth Registration & Correction Portal</div></div>
        <div class="gov-emblem-row"><div class="gov-emblem">👶</div><div><h1 style="margin:0 0 6px;font-size:clamp(22px,3.2vw,34px)">জন্ম নিবন্ধন ও সংশোধন অনলাইন পোর্টাল</h1><p style="margin:0;color:#d1fae5;font-size:13.5px;max-width:780px">নতুন জন্ম নিবন্ধন আবেদন (জন্মস্থান, বর্তমান ও স্থায়ী ঠিকানা ও আনলিমিটেড ডকুমেন্টসহ), সংশোধনের আবেদন এবং আলাদা পেমেন্ট ও অটো এ-চালান (A-Challan) PDF রশিদ।</p></div></div>
      </div>
    </div>
    <div class="page-section"><div class="container">
      <div class="bc-stats-grid">
        <div class="bc-stat-card"><b id="bcv2_stAll">0</b><small>মোট আবেদন</small></div>
        <div class="bc-stat-card"><b id="bcv2_stNew">0</b><small>নতুন আবেদন</small></div>
        <div class="bc-stat-card"><b id="bcv2_stCorr">0</b><small>সংশোধন আবেদন</small></div>
        <div class="bc-stat-card"><b id="bcv2_stPend">0</b><small>অপেক্ষমাণ (Pending)</small></div>
        <div class="bc-stat-card"><b id="bcv2_stApp">0</b><small>অনুমোদিত (Approved)</small></div>
        <div class="bc-stat-card"><b id="bcv2_stPaid">0</b><small>পেমেন্ট ও এ-চালান</small></div>
      </div>

      <div class="filter-bar">
        <div class="tabs" id="bcv2Tabs">
          <button type="button" class="tab-btn active" data-bcv2="new">➕ নতুন আবেদন</button>
          <button type="button" class="tab-btn" data-bcv2="correction">✏️ সংশোধনের আবেদন</button>
          <button type="button" class="tab-btn" data-bcv2="payment">💳 পেমেন্ট ও এ-চালান</button>
          <button type="button" class="tab-btn" data-bcv2="list">📋 আমার আবেদনসমূহ</button>
        </div>
        <button type="button" class="btn outline btn-sm" id="bcv2RefreshBtn">↻ Refresh</button>
      </div>

      <!-- TAB 1: NEW BIRTH APPLICATION -->
      <div id="bcv2Pane-new" class="form-card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">
          <div><span class="job-tag" id="bcv2NewModeTag">NEW BIRTH REGISTRATION (BDRIS)</span><h2 style="margin:6px 0 2px">নতুন জন্ম নিবন্ধন আবেদন ফর্ম</h2><small style="color:var(--muted)" id="bcv2NewFeeInfo"></small></div>
          <button type="button" class="btn outline btn-sm" id="bcv2NewFreshBtn" style="display:none">+ নতুন ফর্ম শুরু</button>
        </div>
        <div class="bc-stepper" id="bcv2NewStepper">
          <button type="button" class="bc-step-btn active" data-s="1"><span class="step-num">১</span><div><b>ব্যক্তিগত তথ্য</b><small style="display:block;font-size:11px;color:var(--muted)">Applicant Info</small></div></button>
          <button type="button" class="bc-step-btn" data-s="2"><span class="step-num">২</span><div><b>৩টি ঠিকানা</b><small style="display:block;font-size:11px;color:var(--muted)">জন্মস্থান, বর্তমান ও স্থায়ী</small></div></button>
          <button type="button" class="bc-step-btn" data-s="3"><span class="step-num">৩</span><div><b>পিতা ও মাতার তথ্য</b><small style="display:block;font-size:11px;color:var(--muted)">Parents Info</small></div></button>
          <button type="button" class="bc-step-btn" data-s="4"><span class="step-num">৪</span><div><b>ডকুমেন্ট ও দাখিল</b><small style="display:block;font-size:11px;color:var(--muted)">Unlimited Docs</small></div></button>
        </div>
        <form id="bcv2NewForm" novalidate>
          <input type="hidden" id="bcv2NewDocId">
          <div class="bc-step-pane active" id="bcv2NewStep1"><div class="bc-section-box"><h4 class="bc-section-title">👤 নিবন্ধনাধীন ব্যক্তির তথ্য</h4><div class="form-grid">
            <div class="field"><label>নাম (বাংলায়) *</label><input id="bn_nameBn" required></div>
            <div class="field"><label>Name (English) *</label><input id="bn_nameEn" required></div>
            <div class="field"><label>কততম সন্তান *</label><select id="bn_childOrder" required><option value="">নির্বাচন করুন</option><option>১ম (1st)</option><option>২য় (2nd)</option><option>৩য় (3rd)</option><option>৪র্থ (4th)</option><option>৫ম (5th)</option><option>৬ষ্ঠ+ (6th+)</option></select></div>
            <div class="field"><label>লিঙ্গ *</label><select id="bn_gender" required><option value="">নির্বাচন করুন</option><option>পুরুষ (Male)</option><option>মহিলা (Female)</option><option>তৃতীয় লিঙ্গ (Other)</option></select></div>
            <div class="field"><label>জন্ম তারিখ *</label><input id="bn_dob" type="date" required></div>
            <div class="field"><label>মোবাইল নম্বর *</label><input id="bn_mobile" type="tel" required></div>
            <div class="field"><label>ইমেইল</label><input id="bn_email" type="email"></div>
            <div class="field"><label>আবেদনকারীর ছবি</label><input id="bn_photoFile" type="file" accept="image/*"><small id="bn_photoInfo"></small></div>
          </div></div></div>

          <div class="bc-step-pane" id="bcv2NewStep2">
            ${addrBlockHtml('bn_birth', '🏥 ১. জন্মস্থানের ঠিকানা (Place of Birth Address)')}
            <div style="margin:10px 0"><label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer;font-weight:800;font-size:12.5px;color:var(--accent)"><input type="checkbox" id="bn_copyBirthToPresent" style="width:auto"> জন্মস্থানের ঠিকানাই বর্তমান ঠিকানা (Copy to Present Address)</label></div>
            ${addrBlockHtml('bn_present', '🏠 ২. বর্তমান ঠিকানা (Present Address)')}
            <div style="margin:10px 0"><label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer;font-weight:800;font-size:12.5px;color:var(--accent)"><input type="checkbox" id="bn_copyPresentToPerm" style="width:auto"> বর্তমান ঠিকানাই স্থায়ী ঠিকানা (Copy to Permanent Address)</label></div>
            ${addrBlockHtml('bn_perm', '📍 ৩. স্থায়ী ঠিকানা (Permanent Address)')}
          </div>

          <div class="bc-step-pane" id="bcv2NewStep3">
            <div class="bc-section-box"><h4 class="bc-section-title">👨 পিতার তথ্য</h4><div class="form-grid">
              <div class="field"><label>পিতার নাম (বাংলায়) *</label><input id="bn_fNameBn" required></div>
              <div class="field"><label>Father Name (English) *</label><input id="bn_fNameEn" required></div>
              <div class="field"><label>পিতার জন্ম নিবন্ধন (১৭ ডিজিট)</label><input id="bn_fBrn" maxlength="17" inputmode="numeric"></div>
              <div class="field"><label>পিতার জন্ম তারিখ</label><input id="bn_fDob" type="date"></div>
              <div class="field"><label>পিতার NID</label><input id="bn_fNid" inputmode="numeric"></div>
              <div class="field"><label>জাতীয়তা *</label><select id="bn_fNat"><option>বাংলাদেশী (Bangladeshi)</option><option>অন্যান্য (Other)</option></select></div>
            </div></div>
            <div class="bc-section-box"><h4 class="bc-section-title">👩 মাতার তথ্য</h4><div class="form-grid">
              <div class="field"><label>মাতার নাম (বাংলায়) *</label><input id="bn_mNameBn" required></div>
              <div class="field"><label>Mother Name (English) *</label><input id="bn_mNameEn" required></div>
              <div class="field"><label>মাতার জন্ম নিবন্ধন (১৭ ডিজিট)</label><input id="bn_mBrn" maxlength="17" inputmode="numeric"></div>
              <div class="field"><label>মাতার জন্ম তারিখ</label><input id="bn_mDob" type="date"></div>
              <div class="field"><label>মাতার NID</label><input id="bn_mNid" inputmode="numeric"></div>
              <div class="field"><label>জাতীয়তা *</label><select id="bn_mNat"><option>বাংলাদেশী (Bangladeshi)</option><option>অন্যান্য (Other)</option></select></div>
            </div></div>
          </div>

          <div class="bc-step-pane" id="bcv2NewStep4">
            <div class="bc-section-box">
              <h4 class="bc-section-title">📎 ডকুমেন্ট সংযোগ (যতগুলো মন চায় আপলোড করুন)</h4>
              <div class="field full" style="margin-bottom:10px">
                <label>দ্রুত একাধিক ফাইল আপলোড (Ctrl/Shift দিয়ে একসাথে অনেকগুলো বাছাই করুন):</label>
                <input type="file" id="bn_multiFiles" multiple accept="image/*,.pdf">
              </div>
              <div id="bn_docSlots"></div>
              <button type="button" class="btn outline btn-sm" id="bn_addDocSlotBtn">+ আরও ডকুমেন্ট যোগ করুন (Add Document)</button>
              <div id="bn_savedDocsList" class="file-chip-list" style="margin-top:10px"></div>
            </div>
            <div class="bc-section-box"><h4 class="bc-section-title">👁️ সংক্ষিপ্ত প্রিভিউ ও দাখিল</h4><div id="bn_summaryPreview"></div>
              <label style="display:flex;gap:8px;align-items:flex-start;margin-top:12px;font-size:12.5px;font-weight:700"><input type="checkbox" id="bn_confirmChk" style="width:auto;margin-top:3px"><span>আমি ঘোষণা করছি প্রদত্ত সকল তথ্য ও ঠিকানা সঠিক।</span></label>
            </div>
          </div>

          <div class="bc-form-actions">
            <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn outline" id="bn_prevBtn" style="display:none">← পূর্ববর্তী</button><button type="button" class="btn warn-btn" id="bn_draftBtn">💾 Save Draft</button></div>
            <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn primary" id="bn_nextBtn">পরবর্তী ধাপ →</button><button type="submit" class="btn success-btn" id="bn_submitBtn" style="display:none">✅ Final Submit →</button></div>
          </div>
          <div class="msg-box msg-success" id="bn_msgOk"></div><div class="msg-box msg-error" id="bn_msgErr"></div>
        </form>
      </div>

      <!-- TAB 2: BIRTH CORRECTION APPLICATION (BDRIS FORMAT) -->
      <div id="bcv2Pane-correction" class="form-card" style="display:none">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">
          <div><span class="job-tag">BIRTH CORRECTION APPLICATION (BDRIS)</span><h2 style="margin:6px 0 2px">জন্ম নিবন্ধন তথ্য সংশোধনের আবেদন</h2><small style="color:var(--muted)" id="bcv2CorrFeeInfo"></small></div>
          <button type="button" class="btn outline btn-sm" id="bcv2CorrFreshBtn" style="display:none">+ নতুন সংশোধন ফর্ম</button>
        </div>
        <form id="bcv2CorrForm">
          <input type="hidden" id="bcv2CorrDocId">
          <div class="bc-section-box"><h4 class="bc-section-title">🆔 নিবন্ধিত ব্যক্তির বর্তমান তথ্য</h4><div class="form-grid">
            <div class="field"><label>জন্ম নিবন্ধন নম্বর (১৭ ডিজিট) *</label><input id="bc_c_brn" maxlength="17" inputmode="numeric" required placeholder="১৭ সংখ্যার জন্ম নিবন্ধন নম্বর"></div>
            <div class="field"><label>জন্ম তারিখ *</label><input id="bc_c_dob" type="date" required></div>
            <div class="field"><label>নিবন্ধিত নাম (বাংলায়) *</label><input id="bc_c_nameBn" required></div>
            <div class="field"><label>Registered Name (English) *</label><input id="bc_c_nameEn" required></div>
            <div class="field"><label>যোগাযোগের মোবাইল নম্বর *</label><input id="bc_c_mobile" type="tel" required></div>
            <div class="field"><label>ইমেইল</label><input id="bc_c_email" type="email"></div>
            <div class="field full"><label>নিবন্ধন কার্যালয় / বর্তমান ঠিকানা *</label><input id="bc_c_office" required placeholder="ইউনিয়ন পরিষদ / পৌরসভা / সিটি কর্পোরেশন, উপজেলা, জেলা"></div>
          </div></div>

          <div class="bc-section-box">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
              <h4 class="bc-section-title" style="margin:0;border:0;padding:0">✏️ যে তথ্যগুলো সংশোধন করতে চান (সংশোধনের তালিকা)</h4>
              <button type="button" class="btn primary btn-sm" id="bc_c_addRowBtn">+ আরও বিষয় যোগ করুন</button>
            </div>
            <div id="bc_c_rows"></div>
          </div>

          <div class="bc-section-box">
            <h4 class="bc-section-title">📎 প্রমাণক ডকুমেন্ট আপলোড (যতগুলো মন চায়)</h4>
            <div class="field full" style="margin-bottom:10px"><label>একাধিক ফাইল (SSC/HSC সনদ, NID, টিকা কার্ড, পাসপোর্ট ইত্যাদি):</label><input type="file" id="bc_c_multiFiles" multiple accept="image/*,.pdf"></div>
            <div id="bc_c_docSlots"></div>
            <button type="button" class="btn outline btn-sm" id="bc_c_addDocBtn">+ আরও ডকুমেন্ট স্লট যোগ করুন</button>
            <div id="bc_c_savedDocs" class="file-chip-list" style="margin-top:10px"></div>
            <div class="field full" style="margin-top:12px"><label>অতিরিক্ত নোট</label><textarea id="bc_c_note"></textarea></div>
            <label style="display:flex;gap:8px;align-items:flex-start;margin-top:12px;font-size:12.5px;font-weight:700"><input type="checkbox" id="bc_c_confirm" style="width:auto;margin-top:3px"><span>আমি সজ্ঞানে ঘোষণা করছি যে, সংশোধনের জন্য প্রদত্ত সকল তথ্য ও প্রমাণপত্র সত্য।</span></label>
          </div>

          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <button type="button" class="btn warn-btn" id="bc_c_draftBtn">💾 Save Draft</button>
            <button type="submit" class="btn success-btn" id="bc_c_submitBtn">✅ সংশোধন আবেদন দাখিল করুন →</button>
          </div>
          <div class="msg-box msg-success" id="bc_c_msgOk"></div><div class="msg-box msg-error" id="bc_c_msgErr"></div>
        </form>
      </div>

      <!-- TAB 3 & 4: LIST / PAYMENT / A-CHALLAN -->
      <div id="bcv2Pane-list" class="admin-box" style="display:none;margin-top:0">
        <div class="filter-bar" style="margin-bottom:12px">
          <h3 style="margin:0" id="bcv2ListTitle">আমার জন্ম নিবন্ধন ও সংশোধন আবেদনসমূহ</h3>
          <input type="text" id="bcv2CustSearch" class="search-input" placeholder="Search ID, Name, BRN...">
        </div>
        <div id="bcv2CustAppsList"></div>
      </div>
    </div></div>`;

  ['bn_birth','bn_present','bn_perm'].forEach(bindAddrCascading);

  $('#bn_copyBirthToPresent').onchange = e => { if (e.target.checked) writeAddr('bn_present', readAddr('bn_birth')); };
  $('#bn_copyPresentToPerm').onchange = e => { if (e.target.checked) writeAddr('bn_perm', readAddr('bn_present')); };

  $$('#bcv2Tabs .tab-btn').forEach(b => b.onclick = () => switchBirthMainTab(b.dataset.bcv2));
  $('#bcv2RefreshBtn').onclick = loadCustomerBirthApps;
  $('#bcv2CustSearch').oninput = renderCustomerBirthList;

  $('#bn_addDocSlotBtn').onclick = () => addDocSlot('#bn_docSlots');
  $('#bc_c_addDocBtn').onclick = () => addDocSlot('#bc_c_docSlots');
  addDocSlot('#bn_docSlots');
  addDocSlot('#bc_c_docSlots');

  $('#bc_c_addRowBtn').onclick = () => addCorrectionRow();
  addCorrectionRow();

  $('#bn_prevBtn').onclick = () => goNewStep(Math.max(1, newFormStep - 1));
  $('#bn_nextBtn').onclick = () => {
    $('#bn_msgErr').style.display = 'none';
    if (newFormStep === 1 && (!$('#bn_nameBn').value.trim() || !$('#bn_nameEn').value.trim() || !$('#bn_dob').value || !$('#bn_mobile').value.trim())) {
      $('#bn_msgErr').style.display = 'block'; $('#bn_msgErr').textContent = 'ব্যক্তিগত তথ্যের আবশ্যক (*) ঘরগুলো পূরণ করুন।'; return;
    }
    if (newFormStep === 2) {
      const b = readAddr('bn_birth'), p = readAddr('bn_present'), pm = readAddr('bn_perm');
      if (!b.division || !b.district || !p.division || !p.district || !pm.division || !pm.district) {
        $('#bn_msgErr').style.display = 'block'; $('#bn_msgErr').textContent = 'জন্মস্থান, বর্তমান ও স্থায়ী—৩টি ঠিকানার বিভাগ ও জেলা নির্বাচন করুন।'; return;
      }
    }
    if (newFormStep === 3 && (!$('#bn_fNameBn').value.trim() || !$('#bn_mNameBn').value.trim())) {
      $('#bn_msgErr').style.display = 'block'; $('#bn_msgErr').textContent = 'পিতা ও মাতার নাম লিখুন।'; return;
    }
    goNewStep(Math.min(4, newFormStep + 1));
  };
  $$('#bcv2NewStepper .bc-step-btn').forEach(b => b.onclick = () => goNewStep(Number(b.dataset.s)));

  $('#bn_draftBtn').onclick = () => saveNewBirthApp(false);
  $('#bcv2NewForm').onsubmit = e => { e.preventDefault(); saveNewBirthApp(true); };
  $('#bcv2NewFreshBtn').onclick = resetNewBirthForm;

  $('#bc_c_draftBtn').onclick = () => saveCorrBirthApp(false);
  $('#bcv2CorrForm').onsubmit = e => { e.preventDefault(); saveCorrBirthApp(true); };
  $('#bcv2CorrFreshBtn').onclick = resetCorrBirthForm;
}

function addDocSlot(containerSel) {
  const wrap = $(containerSel); if (!wrap) return;
  const row = document.createElement('div');
  row.className = 'order-row';
  row.style.cssText = 'margin-top:8px;padding:10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center';
  row.innerHTML = `<input type="text" class="doc-label" placeholder="ডকুমেন্টের নাম (যেমন: টিকা কার্ড / পিতার এনআইডি)" style="flex:1;min-width:170px;border:1px solid var(--line);border-radius:8px;padding:7px 10px;background:var(--surface2);color:var(--ink)">
    <input type="file" class="doc-file" accept="image/*,.pdf" style="max-width:220px">
    <button type="button" class="btn danger btn-sm" onclick="this.parentElement.remove()">✕</button>`;
  wrap.appendChild(row);
}

function addCorrectionRow(data = {}) {
  const wrap = $('#bc_c_rows'); if (!wrap) return;
  const idx = wrap.children.length + 1;
  const opts = CORR_TOPICS.map(t => `<option value="${EC().esc(t)}" ${data.field===t?'selected':''}>${EC().esc(t)}</option>`).join('');
  const div = document.createElement('div');
  div.className = 'bc-section-box';
  div.style.padding = '12px';
  div.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b>সংশোধন বিষয় #${idx}</b><button type="button" class="btn danger btn-sm" onclick="this.closest('.bc-section-box').remove()">মুছুন</button></div>
    <div class="form-grid">
      <div class="field"><label>সংশোধনের বিষয় *</label><select class="cr-field">${opts}</select></div>
      <div class="field"><label>সংশোধনের কারণ *</label><input class="cr-reason" value="${EC().esc(data.reason||'ভুল লিপিবদ্ধ হয়েছে')}" placeholder="বানান ভুল / সনদ অনুযায়ী"></div>
      <div class="field"><label>বর্তমান (ভুল) তথ্য *</label><input class="cr-old" value="${EC().esc(data.oldVal||'')}" placeholder="বর্তমানে যা আছে"></div>
      <div class="field"><label>চাহিত (সঠিক) তথ্য *</label><input class="cr-new" value="${EC().esc(data.newVal||'')}" placeholder="সংশোধন করে যা হবে"></div>
    </div>`;
  wrap.appendChild(div);
}

function goNewStep(step) {
  newFormStep = step;
  for (let i = 1; i <= 4; i++) {
    $(`#bcv2NewStep${i}`)?.classList.toggle('active', i === step);
    const btn = $(`#bcv2NewStepper [data-s="${i}"]`);
    if (btn) { btn.classList.toggle('active', i === step); btn.classList.toggle('done', i < step); }
  }
  $('#bn_prevBtn').style.display = step > 1 ? 'inline-flex' : 'none';
  $('#bn_nextBtn').style.display = step < 4 ? 'inline-flex' : 'none';
  $('#bn_submitBtn').style.display = step === 4 ? 'inline-flex' : 'none';
  if (step === 4) {
    $('#bn_summaryPreview').innerHTML = `<table class="bc-summary-table">
      <tr><th>নাম</th><td>${EC().esc($('#bn_nameBn').value)} / ${EC().esc($('#bn_nameEn').value)}</td></tr>
      <tr><th>জন্মস্থান</th><td>${EC().esc(formatAddrText(readAddr('bn_birth')))}</td></tr>
      <tr><th>বর্তমান ঠিকানা</th><td>${EC().esc(formatAddrText(readAddr('bn_present')))}</td></tr>
      <tr><th>স্থায়ী ঠিকানা</th><td>${EC().esc(formatAddrText(readAddr('bn_perm')))}</td></tr>
      <tr><th>পিতা ও মাতা</th><td>${EC().esc($('#bn_fNameBn').value)} · ${EC().esc($('#bn_mNameBn').value)}</td></tr>
    </table>`;
  }
}

async function gatherUploadedFiles(multiInputSel, slotsSel, existingList) {
  const list = [...existingList];
  const mFiles = [...($(multiInputSel)?.files || [])];
  for (const f of mFiles) list.push(await EC().uploadFile(f));
  if ($(multiInputSel)) $(multiInputSel).value = '';
  const slots = [...$$(slotsSel + ' .order-row')];
  for (const s of slots) {
    const f = s.querySelector('.doc-file')?.files?.[0];
    const lbl = s.querySelector('.doc-label')?.value.trim();
    if (f) {
      const up = await EC().uploadFile(f);
      list.push({ ...up, name: lbl ? `${lbl} (${up.name})` : up.name });
      s.querySelector('.doc-file').value = '';
    }
  }
  return list;
}

async function saveNewBirthApp(isFinal) {
  const u = auth.currentUser; if (!u) return;
  $('#bn_msgOk').style.display = 'none'; $('#bn_msgErr').style.display = 'none';
  if (isFinal && !$('#bn_confirmChk').checked) { $('#bn_msgErr').style.display = 'block'; $('#bn_msgErr').textContent = 'ঘোষণা বক্সে টিক দিন।'; return; }
  const btn = isFinal ? $('#bn_submitBtn') : $('#bn_draftBtn');
  const orig = btn.textContent; btn.disabled = true; btn.textContent = 'Uploading & Saving...';
  try {
    if (!$('#bn_nameBn').value.trim()) throw new Error('অন্তত বাংলা নাম লিখুন।');
    if ($('#bn_photoFile').files?.[0]) { newPhotoUrl = (await EC().uploadFile($('#bn_photoFile').files[0])).url; $('#bn_photoFile').value = ''; }
    newUploadedDocs = await gatherUploadedFiles('#bn_multiFiles', '#bn_docSlots', newUploadedDocs);

    let docId = $('#bcv2NewDocId').value.trim();
    const isNewDoc = !docId;
    if (!docId) docId = 'BC-' + Date.now().toString().slice(-6) + Math.random().toString(36).slice(2,5).toUpperCase();
    const appId = isFinal ? ('BDRIS-' + new Date().getFullYear() + '-' + Math.floor(10000 + Math.random()*89999)) : ('DRAFT-' + docId.slice(-5));

    const payload = {
      docId, applicationId: appId, appType: 'new',
      customerUid: u.uid, customerEmail: u.email || '',
      customerAccountName: u.displayName || $('#bn_nameEn').value.trim(),
      status: isFinal ? 'Pending' : 'Draft',
      isLocked: isFinal,
      fee: Number(feesCfg.birthNewFee || 0),
      paymentStatus: 'Pending',
      applicantPhotoUrl: newPhotoUrl,
      documents: newUploadedDocs,
      formData: {
        nameBn: $('#bn_nameBn').value.trim(), nameEn: $('#bn_nameEn').value.trim(),
        childOrder: $('#bn_childOrder').value, gender: $('#bn_gender').value,
        dob: $('#bn_dob').value, mobile: $('#bn_mobile').value.trim(), email: $('#bn_email').value.trim(),
        birthAddress: readAddr('bn_birth'), presentAddress: readAddr('bn_present'), permanentAddress: readAddr('bn_perm'),
        district: readAddr('bn_present').district || readAddr('bn_birth').district,
        fatherNameBn: $('#bn_fNameBn').value.trim(), fatherNameEn: $('#bn_fNameEn').value.trim(),
        fatherBrn: $('#bn_fBrn').value.trim(), fatherDob: $('#bn_fDob').value, fatherNid: $('#bn_fNid').value.trim(), fatherNationality: $('#bn_fNat').value,
        motherNameBn: $('#bn_mNameBn').value.trim(), motherNameEn: $('#bn_mNameEn').value.trim(),
        motherBrn: $('#bn_mBrn').value.trim(), motherDob: $('#bn_mDob').value, motherNid: $('#bn_mNid').value.trim(), motherNationality: $('#bn_mNat').value
      },
      updatedAtMs: Date.now(), updatedAtText: new Date().toLocaleString()
    };
    if (isFinal) { payload.submittedAtMs = Date.now(); payload.submittedAtText = new Date().toLocaleString(); }
    if (isNewDoc) { payload.completedFiles = []; payload.adminNote = ''; payload.createdAtMs = Date.now(); payload.createdAtText = new Date().toLocaleString(); payload.createdAt = serverTimestamp(); }

    await setDoc(doc(db, 'birthApplications', docId), payload, { merge: true });
    if (isFinal) {
      await EC().sendNotif({ targetRole:'admin', icon:'👶', title:`New Birth App: ${appId}`, body:`${payload.formData.nameBn} submitted new birth application.`, linkPage:'admin', linkTab:'birth', refId:appId });
      resetNewBirthForm();
      $('#bn_msgOk').style.display = 'block';
      $('#bn_msgOk').innerHTML = `🎉 <b>নতুন জন্ম নিবন্ধন আবেদন জমা হয়েছে!</b> ID: <b>${EC().esc(appId)}</b> · পেমেন্ট ও ট্র্যাকিংয়ের জন্য <b>💳 পেমেন্ট ও এ-চালান</b> ট্যাবে যান।`;
    } else {
      $('#bcv2NewDocId').value = docId; $('#bcv2NewFreshBtn').style.display = 'inline-flex';
      $('#bn_msgOk').style.display = 'block'; $('#bn_msgOk').textContent = `💾 খসড়া (Draft) সংরক্ষিত হয়েছে! (${appId})`;
    }
    await loadCustomerBirthApps();
  } catch (err) { $('#bn_msgErr').style.display = 'block'; $('#bn_msgErr').textContent = err.message; }
  finally { btn.disabled = false; btn.textContent = orig; }
}

async function saveCorrBirthApp(isFinal) {
  const u = auth.currentUser; if (!u) return;
  $('#bc_c_msgOk').style.display = 'none'; $('#bc_c_msgErr').style.display = 'none';
  const btn = isFinal ? $('#bc_c_submitBtn') : $('#bc_c_draftBtn');
  const orig = btn.textContent; btn.disabled = true; btn.textContent = 'Saving...';
  try {
    const brn = $('#bc_c_brn').value.trim();
    if (!brn || !$('#bc_c_nameBn').value.trim()) throw new Error('জন্ম নিবন্ধন নম্বর ও নাম লিখুন।');
    if (isFinal && !/^\d{17}$/.test(brn)) throw new Error('জন্ম নিবন্ধন নম্বর অবশ্যই ১৭ ডিজিটের হতে হবে।');
    const items = [...$$('#bc_c_rows .bc-section-box')].map(r => ({
      field: r.querySelector('.cr-field').value,
      oldVal: r.querySelector('.cr-old').value.trim(),
      newVal: r.querySelector('.cr-new').value.trim(),
      reason: r.querySelector('.cr-reason').value.trim()
    })).filter(x => x.oldVal || x.newVal);
    if (isFinal && !items.length) throw new Error('কমপক্ষে একটি সংশোধনের বিষয় ও সঠিক তথ্য লিখুন।');
    if (isFinal && !$('#bc_c_confirm').checked) throw new Error('ঘোষণা বক্সে টিক দিন।');

    corrUploadedDocs = await gatherUploadedFiles('#bc_c_multiFiles', '#bc_c_docSlots', corrUploadedDocs);

    let docId = $('#bcv2CorrDocId').value.trim();
    const isNewDoc = !docId;
    if (!docId) docId = 'BCC-' + Date.now().toString().slice(-6) + Math.random().toString(36).slice(2,5).toUpperCase();
    const appId = isFinal ? ('BDRC-' + new Date().getFullYear() + '-' + Math.floor(10000 + Math.random()*89999)) : ('DRAFT-' + docId.slice(-5));

    const payload = {
      docId, applicationId: appId, appType: 'correction',
      customerUid: u.uid, customerEmail: u.email || '',
      customerAccountName: u.displayName || $('#bc_c_nameEn').value.trim(),
      status: isFinal ? 'Pending' : 'Draft',
      isLocked: isFinal,
      fee: Number(feesCfg.birthCorrectionFee || 0),
      paymentStatus: 'Pending',
      documents: corrUploadedDocs,
      formData: {
        brn, dob: $('#bc_c_dob').value, nameBn: $('#bc_c_nameBn').value.trim(), nameEn: $('#bc_c_nameEn').value.trim(),
        mobile: $('#bc_c_mobile').value.trim(), email: $('#bc_c_email').value.trim(),
        office: $('#bc_c_office').value.trim(), correctionItems: items, note: $('#bc_c_note').value.trim()
      },
      updatedAtMs: Date.now(), updatedAtText: new Date().toLocaleString()
    };
    if (isFinal) { payload.submittedAtMs = Date.now(); payload.submittedAtText = new Date().toLocaleString(); }
    if (isNewDoc) { payload.completedFiles = []; payload.adminNote = ''; payload.createdAtMs = Date.now(); payload.createdAtText = new Date().toLocaleString(); payload.createdAt = serverTimestamp(); }

    await setDoc(doc(db, 'birthApplications', docId), payload, { merge: true });
    if (isFinal) {
      await EC().sendNotif({ targetRole:'admin', icon:'✏️', title:`Birth Correction: ${appId}`, body:`${payload.formData.nameBn} (${brn}) requested correction.`, linkPage:'admin', linkTab:'birth', refId:appId });
      resetCorrBirthForm();
      $('#bc_c_msgOk').style.display = 'block';
      $('#bc_c_msgOk').innerHTML = `🎉 <b>জন্ম নিবন্ধন সংশোধনের আবেদন জমা হয়েছে!</b> ID: <b>${EC().esc(appId)}</b>`;
    } else {
      $('#bcv2CorrDocId').value = docId; $('#bcv2CorrFreshBtn').style.display = 'inline-flex';
      $('#bc_c_msgOk').style.display = 'block'; $('#bc_c_msgOk').textContent = `💾 খসড়া সংরক্ষিত হয়েছে! (${appId})`;
    }
    await loadCustomerBirthApps();
  } catch (err) { $('#bc_c_msgErr').style.display = 'block'; $('#bc_c_msgErr').textContent = err.message; }
  finally { btn.disabled = false; btn.textContent = orig; }
}

function resetNewBirthForm() {
  $('#bcv2NewForm')?.reset(); $('#bcv2NewDocId').value = ''; newUploadedDocs = []; newPhotoUrl = '';
  $('#bn_photoInfo').textContent = ''; $('#bn_savedDocsList').innerHTML = ''; $('#bcv2NewFreshBtn').style.display = 'none';
  $('#bcv2NewModeTag').textContent = 'NEW BIRTH REGISTRATION (BDRIS)'; goNewStep(1);
}
function resetCorrBirthForm() {
  $('#bcv2CorrForm')?.reset(); $('#bcv2CorrDocId').value = ''; corrUploadedDocs = [];
  $('#bc_c_savedDocs').innerHTML = ''; $('#bc_c_rows').innerHTML = ''; addCorrectionRow(); $('#bcv2CorrFreshBtn').style.display = 'none';
}

function switchBirthMainTab(tab) {
  activeMainTab = tab;
  $$('#bcv2Tabs .tab-btn').forEach(b => b.classList.toggle('active', b.dataset.bcv2 === tab));
  $('#bcv2Pane-new').style.display = tab === 'new' ? 'block' : 'none';
  $('#bcv2Pane-correction').style.display = tab === 'correction' ? 'block' : 'none';
  $('#bcv2Pane-list').style.display = (tab === 'list' || tab === 'payment') ? 'block' : 'none';
  if ($('#bcv2ListTitle')) $('#bcv2ListTitle').textContent = tab === 'payment' ? '💳 জন্ম নিবন্ধন ও সংশোধন — পেমেন্ট ও এ-চালান রশিদ' : '📋 আমার সকল জন্ম নিবন্ধন ও সংশোধন আবেদন';
  if (tab === 'list' || tab === 'payment') renderCustomerBirthList();
}

async function loadFeesCfg() {
  try {
    const s = await getDoc(doc(db, 'settings', 'site'));
    if (s.exists()) {
      const d = s.data();
      feesCfg.birthNewFee = Number(d.birthNewFee || 0);
      feesCfg.birthCorrectionFee = Number(d.birthCorrectionFee || 0);
      if ($('#bcv2NewFeeInfo')) $('#bcv2NewFeeInfo').textContent = feesCfg.birthNewFee > 0 ? `💳 আবেদন ফি: ৳${feesCfg.birthNewFee} টাকা (Admin পরিবর্তন করতে পারবেন)` : '💳 আবেদন জমা দেওয়ার পর Admin ফি নির্ধারণ করবেন।';
      if ($('#bcv2CorrFeeInfo')) $('#bcv2CorrFeeInfo').textContent = feesCfg.birthCorrectionFee > 0 ? `💳 সংশোধন ফি: ৳${feesCfg.birthCorrectionFee} টাকা (Admin পরিবর্তন করতে পারবেন)` : '💳 আবেদন জমা দেওয়ার পর Admin ফি নির্ধারণ করবেন।';
      if ($('#bcv2AdmDefNewFee')) $('#bcv2AdmDefNewFee').value = feesCfg.birthNewFee;
      if ($('#bcv2AdmDefCorrFee')) $('#bcv2AdmDefCorrFee').value = feesCfg.birthCorrectionFee;
    }
  } catch {}
}

async function loadCustomerBirthApps() {
  const u = auth.currentUser; if (!u) return;
  await loadFeesCfg();
  try {
    const snap = await getDocs(query(collection(db, 'birthApplications'), where('customerUid', '==', u.uid)));
    custApps = snap.docs.map(d => ({ docId: d.id, ...d.data() })).sort((a,b) => (b.updatedAtMs||0) - (a.updatedAtMs||0));
    if ($('#bcv2_stAll')) {
      $('#bcv2_stAll').textContent = custApps.length;
      $('#bcv2_stNew').textContent = custApps.filter(x => x.appType !== 'correction').length;
      $('#bcv2_stCorr').textContent = custApps.filter(x => x.appType === 'correction').length;
      $('#bcv2_stPend').textContent = custApps.filter(x => x.status === 'Pending' || x.status === 'Under Review').length;
      $('#bcv2_stApp').textContent = custApps.filter(x => x.status === 'Approved').length;
      $('#bcv2_stPaid').textContent = custApps.filter(x => x.paymentStatus === 'Completed').length;
    }
    renderCustomerBirthList();
  } catch {}
}

function renderCustomerBirthList() {
  const box = $('#bcv2CustAppsList'); if (!box) return;
  const q = ($('#bcv2CustSearch')?.value || '').toLowerCase();
  const list = custApps.filter(a => {
    const matchTab = activeMainTab === 'payment' ? a.status !== 'Draft' : true;
    const tx = ((a.applicationId||'') + ' ' + (a.formData?.nameBn||'') + ' ' + (a.formData?.nameEn||'') + ' ' + (a.formData?.brn||'')).toLowerCase();
    return matchTab && tx.includes(q);
  });

  box.innerHTML = list.length ? list.map(a => {
    const d = a.formData || {}, isCorr = a.appType === 'correction', id = EC().esc(a.docId);
    const fee = Number(a.fee ?? (isCorr ? feesCfg.birthCorrectionFee : feesCfg.birthNewFee) ?? 0);
    const pStat = a.paymentStatus || 'Pending', isPaid = pStat === 'Completed';
    return `<div class="order-row">
      <div class="order-row-top">
        <span><span class="job-tag">${isCorr ? '✏️ সংশোধন আবেদন' : '👶 নতুন আবেদন'}</span> <b>${EC().esc(a.applicationId || a.docId)}</b> — ${EC().esc(d.nameBn || 'Draft')}</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap"><span class="badge ${a.status==='Approved'?'badge-completed':a.status==='Rejected'?'badge-cancelled':a.status==='Draft'?'badge-draft':'badge-pending'}">${EC().esc(a.status)}</span> <span class="badge ${isPaid?'badge-completed':pStat==='Cancelled'?'badge-cancelled':'badge-pending'}">💳 ${EC().esc(pStat)} (৳${fee})</span></div>
      </div>
      <div style="font-size:12px;color:var(--muted)">মোবাইল: ${EC().esc(d.mobile||'-')} ${isCorr ? `· BRN: <b>${EC().esc(d.brn)}</b>` : `· জন্ম তারিখ: ${EC().esc(d.dob||'-')}`}</div>
      ${a.adminNote ? `<div class="order-details-text"><b>Admin Note:</b> ${EC().esc(a.adminNote)}</div>` : ''}
      ${a.completedFiles?.length ? `<div class="file-chip-list">${a.completedFiles.map(f=>`<a class="file-chip delivery" href="${EC().esc(f.url)}" target="_blank">📥 Download: ${EC().esc(f.name)}</a>`).join('')}</div>` : ''}
      ${a.status !== 'Draft' ? (isPaid ? `
        <div class="nid-unlocked-box"><b>✅ পেমেন্ট সম্পন্ন (Completed) — আপনার এ-চালান (A-Challan) PDF রশিদ প্রস্তুত!</b>
          <div style="margin-top:8px"><button type="button" class="btn success-btn btn-sm" onclick="bcv2OpenChallan('${id}')">🧾 এ-চালান (A-Challan) PDF ডাউনলোড</button></div>
        </div>` : `
        <div class="nid-pay-lock-box">
          <b>💳 পেমেন্ট স্ট্যাটাস: ${EC().esc(pStat)}</b> — ${fee > 0 ? `নির্ধারিত ফি: <b>৳ ${fee} টাকা</b>।` : 'Admin ফি নির্ধারণ করবেন অথবা নির্ধারিত ফি পেমেন্ট করে TrxID দিন।'}
          ${a.paymentProof?.trxId ? `<div style="margin-top:4px;color:var(--accent)">প্রুফ জমা হয়েছে: ${EC().esc(a.paymentProof.method)} · ৳${EC().esc(a.paymentProof.amount)} · TrxID: <b>${EC().esc(a.paymentProof.trxId)}</b></div>` : ''}
          ${pStat !== 'Cancelled' ? `<div style="margin-top:8px"><button type="button" class="btn primary btn-sm" onclick="toggleOrderPayBox('bc2-${id}')">💳 পেমেন্ট করুন / TrxID দিন</button>
            <div id="paybox-bc2-${id}" class="pay-inline-box" style="display:none;color:var(--ink)">
              <div class="form-grid">
                <div class="field"><label>Method</label><select id="bc2pm-${id}"><option>bKash</option><option>Nagad</option><option>Rocket</option><option>Bank Transfer</option></select></div>
                <div class="field"><label>Amount (৳) *</label><input id="bc2pa-${id}" type="number" min="1" value="${fee>0?fee:''}"></div>
                <div class="field"><label>Sender No *</label><input id="bc2ps-${id}"></div>
                <div class="field"><label>TrxID *</label><input id="bc2pt-${id}"></div>
                <div class="field full"><label>Screenshot</label><input id="bc2pf-${id}" type="file" accept="image/*"></div>
                <div class="field full"><button type="button" class="btn success-btn btn-sm" onclick="bcv2PaySubmit('${id}',this)">Submit Payment →</button></div>
              </div>
            </div></div>` : ''}
        </div>`) : ''}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
        ${!a.isLocked ? `<button type="button" class="btn primary btn-sm" onclick="bcv2EditDraft('${id}')">✏️ Edit Draft</button><button type="button" class="btn danger btn-sm" onclick="bcv2DelDraft('${id}')">Delete</button>` : `<button type="button" class="btn outline btn-sm" onclick="bcv2PrintForm('${id}')">🖨️ Application Form PDF</button>`}
      </div>
    </div>`;
  }).join('') : '<p style="font-size:13px;color:var(--muted)">কোনো আবেদন পাওয়া যায়নি।</p>';
}

window.bcv2PaySubmit = async (docId, btn) => {
  const pm=$(`#bc2pm-${docId}`).value, pa=$(`#bc2pa-${docId}`).value.trim(), ps=$(`#bc2ps-${docId}`).value.trim(), pt=$(`#bc2pt-${docId}`).value.trim(), file=$(`#bc2pf-${docId}`).files?.[0];
  if (!pa || !ps || !pt) { alert('Amount, Sender Number এবং TrxID দিন।'); return; }
  btn.disabled = true; btn.textContent = 'Submitting...';
  try {
    let shot = ''; if (file) shot = (await EC().uploadFile(file)).url;
    await updateDoc(doc(db, 'birthApplications', docId), {
      paymentProof: { method: pm, amount: Number(pa), sender: ps, trxId: pt, screenshot: shot, submittedAtText: new Date().toLocaleString() },
      updatedAtMs: Date.now(), updatedAtText: new Date().toLocaleString()
    });
    await EC().sendNotif({ targetRole:'admin', icon:'💳', title:`Birth Payment Proof: ${docId}`, body:`${pm} ৳${pa} · TrxID: ${pt}`, linkPage:'admin', linkTab:'birth', refId:docId });
    await loadCustomerBirthApps();
  } catch (err) { alert(err.message); } finally { btn.disabled = false; btn.textContent = 'Submit Payment →'; }
};

window.bcv2OpenChallan = docId => {
  const a = admApps.find(x => x.docId === docId) || custApps.find(x => x.docId === docId); if (!a) return;
  const d = a.formData || {}, isCorr = a.appType === 'correction';
  EC().openChallanModal({
    appId: a.applicationId || a.docId,
    challanNo: a.challanNo || '',
    economicCode: isCorr ? '1-2701-0001-2035' : '1-2701-0001-2031',
    payerName: d.nameEn || d.nameBn || a.customerAccountName,
    mobile: d.mobile || '-', email: d.email || a.customerEmail,
    refNo: d.brn || d.fatherNid || '-',
    serviceTitle: isCorr ? 'জন্ম নিবন্ধন তথ্য সংশোধন আবেদন ফি' : 'নতুন জন্ম নিবন্ধন আবেদন ফি',
    amount: a.fee ?? a.paymentProof?.amount ?? 0,
    method: a.paymentProof?.method || 'Online / Cash',
    sender: a.paymentProof?.sender || '-',
    trxId: a.paymentProof?.trxId || 'Verified by Admin',
    verifiedAt: a.paymentVerifiedAt || a.updatedAtText,
    verifiedBy: a.paymentVerifiedBy || 'Admin'
  });
};

window.bcv2EditDraft = docId => {
  const a = custApps.find(x => x.docId === docId); if (!a || a.isLocked) return;
  const d = a.formData || {};
  if (a.appType === 'correction') {
    $('#bcv2CorrDocId').value = docId; $('#bcv2CorrFreshBtn').style.display = 'inline-flex';
    $('#bc_c_brn').value = d.brn || ''; $('#bc_c_dob').value = d.dob || ''; $('#bc_c_nameBn').value = d.nameBn || ''; $('#bc_c_nameEn').value = d.nameEn || '';
    $('#bc_c_mobile').value = d.mobile || ''; $('#bc_c_email').value = d.email || ''; $('#bc_c_office').value = d.office || ''; $('#bc_c_note').value = d.note || '';
    $('#bc_c_rows').innerHTML = ''; (d.correctionItems || []).forEach(addCorrectionRow); if (!d.correctionItems?.length) addCorrectionRow();
    corrUploadedDocs = a.documents || [];
    $('#bc_c_savedDocs').innerHTML = corrUploadedDocs.map(f=>`<span class="file-chip">📎 ${EC().esc(f.name)}</span>`).join('');
    switchBirthMainTab('correction');
  } else {
    $('#bcv2NewDocId').value = docId; $('#bcv2NewFreshBtn').style.display = 'inline-flex';
    $('#bn_nameBn').value = d.nameBn || ''; $('#bn_nameEn').value = d.nameEn || ''; $('#bn_childOrder').value = d.childOrder || '';
    $('#bn_gender').value = d.gender || ''; $('#bn_dob').value = d.dob || ''; $('#bn_mobile').value = d.mobile || ''; $('#bn_email').value = d.email || '';
    writeAddr('bn_birth', d.birthAddress || {}); writeAddr('bn_present', d.presentAddress || {}); writeAddr('bn_perm', d.permanentAddress || {});
    $('#bn_fNameBn').value = d.fatherNameBn || ''; $('#bn_fNameEn').value = d.fatherNameEn || ''; $('#bn_fBrn').value = d.fatherBrn || ''; $('#bn_fDob').value = d.fatherDob || ''; $('#bn_fNid').value = d.fatherNid || ''; $('#bn_fNat').value = d.fatherNationality || 'বাংলাদেশী (Bangladeshi)';
    $('#bn_mNameBn').value = d.motherNameBn || ''; $('#bn_mNameEn').value = d.motherNameEn || ''; $('#bn_mBrn').value = d.motherBrn || ''; $('#bn_mDob').value = d.motherDob || ''; $('#bn_mNid').value = d.motherNid || ''; $('#bn_mNat').value = d.motherNationality || 'বাংলাদেশী (Bangladeshi)';
    newPhotoUrl = a.applicantPhotoUrl || ''; newUploadedDocs = a.documents || [];
    $('#bn_savedDocsList').innerHTML = newUploadedDocs.map(f=>`<span class="file-chip">📎 ${EC().esc(f.name)}</span>`).join('');
    switchBirthMainTab('new'); goNewStep(1);
  }
};
window.bcv2DelDraft = async docId => { if (!confirm('Delete draft?')) return; await deleteDoc(doc(db, 'birthApplications', docId)); await loadCustomerBirthApps(); };

window.bcv2PrintForm = docId => {
  const a = admApps.find(x => x.docId === docId) || custApps.find(x => x.docId === docId); if (!a) return;
  const d = a.formData || {}, isCorr = a.appType === 'correction';
  const w = window.open('', '_blank'); if (!w) { alert('Popup allow করুন।'); return; }
  const body = isCorr
    ? `<p><b>জন্ম নিবন্ধন নম্বর:</b> ${EC().esc(d.brn)} · <b>জন্ম তারিখ:</b> ${EC().esc(d.dob)}</p>
       <p><b>নাম:</b> ${EC().esc(d.nameBn)} (${EC().esc(d.nameEn)}) · <b>মোবাইল:</b> ${EC().esc(d.mobile)}</p>
       <p><b>কার্যালয়/ঠিকানা:</b> ${EC().esc(d.office)}</p>
       <table><thead><tr><th>বিষয়</th><th>বর্তমান তথ্য</th><th>সংশোধিত তথ্য</th><th>কারণ</th></tr></thead><tbody>${(d.correctionItems||[]).map(c=>`<tr><td>${EC().esc(c.field)}</td><td>${EC().esc(c.oldVal)}</td><td><b>${EC().esc(c.newVal)}</b></td><td>${EC().esc(c.reason)}</td></tr>`).join('')}</tbody></table>`
    : `<table><tr><th>নাম</th><td>${EC().esc(d.nameBn)} / ${EC().esc(d.nameEn)}</td></tr><tr><th>জন্ম তারিখ ও লিঙ্গ</th><td>${EC().esc(d.dob)} · ${EC().esc(d.gender)} · ${EC().esc(d.childOrder)}</td></tr>
       <tr><th>জন্মস্থান</th><td>${EC().esc(formatAddrText(d.birthAddress))}</td></tr>
       <tr><th>বর্তমান ঠিকানা</th><td>${EC().esc(formatAddrText(d.presentAddress))}</td></tr>
       <tr><th>স্থায়ী ঠিকানা</th><td>${EC().esc(formatAddrText(d.permanentAddress))}</td></tr>
       <tr><th>পিতা</th><td>${EC().esc(d.fatherNameBn)} (${EC().esc(d.fatherNameEn)}) · BRN: ${EC().esc(d.fatherBrn||'-')}</td></tr>
       <tr><th>মাতা</th><td>${EC().esc(d.motherNameBn)} (${EC().esc(d.motherNameEn)}) · BRN: ${EC().esc(d.motherBrn||'-')}</td></tr></table>`;
  w.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${EC().esc(a.applicationId||docId)}</title><link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;600;700&display=swap" rel="stylesheet"><style>@page{size:A4;margin:12mm}body{font-family:'Noto Sans Bengali',Arial,sans-serif;font-size:12px}table{width:100%;border-collapse:collapse;margin:10px 0}th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left}th{background:#f1f5f9}@media print{.np{display:none}}</style></head><body><div class="np"><button onclick="window.print()">🖨️ Print / Save PDF</button></div><h2>${isCorr ? 'জন্ম নিবন্ধন তথ্য সংশোধন আবেদন' : 'নতুন জন্ম নিবন্ধন আবেদন'} (${EC().esc(a.applicationId||docId)})</h2><p>Status: ${EC().esc(a.status)} · Payment: ${EC().esc(a.paymentStatus||'Pending')} (৳${Number(a.fee||0)})</p>${body}</body></html>`);
  w.document.close();
};

/* ADMIN SECTION FOR BIRTH PORTAL */
function renderBirthAdminShell() {
  const tab = $('#adminTab-birth'); if (!tab) return;
  tab.innerHTML = `
    <div style="display:none"><span id="bcAdmStatTotal"></span><span id="bcAdmStatPending"></span><span id="bcAdmStatApproved"></span><span id="bcAdmStatRejected"></span><span id="bcAdmStatCustomers"></span><span id="bcAdmStatDrafts"></span><div id="bcAdminList"></div></div>
    <div class="admin-box" style="margin-top:0;margin-bottom:16px">
      <h4 style="margin:0 0 10px">💳 জন্ম নিবন্ধন — আলাদা ফি সেটিং (Admin Editable)</h4>
      <div class="form-grid">
        <div class="field"><label>নতুন জন্ম নিবন্ধন ফি (৳ BDT)</label><input type="number" id="bcv2AdmDefNewFee" min="0" placeholder="যেমন: 100"></div>
        <div class="field"><label>জন্ম নিবন্ধন সংশোধন ফি (৳ BDT)</label><input type="number" id="bcv2AdmDefCorrFee" min="0" placeholder="যেমন: 200"></div>
        <div class="field full"><button type="button" class="btn primary btn-sm" id="bcv2SaveDefFeesBtn">💾 Save Default Fees</button></div>
      </div>
    </div>
    <div class="admin-box" style="margin-top:0">
      <div class="filter-bar" style="margin-bottom:12px">
        <div class="tabs" id="bcv2AdmTabs">
          <button type="button" class="tab-btn active" data-t="all">All</button>
          <button type="button" class="tab-btn" data-t="new">👶 নতুন আবেদন</button>
          <button type="button" class="tab-btn" data-t="correction">✏️ সংশোধন আবেদন</button>
          <button type="button" class="tab-btn" data-t="pay_pending">💳 Pending Payment</button>
          <button type="button" class="tab-btn" data-t="Completed">✅ Paid (A-Challan)</button>
        </div>
        <div style="display:flex;gap:8px"><input type="text" id="bcv2AdmSearch" class="search-input" placeholder="Search ID, Name, BRN, TrxID..."><button type="button" class="btn outline btn-sm" id="bcv2AdmRefBtn">↻ Refresh</button></div>
      </div>
      <div id="bcv2AdmList"></div>
    </div>`;

  $('#bcv2SaveDefFeesBtn').onclick = async () => {
    const f1 = Number($('#bcv2AdmDefNewFee').value || 0), f2 = Number($('#bcv2AdmDefCorrFee').value || 0);
    await setDoc(doc(db, 'settings', 'site'), { birthNewFee: f1, birthCorrectionFee: f2 }, { merge: true });
    feesCfg = { birthNewFee: f1, birthCorrectionFee: f2 };
    alert(`✅ সেভ হয়েছে! নতুন আবেদন: ৳${f1}, সংশোধন: ৳${f2}`);
  };
  $$('#bcv2AdmTabs .tab-btn').forEach(b => b.onclick = () => {
    $$('#bcv2AdmTabs .tab-btn').forEach(x => x.classList.remove('active')); b.classList.add('active');
    adminTypeFilter = b.dataset.t; renderBirthAdminList();
  });
  $('#bcv2AdmSearch').oninput = renderBirthAdminList;
  $('#bcv2AdmRefBtn').onclick = loadAdminBirthApps;
}

async function loadAdminBirthApps() {
  if (!['staff','admin','superadmin'].includes(currentRole)) return;
  await loadFeesCfg();
  try {
    const snap = await getDocs(collection(db, 'birthApplications'));
    admApps = snap.docs.map(d => ({ docId: d.id, ...d.data() })).sort((a,b) => (b.updatedAtMs||0) - (a.updatedAtMs||0));
    renderBirthAdminList();
  } catch {}
}

function renderBirthAdminList() {
  const box = $('#bcv2AdmList'); if (!box) return;
  const q = ($('#bcv2AdmSearch')?.value || '').toLowerCase(), isAdm = ['admin','superadmin'].includes(currentRole);
  const list = admApps.filter(a => {
    const isCorr = a.appType === 'correction', pStat = a.paymentStatus || 'Pending';
    const fOk = adminTypeFilter === 'all' ? true : adminTypeFilter === 'new' ? !isCorr : adminTypeFilter === 'correction' ? isCorr : adminTypeFilter === 'pay_pending' ? pStat === 'Pending' : pStat === 'Completed';
    const tx = ((a.applicationId||'') + ' ' + (a.formData?.nameBn||'') + ' ' + (a.formData?.nameEn||'') + ' ' + (a.formData?.brn||'') + ' ' + (a.paymentProof?.trxId||'')).toLowerCase();
    return fOk && tx.includes(q);
  });

  box.innerHTML = list.length ? list.map(a => {
    const d = a.formData || {}, id = EC().esc(a.docId), isCorr = a.appType === 'correction';
    const fee = Number(a.fee ?? (isCorr ? feesCfg.birthCorrectionFee : feesCfg.birthNewFee) ?? 0);
    return `<div class="order-row">
      <div class="order-row-top">
        <span><span class="job-tag">${isCorr ? '✏️ সংশোধন' : '👶 নতুন'}</span> <b>${EC().esc(a.applicationId||id)}</b> — ${EC().esc(d.nameBn||'Draft')}</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap"><span class="badge ${a.status==='Approved'?'badge-completed':'badge-pending'}">${EC().esc(a.status)}</span> <span class="badge ${a.paymentStatus==='Completed'?'badge-completed':'badge-pending'}">💳 ${EC().esc(a.paymentStatus||'Pending')} (৳${fee})</span></div>
      </div>
      <div><b>Customer:</b> ${EC().esc(a.customerAccountName||'-')} · <b>Mobile:</b> ${EC().esc(d.mobile||'-')} ${isCorr ? `· <b>BRN:</b> ${EC().esc(d.brn)}` : ''}</div>
      ${a.paymentProof?.trxId ? `<div class="pay-inline-box" style="margin:6px 0"><b>💳 Proof:</b> ${EC().esc(a.paymentProof.method)} · ৳${EC().esc(a.paymentProof.amount)} · From: ${EC().esc(a.paymentProof.sender)} · TrxID: <b>${EC().esc(a.paymentProof.trxId)}</b> ${a.paymentProof.screenshot?`· <a href="${EC().esc(a.paymentProof.screenshot)}" target="_blank">Screenshot ↗</a>`:''}</div>` : ''}
      ${a.documents?.length ? `<div class="file-chip-list">${a.documents.map(f=>`<a class="file-chip" href="${EC().esc(f.url)}" target="_blank">📎 ${EC().esc(f.name)}</a>`).join('')}</div>` : ''}
      ${isAdm ? `<div class="admin-controls">
        <label style="font-size:11px;font-weight:800">Fee (৳):</label><input type="number" id="b2f-${id}" value="${fee}" min="0" style="width:85px">
        <label style="font-size:11px;font-weight:800">Pay:</label><select id="b2p-${id}"><option value="Pending" ${a.paymentStatus==='Pending'?'selected':''}>Pending</option><option value="Completed" ${a.paymentStatus==='Completed'?'selected':''}>Completed</option><option value="Cancelled" ${a.paymentStatus==='Cancelled'?'selected':''}>Cancelled</option></select>
        <label style="font-size:11px;font-weight:800">App:</label><select id="b2s-${id}"><option ${a.status==='Pending'?'selected':''}>Pending</option><option ${a.status==='Under Review'?'selected':''}>Under Review</option><option ${a.status==='Approved'?'selected':''}>Approved</option><option ${a.status==='Rejected'?'selected':''}>Rejected</option></select>
        <input id="b2n-${id}" value="${EC().esc(a.adminNote||'')}" placeholder="Admin note..." style="flex:1;min-width:130px">
        <button type="button" class="btn primary btn-sm" onclick="bcv2AdmSave('${id}',this)">💾 Save</button>
      </div>` : ''}
      <div class="admin-controls">
        <button type="button" class="btn outline btn-sm" onclick="bcv2PrintForm('${id}')">🖨️ Form PDF</button>
        <button type="button" class="btn success-btn btn-sm" onclick="bcv2OpenChallan('${id}')">🧾 A-Challan PDF</button>
        <input type="file" id="b2cf-${id}" style="max-width:190px"><button type="button" class="btn success-btn btn-sm" onclick="bcv2AdmUploadCert('${id}',this)">📤 Upload Work</button>
        ${isAdm ? `<button type="button" class="btn danger btn-sm" onclick="bcv2AdmDel('${id}')">Delete</button>` : ''}
      </div>
    </div>`;
  }).join('') : '<p style="font-size:13px;color:var(--muted)">No applications.</p>';
}

window.bcv2AdmSave = async (docId, btn) => {
  btn.disabled = true;
  try {
    const a = admApps.find(x => x.docId === docId);
    const fee = Number($(`#b2f-${docId}`).value || 0), pStat = $(`#b2p-${docId}`).value, st = $(`#b2s-${docId}`).value, note = $(`#b2n-${docId}`).value.trim();
    const upd = { fee, paymentStatus: pStat, status: st, adminNote: note, updatedAtMs: Date.now(), updatedAtText: new Date().toLocaleString() };
    if (pStat === 'Completed' && !a?.challanNo) {
      upd.challanNo = 'ACH-' + new Date().getFullYear() + '-' + Math.floor(100000 + Math.random()*899999);
      upd.paymentVerifiedAt = new Date().toLocaleString();
      upd.paymentVerifiedBy = auth.currentUser?.email || 'Admin';
    }
    await updateDoc(doc(db, 'birthApplications', docId), upd);
    if (a?.customerUid) await EC().sendNotif({ targetRole:'user', targetUid:a.customerUid, icon:pStat==='Completed'?'🧾':'👶', title:`Birth App ${a.applicationId||docId}: ${st}`, body:`Payment: ${pStat} (৳${fee})${note?' · '+note:''}`, linkPage:'birth', refId:docId });
    await loadAdminBirthApps();
  } catch (err) { alert(err.message); } finally { btn.disabled = false; }
};

window.bcv2AdmUploadCert = async (docId, btn) => {
  const f = $(`#b2cf-${docId}`)?.files?.[0]; if (!f) { alert('ফাইল বাছাই করুন'); return; }
  btn.disabled = true;
  try {
    const up = await EC().uploadFile(f), a = admApps.find(x => x.docId === docId);
    await updateDoc(doc(db, 'birthApplications', docId), { completedFiles: [...(a?.completedFiles||[]), up], status: 'Approved', updatedAtMs: Date.now() });
    await loadAdminBirthApps();
  } catch (err) { alert(err.message); } finally { btn.disabled = false; }
};
window.bcv2AdmDel = async docId => { if (!confirm('Delete permanently?')) return; await deleteDoc(doc(db, 'birthApplications', docId)); await loadAdminBirthApps(); };

renderBirthPageShell();
renderBirthAdminShell();

onAuthStateChanged(auth, async user => {
  currentRole = 'customer';
  if (user) {
    try { const ad = await getDoc(doc(db, 'admins', user.uid)); if (ad.exists()) currentRole = ad.data().role || 'admin'; } catch {}
    await loadCustomerBirthApps();
    if (['staff','admin','superadmin'].includes(currentRole)) await loadAdminBirthApps();
  }
});