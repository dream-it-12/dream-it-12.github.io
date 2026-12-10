(function () {
  if (window.__dreamItPhotoStudioLoaded) return;
  window.__dreamItPhotoStudioLoaded = true;

  let currentTriggerBtn = null;
  let activeTool = null; // 1 | 2 | 3 | 4
  let origImg = null;
  let lastOutputDataUrl = null;
  let cutoutCanvas = null; // cached transparent cutout for Tools 2 & 3
  let selectedBgColor = 'transparent';
  let passportBgColor = '#38bdf8';
  let passportSize = '40x50'; // '40x50' | '35x45'
  let passportZoom = 1;
  let passportOffsetY = 0;

  // 1. Inject Styles matching Dream It Dark Navy Portal
  const style = document.createElement('style');
  style.textContent = `
    #di-ps-overlay {
      position: fixed; inset: 0; z-index: 999999;
      background: rgba(7, 11, 22, 0.94); backdrop-filter: blur(8px);
      display: none; align-items: center; justify-content: center;
      padding: 12px; font-family: system-ui, -apple-system, sans-serif; color: #f8fafc;
    }
    #di-ps-overlay.open { display: flex; }
    #di-ps-modal {
      width: 100%; max-width: 820px; max-height: 92vh; overflow-y: auto;
      background: #0f172a; border: 1px solid #26344f; border-radius: 18px;
      box-shadow: 0 24px 60px rgba(0,0,0,0.65); padding: 16px; box-sizing: border-box;
    }
    .di-ps-head {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      border-bottom: 1px solid #1e293b; padding-bottom: 12px; margin-bottom: 14px; flex-wrap: wrap;
    }
    .di-ps-title { font-size: 18px; font-weight: 800; color: #fff; display: flex; align-items: center; gap: 8px; }
    .di-ps-actions { display: flex; gap: 8px; align-items: center; }
    .di-ps-btn {
      border: 1px solid #334155; background: #1e293b; color: #f8fafc;
      padding: 8px 13px; border-radius: 10px; font-size: 13px; font-weight: 700;
      cursor: pointer; display: inline-flex; align-items: center; gap: 6px;
    }
    .di-ps-btn.primary { background: linear-gradient(135deg, #2563eb, #f97316); border: none; color: #fff; }
    .di-ps-btn.green { background: #16a34a; border: none; color: #fff; }
    .di-ps-btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .di-ps-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 12px;
    }
    .di-ps-card {
      background: #131e36; border: 1px solid #253452; border-radius: 14px;
      padding: 15px; cursor: pointer; transition: transform .15s, border-color .15s;
      display: flex; flex-direction: column; justify-content: space-between;
    }
    .di-ps-card:hover { transform: translateY(-2px); border-color: #3b82f6; }
    .di-ps-num {
      display: inline-block; font-size: 11px; font-weight: 800; color: #93c5fd;
      background: rgba(37,99,235,0.2); border: 1px solid rgba(59,130,246,0.4);
      padding: 3px 9px; border-radius: 999px; margin-bottom: 8px; width: fit-content;
    }
    .di-ps-card h3 { margin: 0 0 6px 0; font-size: 15.5px; color: #fff; }
    .di-ps-card p { margin: 0 0 12px 0; font-size: 12.5px; color: #94a3b8; line-height: 1.45; }
    .di-ps-card-go {
      font-size: 12.5px; font-weight: 700; color: #fb923c; display: flex; align-items: center; gap: 4px;
    }
    .di-ps-work { display: none; }
    .di-ps-work.active { display: block; }
    .di-ps-upload-box {
      border: 2px dashed #334155; border-radius: 14px; padding: 16px; text-align: center;
      background: #0b1222; margin-bottom: 14px;
    }
    .di-ps-controls {
      background: #131e36; border: 1px solid #253452; border-radius: 12px;
      padding: 12px; margin-bottom: 14px; display: flex; flex-direction: column; gap: 10px;
    }
    .di-ps-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
    .di-ps-chip {
      padding: 6px 11px; border-radius: 8px; border: 1px solid #334155;
      background: #0f172a; color: #e2e8f0; font-size: 12px; font-weight: 700; cursor: pointer;
    }
    .di-ps-chip.active { background: #2563eb; border-color: #60a5fa; color: #fff; }
    .di-ps-swatch {
      width: 28px; height: 28px; border-radius: 50%; border: 2px solid #cbd5e1; cursor: pointer;
    }
    .di-ps-swatch.active { outline: 2px solid #f97316; outline-offset: 2px; }
    .di-ps-preview-wrap {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; margin-bottom: 12px;
    }
    .di-ps-preview-box {
      background: #0b1222; border: 1px solid #253452; border-radius: 12px; padding: 10px; text-align: center;
    }
    .di-ps-preview-box img, .di-ps-preview-box canvas {
      max-width: 100%; max-height: 290px; border-radius: 8px; object-fit: contain;
      background-image: linear-gradient(45deg,#1e293b 25%,transparent 25%),linear-gradient(-45deg,#1e293b 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#1e293b 75%),linear-gradient(-45deg,transparent 75%,#1e293b 75%);
      background-size: 16px 16px; background-position: 0 0,0 8px,8px -8px,-8px 0;
    }
    .di-ps-status { font-size: 12.5px; color: #38bdf8; font-weight: 600; min-height: 18px; margin-bottom: 8px; }
  `;
  document.head.appendChild(style);

  // 2. Build Modal HTML
  const overlay = document.createElement('div');
  overlay.id = 'di-ps-overlay';
  overlay.innerHTML = `
    <div id="di-ps-modal">
      <div class="di-ps-head">
        <div class="di-ps-title">✨ Dream It AI Photo Studio</div>
        <div class="di-ps-actions">
          <button type="button" class="di-ps-btn" id="di-ps-order-btn">📩 অর্ডার করুন</button>
          <button type="button" class="di-ps-btn" id="di-ps-close-btn">✕</button>
        </div>
      </div>

      <!-- Tool List (Serial 1, 2, 3, 4 like Cutout.pro) -->
      <div id="di-ps-home">
        <p style="margin:0 0 12px 0;font-size:13px;color:#cbd5e1;">নিচের যেকোনো অটো AI টুল সিলেক্ট করুন:</p>
        <div class="di-ps-grid">
          <div class="di-ps-card" data-tool="1">
            <div>
              <span class="di-ps-num">1. Auto AI Enhancer</span>
              <h3>AI Image Enhancer & Image Upscaler</h3>
              <p>Effortlessly enhance and upscale your photo to get higher resolution image with one single click.</p>
            </div>
            <div class="di-ps-card-go">⚡ 2x / 4x HD Enhance →</div>
          </div>

          <div class="di-ps-card" data-tool="2">
            <div>
              <span class="di-ps-num">2. Auto AI Cutout</span>
              <h3>AI Background Remover</h3>
              <p>Automatically remove photo background in 1 click. Export Transparent PNG or add studio color.</p>
            </div>
            <div class="di-ps-card-go">🪄 Remove Background →</div>
          </div>

          <div class="di-ps-card" data-tool="3">
            <div>
              <span class="di-ps-num">3. Studio Passport</span>
              <h3>Passport Photo Maker</h3>
              <p>Auto background change (Blue/White/Red), Bangladesh 40×50mm crop & 6-copy print sheet.</p>
            </div>
            <div class="di-ps-card-go">🪪 Make Passport Photo →</div>
          </div>

          <div class="di-ps-card" data-tool="4">
            <div>
              <span class="di-ps-num">4. Auto AI Effects</span>
              <h3>Photo to Sketch & AI Filters</h3>
              <p>Instant Pencil Sketch, Classic B&W, Vivid HD Clarity, Warm Portrait & Print Ready finish.</p>
            </div>
            <div class="di-ps-card-go">🎨 Apply AI Filters →</div>
          </div>
        </div>
      </div>

      <!-- Active Tool Workspace -->
      <div id="di-ps-work" class="di-ps-work">
        <div class="di-ps-row" style="justify-content:space-between;margin-bottom:12px;">
          <button type="button" class="di-ps-btn" id="di-ps-back-btn">← সব টুলস দেখুন</button>
          <span id="di-ps-active-name" style="font-weight:800;font-size:14.5px;color:#93c5fd;"></span>
        </div>

        <div class="di-ps-upload-box">
          <input type="file" id="di-ps-file" accept="image/*" style="display:none;">
          <button type="button" class="di-ps-btn primary" id="di-ps-pick-btn">📤 গ্যালারি থেকে ছবি আপলোড করুন</button>
          <div id="di-ps-file-info" style="font-size:12px;color:#94a3b8;margin-top:6px;">কোনো ছবি সিলেক্ট করা হয়নি</div>
        </div>

        <div id="di-ps-controls" class="di-ps-controls"></div>
        <div id="di-ps-status" class="di-ps-status"></div>

        <div class="di-ps-preview-wrap" id="di-ps-previews" style="display:none;">
          <div class="di-ps-preview-box">
            <div style="font-size:12px;color:#94a3b8;margin-bottom:6px;">আসল ছবি (Before)</div>
            <img id="di-ps-before" alt="Before">
          </div>
          <div class="di-ps-preview-box">
            <div style="font-size:12px;color:#93c5fd;margin-bottom:6px;">আউটপুট (After)</div>
            <canvas id="di-ps-canvas"></canvas>
          </div>
        </div>

        <div class="di-ps-row" id="di-ps-download-row" style="display:none;justify-content:center;">
          <button type="button" class="di-ps-btn green" id="di-ps-dl-btn">📥 ডাউনলোড করুন (PNG)</button>
          <button type="button" class="di-ps-btn" id="di-ps-dl-sheet-btn" style="display:none;background:#0284c7;border:none;">🖨️ ৬ কপি প্রিন্ট শিট (4×6)</button>
        </div>
      </div>
    </div>
  `;

  function mountModal() {
    if (!document.getElementById('di-ps-overlay') && document.body) {
      document.body.appendChild(overlay);
      bindEvents();
    }
  }
  if (document.body) mountModal();
  else window.addEventListener('DOMContentLoaded', mountModal);

  // Helper: Set status
  function setStatus(msg, isError) {
    const el = document.getElementById('di-ps-status');
    if (!el) return;
    el.style.color = isError ? '#f87171' : '#38bdf8';
    el.textContent = msg || '';
  }

  // Helper: Draw canvas to output & show download
  function showOutputCanvas(canvas, showSheet) {
    const out = document.getElementById('di-ps-canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    out.getContext('2d').drawImage(canvas, 0, 0);
    lastOutputDataUrl = out.toDataURL('image/png');
    document.getElementById('di-ps-previews').style.display = 'grid';
    document.getElementById('di-ps-download-row').style.display = 'flex';
    document.getElementById('di-ps-dl-sheet-btn').style.display = showSheet ? 'inline-flex' : 'none';
  }

  // Helper: Load AI Background Removal lazily from CDN
  let bgLibPromise = null;
  function getBgRemovalFn() {
    if (!bgLibPromise) {
      bgLibPromise = import('https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm')
        .then((m) => m.removeBackground);
    }
    return bgLibPromise;
  }

  // Resize image safely for AI processing (prevents mobile RAM crash)
  function imageToBlobLimited(img, maxDim) {
    return new Promise((resolve) => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(resolve, 'image/png');
    });
  }

  async function ensureCutout() {
    if (cutoutCanvas) return cutoutCanvas;
    if (!origImg) return null;
    setStatus('⏳ AI ব্যাকগ্রাউন্ড রিমুভ হচ্ছে (প্রথমবার ২০-৪০ সেকেন্ড লাগতে পারে)...');
    const removeBg = await getBgRemovalFn();
    const inputBlob = await imageToBlobLimited(origImg, 1200);
    const outBlob = await removeBg(inputBlob, {
      progress: (key, cur, tot) => {
        if (tot > 0) {
          const pct = Math.round((cur / tot) * 100);
          setStatus(`⏳ AI প্রসেসিং (${pct}%)... অনুগ্রহ করে অপেক্ষা করুন`);
        }
      }
    });
    const url = URL.createObjectURL(outBlob);
    const resImg = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    URL.revokeObjectURL(url);
    const c = document.createElement('canvas');
    c.width = resImg.width;
    c.height = resImg.height;
    c.getContext('2d').drawImage(resImg, 0, 0);
    cutoutCanvas = c;
    return cutoutCanvas;
  }

  // Tool 1: AI Image Enhancer & Upscaler
  function runEnhanceUpscale(scaleFactor, sharpAmount, autoBoost) {
    if (!origImg) return setStatus('আগে একটি ছবি আপলোড করুন!', true);
    setStatus('⚡ HD Upscale ও Enhance হচ্ছে...');
    setTimeout(() => {
      const maxOut = 2200;
      let targetW = Math.round(origImg.width * scaleFactor);
      let targetH = Math.round(origImg.height * scaleFactor);
      if (Math.max(targetW, targetH) > maxOut) {
        const cap = maxOut / Math.max(targetW, targetH);
        targetW = Math.round(targetW * cap);
        targetH = Math.round(targetH * cap);
      }
      const c = document.createElement('canvas');
      c.width = targetW;
      c.height = targetH;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(origImg, 0, 0, targetW, targetH);

      const imgData = ctx.getImageData(0, 0, targetW, targetH);
      const d = imgData.data;
      const copy = new Uint8ClampedArray(d);
      const w = targetW, h = targetH;

      // Sharpen + Auto Contrast/Clarity
      const k = sharpAmount;
      const contrast = autoBoost ? 1.12 : 1.0;
      const bright = autoBoost ? 6 : 0;

      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const idx = (y * w + x) * 4;
          for (let ch = 0; ch < 3; ch++) {
            const center = copy[idx + ch];
            const neighbors =
              copy[((y - 1) * w + x) * 4 + ch] +
              copy[((y + 1) * w + x) * 4 + ch] +
              copy[(y * w + (x - 1)) * 4 + ch] +
              copy[(y * w + (x + 1)) * 4 + ch];
            let val = center * (1 + 4 * k) - neighbors * k;
            val = (val - 128) * contrast + 128 + bright;
            d[idx + ch] = val < 0 ? 0 : val > 255 ? 255 : val;
          }
        }
      }
      ctx.putImageData(imgData, 0, 0);
      showOutputCanvas(c, false);
      setStatus(`✅ সম্পন্ন! নতুন সাইজ: ${targetW} × ${targetH} px`);
    }, 40);
  }

  // Tool 2: Render cutout with selected background
  function renderCutoutBg(bgColor) {
    if (!cutoutCanvas) return;
    const c = document.createElement('canvas');
    c.width = cutoutCanvas.width;
    c.height = cutoutCanvas.height;
    const ctx = c.getContext('2d');
    if (bgColor !== 'transparent') {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, c.width, c.height);
    }
    ctx.drawImage(cutoutCanvas, 0, 0);
    showOutputCanvas(c, false);
    setStatus('✅ ব্যাকগ্রাউন্ড রিমুভ সম্পন্ন! ডাউনলোড করতে পারেন।');
  }

  // Tool 3: Render Passport Photo
  function renderPassport(sourceCanvas) {
    const src = sourceCanvas || origImg;
    if (!src) return;
    const outW = passportSize === '40x50' ? 472 : 413; // 300 DPI
    const outH = passportSize === '40x50' ? 590 : 531;
    const c = document.createElement('canvas');
    c.width = outW;
    c.height = outH;
    const ctx = c.getContext('2d');
    ctx.fillStyle = passportBgColor;
    ctx.fillRect(0, 0, outW, outH);

    const coverScale = Math.max(outW / src.width, outH / src.height) * passportZoom;
    const drawW = src.width * coverScale;
    const drawH = src.height * coverScale;
    const dx = (outW - drawW) / 2;
    const dy = (outH - drawH) / 2 + passportOffsetY * 2;
    ctx.drawImage(src, dx, dy, drawW, drawH);

    showOutputCanvas(c, true);
    setStatus(`✅ পাসপোর্ট ছবি তৈরি (${passportSize}mm • 300 DPI)`);
  }

  // Tool 3: 6-Copy Print Sheet (4x6 inch)
  function downloadPassportSheet() {
    const outCanvas = document.getElementById('di-ps-canvas');
    const sheet = document.createElement('canvas');
    sheet.width = 1800;
    sheet.height = 1200;
    const ctx = sheet.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 1800, 1200);

    const pw = passportSize === '40x50' ? 432 : 420;
    const ph = 540;
    const gapX = 40, gapY = 30;
    const startX = (1800 - (pw * 3 + gapX * 2)) / 2;
    const startY = (1200 - (ph * 2 + gapY)) / 2;

    for (let r = 0; r < 2; r++) {
      for (let col = 0; col < 3; col++) {
        const x = startX + col * (pw + gapX);
        const y = startY + r * (ph + gapY);
        ctx.drawImage(outCanvas, x, y, pw, ph);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, pw, ph);
      }
    }

    const a = document.createElement('a');
    a.download = `DreamIt-Passport-6Copy-${Date.now()}.png`;
    a.href = sheet.toDataURL('image/png');
    a.click();
  }

  // Tool 4: Filters & Sketch
  function applyFilter(type) {
    if (!origImg) return setStatus('আগে একটি ছবি আপলোড করুন!', true);
    setStatus('🎨 ফিল্টার প্রসেস হচ্ছে...');
    setTimeout(() => {
      const scale = Math.min(1, 1600 / Math.max(origImg.width, origImg.height));
      const w = Math.round(origImg.width * scale);
      const h = Math.round(origImg.height * scale);
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      ctx.drawImage(origImg, 0, 0, w, h);
      const imgData = ctx.getImageData(0, 0, w, h);
      const d = imgData.data;

      if (type === 'sketch') {
        const gray = new Float32Array(w * h);
        for (let i = 0; i < w * h; i++) {
          const p = i * 4;
          gray[i] = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
        }
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const gx =
              -gray[(y - 1) * w + (x - 1)] + gray[(y - 1) * w + (x + 1)]
              - 2 * gray[y * w + (x - 1)] + 2 * gray[y * w + (x + 1)]
              - gray[(y + 1) * w + (x - 1)] + gray[(y + 1) * w + (x + 1)];
            const gy =
              -gray[(y - 1) * w + (x - 1)] - 2 * gray[(y - 1) * w + x] - gray[(y - 1) * w + (x + 1)]
              + gray[(y + 1) * w + (x - 1)] + 2 * gray[(y + 1) * w + x] + gray[(y + 1) * w + (x + 1)];
            const mag = Math.min(255, Math.sqrt(gx * gx + gy * gy) * 1.35);
            const v = Math.max(0, 255 - mag);
            const idx = (y * w + x) * 4;
            d[idx] = d[idx + 1] = d[idx + 2] = v;
          }
        }
      } else if (type === 'bw') {
        for (let i = 0; i < d.length; i += 4) {
          let g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          g = Math.min(255, Math.max(0, (g - 128) * 1.15 + 128));
          d[i] = d[i + 1] = d[i + 2] = g;
        }
      } else if (type === 'vivid') {
        for (let i = 0; i < d.length; i += 4) {
          const avg = (d[i] + d[i + 1] + d[i + 2]) / 3;
          for (let ch = 0; ch < 3; ch++) {
            let v = avg + (d[i + ch] - avg) * 1.35;
            v = (v - 128) * 1.12 + 132;
            d[i + ch] = Math.min(255, Math.max(0, v));
          }
        }
      } else if (type === 'warm') {
        for (let i = 0; i < d.length; i += 4) {
          d[i] = Math.min(255, d[i] * 1.08 + 10);
          d[i + 1] = Math.min(255, d[i + 1] * 1.04 + 6);
          d[i + 2] = Math.min(255, d[i + 2] * 0.96 + 4);
        }
      }
      ctx.putImageData(imgData, 0, 0);
      showOutputCanvas(c, false);
      setStatus('✅ ফিল্টার তৈরি হয়ে গেছে!');
    }, 30);
  }

  // Render controls for chosen tool
  function renderToolUI(toolNum) {
    activeTool = toolNum;
    document.getElementById('di-ps-home').style.display = 'none';
    document.getElementById('di-ps-work').classList.add('active');
    const names = {
      1: '1. AI Image Enhancer & Upscaler',
      2: '2. AI Background Remover',
      3: '3. Passport Photo Maker',
      4: '4. Photo to Sketch & AI Filters'
    };
    document.getElementById('di-ps-active-name').textContent = names[toolNum];
    const box = document.getElementById('di-ps-controls');
    setStatus('');

    if (toolNum === 1) {
      box.innerHTML = `
        <div class="di-ps-row">
          <span style="font-size:12.5px;color:#cbd5e1;">রেজোলিউশন:</span>
          <button type="button" class="di-ps-chip active" data-scale="2">2x HD</button>
          <button type="button" class="di-ps-chip" data-scale="4">4x Ultra</button>
          <label style="font-size:12px;display:flex;align-items:center;gap:5px;margin-left:auto;">
            <input type="checkbox" id="di-ps-autoboost" checked> Auto Color & Contrast
          </label>
        </div>
        <div class="di-ps-row">
          <span style="font-size:12.5px;color:#cbd5e1;">Sharpness:</span>
          <input type="range" id="di-ps-sharp" min="0.1" max="0.9" step="0.1" value="0.4" style="flex:1;">
          <button type="button" class="di-ps-btn primary" id="di-ps-run1">✨ Enhance & Upscale</button>
        </div>
      `;
      let scale = 2;
      box.querySelectorAll('[data-scale]').forEach((b) => {
        b.onclick = () => {
          box.querySelectorAll('[data-scale]').forEach((x) => x.classList.remove('active'));
          b.classList.add('active');
          scale = Number(b.dataset.scale);
          if (origImg) runEnhanceUpscale(scale, Number(document.getElementById('di-ps-sharp').value), document.getElementById('di-ps-autoboost').checked);
        };
      });
      document.getElementById('di-ps-run1').onclick = () => {
        runEnhanceUpscale(scale, Number(document.getElementById('di-ps-sharp').value), document.getElementById('di-ps-autoboost').checked);
      };
      if (origImg) document.getElementById('di-ps-run1').click();
    }

    if (toolNum === 2) {
      box.innerHTML = `
        <div class="di-ps-row">
          <button type="button" class="di-ps-btn primary" id="di-ps-run2">🪄 Auto Remove Background</button>
          <span style="font-size:12px;color:#94a3b8;">ব্যাকগ্রাউন্ড রঙ:</span>
          <button type="button" class="di-ps-chip active" data-bg="transparent">Transparent</button>
          <span class="di-ps-swatch" data-bg="#ffffff" style="background:#ffffff;" title="White"></span>
          <span class="di-ps-swatch" data-bg="#38bdf8" style="background:#38bdf8;" title="Sky Blue"></span>
          <span class="di-ps-swatch" data-bg="#1d4ed8" style="background:#1d4ed8;" title="Royal Blue"></span>
          <span class="di-ps-swatch" data-bg="#dc2626" style="background:#dc2626;" title="Red"></span>
        </div>
      `;
      const go2 = async () => {
        if (!origImg) return setStatus('আগে একটি ছবি আপলোড করুন!', true);
        try {
          await ensureCutout();
          renderCutoutBg(selectedBgColor);
        } catch (err) {
          console.error(err);
          setStatus('❌ AI লোড হতে সমস্যা হয়েছে (ইন্টারনেট চেক করুন)', true);
        }
      };
      document.getElementById('di-ps-run2').onclick = go2;
      box.querySelectorAll('[data-bg]').forEach((el) => {
        el.onclick = () => {
          box.querySelectorAll('[data-bg]').forEach((x) => x.classList.remove('active'));
          el.classList.add('active');
          selectedBgColor = el.dataset.bg;
          if (cutoutCanvas) renderCutoutBg(selectedBgColor);
        };
      });
      if (origImg && cutoutCanvas) renderCutoutBg(selectedBgColor);
    }

    if (toolNum === 3) {
      box.innerHTML = `
        <div class="di-ps-row">
          <button type="button" class="di-ps-btn primary" id="di-ps-run3">🪪 Auto AI Passport তৈরি</button>
          <button type="button" class="di-ps-chip active" data-psize="40x50">40×50mm (BD)</button>
          <button type="button" class="di-ps-chip" data-psize="35x45">35×45mm</button>
        </div>
        <div class="di-ps-row">
          <span style="font-size:12px;color:#cbd5e1;">BG রঙ:</span>
          <span class="di-ps-swatch active" data-pbg="#38bdf8" style="background:#38bdf8;"></span>
          <span class="di-ps-swatch" data-pbg="#2563eb" style="background:#2563eb;"></span>
          <span class="di-ps-swatch" data-pbg="#ffffff" style="background:#ffffff;"></span>
          <span class="di-ps-swatch" data-pbg="#e2e8f0" style="background:#e2e8f0;"></span>
          <span style="font-size:12px;color:#cbd5e1;margin-left:8px;">Zoom:</span>
          <input type="range" id="di-ps-pzoom" min="0.8" max="2" step="0.05" value="${passportZoom}" style="width:90px;">
        </div>
      `;
      const go3 = async () => {
        if (!origImg) return setStatus('আগে একটি ছবি আপলোড করুন!', true);
        try {
          const cut = await ensureCutout();
          renderPassport(cut);
        } catch (err) {
          console.error(err);
          setStatus('⚠️ AI ছাড়া সাধারণ ক্রপ দেখাচ্ছে...', true);
          renderPassport(origImg);
        }
      };
      document.getElementById('di-ps-run3').onclick = go3;
      box.querySelectorAll('[data-psize]').forEach((b) => {
        b.onclick = () => {
          box.querySelectorAll('[data-psize]').forEach((x) => x.classList.remove('active'));
          b.classList.add('active');
          passportSize = b.dataset.psize;
          if (cutoutCanvas || origImg) renderPassport(cutoutCanvas || origImg);
        };
      });
      box.querySelectorAll('[data-pbg]').forEach((s) => {
        s.onclick = () => {
          box.querySelectorAll('[data-pbg]').forEach((x) => x.classList.remove('active'));
          s.classList.add('active');
          passportBgColor = s.dataset.pbg;
          if (cutoutCanvas || origImg) renderPassport(cutoutCanvas || origImg);
        };
      });
      document.getElementById('di-ps-pzoom').oninput = (e) => {
        passportZoom = Number(e.target.value);
        if (cutoutCanvas || origImg) renderPassport(cutoutCanvas || origImg);
      };
      if (origImg && cutoutCanvas) renderPassport(cutoutCanvas);
    }

    if (toolNum === 4) {
      box.innerHTML = `
        <div class="di-ps-row">
          <button type="button" class="di-ps-chip" data-flt="sketch">✏️ Photo to Sketch</button>
          <button type="button" class="di-ps-chip" data-flt="vivid">✨ Vivid HD</button>
          <button type="button" class="di-ps-chip" data-flt="bw">🖤 Classic B&W</button>
          <button type="button" class="di-ps-chip" data-flt="warm">☀️ Warm Portrait</button>
        </div>
      `;
      box.querySelectorAll('[data-flt]').forEach((b) => {
        b.onclick = () => {
          box.querySelectorAll('[data-flt]').forEach((x) => x.classList.remove('active'));
          b.classList.add('active');
          applyFilter(b.dataset.flt);
        };
      });
      if (origImg) box.querySelector('[data-flt="vivid"]').click();
    }
  }

  function bindEvents() {
    document.getElementById('di-ps-close-btn').onclick = () => overlay.classList.remove('open');
    overlay.onclick = (e) => { if (e.target === overlay) overlay.classList.remove('open'); };

    document.getElementById('di-ps-order-btn').onclick = () => {
      overlay.classList.remove('open');
      if (currentTriggerBtn) {
        window.__dreamItBypassPhoto = true;
        currentTriggerBtn.click();
        setTimeout(() => { window.__dreamItBypassPhoto = false; }, 100);
      }
    };

    overlay.querySelectorAll('.di-ps-card').forEach((card) => {
      card.onclick = () => renderToolUI(Number(card.dataset.tool));
    });

    document.getElementById('di-ps-back-btn').onclick = () => {
      document.getElementById('di-ps-work').classList.remove('active');
      document.getElementById('di-ps-home').style.display = 'block';
    };

    document.getElementById('di-ps-pick-btn').onclick = () => document.getElementById('di-ps-file').click();
    document.getElementById('di-ps-file').onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        origImg = img;
        cutoutCanvas = null; // reset cached AI cutout for new image
        document.getElementById('di-ps-before').src = url;
        document.getElementById('di-ps-file-info').textContent = `${file.name} (${img.width} × ${img.height} px)`;
        document.getElementById('di-ps-previews').style.display = 'grid';
        // Auto-run active tool immediately
        if (activeTool === 1) document.getElementById('di-ps-run1')?.click();
        if (activeTool === 2) document.getElementById('di-ps-run2')?.click();
        if (activeTool === 3) document.getElementById('di-ps-run3')?.click();
        if (activeTool === 4) document.querySelector('[data-flt="sketch"]')?.click();
      };
      img.src = url;
    };

    document.getElementById('di-ps-dl-btn').onclick = () => {
      if (!lastOutputDataUrl) return;
      const a = document.createElement('a');
      a.download = `DreamIt-AI-Photo-${Date.now()}.png`;
      a.href = lastOutputDataUrl;
      a.click();
    };

    document.getElementById('di-ps-dl-sheet-btn').onclick = downloadPassportSheet;
  }

  function openPhotoStudio(btn) {
    mountModal();
    currentTriggerBtn = btn || null;
    document.getElementById('di-ps-work').classList.remove('active');
    document.getElementById('di-ps-home').style.display = 'block';
    overlay.classList.add('open');
  }
  window.openDreamItPhotoStudio = openPhotoStudio;

  // Hook into "Photo Editing" service card button (works for static & Firebase-loaded cards)
  function isInsidePhotoEditingCard(btn) {
    let el = btn.parentElement;
    for (let i = 0; i < 5 && el && el !== document.body; i++) {
      const txt = (el.textContent || '').toLowerCase();
      if (txt.includes('photo editing') && !txt.includes('graphics design') && !txt.includes('typing & document')) {
        return true;
      }
      el = el.parentElement;
    }
    return false;
  }

  document.addEventListener('click', (e) => {
    if (window.__dreamItBypassPhoto) return;
    const btn = e.target && e.target.closest('button, a');
    if (!btn || btn.closest('#di-ps-overlay')) return;
    if (isInsidePhotoEditingCard(btn)) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      openPhotoStudio(btn);
    }
  }, true);
})();