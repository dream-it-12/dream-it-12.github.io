import { getApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getFirestore, addDoc, collection } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const CLOUD_NAME = "ndl3aglv";
const UPLOAD_PRESET = "dreamit_uploads";

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const toBn = s => String(s ?? '').replace(/[0-9]/g, d => '০১২৩৪৫৬৭৮৯'[d]);

export async function uploadFile(file) {
  if (file.size > 10 * 1024 * 1024) throw new Error(`File "${file.name}" exceeds 10MB limit.`);
  const fd = new FormData();
  fd.append('file', file);
  fd.append('upload_preset', UPLOAD_PRESET);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`, { method: 'POST', body: fd });
  const d = await res.json();
  if (!res.ok || !d.secure_url) throw new Error(d.error?.message || 'Upload failed');
  return { name: file.name, url: d.secure_url, size: file.size };
}

export async function sendNotif({ targetRole='user', targetUid=null, title='', body='', icon='🔔', linkPage='home', linkTab='', refId='' }) {
  try {
    const db = getFirestore(getApp());
    await addDoc(collection(db, 'notifications'), {
      targetRole, targetUid, title, body, icon, linkPage, linkTab, refId,
      read: false, createdAtMs: Date.now(),
      createdAtText: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
  } catch {}
}

export function amountToWordsEn(num) {
  num = Math.floor(Number(num) || 0);
  if (num === 0) return 'Zero Taka Only';
  const a = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
  const b = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
  const conv = n => {
    if (n < 20) return a[n];
    if (n < 100) return b[Math.floor(n/10)] + (n%10 ? ' ' + a[n%10] : '');
    if (n < 1000) return a[Math.floor(n/100)] + ' Hundred' + (n%100 ? ' ' + conv(n%100) : '');
    if (n < 100000) return conv(Math.floor(n/1000)) + ' Thousand' + (n%1000 ? ' ' + conv(n%1000) : '');
    return conv(Math.floor(n/100000)) + ' Lakh' + (n%100000 ? ' ' + conv(n%100000) : '');
  };
  return conv(num).trim() + ' Taka Only';
}

export function buildChallanHtml(c) {
  const challanNo = c.challanNo || ('ACH-' + new Date().getFullYear() + '-' + String(c.appId || '00000').replace(/[^A-Z0-9]/gi,'').slice(-6));
  const amt = Number(c.amount || 0);
  const dateStr = c.verifiedAt || c.paidAt || new Date().toLocaleString();
  const ecoCode = c.economicCode || '1-2701-0001-2031';
  const sealSvg = `<svg viewBox="0 0 100 100" style="width:52px;height:52px"><circle cx="50" cy="50" r="46" fill="#006a4e" stroke="#b91c1c" stroke-width="3"/><circle cx="50" cy="50" r="36" fill="#fff"/><circle cx="50" cy="50" r="26" fill="#dc2626"/><text x="50" y="54" font-size="11" font-weight="700" text-anchor="middle" fill="#fff">BD GOV</text></svg>`;
  return `<div id="echallanRenderTarget" style="width:190mm;background:#fff;color:#111827;padding:12mm;margin:auto;font-family:'Noto Sans Bengali','Hind Siliguri',Arial,sans-serif;border:1.5px solid #0f172a;box-sizing:border-box;font-size:12px;line-height:1.5">
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #065f46;padding-bottom:10px;margin-bottom:12px">
      <div style="display:flex;align-items:center;gap:10px">
        ${sealSvg}
        <div>
          <div style="font-size:16px;font-weight:700;color:#065f46">গণপ্রজাতন্ত্রী বাংলাদেশ সরকার</div>
          <div style="font-size:12.5px;font-weight:700;color:#1e293b">অর্থ বিভাগ, অর্থ মন্ত্রণালয় — স্বয়ংক্রিয় চালান সিস্টেম (A-Challan)</div>
          <div style="font-size:11px;color:#475569">Automated Challan Receipt · ${esc(c.centerName || 'DREAM IT Digital Service Center')}</div>
        </div>
      </div>
      <div style="text-align:right">
        <div style="display:inline-block;padding:4px 10px;border:1.5px solid #059669;color:#059669;font-weight:900;border-radius:6px;font-size:11px">✓ PAID & VERIFIED</div>
        <div style="font-size:11px;color:#475569;margin-top:4px">Print: ${esc(new Date().toLocaleDateString())}</div>
      </div>
    </div>

    <div style="background:#ecfdf5;border:1px solid #a7f3d0;padding:8px 12px;border-radius:6px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:12px">
      <span><b>এ-চালান নং (Challan No):</b> ${esc(challanNo)}</span>
      <span><b>আবেদন আইডি (App ID):</b> ${esc(c.appId)}</span>
      <span><b>অর্থনৈতিক কোড:</b> ${esc(ecoCode)}</span>
    </div>

    <table style="width:100%;border-collapse:collapse;margin-bottom:12px">
      <tr><th style="border:1px solid #cbd5e1;background:#f8fafc;padding:7px 10px;text-align:left;width:30%">জমাকারীর নাম (Depositor)</th><td style="border:1px solid #cbd5e1;padding:7px 10px"><b>${esc(c.payerName)}</b></td></tr>
      <tr><th style="border:1px solid #cbd5e1;background:#f8fafc;padding:7px 10px;text-align:left">মোবাইল / ইমেইল</th><td style="border:1px solid #cbd5e1;padding:7px 10px">${esc(c.mobile || '-')} · ${esc(c.email || '-')}</td></tr>
      <tr><th style="border:1px solid #cbd5e1;background:#f8fafc;padding:7px 10px;text-align:left">পরিচিতি নম্বর (NID / BRN)</th><td style="border:1px solid #cbd5e1;padding:7px 10px">${esc(c.refNo || '-')}</td></tr>
      <tr><th style="border:1px solid #cbd5e1;background:#f8fafc;padding:7px 10px;text-align:left">সেবার খাত ও বিবরণ</th><td style="border:1px solid #cbd5e1;padding:7px 10px"><b>${esc(c.serviceTitle)}</b></td></tr>
      <tr><th style="border:1px solid #cbd5e1;background:#f8fafc;padding:7px 10px;text-align:left">জমার মাধ্যম ও TrxID</th><td style="border:1px solid #cbd5e1;padding:7px 10px">${esc(c.method || 'Online MFS')} · Sender: ${esc(c.sender || '-')} · TrxID: <b>${esc(c.trxId || 'Verified by Admin')}</b></td></tr>
      <tr><th style="border:1px solid #cbd5e1;background:#f8fafc;padding:7px 10px;text-align:left">জমা ও যাচাইয়ের তারিখ</th><td style="border:1px solid #cbd5e1;padding:7px 10px">${esc(dateStr)}</td></tr>
    </table>

    <table style="width:100%;border-collapse:collapse;margin-bottom:14px">
      <thead><tr style="background:#065f46;color:#fff"><th style="border:1px solid #065f46;padding:7px 10px;text-align:left">ক্রমিক</th><th style="border:1px solid #065f46;padding:7px 10px;text-align:left">জমার বিবরণ</th><th style="border:1px solid #065f46;padding:7px 10px;text-align:right">পরিমাণ (টাকা)</th></tr></thead>
      <tbody>
        <tr><td style="border:1px solid #cbd5e1;padding:7px 10px">০১</td><td style="border:1px solid #cbd5e1;padding:7px 10px">${esc(c.serviceTitle)} (সরকারি ও সার্ভিস ফি)</td><td style="border:1px solid #cbd5e1;padding:7px 10px;text-align:right"><b>৳ ${amt.toFixed(2)}</b></td></tr>
        <tr style="background:#f8fafc"><td colspan="2" style="border:1px solid #cbd5e1;padding:7px 10px"><b>কথায় (In Words):</b> ${esc(amountToWordsEn(amt))}</td><td style="border:1px solid #cbd5e1;padding:7px 10px;text-align:right"><b>মোট: ৳ ${amt.toFixed(2)}</b></td></tr>
      </tbody>
    </table>

    <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:18px;padding-top:10px;border-top:1px dashed #94a3b8;font-size:11px;color:#475569">
      <div>
        <div>এই রশিদটি সিস্টেম দ্বারা স্বয়ংক্রিয়ভাবে তৈরি (System Generated A-Challan Receipt)।</div>
        <div>যাচাইকৃত: <b>${esc(c.verifiedBy || 'Admin')}</b> · Challan ID: <b>${esc(challanNo)}</b></div>
      </div>
      <div style="text-align:center">
        <div style="border:2px solid #059669;color:#059669;padding:4px 12px;border-radius:6px;font-weight:900;font-size:11px;margin-bottom:4px">ELECTRONICALLY VERIFIED</div>
        <div>অনুমোদিত স্বাক্ষর</div>
      </div>
    </div>
  </div>`;
}

export function openChallanModal(c) {
  const modal = document.querySelector('#bcDetailModal');
  document.querySelector('#bcModalTitle').textContent = `🧾 অটো এ-চালান রশিদ (A-Challan) — ${c.appId}`;
  document.querySelector('#bcModalBody').innerHTML = `
    <div style="overflow-x:auto;background:#e2e8f0;padding:12px;border-radius:10px">${buildChallanHtml(c)}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
      <button type="button" class="btn primary btn-sm" id="achModalDlBtn">📥 Download A-Challan PDF</button>
      <button type="button" class="btn success-btn btn-sm" id="achModalPrBtn">🖨️ Print A-Challan</button>
    </div>`;
  modal.classList.add('open');
  document.querySelector('#achModalDlBtn').onclick = function() { downloadChallanPdf(c, this); };
  document.querySelector('#achModalPrBtn').onclick = function() { printChallanPdf(c); };
}

export async function downloadChallanPdf(c, btn) {
  const orig = btn ? btn.textContent : '';
  if (btn) { btn.disabled = true; btn.textContent = 'Generating PDF...'; }
  try {
    if (!window.html2canvas || !window.jspdf?.jsPDF) { printChallanPdf(c); return; }
    const holder = document.createElement('div');
    holder.style.cssText = 'position:fixed;left:-9999px;top:0;width:210mm;background:#fff;';
    holder.innerHTML = buildChallanHtml(c);
    document.body.appendChild(holder);
    await new Promise(r => setTimeout(r, 150));
    const canvas = await window.html2canvas(holder.querySelector('#echallanRenderTarget'), { scale: 2.5, useCORS: true, backgroundColor: '#fff' });
    const img = canvas.toDataURL('image/png');
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const w = 190, h = (canvas.height * w) / canvas.width;
    pdf.addImage(img, 'PNG', 10, 12, w, h);
    pdf.save(`A-Challan_${c.appId || 'Receipt'}.pdf`);
    holder.remove();
  } catch { printChallanPdf(c); }
  finally { if (btn) { btn.disabled = false; btn.textContent = orig; } }
}

export function printChallanPdf(c) {
  const w = window.open('', '_blank'); if (!w) { alert('Popup allow করুন।'); return; }
  w.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>A-Challan_${esc(c.appId)}</title><link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;600;700&display=swap" rel="stylesheet"><style>@page{size:A4;margin:10mm}body{margin:0;padding:10px}@media print{.np{display:none}}</style></head><body><div class="np" style="text-align:center;margin-bottom:10px"><button onclick="window.print()" style="padding:8px 16px;background:#065f46;color:#fff;border:0;border-radius:6px;cursor:pointer;font-weight:700">🖨️ Print / Save PDF</button></div>${buildChallanHtml(c)}</body></html>`);
  w.document.close();
}

window.DREAM_ECHALLAN = { esc, toBn, uploadFile, sendNotif, openChallanModal, downloadChallanPdf, printChallanPdf };