import { getApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore, collection, doc, getDoc, getDocs, setDoc, deleteDoc, query, where, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const app = getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const CLOUDINARY_CLOUD_NAME = "ndl3aglv";
const CLOUDINARY_UPLOAD_PRESET = "dreamit_uploads";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* 1. Inject Styles */
const dsStyle = document.createElement("style");
dsStyle.textContent = `
.ds-hero{background:linear-gradient(130deg,#0f172a 0%,#311068 52%,#0d4b6e 100%);color:#fff;padding:30px 0;border-bottom:4px solid #38bdf8}
.ds-hero-badge{display:inline-flex;align-items:center;gap:8px;padding:6px 14px;border-radius:999px;background:rgba(56,189,248,.16);border:1px solid rgba(56,189,248,.45);color:#7dd3fc;font-size:12px;font-weight:800;margin-top:6px}
.ds-nav-tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:20px;padding:10px;background:var(--bg-soft);border:1px solid var(--line);border-radius:16px}
.ds-search-hero{background:linear-gradient(135deg,var(--accent-soft),rgba(124,58,237,.10));border:1px solid var(--line);border-radius:20px;padding:24px;margin-bottom:20px;text-align:center}
.ds-search-bar{max-width:680px;margin:14px auto 0;display:flex;gap:8px;flex-wrap:wrap}
.ds-search-bar input{flex:1;min-width:200px;border:1.5px solid var(--accent);border-radius:12px;padding:12px 16px;background:var(--surface);color:var(--ink);font-size:14px;outline:none}
.ds-cat-pills{display:flex;gap:7px;flex-wrap:wrap;justify-content:center;margin-top:14px}
.ds-filter-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-bottom:18px}
.ds-filter-row select{border:1px solid var(--line);border-radius:10px;padding:8px 12px;background:var(--surface);color:var(--ink);font-size:12.5px;font-weight:700}
.ds-blank-strip{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-bottom:22px}
.ds-blank-card{border:1px dashed var(--accent);background:var(--surface);border-radius:14px;padding:12px;text-align:center;cursor:pointer;transition:.2s;color:var(--ink)}
.ds-blank-card:hover{background:var(--accent-soft);transform:translateY(-2px)}
.ds-blank-card b{display:block;font-size:12.5px;margin-top:4px}.ds-blank-card small{font-size:11px;color:var(--muted)}
.ds-tpl-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
.ds-tpl-card{border:1px solid var(--line);border-radius:16px;background:var(--surface);overflow:hidden;display:flex;flex-direction:column;transition:.22s}
.ds-tpl-card:hover{transform:translateY(-4px);box-shadow:var(--shadow);border-color:var(--accent)}
.ds-tpl-thumb{height:215px;background:repeating-conic-gradient(#1e293b 0% 25%,#0f172a 0% 50%) 50%/16px 16px;position:relative;display:flex;align-items:center;justify-content:center;padding:12px;overflow:hidden}
.ds-tpl-thumb img,.ds-tpl-thumb svg{max-width:100%;max-height:100%;width:auto;height:auto;border-radius:7px;box-shadow:0 10px 24px rgba(0,0,0,.45);display:block;background:#fff}
.ds-tpl-badge{position:absolute;top:10px;left:10px;padding:3px 9px;border-radius:999px;font-size:10.5px;font-weight:900}
.ds-tpl-badge.free{background:#10b981;color:#fff}.ds-tpl-badge.premium{background:linear-gradient(120deg,#f59e0b,#ec4899);color:#fff}
.ds-tpl-fav{position:absolute;top:8px;right:8px;width:30px;height:30px;border-radius:50%;border:0;background:rgba(15,23,42,.7);color:#fff;cursor:pointer;font-size:14px}
.ds-tpl-body{padding:13px;display:flex;flex-direction:column;gap:8px;flex:1;justify-content:space-between}
.ds-editor-top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 14px;background:var(--surface);border:1px solid var(--line);border-radius:14px;margin-bottom:12px}
.ds-editor-shell{display:grid;grid-template-columns:265px minmax(0,1fr) 250px;gap:12px;align-items:start}
.ds-ed-panel{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:14px;max-height:74vh;overflow-y:auto}
.ds-ed-rail{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:12px}
.ds-ed-rail-btn{border:1px solid var(--line);background:var(--surface2);color:var(--ink);border-radius:10px;padding:8px 4px;font-size:11px;font-weight:800;cursor:pointer;text-align:center}
.ds-ed-rail-btn.active{background:var(--accent-soft);border-color:var(--accent);color:var(--accent)}
.ds-canvas-stage{background:#cbd5e1;border:1px solid var(--line);border-radius:16px;padding:18px;min-height:540px;display:grid;place-items:center;overflow:auto;position:relative}
[data-theme="dark"] .ds-canvas-stage{background:#090d16}
.ds-canvas-frame{box-shadow:0 20px 55px rgba(0,0,0,.32);background:#fff;transform-origin:center center}
.ds-layer-item{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:7px 9px;border:1px solid var(--line);border-radius:9px;margin-bottom:6px;font-size:12px;cursor:pointer;background:var(--surface2)}
.ds-layer-item.active{border-color:var(--accent);background:var(--accent-soft)}
.ds-prop-grid{display:grid;gap:9px;font-size:12px}
.ds-prop-grid label{font-size:11px;font-weight:800;color:var(--muted);display:block;margin-bottom:3px}
.ds-prop-grid input,.ds-prop-grid select,.ds-prop-grid textarea{width:100%;border:1px solid var(--line);border-radius:8px;padding:7px 9px;background:var(--surface2);color:var(--ink);font-size:12.5px}
.ds-swatch-row{display:flex;gap:6px;flex-wrap:wrap}
.ds-swatch{width:24px;height:24px;border-radius:6px;border:1.5px solid var(--line);cursor:pointer}
@media(max-width:1080px){.ds-editor-shell{grid-template-columns:1fr}.ds-tpl-grid{grid-template-columns:repeat(2,1fr)}.ds-blank-strip{grid-template-columns:repeat(2,1fr)}}
@media(max-width:520px){.ds-tpl-grid,.ds-blank-strip{grid-template-columns:1fr}}
`;
document.head.appendChild(dsStyle);

/* 2. Starter Templates (Editable Fabric JSON) */
const STARTER_TEMPLATES = [
  {
    id: "tpl-social-sale", title: "Modern Mega Sale Post", category: "Social Media", type: "Free", price: 0,
    orientation: "Square", width: 600, height: 600, tags: "sale discount facebook instagram offer", popular: 98,
    bgPreview: "linear-gradient(135deg,#0f172a,#2563eb)",
    fabricJson: {
      version: "5.3.1", background: "#0f172a",
      objects: [
        { type: "circle", left: 410, top: -60, radius: 160, fill: "#2563eb", opacity: 0.45 },
        { type: "rect", left: 45, top: 55, width: 170, height: 36, rx: 18, ry: 18, fill: "#38bdf8" },
        { type: "i-text", left: 65, top: 63, text: "LIMITED OFFER", fontSize: 16, fontWeight: "bold", fill: "#0f172a", fontFamily: "Inter" },
        { type: "textbox", left: 45, top: 130, width: 490, text: "MEGA DIGITAL\nSALE 50% OFF", fontSize: 56, fontWeight: "bold", fill: "#ffffff", fontFamily: "Inter", lineHeight: 1.1 },
        { type: "textbox", left: 45, top: 290, width: 470, text: "সকল গ্রাফিক্স ডিজাইন ও প্রিমিয়াম সার্ভিসে বিশেষ ছাড়!", fontSize: 22, fill: "#cbd5e1", fontFamily: "Hind Siliguri" },
        { type: "rect", left: 45, top: 430, width: 230, height: 54, rx: 12, ry: 12, fill: "#10b981" },
        { type: "i-text", left: 78, top: 445, text: "ORDER NOW →", fontSize: 22, fontWeight: "bold", fill: "#ffffff", fontFamily: "Inter" },
        { type: "i-text", left: 45, top: 530, text: "DREAM IT DESIGN STUDIO · www.dreamit.com", fontSize: 15, fill: "#94a3b8", fontFamily: "Inter" }
      ]
    }
  },
  {
    id: "tpl-biz-card", title: "Corporate Business Card", category: "Business Card", type: "Free", price: 0,
    orientation: "Landscape", width: 700, height: 400, tags: "visiting card corporate office", popular: 92,
    bgPreview: "linear-gradient(135deg,#1e1b4b,#0ea5e9)",
    fabricJson: {
      version: "5.3.1", background: "#ffffff",
      objects: [
        { type: "rect", left: 0, top: 0, width: 250, height: 400, fill: "#101a35" },
        { type: "rect", left: 250, top: 0, width: 10, height: 400, fill: "#356dff" },
        { type: "circle", left: 75, top: 85, radius: 48, fill: "#356dff" },
        { type: "i-text", left: 108, top: 106, text: "D", fontSize: 48, fontWeight: "bold", fill: "#ffffff", fontFamily: "Inter" },
        { type: "i-text", left: 52, top: 215, text: "DREAM IT", fontSize: 26, fontWeight: "bold", fill: "#ffffff", fontFamily: "Inter" },
        { type: "i-text", left: 38, top: 250, text: "DIGITAL SERVICE CENTER", fontSize: 12, fill: "#94a3b8", fontFamily: "Inter" },
        { type: "i-text", left: 295, top: 75, text: "MD. ARIF HOSSAIN", fontSize: 30, fontWeight: "bold", fill: "#0f172a", fontFamily: "Inter" },
        { type: "i-text", left: 295, top: 115, text: "Senior Graphic Designer & IT Specialist", fontSize: 15, fill: "#356dff", fontFamily: "Inter" },
        { type: "rect", left: 295, top: 155, width: 340, height: 2, fill: "#e2e8f0" },
        { type: "textbox", left: 295, top: 185, width: 360, text: "☎ +880 1954-315686\n✉ dreamit.service@gmail.com\n📍 Dhaka, Bangladesh", fontSize: 17, fill: "#334155", lineHeight: 1.7, fontFamily: "Inter" }
      ]
    }
  },
  {
    id: "tpl-poster-event", title: "Admission & Event Poster", category: "Poster & Banner", type: "Free", price: 0,
    orientation: "Portrait", width: 520, height: 720, tags: "poster banner admission event coaching", popular: 89,
    bgPreview: "linear-gradient(135deg,#064e3b,#10b981)",
    fabricJson: {
      version: "5.3.1", background: "#064e3b",
      objects: [
        { type: "rect", left: 24, top: 24, width: 472, height: 672, fill: "transparent", stroke: "#34d399", strokeWidth: 3 },
        { type: "rect", left: 130, top: 55, width: 260, height: 40, rx: 20, ry: 20, fill: "#facc15" },
        { type: "i-text", left: 172, top: 64, text: "ভর্তি চলছে ২০২৬", fontSize: 21, fontWeight: "bold", fill: "#064e3b", fontFamily: "Hind Siliguri" },
        { type: "textbox", left: 48, top: 135, width: 424, text: "কম্পিউটার ও গ্রাফিক্স\nডিজাইন কোর্স", fontSize: 40, fontWeight: "bold", fill: "#ffffff", textAlign: "center", fontFamily: "Hind Siliguri", lineHeight: 1.25 },
        { type: "rect", left: 48, top: 290, width: 424, height: 220, rx: 16, ry: 16, fill: "rgba(255,255,255,0.12)" },
        { type: "textbox", left: 72, top: 315, width: 376, text: "✓ মাইক্রোসফট অফিস ও টাইপিং\n✓ অ্যাডোবি ফটোশপ ও ইলাস্ট্রেটর\n✓ অনলাইন ফ্রিল্যান্সিং গাইডলাইন\n✓ প্র্যাকটিক্যাল প্রজেক্ট ও সার্টিফিকেট", fontSize: 20, fill: "#ecfdf5", lineHeight: 1.75, fontFamily: "Hind Siliguri" },
        { type: "rect", left: 85, top: 555, width: 350, height: 62, rx: 14, ry: 14, fill: "#10b981" },
        { type: "i-text", left: 118, top: 572, text: "যোগাযোগ: 01954-315686", fontSize: 24, fontWeight: "bold", fill: "#ffffff", fontFamily: "Hind Siliguri" }
      ]
    }
  },
  {
    id: "tpl-cv-pro", title: "Executive Resume / CV", category: "CV & Resume", type: "Premium", price: 120,
    orientation: "Portrait", width: 540, height: 740, tags: "cv resume job biodata", popular: 95,
    bgPreview: "linear-gradient(135deg,#334155,#0f172a)",
    fabricJson: {
      version: "5.3.1", background: "#ffffff",
      objects: [
        { type: "rect", left: 0, top: 0, width: 540, height: 145, fill: "#1e293b" },
        { type: "i-text", left: 36, top: 38, text: "TANVIR AHMED", fontSize: 34, fontWeight: "bold", fill: "#ffffff", fontFamily: "Inter" },
        { type: "i-text", left: 36, top: 84, text: "Digital Marketing & Graphic Designer", fontSize: 17, fill: "#38bdf8", fontFamily: "Inter" },
        { type: "rect", left: 0, top: 145, width: 185, height: 595, fill: "#f1f5f9" },
        { type: "i-text", left: 22, top: 175, text: "CONTACT", fontSize: 15, fontWeight: "bold", fill: "#0f172a", fontFamily: "Inter" },
        { type: "textbox", left: 22, top: 205, width: 145, text: "01700-000000\nemail@site.com\nDhaka, BD", fontSize: 13, fill: "#475569", lineHeight: 1.6, fontFamily: "Inter" },
        { type: "i-text", left: 22, top: 325, text: "SKILLS", fontSize: 15, fontWeight: "bold", fill: "#0f172a", fontFamily: "Inter" },
        { type: "textbox", left: 22, top: 355, width: 145, text: "• Photoshop\n• Illustrator\n• MS Office\n• UI Design", fontSize: 13, fill: "#475569", lineHeight: 1.7, fontFamily: "Inter" },
        { type: "i-text", left: 215, top: 175, text: "CAREER OBJECTIVE", fontSize: 16, fontWeight: "bold", fill: "#1e293b", fontFamily: "Inter" },
        { type: "textbox", left: 215, top: 205, width: 290, text: "Dedicated creative designer seeking to contribute high-impact visual branding and digital solutions.", fontSize: 13.5, fill: "#334155", lineHeight: 1.5, fontFamily: "Inter" },
        { type: "i-text", left: 215, top: 305, text: "EXPERIENCE", fontSize: 16, fontWeight: "bold", fill: "#1e293b", fontFamily: "Inter" },
        { type: "textbox", left: 215, top: 335, width: 290, text: "2023 – Present: Lead Designer at Dream IT\nCreated 300+ posters, logos & social kits.", fontSize: 13.5, fill: "#334155", lineHeight: 1.6, fontFamily: "Inter" }
      ]
    }
  },
  {
    id: "tpl-logo-tech", title: "Minimal Tech Logo", category: "Logo Design", type: "Free", price: 0,
    orientation: "Square", width: 500, height: 500, tags: "logo brand icon startup", popular: 86,
    bgPreview: "linear-gradient(135deg,#7c3aed,#ec4899)",
    fabricJson: {
      version: "5.3.1", background: "#090d16",
      objects: [
        { type: "circle", left: 155, top: 95, radius: 95, fill: "transparent", stroke: "#7c3aed", strokeWidth: 14 },
        { type: "circle", left: 190, top: 130, radius: 60, fill: "#ec4899" },
        { type: "i-text", left: 225, top: 145, text: "D", fontSize: 64, fontWeight: "bold", fill: "#ffffff", fontFamily: "Inter" },
        { type: "i-text", left: 118, top: 325, text: "DREAM STUDIO", fontSize: 34, fontWeight: "bold", fill: "#ffffff", fontFamily: "Inter" },
        { type: "i-text", left: 152, top: 374, text: "CREATIVE AGENCY", fontSize: 16, fill: "#a78bfa", fontFamily: "Inter" }
      ]
    }
  },
  {
    id: "tpl-invite-wedding", title: "Floral Invitation Card", category: "Invitation Card", type: "Premium", price: 150,
    orientation: "Portrait", width: 520, height: 700, tags: "wedding birthday invitation card", popular: 88,
    bgPreview: "linear-gradient(135deg,#9f1239,#fb7185)",
    fabricJson: {
      version: "5.3.1", background: "#fff1f2",
      objects: [
        { type: "rect", left: 22, top: 22, width: 476, height: 656, fill: "transparent", stroke: "#be123c", strokeWidth: 3 },
        { type: "rect", left: 32, top: 32, width: 456, height: 636, fill: "transparent", stroke: "#fda4af", strokeWidth: 1.5 },
        { type: "i-text", left: 175, top: 85, text: "INVITATION", fontSize: 28, fontWeight: "bold", fill: "#be123c", fontFamily: "Georgia" },
        { type: "textbox", left: 60, top: 170, width: 400, text: "শুভ বিবাহ / জন্মদিন\nঅনুষ্ঠানে সাদর আমন্ত্রণ", fontSize: 34, fontWeight: "bold", fill: "#881337", textAlign: "center", fontFamily: "Hind Siliguri", lineHeight: 1.3 },
        { type: "textbox", left: 70, top: 320, width: 380, text: "তারিখ: ২৫ ডিসেম্বর, ২০২৬\nসময়: সন্ধ্যা ৭:০০ ঘটিকা\nস্থান: ড্রিম কনভেনশন হল, ঢাকা", fontSize: 21, fill: "#4c0519", textAlign: "center", fontFamily: "Hind Siliguri", lineHeight: 1.8 }
      ]
    }
  },
  {
    id: "tpl-menu-cafe", title: "Restaurant Food Menu", category: "Menu Design", type: "Free", price: 0,
    orientation: "Portrait", width: 520, height: 720, tags: "menu restaurant cafe food price", popular: 83,
    bgPreview: "linear-gradient(135deg,#78350f,#f59e0b)",
    fabricJson: {
      version: "5.3.1", background: "#1c1917",
      objects: [
        { type: "rect", left: 20, top: 20, width: 480, height: 680, fill: "transparent", stroke: "#f59e0b", strokeWidth: 2 },
        { type: "i-text", left: 138, top: 55, text: "OUR MENU", fontSize: 44, fontWeight: "bold", fill: "#f59e0b", fontFamily: "Georgia" },
        { type: "i-text", left: 162, top: 112, text: "DREAM CAFE & GRILL", fontSize: 16, fill: "#e7e5e4", fontFamily: "Inter" },
        { type: "textbox", left: 55, top: 180, width: 410, text: "🍔 Classic Beef Burger .......... ৳220\n🍕 Cheese Chicken Pizza ...... ৳480\n🍗 Crispy Fried Chicken ...... ৳180\n☕ Cold Coffee Special ........ ৳140\n🥤 Mango Fresh Juice .......... ৳110", fontSize: 20, fill: "#fafaf9", lineHeight: 2.1, fontFamily: "Inter" },
        { type: "rect", left: 95, top: 580, width: 330, height: 52, rx: 26, ry: 26, fill: "#f59e0b" },
        { type: "i-text", left: 140, top: 594, text: "FREE HOME DELIVERY", fontSize: 20, fontWeight: "bold", fill: "#1c1917", fontFamily: "Inter" }
      ]
    }
  },
  {
    id: "tpl-cert-award", title: "Certificate of Achievement", category: "Certificate & ID", type: "Free", price: 0,
    orientation: "Landscape", width: 760, height: 540, tags: "certificate award diploma id", popular: 90,
    bgPreview: "linear-gradient(135deg,#1e3a8a,#eab308)",
    fabricJson: {
      version: "5.3.1", background: "#fffbeb",
      objects: [
        { type: "rect", left: 22, top: 22, width: 716, height: 496, fill: "transparent", stroke: "#1e3a8a", strokeWidth: 6 },
        { type: "rect", left: 34, top: 34, width: 692, height: 472, fill: "transparent", stroke: "#d97706", strokeWidth: 2 },
        { type: "i-text", left: 175, top: 75, text: "CERTIFICATE", fontSize: 48, fontWeight: "bold", fill: "#1e3a8a", fontFamily: "Georgia" },
        { type: "i-text", left: 245, top: 132, text: "OF ACHIEVEMENT", fontSize: 20, fill: "#b45309", fontFamily: "Inter" },
        { type: "i-text", left: 255, top: 195, text: "This certificate is proudly presented to", fontSize: 16, fill: "#475569", fontFamily: "Inter" },
        { type: "i-text", left: 215, top: 245, text: "MD. RAKIBUL ISLAM", fontSize: 36, fontWeight: "bold", fill: "#0f172a", fontFamily: "Georgia" },
        { type: "rect", left: 175, top: 295, width: 410, height: 2, fill: "#d97706" },
        { type: "textbox", left: 120, top: 325, width: 520, text: "For successfully completing the Professional Graphic Design & Computer Training Course at DREAM IT.", fontSize: 16, fill: "#334155", textAlign: "center", fontFamily: "Inter" },
        { type: "i-text", left: 115, top: 435, text: "_________________\nDirector Signature", fontSize: 14, fill: "#0f172a", textAlign: "center", fontFamily: "Inter" },
        { type: "i-text", left: 505, top: 435, text: "_________________\nDate & Seal", fontSize: 14, fill: "#0f172a", textAlign: "center", fontFamily: "Inter" }
      ]
    }
      },
  {id:"tpl-eid",title:"ঈদ মোবারক শুভেচ্ছা পোস্ট",category:"Social Media",type:"Free",price:0,orientation:"Square",width:600,height:600,tags:"eid mubarak bangla",popular:97,fabricJson:{version:"5.3.1",background:"#064e3b",objects:[{type:"rect",left:24,top:24,width:552,height:552,fill:"transparent",stroke:"#fbbf24",strokeWidth:4},{type:"circle",left:235,top:75,radius:65,fill:"#fbbf24"},{type:"circle",left:260,top:68,radius:55,fill:"#064e3b"},{type:"textbox",left:50,top:230,width:500,text:"ঈদ মোবারক",fontSize:62,fontWeight:"bold",fill:"#fde68a",textAlign:"center",fontFamily:"Hind Siliguri"},{type:"textbox",left:70,top:330,width:460,text:"আপনার পরিবারে আসুক আনন্দ ও শান্তি",fontSize:22,fill:"#ecfdf5",textAlign:"center",fontFamily:"Hind Siliguri"},{type:"rect",left:150,top:460,width:300,height:48,rx:24,ry:24,fill:"#10b981"},{type:"i-text",left:205,top:473,text:"শুভেচ্ছান্তে: DREAM IT",fontSize:18,fontWeight:"bold",fill:"#ffffff",fontFamily:"Hind Siliguri"}]}},
  {id:"tpl-flash",title:"Weekend Flash Sale 70%",category:"Social Media",type:"Free",price:0,orientation:"Square",width:600,height:600,tags:"flash sale red offer",popular:96,fabricJson:{version:"5.3.1",background:"#991b1b",objects:[{type:"circle",left:300,top:130,radius:180,fill:"#dc2626"},{type:"rect",left:30,top:30,width:540,height:540,fill:"transparent",stroke:"#facc15",strokeWidth:4},{type:"rect",left:170,top:65,width:260,height:42,rx:21,ry:21,fill:"#facc15"},{type:"i-text",left:205,top:75,text:"WEEKEND SPECIAL",fontSize:18,fontWeight:"bold",fill:"#7f1d1d",fontFamily:"Inter"},{type:"textbox",left:50,top:155,width:500,text:"FLASH SALE\nUP TO 70%",fontSize:62,fontWeight:"bold",fill:"#ffffff",textAlign:"center",fontFamily:"Inter",lineHeight:1.1},{type:"rect",left:165,top:445,width:270,height:56,rx:28,ry:28,fill:"#ffffff"},{type:"i-text",left:215,top:462,text:"SHOP NOW →",fontSize:22,fontWeight:"bold",fill:"#991b1b",fontFamily:"Inter"}]}},
  {id:"tpl-coaching",title:"Coaching / Tuition Flyer",category:"Poster & Banner",type:"Free",price:0,orientation:"Portrait",width:520,height:720,tags:"coaching school admission",popular:91,fabricJson:{version:"5.3.1",background:"#0f172a",objects:[{type:"rect",left:0,top:0,width:520,height:185,fill:"#1d4ed8"},{type:"rect",left:110,top:35,width:300,height:36,rx:18,ry:18,fill:"#facc15"},{type:"i-text",left:155,top:43,text:"নতুন ব্যাচে ভর্তি চলছে",fontSize:19,fontWeight:"bold",fill:"#0f172a",fontFamily:"Hind Siliguri"},{type:"textbox",left:30,top:95,width:460,text:"বিজ্ঞান ও গণিত স্পেশাল\nএকাডেমিক প্রোগ্রাম",fontSize:34,fontWeight:"bold",fill:"#ffffff",textAlign:"center",fontFamily:"Hind Siliguri",lineHeight:1.2},{type:"rect",left:36,top:220,width:448,height:290,rx:16,ry:16,fill:"#1e293b",stroke:"#3b82f6",strokeWidth:2},{type:"textbox",left:60,top:255,width:400,text:"• অভিজ্ঞ শিক্ষকমণ্ডলী\n• সাপ্তাহিক মডেল টেস্ট\n• বিশেষ নোট ও শিট",fontSize:22,fill:"#e2e8f0",fontFamily:"Hind Siliguri",lineHeight:1.9},{type:"rect",left:60,top:565,width:400,height:64,rx:14,ry:14,fill:"#2563eb"},{type:"i-text",left:110,top:583,text:"হটলাইন: 01954-315686",fontSize:24,fontWeight:"bold",fill:"#ffffff",fontFamily:"Hind Siliguri"}]}},
  {id:"tpl-biz-gold",title:"Luxury Black & Gold Card",category:"Business Card",type:"Premium",price:100,orientation:"Landscape",width:700,height:400,tags:"luxury gold visiting card",popular:92,fabricJson:{version:"5.3.1",background:"#09090b",objects:[{type:"rect",left:18,top:18,width:664,height:364,fill:"transparent",stroke:"#d4af37",strokeWidth:2},{type:"circle",left:530,top:80,radius:55,fill:"transparent",stroke:"#d4af37",strokeWidth:4},{type:"i-text",left:567,top:104,text:"R",fontSize:50,fontWeight:"bold",fill:"#d4af37",fontFamily:"Georgia"},{type:"i-text",left:55,top:85,text:"RAKIBUL ISLAM",fontSize:34,fontWeight:"bold",fill:"#d4af37",fontFamily:"Georgia"},{type:"i-text",left:55,top:130,text:"MANAGING DIRECTOR",fontSize:14,fill:"#e4e4e7",fontFamily:"Inter"},{type:"rect",left:55,top:175,width:240,height:2,fill:"#d4af37"},{type:"textbox",left:55,top:210,width:420,text:"Mobile: +880 1700-000000\nEmail: info@company.com\nAddress: Gulshan, Dhaka",fontSize:16,fill:"#a1a1aa",lineHeight:1.75,fontFamily:"Inter"}]}},
  {id:"tpl-biz-bn",title:"বাংলা ব্যবসায়িক কার্ড",category:"Business Card",type:"Free",price:0,orientation:"Landscape",width:700,height:400,tags:"bangla shop visiting card",popular:90,fabricJson:{version:"5.3.1",background:"#fffbeb",objects:[{type:"rect",left:0,top:0,width:700,height:115,fill:"#065f46"},{type:"i-text",left:45,top:26,text:"বিসমিল্লাহ কম্পিউটার এন্ড স্টুডিও",fontSize:30,fontWeight:"bold",fill:"#fde68a",fontFamily:"Hind Siliguri"},{type:"i-text",left:45,top:68,text:"অনলাইন আবেদন, কম্পোজ ও ফটোকপি",fontSize:15,fill:"#d1fae5",fontFamily:"Hind Siliguri"},{type:"i-text",left:45,top:150,text:"প্রোঃ মোঃ আব্দুল করিম",fontSize:26,fontWeight:"bold",fill:"#064e3b",fontFamily:"Hind Siliguri"},{type:"textbox",left:45,top:215,width:610,text:"মোবাইল: ০১৯৫৪-৩১৫৬৮৬\nঠিকানা: স্টেশন রোড, সদর মার্কেট",fontSize:19,fill:"#1e293b",lineHeight:1.7,fontFamily:"Hind Siliguri"}]}},
  {id:"tpl-yt-bn",title:"বাংলা ইউটিউব থাম্বনেইল",category:"Poster & Banner",type:"Free",price:0,orientation:"Landscape",width:760,height:430,tags:"youtube thumbnail bangla video",popular:95,fabricJson:{version:"5.3.1",background:"#111827",objects:[{type:"rect",left:0,top:0,width:760,height:430,fill:"transparent",stroke:"#facc15",strokeWidth:10},{type:"rect",left:42,top:45,width:280,height:46,rx:8,ry:8,fill:"#dc2626"},{type:"i-text",left:66,top:55,text:"১০০% সহজ নিয়ম",fontSize:24,fontWeight:"bold",fill:"#ffffff",fontFamily:"Hind Siliguri"},{type:"textbox",left:42,top:125,width:676,text:"ঘরে বসেই মোবাইল দিয়ে\nপ্রফেশনাল ডিজাইন শিখুন!",fontSize:48,fontWeight:"bold",fill:"#facc15",fontFamily:"Hind Siliguri",lineHeight:1.25},{type:"rect",left:42,top:315,width:320,height:52,rx:26,ry:26,fill:"#10b981"},{type:"i-text",left:82,top:328,text:"সম্পূর্ণ ফ্রি গাইড →",fontSize:24,fontWeight:"bold",fill:"#ffffff",fontFamily:"Hind Siliguri"}]}},
  {id:"tpl-id-card",title:"Student / Staff ID Card",category:"Certificate & ID",type:"Free",price:0,orientation:"Portrait",width:400,height:620,tags:"id card student staff",popular:89,fabricJson:{version:"5.3.1",background:"#ffffff",objects:[{type:"rect",left:0,top:0,width:400,height:155,fill:"#1e3a8a"},{type:"i-text",left:78,top:32,text:"DREAM IT INSTITUTE",fontSize:24,fontWeight:"bold",fill:"#ffffff",fontFamily:"Inter"},{type:"circle",left:130,top:105,radius:70,fill:"#e2e8f0",stroke:"#ffffff",strokeWidth:6},{type:"i-text",left:165,top:155,text:"PHOTO",fontSize:18,fontWeight:"bold",fill:"#64748b",fontFamily:"Inter"},{type:"textbox",left:30,top:275,width:340,text:"MD. HASIBUL ISLAM",fontSize:24,fontWeight:"bold",fill:"#0f172a",textAlign:"center",fontFamily:"Inter"},{type:"textbox",left:55,top:345,width:290,text:"ID No : DIT-2026-045\nBlood : B+\nPhone : 01700-000000",fontSize:16,fill:"#334155",lineHeight:1.8,fontFamily:"Inter"},{type:"rect",left:0,top:565,width:400,height:55,fill:"#1e3a8a"},{type:"i-text",left:82,top:582,text:"www.dreamit.com · Dhaka",fontSize:15,fill:"#ffffff",fontFamily:"Inter"}]}},
  {id:"tpl-slide",title:"Business Pitch Slide",category:"Presentation",type:"Free",price:0,orientation:"Landscape",width:760,height:430,tags:"presentation slide ppt",popular:87,fabricJson:{version:"5.3.1",background:"#0f172a",objects:[{type:"circle",left:530,top:-60,radius:180,fill:"#0ea5e9",opacity:0.3},{type:"rect",left:55,top:65,width:120,height:6,fill:"#38bdf8"},{type:"textbox",left:55,top:95,width:610,text:"ANNUAL BUSINESS\nSTRATEGY 2026",fontSize:52,fontWeight:"bold",fill:"#ffffff",fontFamily:"Inter",lineHeight:1.15},{type:"rect",left:55,top:315,width:210,height:44,rx:22,ry:22,fill:"#38bdf8"},{type:"i-text",left:95,top:327,text:"SLIDE 01 / 12",fontSize:18,fontWeight:"bold",fill:"#0f172a",fontFamily:"Inter"}]}},
  {id:"tpl-bday",title:"Happy Birthday Party Invite",category:"Invitation Card",type:"Free",price:0,orientation:"Portrait",width:520,height:700,tags:"birthday party invite",popular:88,fabricJson:{version:"5.3.1",background:"#eff6ff",objects:[{type:"circle",left:30,top:30,radius:45,fill:"#f472b6"},{type:"circle",left:410,top:45,radius:50,fill:"#facc15"},{type:"rect",left:36,top:110,width:448,height:520,rx:22,ry:22,fill:"#ffffff",stroke:"#3b82f6",strokeWidth:4},{type:"textbox",left:60,top:165,width:400,text:"HAPPY\nBIRTHDAY!",fontSize:52,fontWeight:"bold",fill:"#2563eb",textAlign:"center",fontFamily:"Inter",lineHeight:1.15},{type:"textbox",left:65,top:335,width:390,text:"জন্মদিনের পার্টিতে আপনার\nউপস্থিতি একান্ত কাম্য!",fontSize:22,fill:"#1e293b",textAlign:"center",fontFamily:"Hind Siliguri",lineHeight:1.5}]}},
  {id:"tpl-burger",title:"Burger & Fast Food Menu",category:"Menu Design",type:"Free",price:0,orientation:"Portrait",width:520,height:720,tags:"burger fastfood menu",popular:86,fabricJson:{version:"5.3.1",background:"#b91c1c",objects:[{type:"circle",left:90,top:140,radius:170,fill:"#dc2626"},{type:"rect",left:135,top:42,width:250,height:38,rx:19,ry:19,fill:"#facc15"},{type:"i-text",left:175,top:51,text:"HOT & SPICY MENU",fontSize:18,fontWeight:"bold",fill:"#7f1d1d",fontFamily:"Inter"},{type:"textbox",left:45,top:105,width:430,text:"TASTY FAST\nFOOD COMBO",fontSize:48,fontWeight:"bold",fill:"#ffffff",textAlign:"center",fontFamily:"Inter",lineHeight:1.15},{type:"rect",left:42,top:270,width:436,height:270,rx:16,ry:16,fill:"#ffffff"},{type:"textbox",left:65,top:300,width:390,text:"• Beef Burger + Fries ..... ৳250\n• Chicken Shawarma ........ ৳130\n• Special Biriyani ........ ৳220",fontSize:20,fill:"#1e293b",fontFamily:"Inter",lineHeight:2.0},{type:"rect",left:85,top:585,width:350,height:58,rx:29,ry:29,fill:"#facc15"},{type:"i-text",left:135,top:602,text:"CALL: 01954-315686",fontSize:22,fontWeight:"bold",fill:"#7f1d1d",fontFamily:"Inter"}]}},
  {id:"tpl-cv2",title:"Teal Modern Job CV",category:"CV & Resume",type:"Free",price:0,orientation:"Portrait",width:540,height:740,tags:"cv resume modern job",popular:91,fabricJson:{version:"5.3.1",background:"#ffffff",objects:[{type:"rect",left:0,top:0,width:195,height:740,fill:"#0f766e"},{type:"circle",left:48,top:42,radius:50,fill:"#ccfbf1"},{type:"i-text",left:82,top:68,text:"M",fontSize:42,fontWeight:"bold",fill:"#0f766e",fontFamily:"Inter"},{type:"textbox",left:24,top:200,width:150,text:"DETAILS\n01954-315686\nDhaka, BD\n\nSKILLS\n• MS Office\n• Graphics",fontSize:13,fill:"#ffffff",lineHeight:1.7,fontFamily:"Inter"},{type:"i-text",left:225,top:55,text:"MAHEDI HASAN",fontSize:32,fontWeight:"bold",fill:"#0f172a",fontFamily:"Inter"},{type:"i-text",left:225,top:98,text:"Computer Operator & Executive",fontSize:15,fill:"#0f766e",fontFamily:"Inter"},{type:"rect",left:225,top:135,width:280,height:3,fill:"#0f766e"},{type:"textbox",left:225,top:175,width:280,text:"PROFILE SUMMARY\nAccurate Computer Operator with 3+ years experience in document design.",fontSize:14,fill:"#334155",lineHeight:1.6,fontFamily:"Inter"}]}},
  {id:"tpl-logo-cafe",title:"Artisan Cafe & Bakery Logo",category:"Logo Design",type:"Free",price:0,orientation:"Square",width:500,height:500,tags:"cafe coffee logo",popular:86,fabricJson:{version:"5.3.1",background:"#fef3c7",objects:[{type:"circle",left:85,top:85,radius:165,fill:"#451a03",stroke:"#d97706",strokeWidth:8},{type:"circle",left:105,top:105,radius:145,fill:"transparent",stroke:"#fde68a",strokeWidth:2},{type:"i-text",left:215,top:145,text:"☕",fontSize:68,fill:"#fbbf24",fontFamily:"Inter"},{type:"i-text",left:135,top:245,text:"DREAM CAFE",fontSize:34,fontWeight:"bold",fill:"#fef3c7",fontFamily:"Georgia"},{type:"i-text",left:175,top:295,text:"FRESH & ORGANIC",fontSize:14,fill:"#fcd34d",fontFamily:"Inter"}]}}
];

/* 3. Inject Page Section into <main> */
const mainEl = document.querySelector("main");
const pagerEl = document.querySelector(".page-pager-wrap");
if (mainEl && !document.getElementById("page-design-studio")) {
  const sec = document.createElement("section");
  sec.className = "page-view";
  sec.id = "page-design-studio";
  sec.innerHTML = `
    <div class="ds-hero">
      <div class="container">
        <div class="banner-top">
          <button type="button" class="back-home-btn" onclick="openPage('home')">← Home</button>
          <div class="breadcrumb">DREAM IT · DESIGN MARKETPLACE & EDITOR</div>
        </div>
        <h1 style="margin:0 0 4px;font-size:clamp(26px,3.6vw,40px)">🎨 DREAM IT DESIGN STUDIO</h1>
        <div class="ds-hero-badge">✦ All-in-one Online Graphic Design Platform</div>
        <p style="margin:10px 0 0;color:#cbd5e1;font-size:13.5px;max-width:720px">হাজারো রেডিমেড টেমপ্লেট খুঁজুন, ড্র্যাগ-অ্যান্ড-ড্রপ অনলাইন এডিটরে লেখা-ছবি-রং বদলে নিজের মতো কাস্টমাইজ করুন এবং PNG, JPG বা PDF ডাউনলোড করুন।</p>
      </div>
    </div>

    <div class="page-section">
      <div class="container">
        <div class="ds-nav-tabs" id="dsMainTabs">
          <button type="button" class="tab-btn active" data-dstab="market">🏪 Template Marketplace</button>
          <button type="button" class="tab-btn" data-dstab="editor">✏️ Design Editor</button>
          <button type="button" class="tab-btn" data-dstab="mydesigns">📁 My Designs</button>
          <button type="button" class="tab-btn" id="dsAdminTabBtn" data-dstab="admin" style="display:none">⚙️ Admin Template Manager</button>
        </div>

        <div id="dsPane-market">
          <div class="ds-search-hero">
            <h2 style="margin:0 0 4px">What will you design today?</h2>
            <small style="color:var(--muted)">নাম, ক্যাটাগরি বা কীওয়ার্ড দিয়ে সার্চ করুন (যেমন: Business Card, Poster, CV, Logo, Menu)</small>
            <div class="ds-search-bar">
              <input type="text" id="dsSearchInput" placeholder="Search templates (e.g. Business Card, Sale, CV)...">
              <button type="button" class="btn primary" id="dsStartBlankQuickBtn">+ Blank Canvas</button>
            </div>
            <div class="ds-cat-pills" id="dsCatPills"></div>
          </div>

          <h4 style="margin:0 0 10px">✨ Start Blank Design by Size</h4>
          <div class="ds-blank-strip">
            <button type="button" class="ds-blank-card" data-blank="600x600"><span>🟦</span><b>Social Post</b><small>1080 × 1080 px</small></button>
            <button type="button" class="ds-blank-card" data-blank="520x720"><span>📄</span><b>Poster / Flyer</b><small>Portrait A4 Ratio</small></button>
            <button type="button" class="ds-blank-card" data-blank="700x400"><span>🪪</span><b>Business Card</b><small>3.5 × 2 inch</small></button>
            <button type="button" class="ds-blank-card" data-blank="760x430"><span>🎬</span><b>YouTube / Banner</b><small>16:9 Widescreen</small></button>
            <button type="button" class="ds-blank-card" data-blank="500x500"><span>💠</span><b>Logo Canvas</b><small>500 × 500 px</small></button>
          </div>

          <div class="ds-filter-row">
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <select id="dsFilterType"><option value="all">All (Free & Premium)</option><option value="Free">Free Only</option><option value="Premium">Premium Only</option></select>
              <select id="dsFilterOrient"><option value="all">All Sizes</option><option value="Square">Square</option><option value="Portrait">Portrait</option><option value="Landscape">Landscape</option></select>
              <select id="dsFilterSort"><option value="popular">Sort: Most Popular</option><option value="newest">Sort: Newest</option></select>
            </div>
            <small id="dsResultCount" style="color:var(--muted);font-weight:800"></small>
          </div>

          <div class="ds-tpl-grid" id="dsTemplateGrid"></div>
        </div>

        <div id="dsPane-editor" style="display:none">
          <div class="ds-editor-top">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <input type="text" id="dsProjectTitle" value="Untitled Dream Design" style="border:1px solid var(--line);border-radius:9px;padding:7px 11px;background:var(--surface2);color:var(--ink);font-weight:800;font-size:13px;width:210px">
              <button type="button" class="btn outline btn-sm" id="dsUndoBtn">↶ Undo</button>
              <button type="button" class="btn outline btn-sm" id="dsRedoBtn">↷ Redo</button>
              <button type="button" class="btn outline btn-sm" id="dsZoomOutBtn">➖</button>
              <span id="dsZoomVal" style="font-size:12px;font-weight:800">100%</span>
              <button type="button" class="btn outline btn-sm" id="dsZoomInBtn">➕</button>
            </div>
            <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center">
              <button type="button" class="btn outline btn-sm" id="dsSaveDesignBtn">💾 Save to My Designs</button>
              <select id="dsExportFormat" style="border:1px solid var(--line);border-radius:8px;padding:6px 10px;background:var(--surface2);color:var(--ink);font-size:12px;font-weight:700">
                <option value="png">PNG (High Quality)</option>
                <option value="jpeg">JPG (Image)</option>
                <option value="pdf">PDF (Print Ready)</option>
              </select>
              <button type="button" class="btn primary btn-sm" id="dsDownloadBtn">📥 Download</button>
            </div>
          </div>

          <div class="ds-editor-shell">
            <div class="ds-ed-panel">
              <div class="ds-ed-rail" id="dsLeftRail">
                <button type="button" class="ds-ed-rail-btn active" data-edtool="text">T Text</button>
                <button type="button" class="ds-ed-rail-btn" data-edtool="shapes">◼ Shapes</button>
                <button type="button" class="ds-ed-rail-btn" data-edtool="uploads">📷 Upload</button>
                <button type="button" class="ds-ed-rail-btn" data-edtool="bg">🎨 BG</button>
                <button type="button" class="ds-ed-rail-btn" data-edtool="resize">📐 Size</button>
                <button type="button" class="ds-ed-rail-btn" data-edtool="layers">📚 Layers</button>
              </div>
              <div id="dsToolContent"></div>
            </div>

            <div class="ds-canvas-stage" id="dsCanvasStage">
              <div class="ds-canvas-frame" id="dsCanvasFrame">
                <canvas id="dsFabricCanvas"></canvas>
              </div>
            </div>

            <div class="ds-ed-panel">
              <h4 style="margin:0 0 10px;font-size:13.5px">🎛️ Selected Element</h4>
              <div id="dsInspectorBody" style="font-size:12px;color:var(--muted)">ক্যানভাসের যেকোনো লেখা, ছবি বা শেপ-এ ক্লিক করলে এখানে এডিট অপশন দেখাবে।</div>
            </div>
          </div>
        </div>

        <div id="dsPane-mydesigns" style="display:none">
          <div class="admin-box" style="margin-top:0">
            <div class="filter-bar" style="margin-bottom:14px">
              <h3 style="margin:0">📁 My Saved Designs & Favourites</h3>
              <button type="button" class="btn outline btn-sm" id="dsRefreshMyBtn">↻ Refresh</button>
            </div>
            <div id="dsMyDesignsGrid" class="ds-tpl-grid"></div>
          </div>
        </div>

        <div id="dsPane-admin" style="display:none">
          <div class="admin-box" style="margin-top:0">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px">
              <div><h3 style="margin:0">⚙️ Admin Template Manager</h3><small style="color:var(--muted)">নতুন টেমপ্লেট আপলোড করুন অথবা বর্তমান এডিটর ডিজাইনকে টেমপ্লেট হিসেবে প্রকাশ করুন।</small></div>
              <button type="button" class="btn success-btn btn-sm" id="dsSeedStarterBtn">✨ Publish Starter Pack to Cloud</button>
            </div>
            <form id="dsAdminTplForm" class="form-grid">
              <input type="hidden" id="dsAdmEditId">
              <div class="field"><label>Template Title *</label><input id="dsAdmTitle" required placeholder="e.g. Modern Restaurant Flyer"></div>
              <div class="field"><label>Category *</label><select id="dsAdmCat"><option>Social Media</option><option>Business Card</option><option>Poster & Banner</option><option>CV & Resume</option><option>Logo Design</option><option>Invitation Card</option><option>Menu Design</option><option>Presentation</option><option>Certificate & ID</option></select></div>
              <div class="field"><label>Access Type</label><select id="dsAdmType"><option value="Free">Free</option><option value="Premium">Premium</option></select></div>
              <div class="field"><label>Price (BDT)</label><input id="dsAdmPrice" type="number" min="0" value="0"></div>
              <div class="field"><label>Orientation</label><select id="dsAdmOrient"><option>Square</option><option>Portrait</option><option>Landscape</option></select></div>
              <div class="field"><label>Tags (comma/space)</label><input id="dsAdmTags" placeholder="poster sale corporate"></div>
              <div class="field full"><label>Preview Image (Optional)</label><input type="file" id="dsAdmPreviewFile" accept="image/*"></div>
              <div class="field full">
                <label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input type="checkbox" id="dsAdmUseCurrentCanvas" checked style="width:auto"><span>বর্তমানে Design Editor-এ থাকা ক্যানভাস ডিজাইনটি টেমপ্লেট হিসেবে সংযুক্ত করুন</span></label>
              </div>
              <div class="field full" style="display:flex;flex-direction:row;gap:8px">
                <button type="submit" class="btn primary btn-sm" id="dsAdmSaveBtn">💾 Save & Publish Template</button>
              </div>
            </form>
            <hr style="border:0;border-top:1px solid var(--line);margin:18px 0">
            <h4 style="margin:0 0 10px">Published Cloud Templates</h4>
            <div id="dsAdminTplList"></div>
          </div>
        </div>
      </div>
    </div>
  `;
  if (pagerEl) mainEl.insertBefore(sec, pagerEl);
  else mainEl.appendChild(sec);
}

/* 4. State & Helpers */
const CATEGORIES = ["All", "Social Media", "Business Card", "Poster & Banner", "CV & Resume", "Logo Design", "Invitation Card", "Menu Design", "Certificate & ID", "Presentation"];
let dsTemplatesCache = [...STARTER_TEMPLATES];
let dsActiveCategory = "All";
let dsFavourites = JSON.parse(localStorage.getItem("dreamit_ds_favs") || "[]");
let dsCurrentTemplateMeta = null;
let dsCurrentProjectId = "";
let dsFabric = null;
let dsZoom = 1;
let dsUndoStack = [], dsRedoStack = [], dsIsRestoring = false;
let dsActiveLeftTool = "text";

async function ensureFabricLoaded() {
  if (window.fabric) return window.fabric;
  await new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/fabric.js/5.3.1/fabric.min.js";
    s.onload = resolve;
    s.onerror = () => reject(new Error("Fabric.js লোড করা যায়নি। ইন্টারনেট সংযোগ চেক করুন।"));
    document.head.appendChild(s);
  });
  return window.fabric;
}

async function uploadToCloudinary(file) {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`, { method: "POST", body: fd });
  const d = await res.json();
  if (!res.ok || !d.secure_url) throw new Error(d.error?.message || "Upload failed");
  return d.secure_url;
}

/* 5. Marketplace Logic */
function renderCatPills() {
  const box = document.getElementById("dsCatPills");
  if (!box) return;
  box.innerHTML = CATEGORIES.map((c) => `<button type="button" class="tab-btn ${dsActiveCategory === c ? "active" : ""}" data-dscat="${esc(c)}">${esc(c)}</button>`).join("");
  box.querySelectorAll("[data-dscat]").forEach((b) => b.addEventListener("click", () => {
    dsActiveCategory = b.dataset.dscat;
    renderCatPills();
    renderTemplatesGrid();
  }));
}

async function loadCloudTemplates() {
  try {
    const snap = await getDocs(collection(db, "designTemplates"));
    const cloud = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const map = new Map();
    STARTER_TEMPLATES.forEach((t) => map.set(t.id, t));
    cloud.forEach((t) => map.set(t.id, t));
    dsTemplatesCache = [...map.values()];
  } catch {
    dsTemplatesCache = [...STARTER_TEMPLATES];
  }
  renderTemplatesGrid();
  renderAdminTplList();
}
function renderFabricThumbSvg(tpl) {
  const w = tpl.width || 600, h = tpl.height || 600;
  let j = {};
  try { j = typeof tpl.fabricJson === "string" ? JSON.parse(tpl.fabricJson) : (tpl.fabricJson || {}); } catch {}
  const parts = (j.objects || []).map((o) => {
    const op = o.opacity !== undefined ? ` opacity="${o.opacity}"` : "";
    const fill = o.fill && o.fill !== "transparent" ? esc(o.fill) : "none";
    const st = o.stroke ? ` stroke="${esc(o.stroke)}" stroke-width="${o.strokeWidth || 1}"` : "";
    const l = +o.left || 0, t = +o.top || 0;
    if (o.type === "rect") return `<rect x="${l}" y="${t}" width="${+o.width||50}" height="${+o.height||50}" rx="${+o.rx||0}" ry="${+o.ry||0}" fill="${fill}"${st}${op}/>`;
    if (o.type === "circle") { const r = +o.radius || 30; return `<circle cx="${l+r}" cy="${t+r}" r="${r}" fill="${fill}"${st}${op}/>`; }
    if (o.type === "triangle") { const tw = +o.width||60, th = +o.height||60; return `<polygon points="${l+tw/2},${t} ${l+tw},${t+th} ${l},${t+th}" fill="${fill}"${st}${op}/>`; }
    if (o.type === "i-text" || o.type === "textbox" || o.type === "text") {
      const fs = +o.fontSize || 20, lh = +o.lineHeight || 1.2, bw = +o.width || 0;
      const al = o.textAlign || "left", x = al==="center"&&bw ? l+bw/2 : al==="right"&&bw ? l+bw : l;
      const anc = al==="center"&&bw ? "middle" : al==="right"&&bw ? "end" : "start";
      const lines = String(o.text || "").split("\n");
      const ts = lines.map((ln, i) => `<tspan x="${x}" y="${t + fs*0.9 + i*fs*lh}">${esc(ln)}</tspan>`).join("");
      return `<text fill="${fill==="none"?"#fff":fill}" font-size="${fs}" text-anchor="${anc}" font-weight="${esc(o.fontWeight||"normal")}" font-family="${esc(o.fontFamily||"sans-serif")},sans-serif"${op}>${ts}</text>`;
    }
    return "";
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${esc(j.background||"#1e293b")}"/>${parts}</svg>`;
}
function renderTemplatesGrid() {
  const grid = document.getElementById("dsTemplateGrid");
  if (!grid) return;
  const q = (document.getElementById("dsSearchInput")?.value || "").toLowerCase();
  const tp = document.getElementById("dsFilterType")?.value || "all";
  const or = document.getElementById("dsFilterOrient")?.value || "all";
  const sort = document.getElementById("dsFilterSort")?.value || "popular";

  let list = dsTemplatesCache.filter((t) => {
    if (t.published === false) return false;
    const cOk = dsActiveCategory === "All" || t.category === dsActiveCategory;
    const tOk = tp === "all" || t.type === tp;
    const oOk = or === "all" || t.orientation === or;
    const qOk = ((t.title || "") + " " + (t.category || "") + " " + (t.tags || "")).toLowerCase().includes(q);
    return cOk && tOk && oOk && qOk;
  });

  if (sort === "popular") list.sort((a, b) => (b.popular || 0) - (a.popular || 0));
  else list.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));

  const cnt = document.getElementById("dsResultCount");
  if (cnt) cnt.textContent = `${list.length} templates found`;

  grid.innerHTML = list.length ? list.map((t) => {
    const isFav = dsFavourites.includes(t.id);
    const isPrem = t.type === "Premium";
    return `<div class="ds-tpl-card">
     <div class="ds-tpl-thumb">
        ${t.previewUrl ? `<img src="${esc(t.previewUrl)}" alt="${esc(t.title)}">` : renderFabricThumbSvg(t)} 
      <span class="ds-tpl-badge ${isPrem ? "premium" : "free"}">${isPrem ? `👑 Premium ${t.price ? "৳" + t.price : ""}` : "FREE"}</span>
        <button type="button" class="ds-tpl-fav" data-fav="${esc(t.id)}">${isFav ? "❤️" : "🤍"}</button>
      </div>
      <div class="ds-tpl-body">
        <div>
          <b style="font-size:14px;display:block">${esc(t.title)}</b>
          <small style="color:var(--muted)">${esc(t.category)} · ${esc(t.orientation || "Square")}</small>
        </div>
        <button type="button" class="btn primary btn-sm" style="width:100%" data-use-tpl="${esc(t.id)}">✏️ Customize Design →</button>
      </div>
    </div>`;
  }).join("") : '<p style="grid-column:1/-1;color:var(--muted)">কোনো টেমপ্লেট খুঁজে পাওয়া যায়নি।</p>';

  grid.querySelectorAll("[data-fav]").forEach((b) => b.addEventListener("click", () => {
    const id = b.dataset.fav;
    if (dsFavourites.includes(id)) dsFavourites = dsFavourites.filter((x) => x !== id);
    else dsFavourites.push(id);
    localStorage.setItem("dreamit_ds_favs", JSON.stringify(dsFavourites));
    renderTemplatesGrid();
  }));
  grid.querySelectorAll("[data-use-tpl]").forEach((b) => b.addEventListener("click", () => openTemplateInEditor(b.dataset.useTpl)));
}

["dsSearchInput", "dsFilterType", "dsFilterOrient", "dsFilterSort"].forEach((id) => {
  document.getElementById(id)?.addEventListener("input", renderTemplatesGrid);
  document.getElementById(id)?.addEventListener("change", renderTemplatesGrid);
});

/* 6. Tab Switching */
function switchDsTab(tab) {
  document.querySelectorAll("#dsMainTabs .tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.dstab === tab));
  ["market", "editor", "mydesigns", "admin"].forEach((k) => {
    const el = document.getElementById("dsPane-" + k);
    if (el) el.style.display = k === tab ? "block" : "none";
  });
  if (tab === "editor" && !dsFabric) initBlankEditor(600, 600, "Untitled Dream Design");
  if (tab === "mydesigns") loadMyDesigns();
  if (tab === "admin") renderAdminTplList();
}
document.querySelectorAll("#dsMainTabs .tab-btn").forEach((b) => b.addEventListener("click", () => switchDsTab(b.dataset.dstab)));

/* 7. Fabric.js Editor Core */
async function ensureFabricCanvas(w, h) {
  const fabric = await ensureFabricLoaded();
  const canvasEl = document.getElementById("dsFabricCanvas");
  if (!dsFabric) {
    dsFabric = new fabric.Canvas(canvasEl, { width: w, height: h, backgroundColor: "#ffffff", preserveObjectStacking: true });
    dsFabric.on("object:added", pushUndoState);
    dsFabric.on("object:modified", pushUndoState);
    dsFabric.on("object:removed", pushUndoState);
    dsFabric.on("selection:created", renderInspector);
    dsFabric.on("selection:updated", renderInspector);
    dsFabric.on("selection:cleared", renderInspector);
  } else {
    dsFabric.setDimensions({ width: w, height: h });
  }
  fitCanvasZoom();
  return dsFabric;
}

function fitCanvasZoom() {
  const stage = document.getElementById("dsCanvasStage");
  const frame = document.getElementById("dsCanvasFrame");
  if (!stage || !frame || !dsFabric) return;
  const maxW = Math.max(260, stage.clientWidth - 40);
  const autoScale = Math.min(1, maxW / dsFabric.getWidth());
  dsZoom = Number((autoScale).toFixed(2));
  applyZoom();
}

function applyZoom() {
  const frame = document.getElementById("dsCanvasFrame");
  const lbl = document.getElementById("dsZoomVal");
  if (frame) frame.style.transform = `scale(${dsZoom})`;
  if (lbl) lbl.textContent = Math.round(dsZoom * 100) + "%";
}

function pushUndoState() {
  if (dsIsRestoring || !dsFabric) return;
  const json = JSON.stringify(dsFabric.toJSON());
  if (dsUndoStack[dsUndoStack.length - 1] !== json) {
    dsUndoStack.push(json);
    if (dsUndoStack.length > 30) dsUndoStack.shift();
    dsRedoStack = [];
  }
  if (dsActiveLeftTool === "layers") renderLeftToolContent();
}

async function initBlankEditor(w = 600, h = 600, title = "Untitled Dream Design") {
  switchDsTab("editor");
  dsCurrentTemplateMeta = { id: "blank", type: "Free", price: 0 };
  dsCurrentProjectId = "";
  document.getElementById("dsProjectTitle").value = title;
  const c = await ensureFabricCanvas(w, h);
  dsIsRestoring = true;
  c.clear();
  c.setBackgroundColor("#ffffff", () => {
    c.renderAll();
    dsIsRestoring = false;
    dsUndoStack = [JSON.stringify(c.toJSON())];
    dsRedoStack = [];
    renderLeftToolContent();
    renderInspector();
  });
}

async function openTemplateInEditor(tplId) {
  const tpl = dsTemplatesCache.find((x) => x.id === tplId);
  if (!tpl) return;
  switchDsTab("editor");
  dsCurrentTemplateMeta = tpl;
  dsCurrentProjectId = "";
  document.getElementById("dsProjectTitle").value = tpl.title || "Custom Design";
  const c = await ensureFabricCanvas(tpl.width || 600, tpl.height || 600);
  dsIsRestoring = true;
  const json = typeof tpl.fabricJson === "string" ? JSON.parse(tpl.fabricJson) : tpl.fabricJson;
  c.loadFromJSON(json, () => {
    c.renderAll();
    dsIsRestoring = false;
    dsUndoStack = [JSON.stringify(c.toJSON())];
    dsRedoStack = [];
    renderLeftToolContent();
    renderInspector();
  });
}

document.querySelectorAll(".ds-blank-card").forEach((b) => b.addEventListener("click", () => {
  const [w, h] = b.dataset.blank.split("x").map(Number);
  initBlankEditor(w || 600, h || 600, b.querySelector("b")?.textContent || "Blank Design");
}));
document.getElementById("dsStartBlankQuickBtn")?.addEventListener("click", () => initBlankEditor(600, 600, "Blank Design"));

document.getElementById("dsUndoBtn")?.addEventListener("click", () => {
  if (!dsFabric || dsUndoStack.length <= 1) return;
  dsRedoStack.push(dsUndoStack.pop());
  const prev = dsUndoStack[dsUndoStack.length - 1];
  dsIsRestoring = true;
  dsFabric.loadFromJSON(prev, () => { dsFabric.renderAll(); dsIsRestoring = false; renderInspector(); });
});

document.getElementById("dsRedoBtn")?.addEventListener("click", () => {
  if (!dsFabric || !dsRedoStack.length) return;
  const next = dsRedoStack.pop();
  dsUndoStack.push(next);
  dsIsRestoring = true;
  dsFabric.loadFromJSON(next, () => { dsFabric.renderAll(); dsIsRestoring = false; renderInspector(); });
});

document.getElementById("dsZoomInBtn")?.addEventListener("click", () => { dsZoom = Math.min(1.5, +(dsZoom + 0.1).toFixed(2)); applyZoom(); });
document.getElementById("dsZoomOutBtn")?.addEventListener("click", () => { dsZoom = Math.max(0.3, +(dsZoom - 0.1).toFixed(2)); applyZoom(); });

/* 8. Left Panel Tools */
document.querySelectorAll("#dsLeftRail .ds-ed-rail-btn").forEach((b) => b.addEventListener("click", () => {
  document.querySelectorAll("#dsLeftRail .ds-ed-rail-btn").forEach((x) => x.classList.remove("active"));
  b.classList.add("active");
  dsActiveLeftTool = b.dataset.edtool;
  renderLeftToolContent();
}));

function renderLeftToolContent() {
  const box = document.getElementById("dsToolContent");
  if (!box) return;
  const fabric = window.fabric;
  if (dsActiveLeftTool === "text") {
    box.innerHTML = `<div class="ds-prop-grid">
      <button type="button" class="btn primary btn-sm" id="dsAddHeading">+ Add Heading</button>
      <button type="button" class="btn outline btn-sm" id="dsAddSub">+ Add Subheading</button>
      <button type="button" class="btn outline btn-sm" id="dsAddBangla">+ বাংলা লেখা যোগ করুন</button>
    </div>`;
    const addTxt = (txt, size, weight, fam = "Inter") => {
      if (!dsFabric || !fabric) return;
      const t = new fabric.Textbox(txt, { left: 60, top: 80, width: 260, fontSize: size, fontWeight: weight, fill: "#0f172a", fontFamily: fam });
      dsFabric.add(t).setActiveObject(t);
    };
    document.getElementById("dsAddHeading").onclick = () => addTxt("Your Heading", 38, "bold");
    document.getElementById("dsAddSub").onclick = () => addTxt("Subheading text here", 22, "normal");
    document.getElementById("dsAddBangla").onclick = () => addTxt("আপনার বাংলা লেখা", 28, "bold", "Hind Siliguri");
  } else if (dsActiveLeftTool === "shapes") {
    box.innerHTML = `<div class="ds-prop-grid">
      <button type="button" class="btn outline btn-sm" id="dsAddRect">⬜ Rectangle Box</button>
      <button type="button" class="btn outline btn-sm" id="dsAddCircle">⚪ Circle</button>
      <button type="button" class="btn outline btn-sm" id="dsAddPill">💊 Rounded Badge</button>
      <button type="button" class="btn outline btn-sm" id="dsAddTri">🔺 Triangle</button>
      <button type="button" class="btn outline btn-sm" id="dsAddLine">➖ Divider Line</button>
    </div>`;
    document.getElementById("dsAddRect").onclick = () => dsFabric.add(new fabric.Rect({ left: 80, top: 80, width: 160, height: 100, fill: "#356dff" }));
    document.getElementById("dsAddCircle").onclick = () => dsFabric.add(new fabric.Circle({ left: 100, top: 100, radius: 60, fill: "#10b981" }));
    document.getElementById("dsAddPill").onclick = () => dsFabric.add(new fabric.Rect({ left: 90, top: 120, width: 180, height: 46, rx: 23, ry: 23, fill: "#f59e0b" }));
    document.getElementById("dsAddTri").onclick = () => dsFabric.add(new fabric.Triangle({ left: 110, top: 110, width: 110, height: 100, fill: "#ec4899" }));
    document.getElementById("dsAddLine").onclick = () => dsFabric.add(new fabric.Rect({ left: 60, top: 160, width: 280, height: 4, fill: "#0f172a" }));
  } else if (dsActiveLeftTool === "uploads") {
    box.innerHTML = `<div class="ds-prop-grid">
      <label>Upload Logo / Photo to Canvas</label>
      <input type="file" id="dsCanvasImgUpload" accept="image/*">
      <small style="color:var(--muted)">আপনার ফোন বা পিসি থেকে যেকোনো ছবি সরাসরি ক্যানভাসে বসিয়ে ছোট-বড় করতে পারবেন।</small>
    </div>`;
    document.getElementById("dsCanvasImgUpload").onchange = (e) => {
      const f = e.target.files?.[0];
      if (!f || !dsFabric || !fabric) return;
      const r = new FileReader();
      r.onload = () => {
        fabric.Image.fromURL(r.result, (img) => {
          img.scaleToWidth(Math.min(240, dsFabric.getWidth() * 0.6));
          img.set({ left: 60, top: 60 });
          dsFabric.add(img).setActiveObject(img);
        });
      };
      r.readAsDataURL(f);
    };
  } else if (dsActiveLeftTool === "bg") {
    const colors = ["#ffffff", "#0f172a", "#1e3a8a", "#064e3b", "#7c3aed", "#be123c", "#fffbeb", "#f1f5f9", "#f59e0b"];
    box.innerHTML = `<div class="ds-prop-grid">
      <label>Canvas Background Color</label>
      <input type="color" id="dsBgColorInput" value="#ffffff">
      <div class="ds-swatch-row">${colors.map((c) => `<button type="button" class="ds-swatch" style="background:${c}" data-bgc="${c}"></button>`).join("")}</div>
    </div>`;
    const setBg = (col) => { if (!dsFabric) return; dsFabric.setBackgroundColor(col, () => { dsFabric.renderAll(); pushUndoState(); }); };
    document.getElementById("dsBgColorInput").oninput = (e) => setBg(e.target.value);
    box.querySelectorAll("[data-bgc]").forEach((b) => b.onclick = () => setBg(b.dataset.bgc));
  } else if (dsActiveLeftTool === "resize") {
    box.innerHTML = `<div class="ds-prop-grid">
      <label>Width (px)</label><input type="number" id="dsResW" value="${dsFabric ? dsFabric.getWidth() : 600}">
      <label>Height (px)</label><input type="number" id="dsResH" value="${dsFabric ? dsFabric.getHeight() : 600}">
      <button type="button" class="btn primary btn-sm" id="dsApplyResizeBtn">Apply Size</button>
    </div>`;
    document.getElementById("dsApplyResizeBtn").onclick = () => {
      const w = Math.max(200, Math.min(2000, Number(document.getElementById("dsResW").value) || 600));
      const h = Math.max(200, Math.min(2000, Number(document.getElementById("dsResH").value) || 600));
      dsFabric?.setDimensions({ width: w, height: h });
      fitCanvasZoom();
    };
  } else if (dsActiveLeftTool === "layers") {
    const objs = dsFabric ? dsFabric.getObjects().slice().reverse() : [];
    const active = dsFabric?.getActiveObject();
    box.innerHTML = objs.length ? objs.map((o, i) => {
      const idx = objs.length - 1 - i;
      const lbl = o.text ? `"${o.text.slice(0, 18)}"` : o.type.toUpperCase();
      return `<div class="ds-layer-item ${o === active ? "active" : ""}" data-lidx="${idx}"><span>${esc(lbl)}</span><small>#${idx + 1}</small></div>`;
    }).join("") : '<p style="font-size:12px;color:var(--muted)">No layers yet.</p>';
    box.querySelectorAll("[data-lidx]").forEach((el) => el.onclick = () => {
      const o = dsFabric.item(Number(el.dataset.lidx));
      if (o) { dsFabric.setActiveObject(o); dsFabric.renderAll(); renderLeftToolContent(); renderInspector(); }
    });
  }
}

/* 9. Right Inspector */
function renderInspector() {
  const box = document.getElementById("dsInspectorBody");
  if (!box || !dsFabric) return;
  const o = dsFabric.getActiveObject();
  if (!o) { box.innerHTML = '<p style="color:var(--muted)">ক্যানভাসের যেকোনো এলিমেন্ট সিলেক্ট করুন।</p>'; return; }
  const isText = o.type === "i-text" || o.type === "textbox" || o.type === "text";
  box.innerHTML = `<div class="ds-prop-grid">
    ${isText ? `
      <div><label>Text Content</label><textarea id="dsInsText">${esc(o.text || "")}</textarea></div>
      <div><label>Font Family</label><select id="dsInsFont">
        <option ${o.fontFamily === "Inter" ? "selected" : ""}>Inter</option>
        <option ${o.fontFamily === "Hind Siliguri" ? "selected" : ""}>Hind Siliguri</option>
        <option ${o.fontFamily === "Noto Sans Bengali" ? "selected" : ""}>Noto Sans Bengali</option>
        <option ${o.fontFamily === "Georgia" ? "selected" : ""}>Georgia</option>
        <option ${o.fontFamily === "Courier New" ? "selected" : ""}>Courier New</option>
      </select></div>
      <div><label>Font Size</label><input type="number" id="dsInsSize" value="${o.fontSize || 24}" min="8" max="200"></div>
    ` : ""}
    <div><label>Color (Fill)</label><input type="color" id="dsInsFill" value="${typeof o.fill === "string" && o.fill.startsWith("#") ? o.fill : "#000000"}"></div>
    <div><label>Opacity</label><input type="range" id="dsInsOp" min="0.1" max="1" step="0.05" value="${o.opacity ?? 1}"></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap">
      <button type="button" class="btn outline btn-sm" id="dsInsFront">⬆ Front</button>
      <button type="button" class="btn outline btn-sm" id="dsInsBack">⬇ Back</button>
      <button type="button" class="btn outline btn-sm" id="dsInsDup">📄 Duplicate</button>
      <button type="button" class="btn danger btn-sm" id="dsInsDel">🗑️ Delete</button>
    </div>
  </div>`;

  if (isText) {
    document.getElementById("dsInsText").oninput = (e) => { o.set("text", e.target.value); dsFabric.renderAll(); };
    document.getElementById("dsInsFont").onchange = (e) => { o.set("fontFamily", e.target.value); dsFabric.renderAll(); pushUndoState(); };
    document.getElementById("dsInsSize").oninput = (e) => { o.set("fontSize", Number(e.target.value) || 20); dsFabric.renderAll(); };
  }
  document.getElementById("dsInsFill").oninput = (e) => { o.set("fill", e.target.value); dsFabric.renderAll(); };
  document.getElementById("dsInsOp").oninput = (e) => { o.set("opacity", Number(e.target.value)); dsFabric.renderAll(); };
  document.getElementById("dsInsFront").onclick = () => { o.bringForward(); dsFabric.renderAll(); pushUndoState(); };
  document.getElementById("dsInsBack").onclick = () => { o.sendBackwards(); dsFabric.renderAll(); pushUndoState(); };
  document.getElementById("dsInsDup").onclick = () => {
    o.clone((cl) => { cl.set({ left: (o.left || 0) + 20, top: (o.top || 0) + 20 }); dsFabric.add(cl).setActiveObject(cl); });
  };
  document.getElementById("dsInsDel").onclick = () => { dsFabric.remove(o); dsFabric.discardActiveObject(); dsFabric.renderAll(); renderInspector(); };
}

/* 10. Save & Download */
async function checkDesignPremiumAccess() {
  if (!dsCurrentTemplateMeta || dsCurrentTemplateMeta.type !== "Premium") return true;
  if (!auth.currentUser) return false;
  try {
    const ad = await getDoc(doc(db, "admins", auth.currentUser.uid));
    if (ad.exists()) return true;
    const us = await getDoc(doc(db, "users", auth.currentUser.uid));
    if (us.exists() && us.data()?.designPremium) return true;
  } catch {}
  return false;
}

document.getElementById("dsDownloadBtn")?.addEventListener("click", async () => {
  if (!dsFabric) return;
  const hasAccess = await checkDesignPremiumAccess();
  if (!hasAccess) {
    if (confirm(`👑 এটি একটি Premium টেমপ্লেট (মূল্য: ৳${dsCurrentTemplateMeta.price || 120})। অর্ডার বা প্রিমিয়াম এক্সেস নিতে Order পেজে যাবেন?`)) {
      window.openPage?.("order");
    }
    return;
  }
  dsFabric.discardActiveObject();
  dsFabric.renderAll();
  const fmt = document.getElementById("dsExportFormat").value;
  const fname = (document.getElementById("dsProjectTitle").value.trim() || "dreamit-design").replace(/[^a-zA-Z0-9_\-\u0980-\u09FF]+/g, "_");
  const dataUrl = dsFabric.toDataURL({ format: fmt === "jpeg" ? "jpeg" : "png", quality: 0.95, multiplier: 2 });

  if (fmt === "pdf" && window.jspdf?.jsPDF) {
    const { jsPDF } = window.jspdf;
    const w = dsFabric.getWidth(), h = dsFabric.getHeight();
    const pdf = new jsPDF({ orientation: w > h ? "landscape" : "portrait", unit: "px", format: [w, h] });
    pdf.addImage(dataUrl, "PNG", 0, 0, w, h);
    pdf.save(fname + ".pdf");
  } else {
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${fname}.${fmt === "jpeg" ? "jpg" : "png"}`;
    a.click();
  }
});

document.getElementById("dsSaveDesignBtn")?.addEventListener("click", async () => {
  if (!dsFabric) return;
  const u = auth.currentUser;
  const pid = dsCurrentProjectId || ("PRJ-" + Date.now());
  dsCurrentProjectId = pid;
  const payload = {
    projectId: pid,
    uid: u?.uid || "guest",
    title: document.getElementById("dsProjectTitle").value.trim() || "Untitled Design",
    width: dsFabric.getWidth(),
    height: dsFabric.getHeight(),
    thumbDataUrl: dsFabric.toDataURL({ format: "jpeg", quality: 0.55, multiplier: 0.4 }),
    fabricJson: JSON.stringify(dsFabric.toJSON()),
    updatedAtMs: Date.now(),
    updatedAtText: new Date().toLocaleString(),
  };

  if (u) {
    try {
      await setDoc(doc(db, "designProjects", pid), { ...payload, createdAt: serverTimestamp() }, { merge: true });
      alert("✅ ডিজাইনটি আপনার My Designs ড্যাশবোর্ডে সেভ হয়েছে!");
      return;
    } catch {}
  }
  const local = JSON.parse(localStorage.getItem("dreamit_ds_projects") || "[]").filter((x) => x.projectId !== pid);
  local.unshift(payload);
  localStorage.setItem("dreamit_ds_projects", JSON.stringify(local.slice(0, 20)));
  alert("✅ ডিজাইনটি ব্রাউজারে সেভ হয়েছে!");
});

async function loadMyDesigns() {
  const grid = document.getElementById("dsMyDesignsGrid");
  if (!grid) return;
  let items = JSON.parse(localStorage.getItem("dreamit_ds_projects") || "[]");
  if (auth.currentUser) {
    try {
      const s = await getDocs(query(collection(db, "designProjects"), where("uid", "==", auth.currentUser.uid)));
      const cloud = s.docs.map((d) => d.data());
      if (cloud.length) items = cloud.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
    } catch {}
  }
  grid.innerHTML = items.length ? items.map((p) => `<div class="ds-tpl-card">
    <div class="ds-tpl-thumb"><img src="${esc(p.thumbDataUrl || "")}" alt="${esc(p.title)}"></div>
    <div class="ds-tpl-body">
      <div><b>${esc(p.title)}</b><small style="display:block;color:var(--muted)">${esc(p.updatedAtText || "")}</small></div>
      <div style="display:flex;gap:6px">
        <button type="button" class="btn primary btn-sm" style="flex:1" data-open-prj="${esc(p.projectId)}">✏️ Open</button>
        <button type="button" class="btn danger btn-sm" data-del-prj="${esc(p.projectId)}">🗑️</button>
      </div>
    </div>
  </div>`).join("") : '<p style="color:var(--muted)">এখনো কোনো ডিজাইন সেভ করা হয়নি।</p>';

  grid.querySelectorAll("[data-open-prj]").forEach((b) => b.onclick = async () => {
    const p = items.find((x) => x.projectId === b.dataset.openPrj);
    if (!p) return;
    switchDsTab("editor");
    dsCurrentProjectId = p.projectId;
    document.getElementById("dsProjectTitle").value = p.title;
    const c = await ensureFabricCanvas(p.width || 600, p.height || 600);
    dsIsRestoring = true;
    c.loadFromJSON(JSON.parse(p.fabricJson), () => { c.renderAll(); dsIsRestoring = false; });
  });
  grid.querySelectorAll("[data-del-prj]").forEach((b) => b.onclick = async () => {
    if (!confirm("Delete this saved design?")) return;
    const id = b.dataset.delPrj;
    try { await deleteDoc(doc(db, "designProjects", id)); } catch {}
    const local = JSON.parse(localStorage.getItem("dreamit_ds_projects") || "[]").filter((x) => x.projectId !== id);
    localStorage.setItem("dreamit_ds_projects", JSON.stringify(local));
    loadMyDesigns();
  });
}
document.getElementById("dsRefreshMyBtn")?.addEventListener("click", loadMyDesigns);

/* 11. Admin Template Manager */
async function checkAndShowAdminDsTab() {
  const btn = document.getElementById("dsAdminTabBtn");
  if (!btn || !auth.currentUser) return;
  try {
    const ad = await getDoc(doc(db, "admins", auth.currentUser.uid));
    btn.style.display = ad.exists() ? "inline-flex" : "none";
  } catch { btn.style.display = "none"; }
}

document.getElementById("dsSeedStarterBtn")?.addEventListener("click", async () => {
  for (const tpl of STARTER_TEMPLATES) {
    await setDoc(doc(db, "designTemplates", tpl.id), { ...tpl, fabricJson: JSON.stringify(tpl.fabricJson), published: true, createdAtMs: Date.now() }, { merge: true });
  }
  alert("✅ Starter Pack টেমপ্লেটগুলো ক্লাউডে সেভ হয়েছে!");
  loadCloudTemplates();
});

document.getElementById("dsAdminTplForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = document.getElementById("dsAdmSaveBtn");
  btn.disabled = true; btn.textContent = "Saving...";
  try {
    const id = document.getElementById("dsAdmEditId").value.trim() || ("TPL-" + Date.now());
    let previewUrl = "";
    const file = document.getElementById("dsAdmPreviewFile").files?.[0];
    if (file) previewUrl = await uploadToCloudinary(file);
    else if (dsFabric && document.getElementById("dsAdmUseCurrentCanvas").checked) {
      previewUrl = dsFabric.toDataURL({ format: "jpeg", quality: 0.75, multiplier: 0.6 });
    }
    const useCur = document.getElementById("dsAdmUseCurrentCanvas").checked && dsFabric;
    const payload = {
      id,
      title: document.getElementById("dsAdmTitle").value.trim(),
      category: document.getElementById("dsAdmCat").value,
      type: document.getElementById("dsAdmType").value,
      price: Number(document.getElementById("dsAdmPrice").value || 0),
      orientation: document.getElementById("dsAdmOrient").value,
      tags: document.getElementById("dsAdmTags").value.trim(),
      width: useCur ? dsFabric.getWidth() : 600,
      height: useCur ? dsFabric.getHeight() : 600,
      fabricJson: useCur ? JSON.stringify(dsFabric.toJSON()) : JSON.stringify(STARTER_TEMPLATES[0].fabricJson),
      published: true,
      popular: 90,
      createdAtMs: Date.now(),
    };
    if (previewUrl) payload.previewUrl = previewUrl;
    await setDoc(doc(db, "designTemplates", id), payload, { merge: true });
    e.target.reset();
    document.getElementById("dsAdmEditId").value = "";
    await loadCloudTemplates();
    alert("✅ Template Published!");
  } catch (err) { alert("Error: " + err.message); }
  finally { btn.disabled = false; btn.textContent = "💾 Save & Publish Template"; }
});

function renderAdminTplList() {
  const box = document.getElementById("dsAdminTplList");
  if (!box) return;
  box.innerHTML = dsTemplatesCache.map((t) => `<div class="order-row">
    <div class="order-row-top">
      <span><b>${esc(t.title)}</b> · <span class="job-tag">${esc(t.category)}</span> · <span class="job-tag">${esc(t.type)} ${t.price ? "৳" + t.price : ""}</span></span>
      <div style="display:flex;gap:6px">
        <button type="button" class="btn outline btn-sm" data-adm-toggle="${esc(t.id)}">${t.type === "Free" ? "Make Premium" : "Make Free"}</button>
        <button type="button" class="btn danger btn-sm" data-adm-del="${esc(t.id)}">Delete</button>
      </div>
    </div>
  </div>`).join("");

  box.querySelectorAll("[data-adm-toggle]").forEach((b) => b.onclick = async () => {
    const t = dsTemplatesCache.find((x) => x.id === b.dataset.admToggle);
    if (!t) return;
    const nt = t.type === "Free" ? "Premium" : "Free";
    await setDoc(doc(db, "designTemplates", t.id), { ...t, type: nt, fabricJson: typeof t.fabricJson === "string" ? t.fabricJson : JSON.stringify(t.fabricJson) }, { merge: true });
    loadCloudTemplates();
  });
  box.querySelectorAll("[data-adm-del]").forEach((b) => b.onclick = async () => {
    if (!confirm("Delete template?")) return;
    await deleteDoc(doc(db, "designTemplates", b.dataset.admDel));
    loadCloudTemplates();
  });
}

/* 12. Initialize */
renderCatPills();
loadCloudTemplates();
auth.onAuthStateChanged(() => { checkAndShowAdminDsTab(); });