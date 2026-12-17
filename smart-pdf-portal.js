import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, getDoc, doc, query, where, updateDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { PDFDocument, StandardFonts, rgb } from "https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm";

const firebaseConfig = {
  apiKey: "AIzaSyAgn1KIcBGH7tIPJqerAvCUi2Ng5wmgyyk",
  authDomain: "dream-it-service.firebaseapp.com",
  projectId: "dream-it-service",
  storageBucket: "dream-it-service.firebasestorage.app",
  messagingSenderId: "215091290300",
  appId: "1:215091290300:web:74729ad5610fd662eef0b9"
};
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app), db = getFirestore(app);
const CLOUDINARY_CLOUD_NAME = "ndl3aglv", CLOUDINARY_UPLOAD_PRESET = "dreamit_uploads";
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let currentUser=null, role='customer', editingTemplate=null, editorFields=[], detectedPageInfo=[];

async function isPrivileged(user) {
  if(!user) return false;
  try { const a=await getDoc(doc(db,'admins',user.uid)); role=a.exists()?(a.data().role||'admin'):'customer'; return ['staff','admin','superadmin'].includes(role); }
  catch { role='customer'; return false; }
}
function setMsg(id,msg,error=false){ const el=$(id); if(el){el.textContent=msg;el.style.color=error?'var(--danger)':'var(--muted)';}}
async function cloudUpload(file, max=25*1024*1024){
  if(file.size>max) throw new Error('ফাইলের আকার ২৫ MB-এর বেশি হতে পারবে না।');
  const fd=new FormData(); fd.append('file',file); fd.append('upload_preset',CLOUDINARY_UPLOAD_PRESET);
  const r=await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`,{method:'POST',body:fd});
  const d=await r.json(); if(!r.ok||!d.secure_url) throw new Error(d.error?.message||'Cloudinary upload failed. Upload preset-এ PDF/Raw upload অনুমোদিত কি না যাচাই করুন।');
  return {url:d.secure_url,publicId:d.public_id||'',name:file.name,size:file.size};
}
async function loadPdfJs(){
  const pdfjs = await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/pdf.worker.mjs';
  return pdfjs;
}
async function extractPdf(file){
  const pdfjs=await loadPdfJs(), bytes=new Uint8Array(await file.arrayBuffer());
  const pdf=await pdfjs.getDocument({data:bytes}).promise, pages=[];
  for(let n=1;n<=pdf.numPages;n++){
    const page=await pdf.getPage(n), vp=page.getViewport({scale:1}), content=await page.getTextContent();
    const items=content.items.filter(x=>x.str?.trim()).map(x=>{
      const tr=pdfjs.Util.transform(vp.transform,x.transform);
      return {text:x.str,x:tr[4],y:vp.height-tr[5],width:x.width||100,height:Math.hypot(tr[2],tr[3])||12};
    });
    pages.push({page:n,width:vp.width,height:vp.height,items});
  }
  return pages;
}
function detectFields(pages){
  const patterns=[
    ['Applicant Name',/applicant\s*name|name\s*of\s*applicant|full\s*name/i],
    ["Father's Name",/father'?s?\s*name/i],["Mother's Name",/mother'?s?\s*name/i],
    ['Date of Birth',/date\s*of\s*birth|birth\s*date/i],['Address',/\baddress\b/i],
    ['Mobile Number',/mobile|phone|contact\s*no/i],['Email',/\be-?mail\b/i],
    ['NID Number',/\bnid\b|national\s*id/i],['Passport Number',/passport\s*no/i],['Gender',/\bgender\b|\bsex\b/i]
  ];
  const fields=[];
  for(const [label,re] of patterns){
    for(const pg of pages){
      const hit=pg.items.find(x=>re.test(x.text));
      if(hit){fields.push({id:crypto.randomUUID(),label,type:label==='Date of Birth'?'date':'text',required:false,
        position:{page:pg.page,x:Math.min(pg.width-160,hit.x+hit.width+8),y:Math.min(pg.height-24,hit.y+2),width:150,height:18},fontSize:10});break;}
    }
  }
  return fields;
}
async function tryOcr(file){
  try{
    const pdfjs=await loadPdfJs(), bytes=new Uint8Array(await file.arrayBuffer()), pdf=await pdfjs.getDocument({data:bytes}).promise;
    const script=document.createElement('script'); script.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js'; document.head.appendChild(script);
    await new Promise((ok,fail)=>{script.onload=ok;script.onerror=fail;});
    if(!window.Tesseract) return [];
    const worker=await window.Tesseract.createWorker('eng');
    const pages=[];
    for(let n=1;n<=Math.min(pdf.numPages,3);n++){
      const p=await pdf.getPage(n), vp=p.getViewport({scale:1.5}), canvas=document.createElement('canvas');
      canvas.width=vp.width;canvas.height=vp.height;await p.render({canvasContext:canvas.getContext('2d'),viewport:vp}).promise;
      const {data}=await worker.recognize(canvas);
      pages.push({page:n,width:vp.width/1.5,height:vp.height/1.5,items:(data.words||[]).map(w=>({text:w.text,x:w.bbox.x0/1.5,y:w.bbox.y0/1.5,width:(w.bbox.x1-w.bbox.x0)/1.5,height:(w.bbox.y1-w.bbox.y0)/1.5}))});
    }
    await worker.terminate();return pages;
  }catch(e){console.warn('OCR unavailable',e);return [];}
}
function renderEditor(){
  const el=$('spfFieldEditor'); if(!el)return;
  if(!editorFields.length){el.innerHTML='<p class="muted">কোনো ফিল্ড পাওয়া যায়নি। Add Field দিয়ে ফিল্ড যোগ করুন।</p>';return;}
  el.innerHTML=`<h3>Detected / Manual Fields (${editorFields.length})</h3>
  <div class="spf-field-row" style="font-size:11px;font-weight:800;color:var(--muted)"><span>Field Label</span><span>Page</span><span>X</span><span>Y</span><span>Width</span><span>Required</span></div>`+
  editorFields.map((f,i)=>`<div class="spf-field-row">
    <input class="spf-wide" data-i="${i}" data-k="label" value="${esc(f.label)}" aria-label="Field label">
    <input data-i="${i}" data-k="page" type="number" min="1" value="${Number(f.position?.page||1)}" title="Page">
    <input data-i="${i}" data-k="x" type="number" value="${Math.round(f.position?.x||50)}" title="X position">
    <input data-i="${i}" data-k="y" type="number" value="${Math.round(f.position?.y||100)}" title="Y position">
    <input data-i="${i}" data-k="width" type="number" value="${Math.round(f.position?.width||150)}" title="Text width">
    <input data-i="${i}" data-k="required" type="checkbox" ${f.required?'checked':''} title="Required">
  </div>`).join('');
  el.querySelectorAll('input').forEach(inp=>inp.addEventListener('change',()=>{
    const f=editorFields[Number(inp.dataset.i)], k=inp.dataset.k;
    if(k==='required') f.required=inp.checked;
    else if(k==='page'||k==='x'||k==='y'||k==='width') {
      if(k==='page') f.position.page=Number(inp.value);
      else f.position[k]=Number(inp.value);
    } else f.label=inp.value;
  }));
}
async function uploadAndDetect(){
  if(!currentUser||!['admin','superadmin'].includes(role))return alert('শুধু Admin PDF template upload করতে পারবেন।');
  const file=$('spfPdfFile')?.files?.[0], title=$('spfTitle')?.value.trim();
  if(!file||file.type!=='application/pdf'&&!file.name.toLowerCase().endsWith('.pdf'))return setMsg('spfUploadStatus','একটি PDF ফাইল নির্বাচন করুন।',true);
  if(!title)return setMsg('spfUploadStatus','Form Title লিখুন।',true);
  const btn=$('spfUploadDetect');btn.disabled=true;btn.textContent='Uploading & Reading...';
  try{
    const pages=await extractPdf(file);
    detectedPageInfo=pages.map(p=>({page:p.page,width:p.width,height:p.height}));
    editorFields=detectFields(pages);
    const isScanned=pages.every(p=>!p.items.length);
    if(isScanned){
      setMsg('spfUploadStatus','Text পাওয়া যায়নি। Scanned PDF — OCR চেষ্টা করা হচ্ছে...');
      const ocr=await tryOcr(file); if(ocr.length) editorFields=detectFields(ocr);
    }
    const uploaded=await cloudUpload(file);
    editingTemplate={title,sourceUrl:uploaded.url,sourceName:file.name,sourceSize:file.size,pageInfo:detectedPageInfo,ocrAttempted:isScanned};
    renderEditor();$('spfAddField').disabled=false;$('spfSaveTemplate').disabled=false;
    setMsg('spfUploadStatus',`${pages.length} page(s) পড়া হয়েছে। ${editorFields.length}টি সম্ভাব্য field পাওয়া গেছে। সব অবস্থান Preview করে যাচাই করুন।`);
  }catch(e){setMsg('spfUploadStatus',e.message,true);}
  finally{btn.disabled=false;btn.textContent='📤 Upload & Detect Fields';}
}
async function saveTemplate(){
  if(!editingTemplate||!currentUser||!['admin','superadmin'].includes(role))return;
  const btn=$('spfSaveTemplate');btn.disabled=true;
  try{
    await addDoc(collection(db,'smartPdfTemplates'),{...editingTemplate,fields:editorFields,active:true,createdBy:currentUser.uid,createdAt:serverTimestamp(),createdAtMs:Date.now()});
    setMsg('spfUploadStatus','Template Save & Publish হয়েছে। Customer Portal-এ এখন ফর্ম দেখা যাবে।');
    editingTemplate=null;editorFields=[];$('spfFieldEditor').innerHTML='';$('spfPdfFile').value='';$('spfTitle').value='';
    btn.disabled=true;$('spfAddField').disabled=true;await loadPublicForms();await loadAdminSubmissions();
  }catch(e){setMsg('spfUploadStatus','Save failed: '+e.message,true);}
  finally{if(editingTemplate)btn.disabled=false;}
}
async function loadPublicForms(){
  const el=$('spfPublicForms');if(!el)return;
  if(!currentUser){el.innerHTML='<p class="muted">ফর্ম দেখতে অনুগ্রহ করে Login করুন।</p>';return;}
  try{
    const snap=await getDocs(query(collection(db,'smartPdfTemplates'),where('active','==',true)));
    const forms=snap.docs.map(d=>({id:d.id,...d.data()}));
    el.innerHTML=forms.length?forms.map(t=>`<div class="hub-btn" style="cursor:default"><span>📄</span><b>${esc(t.title)}</b><small>${(t.fields||[]).length}টি ফর্ম ফিল্ড</small><button class="btn primary btn-sm" type="button" onclick="window.spfOpenForm('${t.id}')">Fill Form →</button></div>`).join(''):'<div class="admin-box">এখনো কোনো PDF Form প্রকাশ করা হয়নি।</div>';
  }catch(e){el.innerHTML=`<p style="color:var(--danger)">Forms load error: ${esc(e.message)}</p>`;}
}
window.spfOpenForm=async id=>{
  if(!currentUser)return alert('ফর্ম পূরণ করতে Login করুন।');
  try{
    const snap=await getDoc(doc(db,'smartPdfTemplates',id));if(!snap.exists())throw Error('Form not found');
    const t=snap.data();
    $('spfCustomerFormArea').innerHTML=`<div class="admin-box"><h2>${esc(t.title)}</h2><p class="muted">তথ্য সঠিকভাবে পূরণ করে Submit করুন। Admin Approve না করা পর্যন্ত PDF তৈরি হবে না।</p><form id="spfCustomerForm" class="form-grid">
      ${(t.fields||[]).map(f=>`<div class="field"><label>${esc(f.label)} ${f.required?'*':''}</label><input name="${esc(f.id)}" type="${['date','email','number'].includes(f.type)?f.type:'text'}" ${f.required?'required':''}></div>`).join('')}
      <div class="field full"><button class="btn primary" type="submit">Submit for Admin Approval →</button><span id="spfCustomerMsg" class="muted"></span></div></form></div>`;
    $('spfCustomerForm').onsubmit=async e=>{
      e.preventDefault();const b=e.submitter;b.disabled=true;
      try{
        const values=Object.fromEntries(new FormData(e.target).entries());
        const ref=await addDoc(collection(db,'smartPdfSubmissions'),{templateId:id,templateTitle:t.title,customerUid:currentUser.uid,customerName:currentUser.displayName||currentUser.email||'Customer',customerEmail:currentUser.email||'',values,status:'Pending',createdAt:serverTimestamp(),createdAtMs:Date.now()});
        $('spfCustomerMsg').textContent='আবেদন জমা হয়েছে। Tracking ID: '+ref.id;
        e.target.reset();await loadMySubmissions();
      }catch(err){$('spfCustomerMsg').textContent='Submit failed: '+err.message;b.disabled=false;}
    };
    $('spfCustomerFormArea').scrollIntoView({behavior:'smooth',block:'start'});
  }catch(e){alert(e.message);}
};
async function loadMySubmissions(){
  const el=$('spfMySubmissions');if(!el||!currentUser)return;
  try{
    const snap=await getDocs(query(collection(db,'smartPdfSubmissions'),where('customerUid','==',currentUser.uid)));
    const rows=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAtMs||0)-(a.createdAtMs||0));
    el.innerHTML=rows.length?rows.map(s=>`<div class="spf-app-card"><div class="order-row-top"><b>${esc(s.templateTitle||'PDF Form')}</b><span class="spf-status">${esc(s.status||'Pending')}</span></div><small>Tracking ID: ${esc(s.id)}</small>${s.outputUrl?`<div class="spf-actions"><a class="btn primary btn-sm" href="${esc(s.outputUrl)}" target="_blank" rel="noopener">📥 Download Generated PDF</a></div>`:''}</div>`).join(''):'<p class="muted">এখনো কোনো PDF আবেদন করেননি।</p>';
  }catch(e){el.innerHTML=`<p style="color:var(--danger)">${esc(e.message)}</p>`;}
}
async function loadAdminSubmissions(){
  const el=$('spfAdminSubmissions');if(!el||!['admin','superadmin'].includes(role))return;
  try{
    const snap=await getDocs(query(collection(db,'smartPdfSubmissions')));
    const rows=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAtMs||0)-(a.createdAtMs||0));
    el.innerHTML=rows.length?rows.map(s=>`<div class="spf-app-card"><div class="order-row-top"><b>${esc(s.templateTitle||'PDF Form')}</b><span class="spf-status">${esc(s.status||'Pending')}</span></div><small>${esc(s.customerName||'Customer')} · ${esc(s.customerEmail||'')} · ${esc(s.id)}</small><div class="order-details-text">${Object.entries(s.values||{}).map(([k,v])=>`<div>${esc(k)}: ${esc(v)}</div>`).join('')}</div><div class="spf-actions">${s.status==='Pending'?`<button class="btn success-btn btn-sm" onclick="window.spfApprove('${s.id}',this)">✓ Approve & Generate PDF</button><button class="btn danger btn-sm" onclick="window.spfReject('${s.id}',this)">Reject</button>`:''}${s.outputUrl?`<a class="btn outline btn-sm" href="${esc(s.outputUrl)}" target="_blank" rel="noopener">View PDF</a>`:''}</div></div>`).join(''):'<p class="muted">কোনো আবেদন জমা হয়নি।</p>';
  }catch(e){el.innerHTML=`<p style="color:var(--danger)">Admin load error: ${esc(e.message)}</p>`;}
}
async function generatePdf(submissionId){
  const ss=await getDoc(doc(db,'smartPdfSubmissions',submissionId));if(!ss.exists())throw Error('Submission not found');
  const s=ss.data(), ts=await getDoc(doc(db,'smartPdfTemplates',s.templateId));if(!ts.exists())throw Error('PDF template not found');
  const t=ts.data(), r=await fetch(t.sourceUrl);if(!r.ok)throw Error('Original PDF could not be downloaded. Check Cloudinary PDF access.');
  const pdf=await PDFDocument.load(await r.arrayBuffer()), font=await pdf.embedFont(StandardFonts.Helvetica);
  for(const f of (t.fields||[])){
    const value=String(s.values?.[f.id]??'').trim();if(!value)continue;
    const p=Number(f.position?.page||1)-1,page=pdf.getPages()[p];if(!page)continue;
    const x=Number(f.position?.x||50),top=Number(f.position?.y||100),size=Number(f.fontSize||10);
    page.drawText(value.slice(0,220),{x,y:page.getHeight()-top-size,size,font,color:rgb(0,0,0),maxWidth:Number(f.position?.width||180)});
  }
  const bytes=await pdf.save(), blob=new Blob([bytes],{type:'application/pdf'});
  const file=new File([blob],`DreamIT-${submissionId}.pdf`,{type:'application/pdf'});
  const up=await cloudUpload(file);
  await updateDoc(doc(db,'smartPdfSubmissions',submissionId),{status:'Approved',outputUrl:up.url,outputPublicId:up.publicId,approvedBy:currentUser.uid,approvedAt:serverTimestamp()});
  return up.url;
}
window.spfApprove=async(id,btn)=>{
  if(!currentUser||!['admin','superadmin'].includes(role))return alert('Admin access required.');
  btn.disabled=true;btn.textContent='Generating PDF...';
  try{await generatePdf(id);alert('Approved. PDF generated.');await loadAdminSubmissions();}
  catch(e){alert('PDF generation failed: '+e.message);btn.disabled=false;btn.textContent='✓ Approve & Generate PDF';}
};
window.spfReject=async(id,btn)=>{
  if(!currentUser||!['admin','superadmin'].includes(role))return;
  if(!confirm('এই আবেদন Reject করবেন?'))return;
  btn.disabled=true;
  try{await updateDoc(doc(db,'smartPdfSubmissions',id),{status:'Rejected',reviewedBy:currentUser.uid,reviewedAt:serverTimestamp()});await loadAdminSubmissions();}
  catch(e){alert(e.message);btn.disabled=false;}
};

$('spfUploadDetect')?.addEventListener('click',uploadAndDetect);
$('spfSaveTemplate')?.addEventListener('click',saveTemplate);
$('spfAddField')?.addEventListener('click',()=>{
  editorFields.push({id:crypto.randomUUID(),label:'New Field',type:'text',required:false,position:{page:1,x:50,y:100,width:180,height:18},fontSize:10});
  renderEditor();$('spfSaveTemplate').disabled=false;
});
$('spfRefreshForms')?.addEventListener('click',loadPublicForms);
$('spfRefreshMine')?.addEventListener('click',loadMySubmissions);
$('spfRefreshAdmin')?.addEventListener('click',loadAdminSubmissions);

onAuthStateChanged(auth,async user=>{
  currentUser=user;role='customer';
  if(user) await isPrivileged(user);
  const adminTools=$('spfAdminTools');if(adminTools)adminTools.style.display=['admin','superadmin'].includes(role)?'block':'none';
  await loadPublicForms();
  if(user){await loadMySubmissions();if(['admin','superadmin'].includes(role))await loadAdminSubmissions();}
});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-page="pdf-studio"],[onclick*="pdf-studio"]');
  if(b){loadPublicForms();if(currentUser)loadMySubmissions();}
});
window.addEventListener('hashchange',()=>{if(location.hash==='#pdf-studio'){loadPublicForms();if(currentUser)loadMySubmissions();}});
