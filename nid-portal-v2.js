import { getApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const app = getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const EC = () => window.DREAM_ECHALLAN;

const NID_CORR_TOPICS = ['নিজ নাম (বাংলা)','নিজ নাম (ইংরেজি)','জন্ম তারিখ','পিতার নাম (বাংলা/ইংরেজি)','মাতার নাম (বাংলা/ইংরেজি)','স্বামী/স্ত্রীর নাম','রক্তের গ্রুপ','শিক্ষাগত যোগ্যতা','পেশা','ধর্ম','বৈবাহিক অবস্থা','বর্তমান ঠিকানা','স্থায়ী ঠিকানা','ছবি ও স্বাক্ষর পরিবর্তন','অন্যান্য তথ্য'];

let nidFees = { nidNewAppFee: 0, nidCorrectionFee: 0 };
let custApps = [], admApps = [], currentRole = 'customer';
let activeTab = 'new', newStep = 1, admFilter = 'all';
let newDocs = [], newPhotoUrl = '', newSignUrl = '', corrDocs = [];

function injectNavAndPage() {
  const birthBtn = $('#pageBar .page-btn[data-page="birth"]');
  if (birthBtn && !$('#pageBar .page-btn[data-page="nidportal"]')) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'page-btn';
    b.dataset.page = 'nidportal';
    b.innerHTML = '🏛️ NID Portal';
    b.onclick = () => window.openPage('nidportal');
    birthBtn.after(b);
  }

  const hubGrid = $('#page-home .hub-grid');
  if (hubGrid && !$('#hubNidPortalBtn')) {
    const hb = document.createElement('button');
    hb.type = 'button';
    hb.id = 'hubNidPortalBtn';
    hb.className = 'hub-btn';
    hb.style.borderColor = '#6366f188';
    hb.innerHTML = '<span>🏛️</span><b>NID Portal</b><small>নতুন NID আবেদন, সংশোধন, পেমেন্ট ও এ-চালান</small>';
    hb.onclick = () => window.openPage('nidportal');
    hubGrid.children[1]?.after(hb);
  }

  if (!$('#page-nidportal')) {
    const sec = document.createElement('section');
    sec.className = 'page-view';
    sec.id = 'page-nidportal';
    $('#page-birth')?.after(sec);
  }

  const origOpenPage = window.openPage;
  if (origOpenPage && !window.__nidPortalWrapped) {
    window.__nidPortalWrapped = true;
    window.openPage = (id, scroll = true) => {
      if (id === 'nidportal') {
        $$('.page-view').forEach(p => p.classList.remove('active'));
        $('#page-nidportal')?.classList.add('active');
        $$('#pageBar .page-btn').forEach(b => b.classList.toggle('active', b.dataset.page === 'nidportal'));
        if ($('#pagePager')) {
          $('#pagePager').innerHTML = `<div><button type="button" class="btn outline btn-sm" onclick="openPage('birth')">← 👶 Birth Reg.</button></div><div class="pager-info">🏛️ NID Portal (Application & Correction)</div><div><button type="button" class="btn primary btn-sm" onclick="openPage('nid')">🪪 NID Card PDF →</button></div>`;
        }
        loadCustNidPortalApps();
        try { history.replaceState(null, '', '#nidportal'); } catch {}
        if (scroll) window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      $('#page-nidportal')?.classList.remove('active');
      origOpenPage(id, scroll);
    };
  }
}

function renderNidPortalCustomerHtml() {
  const sec = $('#page-nidportal'); if (!sec) return;
  sec.innerHTML = `
    <div class="nid-portal-banner">
      <div class="container">
        <div class="banner-top"><button type="button" class="back-home-btn" onclick="openPage('home')">← Home</button><div class="breadcrumb">Bangladesh EC NID Application & Correction Portal</div></div>
        <div class="gov-emblem-row"><div class="gov-emblem">🏛️</div><div><h1 style="margin:0 0 6px;font-size:clamp(22px,3.2vw,34px)">NID আবেদন ও সংশোধন পোর্টাল</h1><p style="margin:0;color:#e0e7ff;font-size:13.5px;max-width:780px">নতুন ভোটার/NID আবেদন, NID তথ্য সংশোধন (ফর্ম-২), আলাদা পেমেন্ট ও অটো এ-চালান (A-Challan) PDF রশিদ ডাউনলোড।</p></div></div>
      </div>
    </div>
    <div class="page-section"><div class="container">
      <div class="bc-stats-grid">
        <div class="bc-stat-card" style="border-top-color:var(--accent)"><b id="np_stAll">0</b><small>মোট আবেদন</small></div>
        <div class="bc-stat-card" style="border-top-color:var(--accent)"><b id="np_stNew">0</b><small>নতুন NID আবেদন</small></div>
        <div class="bc-stat-card" style="border-top-color:#8b5cf6"><b id="np_stCorr">0</b><small>NID সংশোধন</small></div>
        <div class="bc-stat-card" style="border-top-color:#f59e0b"><b id="np_stPend">0</b><small>অপেক্ষমাণ (Pending)</small></div>
        <div class="bc-stat-card" style="border-top-color:var(--green)"><b id="np_stApp">0</b><small>অনুমোদিত</small></div>
        <div class="bc-stat-card" style="border-top-color:#10b981"><b id="np_stPaid">0</b><small>এ-চালান প্রস্তুত</small></div>
      </div>

      <div class="filter-bar">
        <div class="tabs" id="npTabs">
          <button type="button" class="tab-btn active" data-nptab="new">➕ নতুন NID আবেদন</button>
          <button type="button" class="tab-btn" data-nptab="correction">✏️ NID সংশোধন আবেদন</button>
          <button type="button" class="tab-btn" data-nptab="payment">💳 পেমেন্ট ও এ-চালান</button>
          <button type="button" class="tab-btn" data-nptab="list">📋 আমার আবেদনসমূহ</button>
        </div>
        <button type="button" class="btn outline btn-sm" id="npRefreshBtn">↻ Refresh</button>
      </div>

      <!-- TAB 1: NEW NID APPLICATION -->
      <div id="npPane-new" class="form-card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">
          <div><span class="job-tag">NEW VOTER / NID REGISTRATION FORM</span><h2 style="margin:6px 0 2px">নতুন জাতীয় পরিচয়পত্র (NID) আবেদন ফর্ম</h2><small style="color:var(--muted)" id="npNewFeeNote"></small></div>
          <button type="button" class="btn outline btn-sm" id="npNewFreshBtn" style="display:none">+ নতুন ফর্ম শুরু</button>
        </div>
        <div class="bc-stepper" id="npNewStepper">
          <button type="button" class="bc-step-btn active" data-s="1"><span class="step-num">১</span><div><b>ব্যক্তিগত তথ্য</b><small style="display:block;font-size:11px;color:var(--muted)">Personal Info</small></div></button>
          <button type="button" class="bc-step-btn" data-s="2"><span class="step-num">২</span><div><b>পিতা-মাতা ও পরিবার</b><small style="display:block;font-size:11px;color:var(--muted)">Parents & Spouse</small></div></button>
          <button type="button" class="bc-step-btn" data-s="3"><span class="step-num">৩</span><div><b>ঠিকানা ও ভোটার এলাকা</b><small style="display:block;font-size:11px;color:var(--muted)">Addresses</small></div></button>
          <button type="button" class="bc-step-btn" data-s="4"><span class="step-num">৪</span><div><b>ডকুমেন্ট ও দাখিল</b><small style="display:block;font-size:11px;color:var(--muted)">Docs & Submit</small></div></button>
        </div>
        <form id="npNewForm" novalidate>
          <input type="hidden" id="npNewDocId">
          <div class="bc-step-pane active" id="npNewStep1"><div class="bc-section-box"><h4 class="bc-section-title" style="color:var(--accent)">👤 ব্যক্তিগত তথ্যাবলি</h4><div class="form-grid">
            <div class="field"><label>নাম (বাংলায়) *</label><input id="np_nameBn" required></div>
            <div class="field"><label>Name (English) *</label><input id="np_nameEn" required></div>
            <div class="field"><label>জন্ম নিবন্ধন নম্বর (১৭ ডিজিট) *</label><input id="np_brn" maxlength="17" inputmode="numeric" required></div>
            <div class="field"><label>জন্ম তারিখ *</label><input id="np_dob" type="date" required></div>
            <div class="field"><label>জন্মস্থান (জেলা) *</label><input id="np_birthPlace" required></div>
            <div class="field"><label>লিঙ্গ *</label><select id="np_gender"><option>পুরুষ (Male)</option><option>মহিলা (Female)</option><option>তৃতীয় লিঙ্গ (Other)</option></select></div>
            <div class="field"><label>রক্তের গ্রুপ</label><select id="np_blood"><option>A+</option><option>A-</option><option>B+</option><option>B-</option><option>O+</option><option>O-</option><option>AB+</option><option>AB-</option><option>জানা নেই</option></select></div>
            <div class="field"><label>ধর্ম *</label><select id="np_religion"><option>ইসলাম</option><option>হিন্দু</option><option>খ্রিস্টান</option><option>বৌদ্ধ</option><option>অন্যান্য</option></select></div>
            <div class="field"><label>বৈবাহিক অবস্থা</label><select id="np_marital"><option>অবিবাহিত</option><option>বিবাহিত</option><option>তালাকপ্রাপ্ত</option><option>বিধবা/বিপত্নীক</option></select></div>
            <div class="field"><label>শিক্ষাগত যোগ্যতা</label><input id="np_edu" placeholder="যেমন: SSC / HSC / স্নাতক"></div>
            <div class="field"><label>পেশা</label><input id="np_job" placeholder="ছাত্র/ছাত্রী / ব্যবসা / চাকরি"></div>
            <div class="field"><label>শনাক্তকরণ চিহ্ন (যদি থাকে)</label><input id="np_mark" placeholder="যেমন: ডান গালে তিল"></div>
            <div class="field"><label>মোবাইল নম্বর *</label><input id="np_mobile" type="tel" required></div>
            <div class="field"><label>ইমেইল</label><input id="np_email" type="email"></div>
            <div class="field"><label>পাসপোর্ট ছবি (Photo)</label><input id="np_photo" type="file" accept="image/*"></div>
            <div class="field"><label>স্বাক্ষর (Signature)</label><input id="np_sign" type="file" accept="image/*"></div>
          </div></div></div>

          <div class="bc-step-pane" id="npNewStep2"><div class="bc-section-box"><h4 class="bc-section-title" style="color:var(--accent)">👨‍👩‍👧 পিতা, মাতা ও স্বামী/স্ত্রীর তথ্য</h4><div class="form-grid">
            <div class="field"><label>পিতার নাম (বাংলায়) *</label><input id="np_fNameBn" required></div>
            <div class="field"><label>Father Name (English)</label><input id="np_fNameEn"></div>
            <div class="field"><label>পিতার NID নং</label><input id="np_fNid" inputmode="numeric"></div>
            <div class="field"><label>পিতা জীবিত/মৃত</label><select id="np_fAlive"><option>জীবিত</option><option>মৃত</option></select></div>
            <div class="field"><label>মাতার নাম (বাংলায়) *</label><input id="np_mNameBn" required></div>
            <div class="field"><label>Mother Name (English)</label><input id="np_mNameEn"></div>
            <div class="field"><label>মাতার NID নং</label><input id="np_mNid" inputmode="numeric"></div>
            <div class="field"><label>মাতা জীবিত/মৃত</label><select id="np_mAlive"><option>জীবিত</option><option>মৃত</option></select></div>
            <div class="field"><label>স্বামী/স্ত্রীর নাম (বিবাহিত হলে)</label><input id="np_sName"></div>
            <div class="field"><label>স্বামী/স্ত্রীর NID নং</label><input id="np_sNid" inputmode="numeric"></div>
          </div></div></div>

          <div class="bc-step-pane" id="npNewStep3">
            <div class="bc-section-box"><h4 class="bc-section-title" style="color:var(--accent)">🏠 বর্তমান ঠিকানা (Present Address)</h4><div class="form-grid">
              <div class="field"><label>বিভাগ *</label><input id="np_pDiv" required></div>
              <div class="field"><label>জেলা *</label><input id="np_pDist" required></div>
              <div class="field"><label>উপজেলা / থানা *</label><input id="np_pUpz" required></div>
              <div class="field"><label>ইউনিয়ন / পৌরসভা / ওয়ার্ড *</label><input id="np_pUnion" required></div>
              <div class="field"><label>গ্রাম / মহল্লা / রাস্তা *</label><input id="np_pVill" required></div>
              <div class="field"><label>বাসা / হোল্ডিং ও ডাকঘর (পোস্ট কোডসহ) *</label><input id="np_pPost" required></div>
            </div></div>
            <div style="margin:10px 0"><label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer;font-weight:800;font-size:12.5px;color:var(--accent)"><input type="checkbox" id="np_copyAddr" style="width:auto"> বর্তমান ঠিকানাই স্থায়ী ঠিকানা</label></div>
            <div class="bc-section-box"><h4 class="bc-section-title" style="color:var(--accent)">📍 স্থায়ী ঠিকানা ও ভোটার এলাকা</h4><div class="form-grid">
              <div class="field"><label>বিভাগ *</label><input id="np_tDiv" required></div>
              <div class="field"><label>জেলা *</label><input id="np_tDist" required></div>
              <div class="field"><label>উপজেলা / থানা *</label><input id="np_tUpz" required></div>
              <div class="field"><label>ইউনিয়ন / পৌরসভা / ওয়ার্ড *</label><input id="np_tUnion" required></div>
              <div class="field"><label>গ্রাম / মহল্লা / রাস্তা *</label><input id="np_tVill" required></div>
              <div class="field"><label>বাসা / হোল্ডিং ও ডাকঘর (পোস্ট কোডসহ) *</label><input id="np_tPost" required></div>
              <div class="field"><label>কোন ঠিকানায় ভোটার হতে চান?</label><select id="np_voterPref"><option>বর্তমান ঠিকানা</option><option>স্থায়ী ঠিকানা</option></select></div>
              <div class="field"><label>ভোটার এলাকা / ওয়ার্ড নং</label><input id="np_voterArea" placeholder="যেমন: ওয়ার্ড ০৫"></div>
            </div></div>
          </div>

          <div class="bc-step-pane" id="npNewStep4">
            <div class="bc-section-box"><h4 class="bc-section-title" style="color:var(--accent)">📎 প্রয়োজনীয় কাগজপত্র আপলোড (যতগুলো মন চায়)</h4>
              <div class="field full" style="margin-bottom:10px"><label>সাপোর্টিং ডকুমেন্ট (জন্ম সনদ, শিক্ষা সনদ, পিতা-মাতার NID, বিদ্যুৎ বিল/হোল্ডিং রসিদ ইত্যাদি):</label><input type="file" id="np_multiFiles" multiple accept="image/*,.pdf"></div>
              <div id="np_docSlots"></div>
              <button type="button" class="btn outline btn-sm" id="np_addDocBtn">+ আরও ডকুমেন্ট যোগ করুন</button>
              <div id="np_savedDocs" class="file-chip-list" style="margin-top:10px"></div>
            </div>
            <div class="bc-section-box"><h4 class="bc-section-title" style="color:var(--accent)">👁️ সংক্ষিপ্ত যাচাই ও দাখিল</h4><div id="np_summaryBox"></div>
              <label style="display:flex;gap:8px;align-items:flex-start;margin-top:12px;font-size:12.5px;font-weight:700"><input type="checkbox" id="np_confirmChk" style="width:auto;margin-top:3px"><span>আমি সজ্ঞানে ঘোষণা করছি প্রদত্ত সকল তথ্য সঠিক এবং আমি বাংলাদেশের নাগরিক।</span></label>
            </div>
          </div>

          <div class="bc-form-actions">
            <div style="display:flex;gap:8px"><button type="button" class="btn outline" id="np_prevBtn" style="display:none">← পূর্ববর্তী</button><button type="button" class="btn warn-btn" id="np_draftBtn">💾 Save Draft</button></div>
            <div style="display:flex;gap:8px"><button type="button" class="btn primary" id="np_nextBtn">পরবর্তী ধাপ →</button><button type="submit" class="btn success-btn" id="np_submitBtn" style="display:none">✅ আবেদন দাখিল করুন →</button></div>
          </div>
          <div class="msg-box msg-success" id="np_msgOk"></div><div class="msg-box msg-error" id="np_msgErr"></div>
        </form>
      </div>

      <!-- TAB 2: NID CORRECTION APPLICATION (FORM-2) -->
      <div id="npPane-correction" class="form-card" style="display:none">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">
          <div><span class="job-tag">NID CORRECTION APPLICATION (EC FORM-2)</span><h2 style="margin:6px 0 2px">জাতীয় পরিচয়পত্র (NID) তথ্য সংশোধনের আবেদন</h2><small style="color:var(--muted)" id="npCorrFeeNote"></small></div>
          <button type="button" class="btn outline btn-sm" id="npCorrFreshBtn" style="display:none">+ নতুন সংশোধন ফর্ম</button>
        </div>
        <form id="npCorrForm">
          <input type="hidden" id="npCorrDocId">
          <div class="bc-section-box"><h4 class="bc-section-title" style="color:var(--accent)">🪪 কার্ডধারীর তথ্য</h4><div class="form-grid">
            <div class="field"><label>NID নম্বর (১০ বা ১৭ ডিজিট) *</label><input id="npc_nidNo" required inputmode="numeric"></div>
            <div class="field"><label>জন্ম তারিখ *</label><input id="npc_dob" type="date" required></div>
            <div class="field"><label>বর্তমান নাম (বাংলায়) *</label><input id="npc_nameBn" required></div>
            <div class="field"><label>Current Name (English) *</label><input id="npc_nameEn" required></div>
            <div class="field"><label>মোবাইল নম্বর *</label><input id="npc_mobile" type="tel" required></div>
            <div class="field"><label>আবেদনের ধরন *</label><select id="npc_cat"><option>ব্যক্তিগত তথ্য সংশোধন (তথ্য ও বানান)</option><option>ঠিকানা পরিবর্তন / ভোটার স্থানান্তর</option><option>হারানো / নষ্ট কার্ড পুনঃমুদ্রণ (Reissue)</option><option>ছবি ও স্বাক্ষর পরিবর্তন</option></select></div>
          </div></div>

          <div class="bc-section-box">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
              <h4 class="bc-section-title" style="margin:0;border:0;padding:0">✏️ যে তথ্যগুলো সংশোধন করতে চান</h4>
              <button type="button" class="btn primary btn-sm" id="npc_addRowBtn">+ আরও বিষয় যোগ করুন</button>
            </div>
            <div id="npc_rows"></div>
          </div>

          <div class="bc-section-box"><h4 class="bc-section-title" style="color:var(--accent)">📎 প্রমাণক ডকুমেন্ট আপলোড (যতগুলো মন চায়)</h4>
            <div class="field full" style="margin-bottom:10px"><label>প্রমাণক কাগজপত্র (SSC/HSC সনদ, জন্ম সনদ, পাসপোর্ট, কাবিননামা, জিডি কপি ইত্যাদি):</label><input type="file" id="npc_multiFiles" multiple accept="image/*,.pdf"></div>
            <div id="npc_docSlots"></div>
            <button type="button" class="btn outline btn-sm" id="npc_addDocBtn">+ আরও ডকুমেন্ট স্লট যোগ করুন</button>
            <div id="npc_savedDocs" class="file-chip-list" style="margin-top:10px"></div>
            <div class="field full" style="margin-top:12px"><label>অতিরিক্ত বিবরণ / নোট</label><textarea id="npc_note"></textarea></div>
            <label style="display:flex;gap:8px;align-items:flex-start;margin-top:12px;font-size:12.5px;font-weight:700"><input type="checkbox" id="npc_confirm" style="width:auto;margin-top:3px"><span>আমি সজ্ঞানে ঘোষণা করছি যে, NID সংশোধনের জন্য প্রদত্ত সকল তথ্য ও কাগজপত্র সত্য।</span></label>
          </div>

          <div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" class="btn warn-btn" id="npc_draftBtn">💾 Save Draft</button><button type="submit" class="btn success-btn" id="npc_submitBtn">✅ সংশোধন আবেদন দাখিল করুন →</button></div>
          <div class="msg-box msg-success" id="npc_msgOk"></div><div class="msg-box msg-error" id="npc_msgErr"></div>
        </form>
      </div>

      <!-- TAB 3 & 4: LIST / PAYMENT / A-CHALLAN -->
      <div id="npPane-list" class="admin-box" style="display:none;margin-top:0">
        <div class="filter-bar" style="margin-bottom:12px"><h3 style="margin:0" id="npListTitle">আমার NID আবেদন ও সংশোধন তালিকা</h3><input type="text" id="npCustSearch" class="search-input" placeholder="Search ID, Name, NID No..."></div>
        <div id="npCustAppsList"></div>
      </div>
    </div></div>`;

  $$('#npTabs .tab-btn').forEach(b => b.onclick = () => switchNpTab(b.dataset.nptab));
  $('#npRefreshBtn').onclick = loadCustNidPortalApps;
  $('#npCustSearch').oninput = renderCustNidPortalList;

  $('#np_copyAddr').onchange = e => {
    if (e.target.checked) {
      $('#np_tDiv').value = $('#np_pDiv').value; $('#np_tDist').value = $('#np_pDist').value;
      $('#np_tUpz').value = $('#np_pUpz').value; $('#np_tUnion').value = $('#np_pUnion').value;
      $('#np_tVill').value = $('#np_pVill').value; $('#np_tPost').value = $('#np_pPost').value;
    }
  };

  addNpDocSlot('#np_docSlots'); addNpDocSlot('#npc_docSlots');
  $('#np_addDocBtn').onclick = () => addNpDocSlot('#np_docSlots');
  $('#npc_addDocBtn').onclick = () => addNpDocSlot('#npc_docSlots');

  addNpCorrRow();
  $('#npc_addRowBtn').onclick = () => addNpCorrRow();

  $('#np_prevBtn').onclick = () => goNpStep(Math.max(1, newStep - 1));
  $('#np_nextBtn').onclick = () => {
    $('#np_msgErr').style.display = 'none';
    if (newStep === 1 && (!$('#np_nameBn').value.trim() || !$('#np_nameEn').value.trim() || !$('#np_brn').value.trim() || !$('#np_dob').value || !$('#np_mobile').value.trim())) {
      $('#np_msgErr').style.display = 'block'; $('#np_msgErr').textContent = 'ব্যক্তিগত তথ্যের আবশ্যক (*) ঘরগুলো পূরণ করুন।'; return;
    }
    if (newStep === 2 && (!$('#np_fNameBn').value.trim() || !$('#np_mNameBn').value.trim())) {
      $('#np_msgErr').style.display = 'block'; $('#np_msgErr').textContent = 'পিতা ও মাতার নাম লিখুন।'; return;
    }
    if (newStep === 3 && (!$('#np_pDist').value.trim() || !$('#np_tDist').value.trim())) {
      $('#np_msgErr').style.display = 'block'; $('#np_msgErr').textContent = 'বর্তমান ও স্থায়ী ঠিকানা পূরণ করুন।'; return;
    }
    goNpStep(Math.min(4, newStep + 1));
  };
  $$('#npNewStepper .bc-step-btn').forEach(b => b.onclick = () => goNpStep(Number(b.dataset.s)));

  $('#np_draftBtn').onclick = () => saveNewNidPortal(false);
  $('#npNewForm').onsubmit = e => { e.preventDefault(); saveNewNidPortal(true); };
  $('#npNewFreshBtn').onclick = resetNpNewForm;

  $('#npc_draftBtn').onclick = () => saveCorrNidPortal(false);
  $('#npCorrForm').onsubmit = e => { e.preventDefault(); saveCorrNidPortal(true); };
  $('#npCorrFreshBtn').onclick = resetNpCorrForm;
}

function addNpDocSlot(sel) {
  const wrap = $(sel); if (!wrap) return;
  const r = document.createElement('div');
  r.className = 'order-row';
  r.style.cssText = 'margin-top:8px;padding:10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center';
  r.innerHTML = `<input type="text" class="doc-label" placeholder="ডকুমেন্টের নাম (যেমন: SSC সনদ / জন্ম সনদ)" style="flex:1;min-width:170px;border:1px solid var(--line);border-radius:8px;padding:7px 10px;background:var(--surface2);color:var(--ink)"><input type="file" class="doc-file" accept="image/*,.pdf" style="max-width:220px"><button type="button" class="btn danger btn-sm" onclick="this.parentElement.remove()">✕</button>`;
  wrap.appendChild(r);
}

function addNpCorrRow(data = {}) {
  const wrap = $('#npc_rows'); if (!wrap) return;
  const idx = wrap.children.length + 1;
  const opts = NID_CORR_TOPICS.map(t => `<option value="${EC().esc(t)}" ${data.field===t?'selected':''}>${EC().esc(t)}</option>`).join('');
  const div = document.createElement('div');
  div.className = 'bc-section-box'; div.style.padding = '12px';
  div.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b>সংশোধনের বিষয় #${idx}</b><button type="button" class="btn danger btn-sm" onclick="this.closest('.bc-section-box').remove()">মুছুন</button></div>
    <div class="form-grid">
      <div class="field"><label>বিষয় *</label><select class="ncr-field">${opts}</select></div>
      <div class="field"><label>কারণ *</label><input class="ncr-reason" value="${EC().esc(data.reason||'SSC/জন্ম সনদ অনুযায়ী সংশোধন')}"></div>
      <div class="field"><label>বর্তমান (ভুল) তথ্য *</label><input class="ncr-old" value="${EC().esc(data.oldVal||'')}"></div>
      <div class="field"><label>চাহিত (সঠিক) তথ্য *</label><input class="ncr-new" value="${EC().esc(data.newVal||'')}"></div>
    </div>`;
  wrap.appendChild(div);
}

function goNpStep(s) {
  newStep = s;
  for (let i = 1; i <= 4; i++) {
    $(`#npNewStep${i}`)?.classList.toggle('active', i === s);
    const b = $(`#npNewStepper [data-s="${i}"]`);
    if (b) { b.classList.toggle('active', i === s); b.classList.toggle('done', i < s); }
  }
  $('#np_prevBtn').style.display = s > 1 ? 'inline-flex' : 'none';
  $('#np_nextBtn').style.display = s < 4 ? 'inline-flex' : 'none';
  $('#np_submitBtn').style.display = s === 4 ? 'inline-flex' : 'none';
  if (s === 4) {
    $('#np_summaryBox').innerHTML = `<table class="bc-summary-table">
      <tr><th>নাম</th><td>${EC().esc($('#np_nameBn').value)} / ${EC().esc($('#np_nameEn').value)}</td></tr>
      <tr><th>BRN ও জন্ম তারিখ</th><td>${EC().esc($('#np_brn').value)} · ${EC().esc($('#np_dob').value)}</td></tr>
      <tr><th>পিতা ও মাতা</th><td>${EC().esc($('#np_fNameBn').value)} · ${EC().esc($('#np_mNameBn').value)}</td></tr>
      <tr><th>বর্তমান ঠিকানা</th><td>${EC().esc($('#np_pVill').value)}, ${EC().esc($('#np_pUnion').value)}, ${EC().esc($('#np_pUpz').value)}, ${EC().esc($('#np_pDist').value)}</td></tr>
      <tr><th>স্থায়ী ঠিকানা</th><td>${EC().esc($('#np_tVill').value)}, ${EC().esc($('#np_tUnion').value)}, ${EC().esc($('#np_tUpz').value)}, ${EC().esc($('#np_tDist').value)}</td></tr>
    </table>`;
  }
}

async function gatherNpDocs(mSel, sSel, existing) {
  const list = [...existing];
  for (const f of [...($(mSel)?.files || [])]) list.push(await EC().uploadFile(f));
  if ($(mSel)) $(mSel).value = '';
  for (const r of [...$$(sSel + ' .order-row')]) {
    const f = r.querySelector('.doc-file')?.files?.[0], lbl = r.querySelector('.doc-label')?.value.trim();
    if (f) { const up = await EC().uploadFile(f); list.push({ ...up, name: lbl ? `${lbl} (${up.name})` : up.name }); r.querySelector('.doc-file').value = ''; }
  }
  return list;
}

async function saveNewNidPortal(isFinal) {
  const u = auth.currentUser; if (!u) return;
  $('#np_msgOk').style.display = 'none'; $('#np_msgErr').style.display = 'none';
  if (isFinal && !$('#np_confirmChk').checked) { $('#np_msgErr').style.display = 'block'; $('#np_msgErr').textContent = 'ঘোষণা বক্সে টিক দিন।'; return; }
  const btn = isFinal ? $('#np_submitBtn') : $('#np_draftBtn'), orig = btn.textContent;
  btn.disabled = true; btn.textContent = 'Saving...';
  try {
    if (!$('#np_nameBn').value.trim()) throw new Error('অন্তত বাংলা নাম লিখুন।');
    if ($('#np_photo').files?.[0]) { newPhotoUrl = (await EC().uploadFile($('#np_photo').files[0])).url; $('#np_photo').value = ''; }
    if ($('#np_sign').files?.[0]) { newSignUrl = (await EC().uploadFile($('#np_sign').files[0])).url; $('#np_sign').value = ''; }
    newDocs = await gatherNpDocs('#np_multiFiles', '#np_docSlots', newDocs);

    let docId = $('#npNewDocId').value.trim(); const isNew = !docId;
    if (!docId) docId = 'NIDN-' + Date.now().toString().slice(-6) + Math.random().toString(36).slice(2,5).toUpperCase();
    const appId = isFinal ? ('ECN-' + new Date().getFullYear() + '-' + Math.floor(10000 + Math.random()*89999)) : ('DRAFT-' + docId.slice(-5));

    const payload = {
      docId, applicationId: appId, appType: 'new',
      customerUid: u.uid, customerEmail: u.email || '', customerAccountName: u.displayName || $('#np_nameEn').value.trim(),
      status: isFinal ? 'Pending' : 'Draft', isLocked: isFinal,
      fee: Number(nidFees.nidNewAppFee || 0), paymentStatus: 'Pending',
      photoUrl: newPhotoUrl, signUrl: newSignUrl, documents: newDocs,
      formData: {
        nameBn: $('#np_nameBn').value.trim(), nameEn: $('#np_nameEn').value.trim(), brn: $('#np_brn').value.trim(), dob: $('#np_dob').value,
        birthPlace: $('#np_birthPlace').value.trim(), gender: $('#np_gender').value, blood: $('#np_blood').value, religion: $('#np_religion').value,
        marital: $('#np_marital').value, edu: $('#np_edu').value.trim(), job: $('#np_job').value.trim(), mark: $('#np_mark').value.trim(),
        mobile: $('#np_mobile').value.trim(), email: $('#np_email').value.trim(),
        fNameBn: $('#np_fNameBn').value.trim(), fNameEn: $('#np_fNameEn').value.trim(), fNid: $('#np_fNid').value.trim(), fAlive: $('#np_fAlive').value,
        mNameBn: $('#np_mNameBn').value.trim(), mNameEn: $('#np_mNameEn').value.trim(), mNid: $('#np_mNid').value.trim(), mAlive: $('#np_mAlive').value,
        sName: $('#np_sName').value.trim(), sNid: $('#np_sNid').value.trim(),
        pAddr: `${$('#np_pPost').value.trim()}, ${$('#np_pVill').value.trim()}, ${$('#np_pUnion').value.trim()}, ${$('#np_pUpz').value.trim()}, ${$('#np_pDist').value.trim()}, ${$('#np_pDiv').value.trim()}`,
        tAddr: `${$('#np_tPost').value.trim()}, ${$('#np_tVill').value.trim()}, ${$('#np_tUnion').value.trim()}, ${$('#np_tUpz').value.trim()}, ${$('#np_tDist').value.trim()}, ${$('#np_tDiv').value.trim()}`,
        voterPref: $('#np_voterPref').value, voterArea: $('#np_voterArea').value.trim()
      },
      updatedAtMs: Date.now(), updatedAtText: new Date().toLocaleString()
    };
    if (isFinal) { payload.submittedAtMs = Date.now(); payload.submittedAtText = new Date().toLocaleString(); }
    if (isNew) { payload.completedFiles = []; payload.adminNote = ''; payload.createdAtMs = Date.now(); payload.createdAtText = new Date().toLocaleString(); payload.createdAt = serverTimestamp(); }

    await setDoc(doc(db, 'nidPortalApplications', docId), payload, { merge: true });
    if (isFinal) {
      await EC().sendNotif({ targetRole:'admin', icon:'🏛️', title:`New NID App: ${appId}`, body:`${payload.formData.nameBn} submitted new NID application.`, linkPage:'admin', linkTab:'nidportal', refId:appId });
      resetNpNewForm();
      $('#np_msgOk').style.display = 'block';
      $('#np_msgOk').innerHTML = `🎉 <b>নতুন NID আবেদন জমা হয়েছে!</b> ID: <b>${EC().esc(appId)}</b> · পেমেন্টের জন্য <b>💳 পেমেন্ট ও এ-চালান</b> ট্যাবে যান।`;
    } else {
      $('#npNewDocId').value = docId; $('#npNewFreshBtn').style.display = 'inline-flex';
      $('#np_msgOk').style.display = 'block'; $('#np_msgOk').textContent = `💾 খসড়া সংরক্ষিত হয়েছে! (${appId})`;
    }
    await loadCustNidPortalApps();
  } catch (err) { $('#np_msgErr').style.display = 'block'; $('#np_msgErr').textContent = err.message; }
  finally { btn.disabled = false; btn.textContent = orig; }
}

async function saveCorrNidPortal(isFinal) {
  const u = auth.currentUser; if (!u) return;
  $('#npc_msgOk').style.display = 'none'; $('#npc_msgErr').style.display = 'none';
  const btn = isFinal ? $('#npc_submitBtn') : $('#npc_draftBtn'), orig = btn.textContent;
  btn.disabled = true; btn.textContent = 'Saving...';
  try {
    const nidNo = $('#npc_nidNo').value.trim();
    if (!nidNo || !$('#npc_nameBn').value.trim()) throw new Error('NID নম্বর এবং নাম লিখুন।');
    const items = [...$$('#npc_rows .bc-section-box')].map(r => ({
      field: r.querySelector('.ncr-field').value, oldVal: r.querySelector('.ncr-old').value.trim(),
      newVal: r.querySelector('.ncr-new').value.trim(), reason: r.querySelector('.ncr-reason').value.trim()
    })).filter(x => x.oldVal || x.newVal);
    if (isFinal && !items.length) throw new Error('কমপক্ষে একটি সংশোধনের বিষয় ও সঠিক তথ্য লিখুন।');
    if (isFinal && !$('#npc_confirm').checked) throw new Error('ঘোষণা বক্সে টিক দিন।');

    corrDocs = await gatherNpDocs('#npc_multiFiles', '#npc_docSlots', corrDocs);

    let docId = $('#npCorrDocId').value.trim(); const isNew = !docId;
    if (!docId) docId = 'NIDC-' + Date.now().toString().slice(-6) + Math.random().toString(36).slice(2,5).toUpperCase();
    const appId = isFinal ? ('ECC-' + new Date().getFullYear() + '-' + Math.floor(10000 + Math.random()*89999)) : ('DRAFT-' + docId.slice(-5));

    const payload = {
      docId, applicationId: appId, appType: 'correction',
      customerUid: u.uid, customerEmail: u.email || '', customerAccountName: u.displayName || $('#npc_nameEn').value.trim(),
      status: isFinal ? 'Pending' : 'Draft', isLocked: isFinal,
      fee: Number(nidFees.nidCorrectionFee || 0), paymentStatus: 'Pending',
      documents: corrDocs,
      formData: {
        nidNo, dob: $('#npc_dob').value, nameBn: $('#npc_nameBn').value.trim(), nameEn: $('#npc_nameEn').value.trim(),
        mobile: $('#npc_mobile').value.trim(), category: $('#npc_cat').value, correctionItems: items, note: $('#npc_note').value.trim()
      },
      updatedAtMs: Date.now(), updatedAtText: new Date().toLocaleString()
    };
    if (isFinal) { payload.submittedAtMs = Date.now(); payload.submittedAtText = new Date().toLocaleString(); }
    if (isNew) { payload.completedFiles = []; payload.adminNote = ''; payload.createdAtMs = Date.now(); payload.createdAtText = new Date().toLocaleString(); payload.createdAt = serverTimestamp(); }

    await setDoc(doc(db, 'nidPortalApplications', docId), payload, { merge: true });
    if (isFinal) {
      await EC().sendNotif({ targetRole:'admin', icon:'✏️', title:`NID Correction: ${appId}`, body:`${payload.formData.nameBn} (${nidNo}) requested NID correction.`, linkPage:'admin', linkTab:'nidportal', refId:appId });
      resetNpCorrForm();
      $('#npc_msgOk').style.display = 'block';
      $('#npc_msgOk').innerHTML = `🎉 <b>NID সংশোধনের আবেদন জমা হয়েছে!</b> ID: <b>${EC().esc(appId)}</b>`;
    } else {
      $('#npCorrDocId').value = docId; $('#npCorrFreshBtn').style.display = 'inline-flex';
      $('#npc_msgOk').style.display = 'block'; $('#npc_msgOk').textContent = `💾 খসড়া সংরক্ষিত হয়েছে! (${appId})`;
    }
    await loadCustNidPortalApps();
  } catch (err) { $('#npc_msgErr').style.display = 'block'; $('#npc_msgErr').textContent = err.message; }
  finally { btn.disabled = false; btn.textContent = orig; }
}

function resetNpNewForm() { $('#npNewForm')?.reset(); $('#npNewDocId').value=''; newDocs=[]; newPhotoUrl=''; newSignUrl=''; $('#np_savedDocs').innerHTML=''; $('#npNewFreshBtn').style.display='none'; goNpStep(1); }
function resetNpCorrForm() { $('#npCorrForm')?.reset(); $('#npCorrDocId').value=''; corrDocs=[]; $('#npc_savedDocs').innerHTML=''; $('#npc_rows').innerHTML=''; addNpCorrRow(); $('#npCorrFreshBtn').style.display='none'; }

function switchNpTab(t) {
  activeTab = t;
  $$('#npTabs .tab-btn').forEach(b => b.classList.toggle('active', b.dataset.nptab === t));
  $('#npPane-new').style.display = t === 'new' ? 'block' : 'none';
  $('#npPane-correction').style.display = t === 'correction' ? 'block' : 'none';
  $('#npPane-list').style.display = (t === 'list' || t === 'payment') ? 'block' : 'none';
  if ($('#npListTitle')) $('#npListTitle').textContent = t === 'payment' ? '💳 NID আবেদন ও সংশোধন — পেমেন্ট ও এ-চালান রশিদ' : '📋 আমার NID আবেদনসমূহ';
  if (t === 'list' || t === 'payment') renderCustNidPortalList();
}

async function loadNidPortalFees() {
  try {
    const s = await getDoc(doc(db, 'settings', 'site'));
    if (s.exists()) {
      const d = s.data();
      nidFees.nidNewAppFee = Number(d.nidNewAppFee || 0);
      nidFees.nidCorrectionFee = Number(d.nidCorrectionFee || 0);
      if ($('#npNewFeeNote')) $('#npNewFeeNote').textContent = nidFees.nidNewAppFee > 0 ? `💳 আবেদন ফি: ৳${nidFees.nidNewAppFee} টাকা` : '💳 আবেদন জমা দেওয়ার পর Admin ফি নির্ধারণ করবেন।';
      if ($('#npCorrFeeNote')) $('#npCorrFeeNote').textContent = nidFees.nidCorrectionFee > 0 ? `💳 সংশোধন ফি: ৳${nidFees.nidCorrectionFee} টাকা` : '💳 আবেদন জমা দেওয়ার পর Admin ফি নির্ধারণ করবেন।';
      if ($('#npAdmDefNewFee')) $('#npAdmDefNewFee').value = nidFees.nidNewAppFee;
      if ($('#npAdmDefCorrFee')) $('#npAdmDefCorrFee').value = nidFees.nidCorrectionFee;
    }
  } catch {}
}

async function loadCustNidPortalApps() {
  const u = auth.currentUser; if (!u) return;
  await loadNidPortalFees();
  try {
    const s = await getDocs(query(collection(db, 'nidPortalApplications'), where('customerUid', '==', u.uid)));
    custApps = s.docs.map(d => ({ docId: d.id, ...d.data() })).sort((a,b) => (b.updatedAtMs||0) - (a.updatedAtMs||0));
    if ($('#np_stAll')) {
      $('#np_stAll').textContent = custApps.length;
      $('#np_stNew').textContent = custApps.filter(x => x.appType !== 'correction').length;
      $('#np_stCorr').textContent = custApps.filter(x => x.appType === 'correction').length;
      $('#np_stPend').textContent = custApps.filter(x => x.status === 'Pending' || x.status === 'Under Review').length;
      $('#np_stApp').textContent = custApps.filter(x => x.status === 'Approved').length;
      $('#np_stPaid').textContent = custApps.filter(x => x.paymentStatus === 'Completed').length;
    }
    renderCustNidPortalList();
  } catch {}
}

function renderCustNidPortalList() {
  const box = $('#npCustAppsList'); if (!box) return;
  const q = ($('#npCustSearch')?.value || '').toLowerCase();
  const list = custApps.filter(a => (activeTab === 'payment' ? a.status !== 'Draft' : true) && ((a.applicationId||'') + ' ' + (a.formData?.nameBn||'') + ' ' + (a.formData?.nidNo||'') + ' ' + (a.formData?.brn||'')).toLowerCase().includes(q));

  box.innerHTML = list.length ? list.map(a => {
    const d = a.formData || {}, isCorr = a.appType === 'correction', id = EC().esc(a.docId);
    const fee = Number(a.fee ?? (isCorr ? nidFees.nidCorrectionFee : nidFees.nidNewAppFee) ?? 0);
    const pStat = a.paymentStatus || 'Pending', isPaid = pStat === 'Completed';
    return `<div class="order-row">
      <div class="order-row-top">
        <span><span class="job-tag">${isCorr ? '✏️ NID সংশোধন' : '🏛️ নতুন NID'}</span> <b>${EC().esc(a.applicationId||id)}</b> — ${EC().esc(d.nameBn||'Draft')}</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap"><span class="badge ${a.status==='Approved'?'badge-completed':'badge-pending'}">${EC().esc(a.status)}</span> <span class="badge ${isPaid?'badge-completed':pStat==='Cancelled'?'badge-cancelled':'badge-pending'}">💳 ${EC().esc(pStat)} (৳${fee})</span></div>
      </div>
      <div style="font-size:12px;color:var(--muted)">মোবাইল: ${EC().esc(d.mobile||'-')} · ${isCorr ? `NID: ${EC().esc(d.nidNo)}` : `BRN: ${EC().esc(d.brn)}`}</div>
      ${a.adminNote ? `<div class="order-details-text"><b>Admin Note:</b> ${EC().esc(a.adminNote)}</div>` : ''}
      ${a.completedFiles?.length ? `<div class="file-chip-list">${a.completedFiles.map(f=>`<a class="file-chip delivery" href="${EC().esc(f.url)}" target="_blank">📥 Download: ${EC().esc(f.name)}</a>`).join('')}</div>` : ''}
      ${a.status !== 'Draft' ? (isPaid ? `
        <div class="nid-unlocked-box"><b>✅ পেমেন্ট Completed — আপনার এ-চালান (A-Challan) PDF রশিদ প্রস্তুত!</b>
          <div style="margin-top:8px"><button type="button" class="btn success-btn btn-sm" onclick="npOpenChallan('${id}')">🧾 এ-চালান (A-Challan) PDF ডাউনলোড</button></div>
        </div>` : `
        <div class="nid-pay-lock-box">
          <b>💳 পেমেন্ট স্ট্যাটাস: ${EC().esc(pStat)}</b> — ${fee > 0 ? `ফি: <b>৳ ${fee} টাকা</b>।` : 'Admin ফি নির্ধারণ করবেন।'}
          ${a.paymentProof?.trxId ? `<div style="margin-top:4px;color:var(--accent)">প্রুফ: ${EC().esc(a.paymentProof.method)} · ৳${EC().esc(a.paymentProof.amount)} · TrxID: <b>${EC().esc(a.paymentProof.trxId)}</b></div>` : ''}
          ${pStat !== 'Cancelled' ? `<div style="margin-top:8px"><button type="button" class="btn primary btn-sm" onclick="toggleOrderPayBox('np-${id}')">💳 পেমেন্ট করুন / TrxID দিন</button>
            <div id="paybox-np-${id}" class="pay-inline-box" style="display:none;color:var(--ink)"><div class="form-grid">
              <div class="field"><label>Method</label><select id="nppm-${id}"><option>bKash</option><option>Nagad</option><option>Rocket</option><option>Bank Transfer</option></select></div>
              <div class="field"><label>Amount (৳) *</label><input id="nppa-${id}" type="number" min="1" value="${fee>0?fee:''}"></div>
              <div class="field"><label>Sender No *</label><input id="npps-${id}"></div>
              <div class="field"><label>TrxID *</label><input id="nppt-${id}"></div>
              <div class="field full"><label>Screenshot</label><input id="nppf-${id}" type="file" accept="image/*"></div>
              <div class="field full"><button type="button" class="btn success-btn btn-sm" onclick="npPaySubmit('${id}',this)">Submit Payment →</button></div>
            </div></div></div>` : ''}
        </div>`) : ''}
      <div style="display:flex;gap:8px;margin-top:10px">
        ${!a.isLocked ? `<button type="button" class="btn danger btn-sm" onclick="npDelDraft('${id}')">Delete Draft</button>` : `<button type="button" class="btn outline btn-sm" onclick="npPrintForm('${id}')">🖨️ Application Form PDF</button>`}
      </div>
    </div>`;
  }).join('') : '<p style="font-size:13px;color:var(--muted)">কোনো আবেদন পাওয়া যায়নি।</p>';
}

window.npPaySubmit = async (docId, btn) => {
  const pm=$(`#nppm-${docId}`).value, pa=$(`#nppa-${docId}`).value.trim(), ps=$(`#npps-${docId}`).value.trim(), pt=$(`#nppt-${docId}`).value.trim(), file=$(`#nppf-${docId}`).files?.[0];
  if (!pa || !ps || !pt) { alert('Amount, Sender Number ও TrxID দিন।'); return; }
  btn.disabled = true; btn.textContent = 'Submitting...';
  try {
    let shot = ''; if (file) shot = (await EC().uploadFile(file)).url;
    await updateDoc(doc(db, 'nidPortalApplications', docId), {
      paymentProof: { method: pm, amount: Number(pa), sender: ps, trxId: pt, screenshot: shot, submittedAtText: new Date().toLocaleString() },
      updatedAtMs: Date.now(), updatedAtText: new Date().toLocaleString()
    });
    await EC().sendNotif({ targetRole:'admin', icon:'💳', title:`NID Portal Payment: ${docId}`, body:`${pm} ৳${pa} · TrxID: ${pt}`, linkPage:'admin', linkTab:'nidportal', refId:docId });
    await loadCustNidPortalApps();
  } catch (err) { alert(err.message); } finally { btn.disabled = false; btn.textContent = 'Submit Payment →'; }
};

window.npDelDraft = async docId => { if (!confirm('Delete draft?')) return; await deleteDoc(doc(db, 'nidPortalApplications', docId)); await loadCustNidPortalApps(); };

window.npOpenChallan = docId => {
  const a = admApps.find(x => x.docId === docId) || custApps.find(x => x.docId === docId); if (!a) return;
  const d = a.formData || {}, isCorr = a.appType === 'correction';
  EC().openChallanModal({
    appId: a.applicationId || a.docId, challanNo: a.challanNo || '',
    economicCode: isCorr ? '1-0601-0001-2685' : '1-0601-0001-2681',
    payerName: d.nameEn || d.nameBn || a.customerAccountName,
    mobile: d.mobile || '-', email: d.email || a.customerEmail, refNo: d.nidNo || d.brn || '-',
    serviceTitle: isCorr ? 'জাতীয় পরিচয়পত্র (NID) তথ্য সংশোধন ফি' : 'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন ফি',
    amount: a.fee ?? a.paymentProof?.amount ?? 0,
    method: a.paymentProof?.method || 'Online / Cash', sender: a.paymentProof?.sender || '-',
    trxId: a.paymentProof?.trxId || 'Verified by Admin',
    verifiedAt: a.paymentVerifiedAt || a.updatedAtText, verifiedBy: a.paymentVerifiedBy || 'Admin'
  });
};

window.npPrintForm = docId => {
  const a = admApps.find(x => x.docId === docId) || custApps.find(x => x.docId === docId); if (!a) return;
  const d = a.formData || {}, isCorr = a.appType === 'correction';
  const w = window.open('', '_blank'); if (!w) { alert('Popup allow করুন।'); return; }
  const body = isCorr
    ? `<p><b>NID নং:</b> ${EC().esc(d.nidNo)} · <b>জন্ম তারিখ:</b> ${EC().esc(d.dob)} · <b>ধরন:</b> ${EC().esc(d.category)}</p>
       <p><b>নাম:</b> ${EC().esc(d.nameBn)} (${EC().esc(d.nameEn)}) · <b>মোবাইল:</b> ${EC().esc(d.mobile)}</p>
       <table><thead><tr><th>বিষয়</th><th>বর্তমান তথ্য</th><th>সংশোধিত তথ্য</th><th>কারণ</th></tr></thead><tbody>${(d.correctionItems||[]).map(c=>`<tr><td>${EC().esc(c.field)}</td><td>${EC().esc(c.oldVal)}</td><td><b>${EC().esc(c.newVal)}</b></td><td>${EC().esc(c.reason)}</td></tr>`).join('')}</tbody></table>`
    : `<table><tr><th>নাম</th><td>${EC().esc(d.nameBn)} / ${EC().esc(d.nameEn)}</td></tr><tr><th>BRN ও জন্ম তারিখ</th><td>${EC().esc(d.brn)} · ${EC().esc(d.dob)}</td></tr><tr><th>পিতা ও মাতা</th><td>${EC().esc(d.fNameBn)} · ${EC().esc(d.mNameBn)}</td></tr><tr><th>বর্তমান ঠিকানা</th><td>${EC().esc(d.pAddr)}</td></tr><tr><th>স্থায়ী ঠিকানা</th><td>${EC().esc(d.tAddr)}</td></tr></table>`;
  w.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${EC().esc(a.applicationId||docId)}</title><link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;600;700&display=swap" rel="stylesheet"><style>@page{size:A4;margin:12mm}body{font-family:'Noto Sans Bengali',Arial,sans-serif;font-size:12px}table{width:100%;border-collapse:collapse;margin:10px 0}th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left}th{background:#f1f5f9}@media print{.np{display:none}}</style></head><body><div class="np"><button onclick="window.print()">🖨️ Print / Save PDF</button></div><h2>${isCorr ? 'জাতীয় পরিচয়পত্র তথ্য সংশোধন ফর্ম-২' : 'নতুন ভোটার / NID নিবন্ধন আবেদন'} (${EC().esc(a.applicationId||docId)})</h2><p>Status: ${EC().esc(a.status)} · Payment: ${EC().esc(a.paymentStatus||'Pending')} (৳${Number(a.fee||0)})</p>${body}</body></html>`);
  w.document.close();
};

/* ADMIN TAB FOR NID PORTAL */
function injectAdminNidPortalTab() {
  const birthAdmBtn = $('#adminSectionTabs [data-atab="birth"]');
  if (birthAdmBtn && !$('#adminSectionTabs [data-atab="nidportal"]')) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'tab-btn'; b.dataset.atab = 'nidportal';
    b.innerHTML = '🏛️ NID Portal';
    b.onclick = () => switchToAdminNidPortal(b);
    birthAdmBtn.after(b);
  }
  if (!$('#adminTab-nidportal')) {
    const div = document.createElement('div');
    div.id = 'adminTab-nidportal';
    div.style.display = 'none';
    $('#adminTab-birth')?.after(div);
  }
  const origSwitch = window.switchAdminTab;
  if (origSwitch && !window.__admNidPortalWrapped) {
    window.__admNidPortalWrapped = true;
    window.switchAdminTab = (tab, btn) => {
      if (tab === 'nidportal') { switchToAdminNidPortal(btn); return; }
      $('#adminTab-nidportal').style.display = 'none';
      origSwitch(tab, btn);
    };
  }
  renderAdminNidPortalHtml();
}

function switchToAdminNidPortal(btn) {
  $$('#adminSectionTabs .tab-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  ['orders','birth','nid','services','chats','staff','visitors','jobs','settings','superadmin'].forEach(t => { const el=$('#adminTab-'+t); if(el)el.style.display='none'; });
  $('#adminTab-nidportal').style.display = 'block';
  loadAdminNidPortalApps();
}

function renderAdminNidPortalHtml() {
  const box = $('#adminTab-nidportal'); if (!box) return;
  box.innerHTML = `
    <div class="admin-box" style="margin-top:0;margin-bottom:16px">
      <h4 style="margin:0 0 10px">💳 NID Portal — আলাদা ফি সেটিং (Admin Editable)</h4>
      <div class="form-grid">
        <div class="field"><label>নতুন NID আবেদন ফি (৳ BDT)</label><input type="number" id="npAdmDefNewFee" min="0" placeholder="যেমন: 150"></div>
        <div class="field"><label>NID সংশোধন ফি (৳ BDT)</label><input type="number" id="npAdmDefCorrFee" min="0" placeholder="যেমন: 300"></div>
        <div class="field full"><button type="button" class="btn primary btn-sm" id="npSaveDefFeesBtn">💾 Save NID Portal Fees</button></div>
      </div>
    </div>
    <div class="admin-box" style="margin-top:0">
      <div class="filter-bar" style="margin-bottom:12px">
        <div class="tabs" id="npAdmTabs">
          <button type="button" class="tab-btn active" data-t="all">All</button>
          <button type="button" class="tab-btn" data-t="new">🏛️ নতুন NID</button>
          <button type="button" class="tab-btn" data-t="correction">✏️ সংশোধন</button>
          <button type="button" class="tab-btn" data-t="pay_pending">💳 Pending Payment</button>
          <button type="button" class="tab-btn" data-t="Completed">✅ Paid (A-Challan)</button>
        </div>
        <div style="display:flex;gap:8px"><input type="text" id="npAdmSearch" class="search-input" placeholder="Search ID, Name, NID, TrxID..."><button type="button" class="btn outline btn-sm" id="npAdmRefBtn">↻ Refresh</button></div>
      </div>
      <div id="npAdmList"></div>
    </div>`;

  $('#npSaveDefFeesBtn').onclick = async () => {
    const f1 = Number($('#npAdmDefNewFee').value || 0), f2 = Number($('#npAdmDefCorrFee').value || 0);
    await setDoc(doc(db, 'settings', 'site'), { nidNewAppFee: f1, nidCorrectionFee: f2 }, { merge: true });
    nidFees = { nidNewAppFee: f1, nidCorrectionFee: f2 };
    alert(`✅ সেভ হয়েছে! নতুন NID: ৳${f1}, সংশোধন: ৳${f2}`);
  };
  $$('#npAdmTabs .tab-btn').forEach(b => b.onclick = () => {
    $$('#npAdmTabs .tab-btn').forEach(x => x.classList.remove('active')); b.classList.add('active');
    admFilter = b.dataset.t; renderAdminNidPortalList();
  });
  $('#npAdmSearch').oninput = renderAdminNidPortalList;
  $('#npAdmRefBtn').onclick = loadAdminNidPortalApps;
}

async function loadAdminNidPortalApps() {
  if (!['staff','admin','superadmin'].includes(currentRole)) return;
  await loadNidPortalFees();
  try {
    const s = await getDocs(collection(db, 'nidPortalApplications'));
    admApps = s.docs.map(d => ({ docId: d.id, ...d.data() })).sort((a,b) => (b.updatedAtMs||0) - (a.updatedAtMs||0));
    renderAdminNidPortalList();
  } catch {}
}

function renderAdminNidPortalList() {
  const box = $('#npAdmList'); if (!box) return;
  const q = ($('#npAdmSearch')?.value || '').toLowerCase(), isAdm = ['admin','superadmin'].includes(currentRole);
  const list = admApps.filter(a => {
    const isCorr = a.appType === 'correction', pStat = a.paymentStatus || 'Pending';
    const ok = admFilter === 'all' ? true : admFilter === 'new' ? !isCorr : admFilter === 'correction' ? isCorr : admFilter === 'pay_pending' ? pStat === 'Pending' : pStat === 'Completed';
    return ok && ((a.applicationId||'') + ' ' + (a.formData?.nameBn||'') + ' ' + (a.formData?.nidNo||'') + ' ' + (a.paymentProof?.trxId||'')).toLowerCase().includes(q);
  });

  box.innerHTML = list.length ? list.map(a => {
    const d = a.formData || {}, id = EC().esc(a.docId), isCorr = a.appType === 'correction';
    const fee = Number(a.fee ?? (isCorr ? nidFees.nidCorrectionFee : nidFees.nidNewAppFee) ?? 0);
    return `<div class="order-row">
      <div class="order-row-top">
        <span><span class="job-tag">${isCorr ? '✏️ সংশোধন' : '🏛️ নতুন NID'}</span> <b>${EC().esc(a.applicationId||id)}</b> — ${EC().esc(d.nameBn||'Draft')}</span>
        <div style="display:flex;gap:6px"><span class="badge ${a.status==='Approved'?'badge-completed':'badge-pending'}">${EC().esc(a.status)}</span> <span class="badge ${a.paymentStatus==='Completed'?'badge-completed':'badge-pending'}">💳 ${EC().esc(a.paymentStatus||'Pending')} (৳${fee})</span></div>
      </div>
      <div><b>Customer:</b> ${EC().esc(a.customerAccountName||'-')} · <b>Mobile:</b> ${EC().esc(d.mobile||'-')} · ${isCorr ? `NID: ${EC().esc(d.nidNo)}` : `BRN: ${EC().esc(d.brn)}`}</div>
      ${a.paymentProof?.trxId ? `<div class="pay-inline-box" style="margin:6px 0"><b>💳 Proof:</b> ${EC().esc(a.paymentProof.method)} · ৳${EC().esc(a.paymentProof.amount)} · From: ${EC().esc(a.paymentProof.sender)} · TrxID: <b>${EC().esc(a.paymentProof.trxId)}</b> ${a.paymentProof.screenshot?`· <a href="${EC().esc(a.paymentProof.screenshot)}" target="_blank">Screenshot ↗</a>`:''}</div>` : ''}
      ${a.documents?.length ? `<div class="file-chip-list">${a.documents.map(f=>`<a class="file-chip" href="${EC().esc(f.url)}" target="_blank">📎 ${EC().esc(f.name)}</a>`).join('')}</div>` : ''}
      ${isAdm ? `<div class="admin-controls">
        <label style="font-size:11px;font-weight:800">Fee (৳):</label><input type="number" id="npf-${id}" value="${fee}" min="0" style="width:85px">
        <label style="font-size:11px;font-weight:800">Pay:</label><select id="npp-${id}"><option value="Pending" ${a.paymentStatus==='Pending'?'selected':''}>Pending</option><option value="Completed" ${a.paymentStatus==='Completed'?'selected':''}>Completed</option><option value="Cancelled" ${a.paymentStatus==='Cancelled'?'selected':''}>Cancelled</option></select>
        <label style="font-size:11px;font-weight:800">App:</label><select id="nps-${id}"><option ${a.status==='Pending'?'selected':''}>Pending</option><option ${a.status==='Under Review'?'selected':''}>Under Review</option><option ${a.status==='Approved'?'selected':''}>Approved</option><option ${a.status==='Rejected'?'selected':''}>Rejected</option></select>
        <input id="npn-${id}" value="${EC().esc(a.adminNote||'')}" placeholder="Admin note..." style="flex:1;min-width:130px">
        <button type="button" class="btn primary btn-sm" onclick="npAdmSave('${id}',this)">💾 Save</button>
      </div>` : ''}
      <div class="admin-controls">
        <button type="button" class="btn outline btn-sm" onclick="npPrintForm('${id}')">🖨️ Form PDF</button>
        <button type="button" class="btn success-btn btn-sm" onclick="npOpenChallan('${id}')">🧾 A-Challan PDF</button>
        <input type="file" id="npcf-${id}" style="max-width:190px"><button type="button" class="btn success-btn btn-sm" onclick="npAdmUploadWork('${id}',this)">📤 Upload Work</button>
        ${isAdm ? `<button type="button" class="btn danger btn-sm" onclick="npAdmDel('${id}')">Delete</button>` : ''}
      </div>
    </div>`;
  }).join('') : '<p style="font-size:13px;color:var(--muted)">No applications.</p>';
}

window.npAdmSave = async (docId, btn) => {
  btn.disabled = true;
  try {
    const a = admApps.find(x => x.docId === docId);
    const fee = Number($(`#npf-${docId}`).value || 0), pStat = $(`#npp-${docId}`).value, st = $(`#nps-${docId}`).value, note = $(`#npn-${docId}`).value.trim();
    const upd = { fee, paymentStatus: pStat, status: st, adminNote: note, updatedAtMs: Date.now(), updatedAtText: new Date().toLocaleString() };
    if (pStat === 'Completed' && !a?.challanNo) {
      upd.challanNo = 'ACH-' + new Date().getFullYear() + '-' + Math.floor(100000 + Math.random()*899999);
      upd.paymentVerifiedAt = new Date().toLocaleString();
      upd.paymentVerifiedBy = auth.currentUser?.email || 'Admin';
    }
    await updateDoc(doc(db, 'nidPortalApplications', docId), upd);
    if (a?.customerUid) await EC().sendNotif({ targetRole:'user', targetUid:a.customerUid, icon:pStat==='Completed'?'🧾':'🏛️', title:`NID Portal ${a.applicationId||docId}: ${st}`, body:`Payment: ${pStat} (৳${fee})${note?' · '+note:''}`, linkPage:'nidportal', refId:docId });
    await loadAdminNidPortalApps();
  } catch (err) { alert(err.message); } finally { btn.disabled = false; }
};

window.npAdmUploadWork = async (docId, btn) => {
  const f = $(`#npcf-${docId}`)?.files?.[0]; if (!f) { alert('ফাইল বাছাই করুন'); return; }
  btn.disabled = true;
  try {
    const up = await EC().uploadFile(f), a = admApps.find(x => x.docId === docId);
    await updateDoc(doc(db, 'nidPortalApplications', docId), { completedFiles: [...(a?.completedFiles||[]), up], status: 'Approved', updatedAtMs: Date.now() });
    await loadAdminNidPortalApps();
  } catch (err) { alert(err.message); } finally { btn.disabled = false; }
};
window.npAdmDel = async docId => { if (!confirm('Delete?')) return; await deleteDoc(doc(db, 'nidPortalApplications', docId)); await loadAdminNidPortalApps(); };

injectNavAndPage();
renderNidPortalCustomerHtml();

onAuthStateChanged(auth, async user => {
  currentRole = 'customer';
  if (user) {
    try { const ad = await getDoc(doc(db, 'admins', user.uid)); if (ad.exists()) currentRole = ad.data().role || 'admin'; } catch {}
    await loadCustNidPortalApps();
    if (['staff','admin','superadmin'].includes(currentRole)) { injectAdminNidPortalTab(); await loadAdminNidPortalApps(); }
    if (location.hash === '#nidportal') window.openPage('nidportal', false);
  }
});