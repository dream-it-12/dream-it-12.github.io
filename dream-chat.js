import { getApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const DREAM_CHAT_API_URL = "https://dream-chat-api.monstervillain420.workers.dev";
const auth = getAuth(getApp());

const style = document.createElement("style");
style.textContent = `
.dream-chat-shell{display:grid;grid-template-columns:250px minmax(0,1fr);gap:16px;align-items:stretch;max-width:1180px;margin:0 auto}
.dream-chat-tools,.dream-chat-main{border:1px solid var(--line);border-radius:18px;background:var(--surface)}
.dream-chat-tools{padding:16px}
.dream-chat-tools h3{margin:0 0 12px;font-size:15px}
.dream-chat-tool{display:flex;align-items:center;gap:10px;width:100%;padding:10px 12px;margin:5px 0;border:1px solid var(--line);border-radius:12px;background:var(--surface2);color:var(--ink);text-align:left;font:inherit;font-size:13px;font-weight:700;cursor:pointer;transition:.2s}
.dream-chat-tool.active{border-color:var(--accent);background:var(--accent-soft);color:var(--accent)}
.dream-chat-main{min-height:580px;display:flex;flex-direction:column;overflow:hidden}
.dream-chat-head{padding:14px 18px;border-bottom:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;gap:10px;background:var(--bg-soft)}
.dream-chat-feed{padding:20px;display:flex;flex-direction:column;gap:14px;flex:1;min-height:340px;max-height:540px;overflow-y:auto}
.dream-chat-msg{max-width:min(88%,720px);padding:13px 15px;border:1px solid var(--line);border-radius:15px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.6;font-size:13.5px}
.dream-chat-msg.user{align-self:flex-end;background:var(--accent-soft);border-color:var(--accent)}
.dream-chat-msg.assistant{align-self:flex-start;background:var(--surface2)}
.dream-chat-msg.error{align-self:flex-start;background:#fef2f2;border-color:#fecaca;color:#b91c1c}
.dream-chat-actions{display:flex;gap:8px;margin-top:8px;padding-top:6px;border-top:1px dashed var(--line)}
.dream-chat-act-btn{background:transparent;border:1px solid var(--line);color:var(--muted);border-radius:8px;padding:3px 9px;font-size:11px;font-weight:700;cursor:pointer}
.dream-chat-compose{padding:12px 14px;border-top:1px solid var(--line);display:flex;gap:8px;align-items:flex-end;background:var(--surface)}
.dream-chat-compose textarea{flex:1;min-height:48px;max-height:140px;resize:vertical;padding:11px 13px;border:1px solid var(--line);border-radius:12px;background:var(--surface2);color:var(--ink);font:inherit;font-size:13.5px;outline:none}
.dream-chat-compose textarea:focus{border-color:var(--accent)}
.dream-chat-attach-prev{display:none;align-items:center;gap:8px;padding:8px 14px;border-top:1px solid var(--line);background:var(--bg-soft);font-size:12px}
.dream-chat-msg-img{max-width:100%;max-height:320px;border-radius:10px;margin-top:8px;display:block;border:1px solid var(--line)}
.dream-chat-note{padding:0 16px 12px;color:var(--muted);font-size:11px}
.dream-chat-pill{font-size:11px;padding:4px 10px;border:1px solid var(--line);border-radius:99px;color:var(--accent);background:var(--surface);font-weight:800}
@media(max-width:760px){.dream-chat-shell{grid-template-columns:1fr}.dream-chat-tools{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.dream-chat-tools h3,.dream-chat-plan-box{grid-column:1/-1}.dream-chat-main{min-height:62vh}.dream-chat-feed{padding:14px}.dream-chat-msg{max-width:95%}}
`;
document.head.appendChild(style);

const mainEl = document.querySelector("main");
const pagerEl = document.querySelector(".page-pager-wrap");

if (mainEl && !document.getElementById("page-ai")) {
  const sec = document.createElement("section");
  sec.className = "page-view";
  sec.id = "page-ai";
  sec.innerHTML = `
    <div class="page-banner">
      <div class="container">
        <div class="banner-top">
          <button type="button" class="back-home-btn" onclick="openPage('home')">← Home</button>
          <div class="breadcrumb">DREAM IT · AI PLATFORM</div>
        </div>
        <h1>✦ Dream-Chat AI</h1>
        <p>Your AI. Your Creativity. Your Future.</p>
      </div>
    </div>
    <div class="page-section">
      <div class="container">
        <div class="dream-chat-shell">
          <aside class="dream-chat-tools">
            <h3>AI Workspace</h3>
            <button class="dream-chat-tool active" type="button" data-ai-tool="chat">💬 <span>AI Chat</span></button>
            <button class="dream-chat-tool" type="button" data-ai-tool="coding">💻 <span>Coding Assistant</span></button>
            <button class="dream-chat-tool" type="button" data-ai-tool="writing">✍️ <span>Writing Assistant</span></button>
            <button class="dream-chat-tool" type="button" data-ai-tool="pdf">📄 <span>PDF / Doc Text</span></button>
            <button class="dream-chat-tool" type="button" data-ai-tool="voice">🎙️ <span>Voice Assistant</span></button>
            <button class="dream-chat-tool" type="button" data-ai-tool="image">🎨 <span>AI Image / Logo</span></button>
            <div class="dream-chat-plan-box" style="margin-top:12px;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--bg-soft)">
              <b style="font-size:12.5px">Dream-Chat Engine</b>
              <p style="font-size:11.5px;color:var(--muted);margin:4px 0 0">Powered by DREAM IT Secure AI</p>
            </div>
          </aside>
          <section class="dream-chat-main">
            <div class="dream-chat-head">
              <div>
                <b id="dreamChatTitle">Dream-Chat AI</b>
                <div style="font-size:11.5px;color:var(--muted)" id="dreamChatSub">সাধারণ প্রশ্ন, বাংলা বা ইংরেজি সাহায্য</div>
              </div>
              <div style="display:flex;gap:8px;align-items:center">
                <span class="dream-chat-pill" id="dreamChatModePill">ONLINE</span>
                <button type="button" class="btn outline btn-sm" id="dreamChatNewBtn">+ New Chat</button>
              </div>
            </div>
            <div class="dream-chat-feed" id="dreamChatFeed" aria-live="polite">
              <div class="dream-chat-msg assistant">স্বাগতম Dream-Chat AI-তে! আমি তোমাকে প্রশ্নের উত্তর, বাংলা-ইংরেজি লেখা, আবেদনপত্র, এবং কোডিং-এর কাজে সাহায্য করতে পারব। কী জানতে চাও?</div>
            </div>
            <div class="dream-chat-attach-prev" id="dreamChatAttachPrev"></div>
            <form class="dream-chat-compose" id="dreamChatForm">
              <input type="file" id="dreamChatFile" accept="image/*,.pdf,.txt,.csv" hidden>
              <button type="button" class="btn outline btn-sm" id="dreamChatAttachBtn" title="Upload Photo / PDF" style="padding:11px 12px">📎</button>
              <button type="button" class="btn outline btn-sm" id="dreamChatMicBtn" title="Speak" style="padding:11px 12px">🎙️</button>
              <textarea id="dreamChatInput" maxlength="8000" placeholder="Dream-Chat-কে কিছু জিজ্ঞেস করো বা ছবি/PDF দাও..."></textarea>
              <button class="btn primary" id="dreamChatSend" type="submit">Send ↑</button>
            </form>
            <div class="dream-chat-note">AI উত্তর ভুল হতে পারে। গুরুত্বপূর্ণ তথ্য যাচাই করে নিও।</div>
          </section>
        </div>
      </div>
    </div>
  `;
  if (pagerEl) mainEl.insertBefore(sec, pagerEl);
  else mainEl.appendChild(sec);
}

let dreamChatHistory = [];
let dreamChatTool = "chat";

const TOOL_META = {
  chat: { title: "Dream-Chat AI", sub: "সাধারণ প্রশ্ন, বাংলা বা ইংরেজি সাহায্য", ph: "Dream-Chat-কে কিছু জিজ্ঞেস করো..." },
  coding: { title: "Coding Assistant", sub: "HTML, CSS, JS, Python কোড লেখা ও ঠিক করা", ph: "কোন কোড লিখতে বা ঠিক করতে চাও লেখো..." },
  writing: { title: "Writing Assistant", sub: "আবেদনপত্র, CV, ইমেইল, পোস্ট ও অনুবাদ", ph: "কী বিষয়ে লেখা বা অনুবাদ দরকার লেখো..." },
  pdf: { title: "PDF / Document Assistant", sub: "ডকুমেন্ট বা লেখা Paste করে সারাংশ জানো", ph: "ডকুমেন্টের লেখা এখানে Paste করে প্রশ্ন করো..." },
  voice: { title: "Voice Assistant", sub: "মাইকে কথা বলো অথবা সংক্ষিপ্ত উত্তর শোনো", ph: "🎙️ বাটনে চাপ দিয়ে বলো অথবা লেখো..." },
  image: { title: "Image Prompt Studio", sub: "লোগো, পোস্টার ও AI ছবির প্রম্পট তৈরি", ph: "কেমন ছবি বা লোগোর ডিজাইন চাও বর্ণনা করো..." },
};

const feed = document.getElementById("dreamChatFeed");
const form = document.getElementById("dreamChatForm");
const input = document.getElementById("dreamChatInput");
const sendBtn = document.getElementById("dreamChatSend");
const micBtn = document.getElementById("dreamChatMicBtn");

function renderSafeFormattedText(container, text) {
  container.textContent = "";
  String(text || "").split("\n").forEach((line, idx, arr) => {
    line.replace(/^\s*\*\s+/, "• ").split(/(\*\*[^*]+\*\*)/g).forEach((part) => {
      if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
        const b = document.createElement("strong");
        b.textContent = part.slice(2, -2);
        container.appendChild(b);
      } else container.appendChild(document.createTextNode(part));
    });
    if (idx < arr.length - 1) container.appendChild(document.createElement("br"));
  });
}

function appendMsg(role, text, mediaUrl = "") { 
  const div = document.createElement("div");
  div.className = "dream-chat-msg " + role;
  const txtNode = document.createElement("div");
  if (role === "assistant") renderSafeFormattedText(txtNode, text);
  else txtNode.textContent = text;
  div.appendChild(txtNode);
if (mediaUrl) {
    const img = document.createElement("img");
    img.className = "dream-chat-msg-img";
    img.src = mediaUrl;
    div.appendChild(img);
    if (role === "assistant") {
      const dl = document.createElement("a");
      dl.href = mediaUrl; dl.download = "dream-ai-design.jpg";
      dl.className = "btn outline btn-sm"; dl.style.marginTop = "8px";
      dl.textContent = "📥 Download Design";
      div.appendChild(dl);
    }
}
  if (role === "assistant") {
    const acts = document.createElement("div");
    acts.className = "dream-chat-actions";

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "dream-chat-act-btn";
    copyBtn.textContent = "📋 Copy";
    copyBtn.onclick = () => {
      navigator.clipboard?.writeText(text);
      copyBtn.textContent = "✓ Copied";
      setTimeout(() => (copyBtn.textContent = "📋 Copy"), 1500);
    };
    acts.appendChild(copyBtn);

    if ("speechSynthesis" in window) {
      const speakBtn = document.createElement("button");
      speakBtn.type = "button";
      speakBtn.className = "dream-chat-act-btn";
      speakBtn.textContent = "🔊 Listen";
      speakBtn.onclick = () => {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = /[\u0980-\u09FF]/.test(text) ? "bn-BD" : "en-US";
        window.speechSynthesis.speak(u);
      };
      acts.appendChild(speakBtn);
    }
    div.appendChild(acts);
  }

  feed.appendChild(div);
  feed.scrollTop = feed.scrollHeight;
  return div;
}

document.querySelectorAll("[data-ai-tool]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("[data-ai-tool]").forEach((b) => b.classList.toggle("active", b === btn));
    dreamChatTool = btn.dataset.aiTool || "chat";
    const meta = TOOL_META[dreamChatTool] || TOOL_META.chat;
    document.getElementById("dreamChatTitle").textContent = meta.title;
    document.getElementById("dreamChatSub").textContent = meta.sub;
    input.placeholder = meta.ph;
  });
});

document.getElementById("dreamChatNewBtn")?.addEventListener("click", () => {
  dreamChatHistory = [];
  feed.innerHTML = "";
  appendMsg("assistant", "নতুন চ্যাট শুরু হয়েছে! বলো, কীভাবে সাহায্য করতে পারি?");
});

if (micBtn) {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) micBtn.style.display = "none";
  else {
    let activeRec = null;
    micBtn.addEventListener("click", () => {
      if (activeRec) { try { activeRec.stop(); } catch {} activeRec = null; micBtn.textContent = "🎙️"; return; }
      const rec = new SpeechRec(); activeRec = rec; rec.lang = "bn-BD"; rec.interimResults = false; micBtn.textContent = "🔴";
      rec.onresult = (ev) => { const s = ev.results?.[0]?.[0]?.transcript || ""; if (s) input.value = (input.value ? input.value + " " : "") + s; };
      rec.onerror = () => { activeRec = null; micBtn.textContent = "🎙️"; };
      rec.onend = () => { activeRec = null; micBtn.textContent = "🎙️"; };
      rec.start();
    });
  }
}

async function getTokenWithTimeout(user, ms = 10000) {
  return Promise.race([
    user.getIdToken(),
    new Promise((_, reject) => setTimeout(() => reject(new Error("লগইন টোকেন পেতে দেরি হচ্ছে। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।")), ms)),
  ]);
}
let pendingAttachment = null, pendingPreviewUrl = "";
const fileInp = document.getElementById("dreamChatFile");
const attachPrev = document.getElementById("dreamChatAttachPrev");
document.getElementById("dreamChatAttachBtn")?.addEventListener("click", () => fileInp?.click());
function clearAttachment() {
  pendingAttachment = null; pendingPreviewUrl = "";
  if (fileInp) fileInp.value = "";
  if (attachPrev) { attachPrev.style.display = "none"; attachPrev.innerHTML = ""; }
}
fileInp?.addEventListener("change", async (e) => {
  const f = e.target.files?.[0]; if (!f) return;
  if (f.size > 4 * 1024 * 1024) { alert("সর্বোচ্চ 4MB ফাইল আপলোড করা যাবে।"); clearAttachment(); return; }
  if (f.type.startsWith("image/")) {
    const url = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f); });
    const img = new Image(); img.src = url;
    await new Promise((res) => (img.onload = res));
    const max = 1200, scale = Math.min(1, max / Math.max(img.width, img.height));
    const cv = document.createElement("canvas");
    cv.width = Math.round(img.width * scale); cv.height = Math.round(img.height * scale);
    cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
    const comp = cv.toDataURL("image/jpeg", 0.82);
    pendingPreviewUrl = comp;
    pendingAttachment = { name: f.name, mimeType: "image/jpeg", data: comp.split(",")[1] };
  } else if (f.type === "application/pdf") {
    const b64 = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result.split(",")[1]); r.readAsDataURL(f); });
    pendingPreviewUrl = "";
    pendingAttachment = { name: f.name, mimeType: "application/pdf", data: b64 };
  } else {
    const txt = await f.text();
    input.value = `[File: ${f.name}]\n${txt.slice(0, 6000)}\n\n` + input.value;
    clearAttachment(); return;
  }
  attachPrev.style.display = "flex";
  attachPrev.innerHTML = `<span>${pendingPreviewUrl ? "🖼️" : "📄"} <b>${f.name}</b></span><button type="button" class="btn danger btn-sm" id="dcClearAttBtn">✕</button>`;
  document.getElementById("dcClearAttBtn").onclick = clearAttachment;
});
form?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const prompt = input.value.trim();
  if (!prompt && !pendingAttachment) return;
  const finalPrompt = prompt || "এই ছবি/ডকুমেন্টটি বিশ্লেষণ করে বিস্তারিত বলো।";

  if (!auth.currentUser) {
    alert("Dream-Chat AI ব্যবহার করতে প্রথমে লগইন করুন।");
    return;
  }

  const sendAttachment = pendingAttachment; const sendPrevUrl = pendingPreviewUrl; clearAttachment();
  appendMsg("user", finalPrompt, sendPrevUrl);
  dreamChatHistory.push({ role: "user", content: finalPrompt });

  const loadingBubble = appendMsg("assistant", "⏳ চিন্তা করছি...");
  sendBtn.disabled = true;
  sendBtn.textContent = "...";

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 55000);

  try {
    const token = await getTokenWithTimeout(auth.currentUser, 10000);

    const response = await fetch(DREAM_CHAT_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify({ tool: dreamChatTool, messages: dreamChatHistory.slice(-8), attachment: sendAttachment }),
      signal: controller.signal,
    });

    const rawText = await response.text();
    let data = null;
    try {
      data = JSON.parse(rawText);
    } catch {
      data = null;
    }

    if (!response.ok) {
      const errMsg = data?.error || data?.message || rawText.slice(0, 150) || `Server error (${response.status})`;
      throw new Error(`সার্ভার এরর (${response.status}): ${errMsg}`);
    }

    const answer = data
      ? String(data.reply || data.answer || data.text || data.choices?.[0]?.message?.content || "কোনো উত্তর পাওয়া যায়নি।")
      : (rawText.trim() || "কোনো উত্তর পাওয়া যায়নি।");
loadingBubble.remove();
    appendMsg("assistant", answer, data?.image || "");
    dreamChatHistory.push({ role: "assistant", content: answer });
  } catch (err) {
    loadingBubble.remove();dreamChatHistory.pop();
    let msg = err.message || "সংযোগে সমস্যা হয়েছে। পরে আবার চেষ্টা করুন।";
    if (err.name === "AbortError") {
      msg = "৫৫ সেকেন্ড পার হয়ে গেছে (Timeout)। সার্ভার বা AI API থেকে কোনো উত্তর আসেনি।";
    } else if (msg === "Failed to fetch") {
      msg = "সার্ভারে কানেক্ট করা যাচ্ছে না (CORS বা নেটওয়ার্ক ব্লক)।";
    }
    appendMsg("error", "⚠️ " + msg);
  } finally {
    clearTimeout(timeoutId);
    sendBtn.disabled = false;
    sendBtn.textContent = "Send ↑";
  }
});