(function () {
  if (typeof window === 'undefined') return;

  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('./sw.js')
        .then((reg) => {
          reg.update().catch(() => {});
        })
        .catch((err) => {
          console.warn('SW registration failed:', err);
        });
    });
  }

  if (isStandalone) return;

  let deferredPrompt = null;
  let bannerEl = null;

  function createBanner(isIOS) {
    if (bannerEl || sessionStorage.getItem('dreamit_pwa_dismissed') === '1') return;

    bannerEl = document.createElement('div');
    bannerEl.id = 'dreamit-pwa-banner';
    bannerEl.style.cssText = [
      'position:fixed',
      'left:12px',
      'right:12px',
      'bottom:14px',
      'z-index:99999',
      'background:#ffffff',
      'border:2px solid #0a4da2',
      'border-radius:14px',
      'box-shadow:0 10px 28px rgba(10,77,162,0.25)',
      'padding:10px 12px',
      'display:flex',
      'align-items:center',
      'gap:10px',
      'font-family:system-ui,-apple-system,sans-serif',
      'max-width:460px',
      'margin:0 auto'
    ].join(';');

    bannerEl.innerHTML = `
      <img src="./icon-192.png" alt="Dream It" onerror="this.style.display='none'"
        style="width:44px;height:44px;border-radius:10px;object-fit:contain;border:1px solid #e5e7eb;background:#fff;flex-shrink:0;">
      <div style="flex:1;min-width:0;">
        <div style="font-size:14px;font-weight:700;color:#0a4da2;line-height:1.2;">Dream It লাইভ অ্যাপ</div>
        <div style="font-size:11.5px;color:#4b5563;line-height:1.3;margin-top:2px;">
          ${isIOS ? 'হোম স্ক্রিনে যোগ করতে Share → Add to Home Screen চাপুন' : 'এক ক্লিকে ফোনে ইনস্টল করে দ্রুত ব্যবহার করুন'}
        </div>
      </div>
      ${isIOS ? '' : `<button id="dreamit-pwa-install-btn" type="button"
        style="background:linear-gradient(135deg,#0a4da2,#f97316);color:#fff;border:none;border-radius:9px;padding:8px 13px;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap;flex-shrink:0;">
        📲 ইনস্টল
      </button>`}
      <button id="dreamit-pwa-close-btn" type="button" aria-label="Close"
        style="background:#f3f4f6;color:#374151;border:none;border-radius:50%;width:28px;height:28px;font-size:14px;font-weight:700;cursor:pointer;flex-shrink:0;display:flex;align-items:center;justify-content:center;">
        ✕
      </button>
    `;

    document.body.appendChild(bannerEl);

    const closeBtn = document.getElementById('dreamit-pwa-close-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        sessionStorage.setItem('dreamit_pwa_dismissed', '1');
        if (bannerEl) {
          bannerEl.remove();
          bannerEl = null;
        }
      });
    }

    const installBtn = document.getElementById('dreamit-pwa-install-btn');
    if (installBtn) {
      installBtn.addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        deferredPrompt = null;
        if (choice && choice.outcome === 'accepted' && bannerEl) {
          bannerEl.remove();
          bannerEl = null;
        }
      });
    }
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (document.body) {
      createBanner(false);
    } else {
      window.addEventListener('DOMContentLoaded', () => createBanner(false));
    }
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    if (bannerEl) {
      bannerEl.remove();
      bannerEl = null;
    }
  });

  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  if (isIOS) {
    window.addEventListener('load', () => {
      setTimeout(() => createBanner(true), 2000);
    });
  }
})();