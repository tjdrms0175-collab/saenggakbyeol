import {appUserAgent} from './web-ads.mjs';
// No third-party request from native Android, embedded browsers or installed PWA.
function inApp() {
  return Boolean(window.AndroidVoice || window.ReactNativeWebView || window.Capacitor || window.webkit?.messageHandlers || navigator.standalone || window.top !== window.self || appUserAgent(navigator.userAgent) || ['standalone','fullscreen','minimal-ui','window-controls-overlay'].some(mode => matchMedia(`(display-mode: ${mode})`).matches));
}
async function mountWebAd() {
  const banner = document.getElementById('webAdBanner');
  if (!banner || inApp() || !navigator.onLine) return;
  try {
    const response = await fetch('/api/web-ads', {cache:'no-store',credentials:'omit'});
    if (!response.ok || inApp()) return;
    const {enabled, client, slot} = await response.json();
    if (!enabled || !/^ca-pub-\d{16}$/.test(client) || !/^\d{10}$/.test(slot) || inApp()) return;
    const ad = document.createElement('ins');
    ad.className = 'adsbygoogle web-ad-unit';
    ad.dataset.adClient = client;
    ad.dataset.adSlot = slot;
    ad.dataset.adFormat = 'horizontal';
    ad.dataset.fullWidthResponsive = 'true';
    ad.dataset.tagForAgeTreatment = '1';
    ad.dataset.tagForChildDirectedTreatment = '1';
    ad.dataset.tagForUnderAgeOfConsent = '1';
    // Never attach student questions, photos, grade, or identifiers to ad parameters.
    const queue = window.adsbygoogle = window.adsbygoogle || [];
    queue.requestNonPersonalizedAds = 1;
    banner.append(ad);
    banner.hidden = false;
    const hide = () => { banner.hidden = true; };
    const observer = new MutationObserver(() => {
      if (ad.getAttribute('data-ad-status') === 'unfilled') {hide();observer.disconnect();}
    });
    observer.observe(ad,{attributes:true,attributeFilter:['data-ad-status']});
    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`;
    script.onerror = () => {hide();observer.disconnect();};
    document.head.append(script);
    try {queue.push({});} catch {hide();observer.disconnect();}
    window.addEventListener('appinstalled',hide,{once:true});
  } catch { banner.hidden = true; }
}
if (document.readyState === 'complete') mountWebAd();
else window.addEventListener('load',mountWebAd,{once:true});
