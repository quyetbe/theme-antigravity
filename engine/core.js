(() => {
  const THEMES = /*__THEMES_PLACEHOLDER__*/{};
  const BOOT_ASSETS = /*__BOOT_ASSETS_PLACEHOLDER__*/{};
  const THEME_KEYS = Object.keys(THEMES);
  const DEFAULT_THEME_KEY = THEME_KEYS[0] || 'Default';

  const STORAGE_THEME = 'agy_theme_v3';
  const STORAGE_BUBBLE = 'agy_bubble_v3';
  const STORAGE_INPUT = 'agy_input_v3';
  const STORAGE_DIMMING = 'agy_dimming_v3';
  const STORAGE_WP_ENABLED = 'agy_wp_enabled_v3';
  const STORAGE_WP_MODE = 'agy_wp_mode_v3';
  const STORAGE_CUSTOM_WP = 'agy_custom_wp_v3';
  const STORAGE_CUSTOM_VIDEO = 'agy_custom_video_v3';
  const STORAGE_SAVED_IMAGES = 'agy_saved_images_v3';
  const STORAGE_SAVED_VIDEOS = 'agy_saved_videos_v3';
  const STORAGE_CUSTOM_GREETINGS = 'agy_custom_greetings_v3';
  const STORAGE_USER_AVATAR = 'agy_user_avatar_v3';
  const STORAGE_AGENT_AVATAR = 'agy_agent_avatar_v3';
  const STORAGE_GLASS_BLUR = 'agy_glass_blur_v3';
  const STORAGE_AVATAR_SIZE = 'agy_avatar_size_v3';
  const STORAGE_AVATAR_RADIUS = 'agy_avatar_radius_v3';
  const STORAGE_BOOT_INTRO = 'agy_boot_intro_v3';
  const STORAGE_BOOT_STYLE = 'agy_boot_style_v3';
  const STORAGE_SKETCH_REVEAL = 'agy_sketch_reveal_v3';
  const STORAGE_TAWA_GREETING = 'agy_tawa_greeting_v3';
  const STORAGE_QUOTA_WIDGET = 'agy_quota_widget_v1';
  const STORAGE_QUOTA_COLLAPSED = 'agy_quota_collapsed_v1';
  const STORAGE_QUOTA_CACHE = 'agy_quota_cache_v1';
  const QUOTA_CACHE_MAX_AGE_MS = 5 * 60 * 1000;
  const GREETING_RX = /^(?:Hey\s+[^,]{1,40},\s+what\s+should\s+we\s+build\s+today\??|Good\s+to\s+see\s+you,\s+[^.]{1,40}\.\s+What'?s\s+next\??|What\s+(?:should|are)\s+we\s+build(?:ing)?\s+today\??|Welcome\s+back[,.!\s]+[^.!?]{0,40}(?:[.!?]\s*(?:Where\s+should\s+we\s+pick\s+up|What'?s\s+next|What\s+should\s+we\s+build)[^.!?]{0,40}[.!?]?)?|Where\s+should\s+we\s+pick\s+up\??|Ready\s+(?:to\s+build|when\s+you\s+are)[,.!\s]*.*)$/i;
  const DEFAULT_CUSTOM_GREETINGS = [];

  const CHECK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

  const INPUT_STYLES = {
    'sync': {
      label: 'Khung đồng bộ họa tiết',
      desc: 'Tự đồng bộ viền và họa tiết SVG theo giao diện đang chọn'
    },
    'double_gold': {
      label: 'Viền đôi vàng hổ phách',
      desc: 'Viền kép ánh kim ấm áp kết hợp hoa văn góc'
    },
    'glass': {
      label: 'Kính pha lê trong suốt',
      desc: 'Để lộ nhiều hơn hình nền phía sau khung nhập'
    },
    'minimal': {
      label: 'Tối giản tinh gọn',
      desc: 'Viền thanh mảnh gọn gàng, không gắn nhãn dán trang trí'
    }
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function canonicalMediaKey(urlStr) {
    if (!urlStr) return '';
    const s = String(urlStr).trim();
    if (!s) return '';
    const match = s.match(/(?:^|\/)(user_media\/[^?#]+)/i);
    if (match) {
      try {
        return 'user_media/' + decodeURIComponent(match[1].slice('user_media/'.length));
      } catch (e) {
        return match[1];
      }
    }
    return s;
  }

  function isSameMediaUrl(a, b) {
    const ka = canonicalMediaKey(a);
    const kb = canonicalMediaKey(b);
    return Boolean(ka && kb && ka === kb);
  }

  function deriveMediaName(urlOrName, fallback = 'Tệp tùy chỉnh') {
    if (!urlOrName) return fallback;
    const s = String(urlOrName).trim();
    if (!s) return fallback;
    if (s.startsWith('data:')) return fallback;
    const key = canonicalMediaKey(s);
    const tail = key.split('/').pop() || '';
    const cleaned = tail.replace(/^\d{10,}_/, '').trim();
    return cleaned || fallback;
  }

  function normalizeSavedMediaList(list, fallbackLabel) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const out = [];
    for (const raw of list) {
      const url = typeof raw === 'string' ? raw.trim() : (raw && typeof raw.url === 'string' ? raw.url.trim() : '');
      if (!url) continue;
      const key = canonicalMediaKey(url);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const name = (raw && typeof raw.name === 'string' && raw.name.trim())
        ? raw.name.trim()
        : deriveMediaName(url, fallbackLabel);
      const addedAt = (raw && Number.isFinite(Number(raw.addedAt))) ? Number(raw.addedAt) : 0;
      out.push({ url, name, addedAt });
    }
    return out;
  }

  function readStoredMediaList(storageKey, initList, fallbackLabel) {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw !== null) {
        return normalizeSavedMediaList(JSON.parse(raw), fallbackLabel);
      }
    } catch (e) {}
    return normalizeSavedMediaList(initList, fallbackLabel);
  }

  function mediaKindMeta(kind) {
    if (kind === 'video') {
      return {
        bucket: 'videos',
        storageKey: STORAGE_SAVED_VIDEOS,
        initListKey: 'savedVideos',
        activeStorageKey: STORAGE_CUSTOM_VIDEO,
        activeInitKey: 'customVideo',
        fallbackLabel: 'Video tùy chỉnh'
      };
    }
    return {
      bucket: 'images',
      storageKey: STORAGE_SAVED_IMAGES,
      initListKey: 'savedImages',
      activeStorageKey: STORAGE_CUSTOM_WP,
      activeInitKey: 'customWp',
      fallbackLabel: 'Ảnh tùy chỉnh'
    };
  }

  function getMediaLibrary(kind, initOverride, activeCustomOverride) {
    const meta = mediaKindMeta(kind);
    const init = initOverride || window.__AGY_INITIAL_CONFIG__ || {};
    const stored = readStoredMediaList(meta.storageKey, init[meta.initListKey], meta.fallbackLabel);

    const serverMedia = window.__AGY_USER_MEDIA__;
    const hasServerList = Boolean(serverMedia && Array.isArray(serverMedia[meta.bucket]));
    const diskList = hasServerList ? normalizeSavedMediaList(serverMedia[meta.bucket], meta.fallbackLabel) : [];

    const byKey = new Map();
    if (hasServerList) {
      const diskByKey = new Map();
      diskList.forEach((it) => diskByKey.set(canonicalMediaKey(it.url), it));
      stored.forEach((it) => {
        const key = canonicalMediaKey(it.url);
        if (key.startsWith('user_media/')) {
          const diskMatch = diskByKey.get(key);
          if (diskMatch) {
            byKey.set(key, {
              url: diskMatch.url,
              name: it.name || diskMatch.name,
              addedAt: Math.max(it.addedAt || 0, diskMatch.addedAt || 0)
            });
          }
        } else {
          byKey.set(key, it);
        }
      });
      diskList.forEach((it) => {
        const key = canonicalMediaKey(it.url);
        if (!byKey.has(key)) {
          byKey.set(key, it);
        }
      });
    } else {
      stored.forEach((it) => byKey.set(canonicalMediaKey(it.url), it));
    }

    const activeUrl = activeCustomOverride !== undefined
      ? activeCustomOverride
      : (meta.activeStorageKey ? (localStorage.getItem(meta.activeStorageKey) ?? init[meta.activeInitKey] ?? '') : '');
    if (activeUrl) {
      const activeKey = canonicalMediaKey(activeUrl);
      if (activeKey && !byKey.has(activeKey)) {
        if (!hasServerList || !activeKey.startsWith('user_media/')) {
          byKey.set(activeKey, {
            url: activeUrl,
            name: deriveMediaName(activeUrl, meta.fallbackLabel),
            addedAt: Date.now()
          });
        }
      }
    }

    return Array.from(byKey.values()).sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
  }

  function upsertSavedMedia(kind, item) {
    if (!item || !item.url) return getMediaLibrary(kind);
    const meta = mediaKindMeta(kind);
    const current = getMediaLibrary(kind);
    const key = canonicalMediaKey(item.url);
    const filtered = current.filter((it) => canonicalMediaKey(it.url) !== key);
    const nextItem = {
      url: item.url,
      name: (item.name && String(item.name).trim()) || deriveMediaName(item.url, meta.fallbackLabel),
      addedAt: item.addedAt || Date.now()
    };
    const next = [nextItem, ...filtered];
    try {
      localStorage.setItem(meta.storageKey, JSON.stringify(next));
    } catch (e) {}
    if (window.__AGY_USER_MEDIA__ && key.startsWith('user_media/')) {
      const arr = Array.isArray(window.__AGY_USER_MEDIA__[meta.bucket]) ? window.__AGY_USER_MEDIA__[meta.bucket] : [];
      window.__AGY_USER_MEDIA__[meta.bucket] = [nextItem, ...arr.filter((it) => canonicalMediaKey(it.url) !== key)];
    }
    return next;
  }

  function removeSavedMediaFromStore(kind, url) {
    const meta = mediaKindMeta(kind);
    const key = canonicalMediaKey(url);
    const next = getMediaLibrary(kind).filter((it) => canonicalMediaKey(it.url) !== key);
    try {
      localStorage.setItem(meta.storageKey, JSON.stringify(next));
    } catch (e) {}
    if (window.__AGY_USER_MEDIA__) {
      if (Array.isArray(window.__AGY_USER_MEDIA__[meta.bucket])) {
        window.__AGY_USER_MEDIA__[meta.bucket] = window.__AGY_USER_MEDIA__[meta.bucket].filter((it) => canonicalMediaKey(it.url) !== key);
      }
    }
    return next;
  }

  function normalizeGreetingLines(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const out = [];
    for (const item of list) {
      const s = String(item || '').trim();
      if (!s || seen.has(s)) continue;
      seen.add(s);
      out.push(s);
    }
    return out;
  }

  function readCustomGreetings(initOverride) {
    try {
      const raw = localStorage.getItem(STORAGE_CUSTOM_GREETINGS);
      if (raw !== null) {
        return normalizeGreetingLines(JSON.parse(raw));
      }
    } catch (e) {}
    const init = initOverride || window.__AGY_INITIAL_CONFIG__ || {};
    return normalizeGreetingLines(init.customGreetings);
  }

  function getState() {
    const init = window.__AGY_INITIAL_CONFIG__ || {};
    const rawTheme = localStorage.getItem(STORAGE_THEME) || init.themeName || DEFAULT_THEME_KEY;
    const themeName = THEMES[rawTheme] ? rawTheme : DEFAULT_THEME_KEY;
    const rawBubble = localStorage.getItem(STORAGE_BUBBLE) || init.bubbleName || themeName;
    const bubbleName = THEMES[rawBubble] ? rawBubble : themeName;
    const inputStyle = localStorage.getItem(STORAGE_INPUT) || init.inputStyle || 'sync';
    const dimming = parseInt(localStorage.getItem(STORAGE_DIMMING) || (init.dimming !== undefined ? init.dimming : '69'), 10);
    const wpEnabled = localStorage.getItem(STORAGE_WP_ENABLED) !== null
      ? localStorage.getItem(STORAGE_WP_ENABLED) !== 'false'
      : (init.wpEnabled !== undefined ? init.wpEnabled : true);
    const activeThObj = THEMES[themeName] || THEMES[DEFAULT_THEME_KEY] || {};
    const storedMode = localStorage.getItem(STORAGE_WP_MODE);
    const wpMode = (storedMode === 'video' || storedMode === 'image')
      ? storedMode
      : ((init.wpMode === 'video' || init.wpMode === 'image') ? init.wpMode : (activeThObj.wallpaperVideo ? 'video' : 'image'));
    const rawCustomWp = localStorage.getItem(STORAGE_CUSTOM_WP);
    const customWp = rawCustomWp !== null ? rawCustomWp : (init.customWp || '');
    const rawCustomVid = localStorage.getItem(STORAGE_CUSTOM_VIDEO);
    const customVideo = rawCustomVid !== null ? rawCustomVid : (init.customVideo || '');
    const savedImages = getMediaLibrary('image', init, customWp);
    const savedVideos = getMediaLibrary('video', init, customVideo);
    const customGreetings = readCustomGreetings(init);
    const userAvatar = localStorage.getItem(STORAGE_USER_AVATAR) ?? init.userAvatar ?? '';
    const agentAvatar = localStorage.getItem(STORAGE_AGENT_AVATAR) ?? init.agentAvatar ?? '';
    const rawBlur = localStorage.getItem(STORAGE_GLASS_BLUR) ?? init.glassBlur;
    const glassBlur = rawBlur !== undefined && rawBlur !== null && rawBlur !== '' ? parseInt(rawBlur, 10) : 3;
    const rawAvSize = localStorage.getItem(STORAGE_AVATAR_SIZE) ?? init.avatarSize;
    const avatarSize = rawAvSize !== undefined && rawAvSize !== null && rawAvSize !== '' ? parseInt(rawAvSize, 10) : 32;
    const rawAvRad = localStorage.getItem(STORAGE_AVATAR_RADIUS) ?? init.avatarRadius;
    const avatarRadius = rawAvRad !== undefined && rawAvRad !== null && rawAvRad !== '' ? parseInt(rawAvRad, 10) : 50;
    const bootIntro = localStorage.getItem(STORAGE_BOOT_INTRO) !== null
      ? localStorage.getItem(STORAGE_BOOT_INTRO) !== 'false'
      : (init.bootIntro !== undefined ? init.bootIntro : true);
    const rawBootStyle = localStorage.getItem(STORAGE_BOOT_STYLE) || init.bootStyle || 'line';
    const bootStyle = (rawBootStyle === 'hud' || rawBootStyle === 'line') ? rawBootStyle : 'line';
    const sketchReveal = localStorage.getItem(STORAGE_SKETCH_REVEAL) !== null
      ? localStorage.getItem(STORAGE_SKETCH_REVEAL) !== 'false'
      : (init.sketchReveal !== undefined ? init.sketchReveal : true);
    const tawaGreeting = localStorage.getItem(STORAGE_TAWA_GREETING) !== null
      ? localStorage.getItem(STORAGE_TAWA_GREETING) !== 'false'
      : (init.tawaGreeting !== undefined ? init.tawaGreeting : true);
    const quotaWidget = localStorage.getItem(STORAGE_QUOTA_WIDGET) !== null
      ? localStorage.getItem(STORAGE_QUOTA_WIDGET) !== 'false'
      : (init.quotaWidget !== undefined ? init.quotaWidget : true);
    return {
      themeName, bubbleName, inputStyle, dimming, wpEnabled, wpMode,
      customWp, customVideo, savedImages, savedVideos, customGreetings,
      userAvatar, agentAvatar, glassBlur, avatarSize, avatarRadius,
      bootIntro, bootStyle, sketchReveal, tawaGreeting, quotaWidget
    };
  }

  function resolveMediaUrl(relOrAbs) {
    if (!relOrAbs) return '';
    const s = String(relOrAbs).trim();
    if (!s) return '';
    const base = (typeof window !== 'undefined' && window.__AGY_MEDIA_BASE_URL__)
      ? String(window.__AGY_MEDIA_BASE_URL__).replace(/\/+$/, '')
      : '';
    const localMediaMatch = s.match(/^https?:\/\/127\.0\.0\.1:\d+\/((?:assets|user_media)\/.+)$/i);
    if (localMediaMatch) {
      return base ? `${base}/${localMediaMatch[1]}` : s;
    }
    if (/^(https?:|data:|blob:|file:)/i.test(s)) return s;
    const cleanRel = s.replace(/^\.\//, '').replace(/^\/+/, '');
    return base ? `${base}/${cleanRel}` : `./${cleanRel}`;
  }

  function sanitizeCssUrl(u) {
    return String(u || '').replace(/["\\()\r\n]/g, (ch) => encodeURIComponent(ch));
  }

  // Downscale user/agent avatar uploads to 192x192 WebP once so theme_config.json stays tiny
  function compressAvatarFile(file, callback) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          const size = 192;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          const natW = img.naturalWidth || size;
          const natH = img.naturalHeight || size;
          const side = Math.min(natW, natH);
          const sx = Math.max(0, Math.floor((natW - side) / 2));
          const sy = Math.max(0, Math.floor((natH - side) / 2));
          ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
          const out = canvas.toDataURL('image/webp', 0.88);
          callback(out && out.startsWith('data:image/webp') ? out : canvas.toDataURL('image/png'));
        } catch (e) {
          callback(String(reader.result || ''));
        }
      };
      img.onerror = () => callback(String(reader.result || ''));
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  }

  function findActiveShell() {
    const all = Array.from(document.querySelectorAll('.agy-shell'));
    if (all.length <= 1) return all[0] || null;
    let best = all[0];
    let bestArea = 0;
    for (const el of all) {
      const r = el.getBoundingClientRect();
      const area = r.width * r.height;
      if (area > bestArea) {
        bestArea = area;
        best = el;
      }
    }
    return best;
  }

  // Pre-bake L-shaped header/sidebar glass blur once per theme/dimming change to avoid per-frame GPU backdrop readback
  function syncPrebakedGlass(wpUrl, overlayRgb, overlayAlpha, tintBg, blurStr) {
    const shell = findActiveShell();
    if (!wpUrl) {
      if (shell) shell.style.removeProperty('--agy-l-glass-bg');
      return;
    }
    const key = `${wpUrl.slice(0, 64)}|${wpUrl.length}|${overlayRgb}|${overlayAlpha.toFixed(3)}|${tintBg}|${blurStr}`;
    window.__AGY_BLUR_CACHE__ = window.__AGY_BLUR_CACHE__ || {};
    const cached = window.__AGY_BLUR_CACHE__[key];
    if (cached) {
      if (shell) shell.style.setProperty('--agy-l-glass-bg', 'url("' + cached + '")');
      return;
    }
    const img = new Image();
    if (!/^(?:data|blob|file):/i.test(wpUrl)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      try {
        const w = 640;
        const h = Math.max(180, Math.round((img.naturalHeight || 1440) * (w / (img.naturalWidth || 2560))));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const pxMatch = String(blurStr !== undefined ? blurStr : '3px').match(/(\d+(?:\.\d+)?)/);
        const scaledBlur = Math.max(0, Math.min(16, Math.round((pxMatch ? parseFloat(pxMatch[1]) : 3) * 0.75)));
        ctx.filter = scaledBlur > 0 ? `blur(${scaledBlur}px)` : 'none';
        ctx.drawImage(img, -12, -12, w + 24, h + 24);
        ctx.filter = 'none';
        ctx.fillStyle = `rgba(${overlayRgb}, ${overlayAlpha})`;
        ctx.fillRect(0, 0, w, h);
        if (tintBg) {
          ctx.fillStyle = tintBg;
          ctx.fillRect(0, 0, w, h);
        }
        const baked = canvas.toDataURL('image/webp', 0.85);
        canvas.width = 0;
        canvas.height = 0;
        const cache = window.__AGY_BLUR_CACHE__;
        if (Object.prototype.hasOwnProperty.call(cache, key)) {
          delete cache[key];
        }
        cache[key] = baked;
        const cacheKeys = Object.keys(cache);
        while (cacheKeys.length > 4) {
          delete cache[cacheKeys.shift()];
        }
        const curShell = document.querySelector('.agy-shell');
        if (curShell) curShell.style.setProperty('--agy-l-glass-bg', 'url("' + baked + '")');
      } catch (e) {}
    };
    img.src = wpUrl;
  }

  // ==================== UNIVERSAL ANIME LINE-ART TRACER (CANNY-STYLE NMS + COVER CROP + BEZIER) ====================
  function parseObjPosRatio(posStr) {
    const parts = String(posStr || '50% 50%').trim().split(/\s+/);
    const mapTok = (tok, def) => {
      if (!tok) return def;
      if (tok === 'left' || tok === 'top') return 0;
      if (tok === 'center') return 0.5;
      if (tok === 'right' || tok === 'bottom') return 1;
      if (tok.endsWith('%')) {
        const v = parseFloat(tok);
        return Number.isFinite(v) ? Math.max(0, Math.min(1, v / 100)) : def;
      }
      return def;
    };
    return [mapTok(parts[0], 0.5), mapTok(parts[1] || parts[0], 0.5)];
  }

  function simplifyChainRDPFlat(ptsX, ptsY, count, epsSq) {
    if (count <= 3) {
      const out = new Float32Array(count * 2);
      for (let i = 0; i < count; i++) {
        out[i * 2] = ptsX[i];
        out[i * 2 + 1] = ptsY[i];
      }
      return out;
    }
    const keep = new Uint8Array(count);
    keep[0] = 1;
    keep[count - 1] = 1;
    const stack = [[0, count - 1]];
    while (stack.length > 0) {
      const [s, e] = stack.pop();
      if (e - s <= 1) continue;
      const ax = ptsX[s];
      const ay = ptsY[s];
      const dx = ptsX[e] - ax;
      const dy = ptsY[e] - ay;
      const lenSq = dx * dx + dy * dy;
      let maxD = 0;
      let maxI = -1;
      for (let i = s + 1; i < e; i++) {
        const px = ptsX[i] - ax;
        const py = ptsY[i] - ay;
        let dSq;
        if (lenSq < 1e-9) {
          dSq = px * px + py * py;
        } else {
          const t = Math.max(0, Math.min(1, (px * dx + py * dy) / lenSq));
          const cx = px - t * dx;
          const cy = py - t * dy;
          dSq = cx * cx + cy * cy;
        }
        if (dSq > maxD) {
          maxD = dSq;
          maxI = i;
        }
      }
      if (maxD > epsSq && maxI > s) {
        keep[maxI] = 1;
        stack.push([s, maxI], [maxI, e]);
      }
    }
    let kept = 0;
    for (let i = 0; i < count; i++) if (keep[i]) kept++;
    const out = new Float32Array(kept * 2);
    let k = 0;
    for (let i = 0; i < count; i++) {
      if (keep[i]) {
        out[k++] = ptsX[i];
        out[k++] = ptsY[i];
      }
    }
    return out;
  }

  function extractStrokesJS(mediaEl, targetW = 1280, targetH = 800, objPosStr = '50% 50%', maxStrokes = 1380) {
    const strokes = [];
    try {
      const srcW = mediaEl.videoWidth || mediaEl.naturalWidth || 0;
      const srcH = mediaEl.videoHeight || mediaEl.naturalHeight || 0;
      if (srcW > 0 && srcH > 0) {
        const viewAspect = Math.max(0.4, Math.min(3.5, targetW / Math.max(1, targetH)));
        const w = 920;
        const h = Math.max(240, Math.round(w / viewAspect));
        const off = document.createElement('canvas');
        off.width = w;
        off.height = h;
        const octx = off.getContext('2d', { willReadFrequently: true });
        if (octx) {
          // Match exact CSS object-fit: cover + object-position crop so every contour aligns 1:1 with the video/image
          const [rx, ry] = parseObjPosRatio(objPosStr);
          const srcAspect = srcW / srcH;
          let sx = 0, sy = 0, sw = srcW, sh = srcH;
          if (srcAspect > viewAspect) {
            sw = srcH * viewAspect;
            sx = Math.max(0, (srcW - sw) * rx);
          } else if (srcAspect < viewAspect) {
            sh = srcW / viewAspect;
            sy = Math.max(0, (srcH - sh) * ry);
          }
          octx.imageSmoothingEnabled = true;
          octx.imageSmoothingQuality = 'medium';
          octx.drawImage(mediaEl, sx, sy, sw, sh, 0, 0, w, h);

          const data = octx.getImageData(0, 0, w, h).data;
          off.width = 0;
          off.height = 0;
          const totalPx = w * h;
          // Uint16Array scaled x8 preserves sub-unit accuracy at half the RAM of Float32Array
          const mag = new Uint16Array(totalPx);
          const dirBin = new Uint8Array(totalPx);
          let maxMag = 8;
          const rowBytes = w * 4;
          for (let y = 2; y < h - 2; y++) {
            const row = y * w;
            const rTopBase = (y - 1) * rowBytes;
            const rMidBase = y * rowBytes;
            const rBotBase = (y + 1) * rowBytes;

            let p0 = rTopBase + 4, p1 = rMidBase + 4, p2 = rBotBase + 4;
            let sR0 = data[p0] + 2 * data[p1] + data[p2], dR0 = data[p2] - data[p0];
            let sG0 = data[p0 + 1] + 2 * data[p1 + 1] + data[p2 + 1], dG0 = data[p2 + 1] - data[p0 + 1];
            let sB0 = data[p0 + 2] + 2 * data[p1 + 2] + data[p2 + 2], dB0 = data[p2 + 2] - data[p0 + 2];

            p0 += 4; p1 += 4; p2 += 4;
            let sR1 = data[p0] + 2 * data[p1] + data[p2], dR1 = data[p2] - data[p0];
            let sG1 = data[p0 + 1] + 2 * data[p1 + 1] + data[p2 + 1], dG1 = data[p2 + 1] - data[p0 + 1];
            let sB1 = data[p0 + 2] + 2 * data[p1 + 2] + data[p2 + 2], dB1 = data[p2 + 2] - data[p0 + 2];

            for (let x = 2; x < w - 2; x++) {
              const rxPos = (x + 1) * 4;
              const q0 = rTopBase + rxPos, q1 = rMidBase + rxPos, q2 = rBotBase + rxPos;
              const sR2 = data[q0] + 2 * data[q1] + data[q2], dR2 = data[q2] - data[q0];
              const sG2 = data[q0 + 1] + 2 * data[q1 + 1] + data[q2 + 1], dG2 = data[q2 + 1] - data[q0 + 1];
              const sB2 = data[q0 + 2] + 2 * data[q1 + 2] + data[q2 + 2], dB2 = data[q2 + 2] - data[q0 + 2];

              const gxR = sR2 - sR0, gyR = dR0 + 2 * dR1 + dR2;
              const gxG = sG2 - sG0, gyG = dG0 + 2 * dG1 + dG2;
              const gxB = sB2 - sB0, gyB = dB0 + 2 * dB1 + dB2;

              sR0 = sR1; sR1 = sR2; dR0 = dR1; dR1 = dR2;
              sG0 = sG1; sG1 = sG2; dG0 = dG1; dG1 = dG2;
              sB0 = sB1; sB1 = sB2; dB0 = dB1; dB1 = dB2;

              const gxL = 0.299 * gxR + 0.587 * gxG + 0.114 * gxB;
              const gyL = 0.299 * gyR + 0.587 * gyG + 0.114 * gyB;
              const gx1 = gxR - gxG;
              const gy1 = gyR - gyG;
              const gx2 = 0.5 * (gxR + gxG) - gxB;
              const gy2 = 0.5 * (gyR + gyG) - gyB;

              const lSq = gxL * gxL + gyL * gyL;
              const c1Sq = gx1 * gx1 + gy1 * gy1;
              const c2Sq = gx2 * gx2 + gy2 * gy2;
              // Stronger chroma weight preserves isoluminant anime iris boundaries (e.g. gold/pink vs white sclera)
              const m = Math.sqrt(lSq + 0.90 * (c1Sq + c2Sq));
              const mScaled = m > 8191 ? 65535 : Math.round(m * 8);
              const idx = row + x;
              mag[idx] = mScaled;
              if (mScaled > maxMag) maxMag = mScaled;

              let gx = gxL, gy = gyL;
              if (0.90 * c1Sq > lSq && c1Sq >= c2Sq) { gx = gx1; gy = gy1; }
              else if (0.90 * c2Sq > lSq && c2Sq > c1Sq) { gx = gx2; gy = gy2; }
              const ax = Math.abs(gx);
              const ay = Math.abs(gy);
              if (ax > ay * 2.414) dirBin[idx] = 0;
              else if (ay > ax * 2.414) dirBin[idx] = 2;
              else dirBin[idx] = (gx * gy >= 0) ? 1 : 3;
            }
          }

          // Canny NMS + 8x5 spatial tile peak tracking so soft foreground corners aren't drowned by global high-contrast areas
          const nms = new Uint16Array(totalPx);
          const bins = new Int32Array(128);
          const GRID_X = 8, GRID_Y = 5;
          const tileMax = new Uint16Array(GRID_X * GRID_Y);
          let nmsCount = 0;
          const margin = 3;
          const noiseFloor = 7 * 8;
          for (let y = margin; y < h - margin; y++) {
            const row = y * w;
            const ty = Math.min(GRID_Y - 1, Math.floor((y * GRID_Y) / h));
            for (let x = margin; x < w - margin; x++) {
              const i = row + x;
              const m = mag[i];
              if (m < noiseFloor) continue;
              const d = dirBin[i];
              let m1 = 0, m2 = 0;
              if (d === 0) { m1 = mag[i - 1]; m2 = mag[i + 1]; }
              else if (d === 2) { m1 = mag[i - w]; m2 = mag[i + w]; }
              else if (d === 1) { m1 = mag[i - w - 1]; m2 = mag[i + w + 1]; }
              else { m1 = mag[i - w + 1]; m2 = mag[i + w - 1]; }
              if (m >= m1 && m >= m2) {
                nms[i] = m;
                const b = Math.min(127, Math.floor((m / maxMag) * 127));
                bins[b]++;
                nmsCount++;
                const tx = Math.min(GRID_X - 1, Math.floor((x * GRID_X) / w));
                const tIdx = ty * GRID_X + tx;
                if (m > tileMax[tIdx]) tileMax[tIdx] = m;
              }
            }
          }

          let targetEdges = Math.max(140, Math.floor(nmsCount * 0.17));
          let hiBin = 22;
          for (let b = 127; b >= 1; b--) {
            targetEdges -= bins[b];
            if (targetEdges <= 0) {
              hiBin = b;
              break;
            }
          }
          const hiThresh = Math.max(20 * 8, (hiBin / 127) * maxMag);
          const loThresh = Math.max(10 * 8, hiThresh * 0.34);

          const tileSeed = new Uint16Array(GRID_X * GRID_Y);
          const tileFollow = new Uint16Array(GRID_X * GRID_Y);
          for (let ty = 0; ty < GRID_Y; ty++) {
            for (let tx = 0; tx < GRID_X; tx++) {
              const tIdx = ty * GRID_X + tx;
              const nx = (tx + 0.5) / GRID_X;
              const ny = (ty + 0.5) / GRID_Y;
              const inFocal = nx >= 0.25 && nx <= 0.75 && ny >= 0.20 && ny <= 0.78;
              const tmax = tileMax[tIdx];
              const minFloor = inFocal ? 22 * 8 : 26 * 8;
              const adaptCap = inFocal ? hiThresh * 0.30 : hiThresh * 0.34;
              const seed = tmax < minFloor ? 65535 : Math.max(minFloor, Math.min(adaptCap, tmax * 0.20));
              tileSeed[tIdx] = Math.round(seed);
              tileFollow[tIdx] = Math.max(7 * 8, Math.round(seed * 0.42));
            }
          }

          const visited = dirBin;
          visited.fill(0);
          const dirs = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
          const candidates = [];

          // Reusable flat typed scratch buffers prevent creating tens of thousands of [x, y] tuples during tracing
          const MAX_HALF = 140;
          const fwdX = new Int16Array(MAX_HALF);
          const fwdY = new Int16Array(MAX_HALF);
          const revX = new Int16Array(MAX_HALF);
          const revY = new Int16Array(MAX_HALF);
          const chainX = new Float32Array(MAX_HALF * 2 + 2);
          const chainY = new Float32Array(MAX_HALF * 2 + 2);
          const smX = new Float32Array(MAX_HALF * 2 + 2);
          const smY = new Float32Array(MAX_HALF * 2 + 2);

          function traceHalf(startX, startY, initDx, initDy, minEdge, outX, outY) {
            let cx = startX, cy = startY;
            let tanX = initDx, tanY = initDy;
            let steps = 0, energy = 0;
            while (steps < MAX_HALF) {
              let bestX = -1, bestY = -1, bestScore = -1;
              const tanLen = (tanX === 0 && tanY === 0) ? 0 : Math.hypot(tanX, tanY);
              for (let d = 0; d < 8; d++) {
                const dx = dirs[d][0];
                const dy = dirs[d][1];
                const dot = tanLen === 0 ? 1 : (dx * tanX + dy * tanY);
                // Smoothed EMA tangent keeps curved eye irises & circles continuous across 1px raster steps without U-turns
                if (tanLen > 0 && dot < -0.18 * tanLen) continue;
                const nx = cx + dx;
                const ny = cy + dy;
                if (nx < margin || nx >= w - margin || ny < margin || ny >= h - margin) continue;
                const ni = ny * w + nx;
                const nVal = nms[ni];
                if (visited[ni] || nVal < minEdge) continue;
                const align = tanLen === 0 ? 1.0 : (1.0 + 0.55 * (dot / tanLen));
                const sc = nVal * align;
                if (sc > bestScore) {
                  bestScore = sc;
                  bestX = nx;
                  bestY = ny;
                }
              }

              if (bestX < 0 && tanLen > 0) {
                const ux = Math.round(tanX / tanLen);
                const uy = Math.round(tanY / tanLen);
                const gx2 = cx + ux * 2;
                const gy2 = cy + uy * 2;
                if (gx2 >= margin && gx2 < w - margin && gy2 >= margin && gy2 < h - margin) {
                  const gi = gy2 * w + gx2;
                  if (!visited[gi] && nms[gi] >= minEdge * 0.85) {
                    bestX = gx2;
                    bestY = gy2;
                  }
                }
              }

              if (bestX < 0) break;
              const bi = bestY * w + bestX;
              visited[bi] = 1;
              outX[steps] = bestX;
              outY[steps] = bestY;
              energy += nms[bi];
              const stepX = bestX - cx;
              const stepY = bestY - cy;
              tanX = tanLen === 0 ? stepX : (tanX * 0.52 + stepX * 0.48);
              tanY = tanLen === 0 ? stepY : (tanY * 0.52 + stepY * 0.48);
              cx = bestX;
              cy = bestY;
              steps++;
            }
            return { len: steps, energy };
          }

          function collectPass(mode) {
            for (let y = margin; y < h - margin; y++) {
              const ty = Math.min(GRID_Y - 1, Math.floor((y * GRID_Y) / h));
              for (let x = margin; x < w - margin; x++) {
                const sIdx = y * w + x;
                if (visited[sIdx]) continue;
                const val = nms[sIdx];
                let seedThresh, followThresh;
                if (mode === 1) {
                  const tx = Math.min(GRID_X - 1, Math.floor((x * GRID_X) / w));
                  const tIdx = ty * GRID_X + tx;
                  seedThresh = tileSeed[tIdx];
                  followThresh = tileFollow[tIdx];
                } else if (mode === 2) {
                  seedThresh = 21 * 8;
                  followThresh = 9 * 8;
                } else {
                  seedThresh = hiThresh;
                  followThresh = loThresh;
                }
                if (val < seedThresh) continue;

                visited[sIdx] = 1;
                const fwd = traceHalf(x, y, 0, 0, followThresh, fwdX, fwdY);
                let rev = { len: 0, energy: 0 };
                if (fwd.len > 0) {
                  const initDx = x - fwdX[0];
                  const initDy = y - fwdY[0];
                  rev = traceHalf(x, y, initDx, initDy, followThresh, revX, revY);
                }

                const totalLen = rev.len + 1 + fwd.len;
                const totalEnergy = val + fwd.energy + rev.energy;
                const avgEnergy = totalEnergy / totalLen;

                // Mode 2 mines long coherent low-contrast curves (white-on-snow silhouettes, soft jawlines) while ignoring short grain
                if (mode === 2) {
                  if (totalLen < 18) continue;
                } else {
                  const crispDotFloor = Math.max(48 * 8, hiThresh * 0.50);
                  const minLen = (avgEnergy >= crispDotFloor) ? 3 : 6;
                  if (totalLen < minLen) continue;
                }

                let p = 0;
                for (let i = rev.len - 1; i >= 0; i--) { chainX[p] = revX[i]; chainY[p] = revY[i]; p++; }
                chainX[p] = x; chainY[p] = y; p++;
                for (let i = 0; i < fwd.len; i++) { chainX[p] = fwdX[i]; chainY[p] = fwdY[i]; p++; }

                smX[0] = chainX[0]; smY[0] = chainY[0];
                smX[totalLen - 1] = chainX[totalLen - 1]; smY[totalLen - 1] = chainY[totalLen - 1];
                for (let i = 1; i < totalLen - 1; i++) {
                  smX[i] = 0.25 * chainX[i - 1] + 0.5 * chainX[i] + 0.25 * chainX[i + 1];
                  smY[i] = 0.25 * chainY[i - 1] + 0.5 * chainY[i] + 0.25 * chainY[i + 1];
                }

                const flatPx = simplifyChainRDPFlat(smX, smY, totalLen, 0.68);
                const vertCount = flatPx.length / 2;
                if (vertCount < 2) continue;

                for (let i = 0; i < flatPx.length; i += 2) {
                  flatPx[i] /= w;
                  flatPx[i + 1] /= h;
                }
                const midIdx = Math.floor(vertCount / 2) * 2;
                const nx = flatPx[midIdx];
                const ny = flatPx[midIdx + 1];
                const distSq = (nx - 0.5) * (nx - 0.5) * 1.3 + (ny - 0.45) * (ny - 0.45) * 1.4;
                const gentleBias = 0.68 + 0.70 * Math.exp(-distSq / 0.22);
                const eyeFocusBoost = (nx >= 0.34 && nx <= 0.66 && ny >= 0.32 && ny <= 0.60 && totalLen <= 18) ? 1.38 : 1.0;
                flatPx.w = Math.max(0.18, Math.min(1, avgEnergy / Math.max(1, hiThresh * 1.45)));

                const cTx = Math.min(GRID_X - 1, Math.floor(nx * GRID_X));
                const cTy = Math.min(GRID_Y - 1, Math.floor(ny * GRID_Y));
                candidates.push({
                  pts: flatPx,
                  score: avgEnergy * Math.pow(totalLen, 0.72) * gentleBias * eyeFocusBoost,
                  distCenter: Math.hypot(nx - 0.5, ny - 0.43),
                  cell: cTy * GRID_X + cTx
                });
              }
            }
          }

          collectPass(0);
          collectPass(1);
          collectPass(2);

          candidates.sort((a, b) => b.score - a.score);
          const picked = [];
          const usedIdx = new Uint8Array(candidates.length);
          const cellCounts = new Int32Array(GRID_X * GRID_Y);
          const cellQuota = Math.max(12, Math.floor((maxStrokes * 0.60) / (GRID_X * GRID_Y)));

          for (let i = 0; i < candidates.length && picked.length < maxStrokes; i++) {
            const c = candidates[i];
            if (cellCounts[c.cell] < cellQuota) {
              cellCounts[c.cell]++;
              usedIdx[i] = 1;
              picked.push(c);
            }
          }
          for (let i = 0; i < candidates.length && picked.length < maxStrokes; i++) {
            if (!usedIdx[i]) picked.push(candidates[i]);
          }

          picked.sort((a, b) => a.distCenter - b.distCenter);
          for (let i = 0; i < picked.length; i++) {
            strokes.push(picked[i].pts);
          }
        }
      }
    } catch (e) {}

    if (strokes.length < 18) {
      for (let i = 0; i < 48; i++) {
        const t = i / 48;
        const bx = 0.14 + 0.72 * ((i * 37) % 100) / 100;
        const by = 0.16 + 0.68 * ((i * 53) % 100) / 100;
        const len = 0.08 + 0.14 * Math.sin(t * Math.PI);
        const ang = (i * 0.7) % Math.PI;
        const fallback = new Float32Array([
          bx, by,
          bx + Math.cos(ang) * len * 0.5, by + Math.sin(ang) * len * 0.5 - 0.03,
          bx + Math.cos(ang) * len, by + Math.sin(ang) * len
        ]);
        fallback.w = 0.65;
        strokes.push(fallback);
      }
    }
    return strokes;
  }

  function createBloomSeeds() {
    const baseRegions = [
      [54, 42], [26, 28], [74, 66], [24, 72],
      [76, 26], [46, 74], [16, 46], [84, 48]
    ];
    return baseRegions.map(([bx, by], idx) => ({
      x: Math.max(10, Math.min(90, bx + (Math.random() - 0.5) * 14)),
      y: Math.max(10, Math.min(90, by + (Math.random() - 0.5) * 14)),
      delay: idx === 0 ? 0 : idx < 3 ? 0.1 + idx * 0.1 : 0.28 + (idx - 3) * 0.08,
      speed: 0.95 + Math.random() * 0.2
    }));
  }

  function clearPendingRevealWait() {
    if (typeof window.__AGY_REVEAL_WAIT_CLEANUP__ === 'function') {
      try { window.__AGY_REVEAL_WAIT_CLEANUP__(); } catch (e) {}
      window.__AGY_REVEAL_WAIT_CLEANUP__ = null;
    }
  }

  function clearRevealRaf() {
    clearPendingRevealWait();
    if (window.__AGY_REVEAL_RAF__) {
      cancelAnimationFrame(window.__AGY_REVEAL_RAF__);
      window.__AGY_REVEAL_RAF__ = null;
    }
    if (typeof window.__AGY_REVEAL_CLEANUP__ === 'function') {
      try { window.__AGY_REVEAL_CLEANUP__(); } catch (e) {}
      window.__AGY_REVEAL_CLEANUP__ = null;
    }
    document.querySelectorAll('.agy-shell.agy-revealing').forEach((el) => el.classList.remove('agy-revealing'));
  }

  function triggerSketchBloomReveal(instant = false) {
    clearRevealRaf();
    const st = getState();
    const layer = document.getElementById('agy-live-bg-layer');
    const mediaWrap = document.getElementById('agy-live-media-wrap');
    const canvas = document.getElementById('agy-sketch-reveal-canvas');
    const videoEl = document.getElementById('agy-live-bg-video');
    const imgEl = document.getElementById('agy-live-bg-img');
    if (!layer || !mediaWrap || !canvas) return;

    const isVideoMode = st.wpMode === 'video';
    if (!st.wpEnabled) {
      canvas.width = 0;
      canvas.height = 0;
      canvas.style.display = 'none';
      layer.classList.add('agy-bg-hidden');
      return;
    }

    if (instant || !st.sketchReveal) {
      canvas.width = 0;
      canvas.height = 0;
      canvas.style.display = 'none';
      mediaWrap.style.webkitMaskImage = 'none';
      mediaWrap.style.maskImage = 'none';
      layer.style.background = 'transparent';
      if (isVideoMode && videoEl && videoEl.getAttribute('data-src')) {
        layer.classList.remove('agy-bg-hidden');
        if (videoEl.paused && videoEl.src) {
          videoEl.play().catch(() => {});
        }
      } else {
        layer.classList.add('agy-bg-hidden');
      }
      return;
    }

    const shell = findActiveShell();
    if (shell) shell.classList.add('agy-revealing');
    layer.classList.remove('agy-bg-hidden');
    layer.style.background = '#06080e';
    canvas.style.display = 'block';
    const rect = (shell || layer).getBoundingClientRect();
    const dpr = Math.min(1.25, window.devicePixelRatio || 1);
    const cw = Math.max(320, Math.round((rect.width || window.innerWidth) * dpr));
    const ch = Math.max(240, Math.round((rect.height || window.innerHeight) * dpr));
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Pick live frame or static image for contour extraction with exact cover-crop matching.
    // Never fall back to static preset imgEl while in video mode.
    const activeMedia = isVideoMode
      ? ((videoEl && videoEl.readyState >= 2 && videoEl.videoWidth > 0) ? videoEl : null)
      : ((imgEl && imgEl.complete && imgEl.naturalWidth > 0) ? imgEl : null);
    if (isVideoMode && videoEl && videoEl.readyState >= 2) {
      videoEl.style.opacity = '1';
      const scrimEl = document.getElementById('agy-live-scrim');
      if (scrimEl) scrimEl.style.opacity = '1';
    }
    const objPos = activeMedia ? (getComputedStyle(activeMedia).objectPosition || '50% 50%') : '50% 50%';
    let strokes = activeMedia ? extractStrokesJS(activeMedia, rect.width || window.innerWidth, rect.height || window.innerHeight, objPos, 1380) : extractStrokesJS({});
    const seeds = createBloomSeeds();

    let cacheCanvas = document.createElement('canvas');
    cacheCanvas.width = cw;
    cacheCanvas.height = ch;
    let cacheCtx = cacheCanvas.getContext('2d');
    if (cacheCtx) {
      cacheCtx.fillStyle = '#06080e';
      cacheCtx.fillRect(0, 0, cw, ch);
      cacheCtx.lineCap = 'round';
      cacheCtx.lineJoin = 'round';
    }
    let drawnSettled = 0;
    let fullCacheReady = false;

    window.__AGY_REVEAL_CLEANUP__ = () => {
      strokes = null;
      if (cacheCanvas) {
        cacheCanvas.width = 0;
        cacheCanvas.height = 0;
        cacheCanvas = null;
        cacheCtx = null;
      }
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
        canvas.style.display = 'none';
      }
    };

    mediaWrap.style.webkitMaskImage = 'none';
    mediaWrap.style.maskImage = 'none';
    if (isVideoMode && videoEl && videoEl.paused && videoEl.src) {
      videoEl.play().catch(() => {});
    }

    const sketchDur = 2100;
    const bloomDur = 2150;
    const start = performance.now();

    function strokeOnePath(targetCtx, pts, wFactor, isFresh) {
      if (!pts || pts.length < 4) return;
      const vertCount = pts.length >> 1;
      const alpha = isFresh ? 0.96 : (0.48 + 0.40 * wFactor);
      targetCtx.strokeStyle = isFresh ? `rgba(255, 255, 255, ${alpha})` : `rgba(232, 239, 252, ${alpha.toFixed(2)})`;
      targetCtx.lineWidth = (0.64 + 0.78 * wFactor) * dpr;
      targetCtx.beginPath();
      targetCtx.moveTo(pts[0] * cw, pts[1] * ch);
      if (vertCount === 2) {
        targetCtx.lineTo(pts[2] * cw, pts[3] * ch);
      } else {
        for (let k = 1; k < vertCount - 1; k++) {
          const xk = pts[k * 2] * cw;
          const yk = pts[k * 2 + 1] * ch;
          const mx = (xk + pts[k * 2 + 2] * cw) * 0.5;
          const my = (yk + pts[k * 2 + 3] * ch) * 0.5;
          targetCtx.quadraticCurveTo(xk, yk, mx, my);
        }
        const lastOff = (vertCount - 1) * 2;
        targetCtx.lineTo(pts[lastOff] * cw, pts[lastOff + 1] * ch);
      }
      targetCtx.stroke();
    }

    function drawStrokesProgress(p) {
      const total = strokes ? strokes.length : 0;
      const count = p >= 1 ? total : Math.max(1, Math.floor(total * p));
      if (cacheCtx && cacheCanvas) {
        if (p >= 1) {
          if (!fullCacheReady && strokes) {
            for (let i = drawnSettled; i < total; i++) {
              const pts = strokes[i];
              const wFactor = (pts && typeof pts.w === 'number') ? pts.w : 0.6;
              strokeOnePath(cacheCtx, pts, wFactor, false);
            }
            drawnSettled = total;
            fullCacheReady = true;
          }
          ctx.clearRect(0, 0, cw, ch);
          ctx.drawImage(cacheCanvas, 0, 0);
          return;
        }
        if (!strokes) return;
        const settleLimit = Math.max(0, count - 18);
        while (drawnSettled < settleLimit) {
          const pts = strokes[drawnSettled];
          const wFactor = (pts && typeof pts.w === 'number') ? pts.w : 0.6;
          strokeOnePath(cacheCtx, pts, wFactor, false);
          drawnSettled++;
        }
        ctx.clearRect(0, 0, cw, ch);
        ctx.drawImage(cacheCanvas, 0, 0);
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = drawnSettled; i < count; i++) {
          const pts = strokes[i];
          const wFactor = (pts && typeof pts.w === 'number') ? pts.w : 0.6;
          strokeOnePath(ctx, pts, wFactor, true);
        }
        ctx.restore();
        return;
      }

      ctx.clearRect(0, 0, cw, ch);
      ctx.fillStyle = '#06080e';
      ctx.fillRect(0, 0, cw, ch);
      if (!strokes) return;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 0; i < count; i++) {
        const pts = strokes[i];
        const wFactor = (pts && typeof pts.w === 'number') ? pts.w : 0.6;
        strokeOnePath(ctx, pts, wFactor, i > count - 18);
      }
      ctx.restore();
    }

    function applySeedBloom(bp) {
      const diag = Math.hypot(cw, ch);
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < seeds.length; i++) {
        const sd = seeds[i];
        const raw = (bp - sd.delay) / (1 - sd.delay);
        if (raw <= 0) continue;
        const lp = Math.min(1, raw * sd.speed);
        const eased = lp < 0.5 ? 2 * lp * lp : 1 - Math.pow(-2 * lp + 2, 2) / 2;
        const rad = eased * diag * 0.46;
        const cx = (sd.x / 100) * cw;
        const cy = (sd.y / 100) * ch;
        const g = ctx.createRadialGradient(cx, cy, Math.max(0, rad * 0.45), cx, cy, Math.max(1, rad));
        g.addColorStop(0, 'rgba(0,0,0,1)');
        g.addColorStop(0.7, 'rgba(0,0,0,0.85)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawStrokesProgress(0.01);

    function step(now) {
      const elapsed = now - start;
      if (elapsed <= sketchDur) {
        drawStrokesProgress(Math.min(1, elapsed / sketchDur));
      } else {
        const bp = Math.min(1, (elapsed - sketchDur) / bloomDur);
        drawStrokesProgress(1);
        if (fullCacheReady) strokes = null;
        applySeedBloom(bp);
      }
      if (elapsed < sketchDur + bloomDur) {
        window.__AGY_REVEAL_RAF__ = requestAnimationFrame(step);
      } else {
        window.__AGY_REVEAL_RAF__ = null;
        document.querySelectorAll('.agy-shell.agy-revealing').forEach((el) => el.classList.remove('agy-revealing'));
        if (typeof window.__AGY_REVEAL_CLEANUP__ === 'function') {
          try { window.__AGY_REVEAL_CLEANUP__(); } catch (e) {}
          window.__AGY_REVEAL_CLEANUP__ = null;
        }
        mediaWrap.style.webkitMaskImage = 'none';
        mediaWrap.style.maskImage = 'none';
        layer.style.background = 'transparent';
        if (!isVideoMode || !videoEl || !videoEl.getAttribute('data-src')) {
          layer.classList.add('agy-bg-hidden');
        }
      }
    }

    window.__AGY_REVEAL_RAF__ = requestAnimationFrame(step);
  }
  window.__ANTIGRAVITY_REPLAY_REVEAL__ = () => triggerSketchBloomReveal(false);

  function scheduleRevealWhenReady(allowInstant = false) {
    window.__AGY_BOOT_FINISHED__ = true;
    const shell = findActiveShell();
    if (shell) {
      const liveLayer = document.getElementById('agy-live-bg-layer');
      if (!liveLayer || liveLayer.tagName !== 'AGY-LIVE-BG' || liveLayer.parentElement !== shell) {
        applyTheme();
      }
    }
    clearPendingRevealWait();
    const st = getState();
    const shouldInstant = allowInstant || !st.sketchReveal;
    if (shouldInstant) {
      window.__AGY_REVEAL_DONE_ONCE__ = true;
      triggerSketchBloomReveal(true);
      return;
    }
    const layer = document.getElementById('agy-live-bg-layer');
    const vidEl = document.getElementById('agy-live-bg-video');
    const imgEl = document.getElementById('agy-live-bg-img');
    const isVideoMode = st.wpMode === 'video' && Boolean(vidEl && vidEl.getAttribute('data-src'));
    if (isVideoMode && vidEl && (vidEl.readyState < 2 || vidEl.videoWidth === 0)) {
      if (layer) {
        layer.classList.remove('agy-bg-hidden');
        layer.style.background = '#06080e';
      }
      let fired = false;
      let timerId = null;
      const cleanup = () => {
        if (timerId) {
          clearTimeout(timerId);
          timerId = null;
        }
        vidEl.removeEventListener('loadeddata', onFrameReady);
        vidEl.removeEventListener('canplay', onFrameReady);
      };
      const onFrameReady = () => {
        if (fired) return;
        if (vidEl.readyState < 2 || vidEl.videoWidth === 0) return;
        fired = true;
        cleanup();
        window.__AGY_REVEAL_WAIT_CLEANUP__ = null;
        window.__AGY_REVEAL_DONE_ONCE__ = true;
        triggerSketchBloomReveal(false);
      };
      const onTimeout = () => {
        if (fired) return;
        fired = true;
        cleanup();
        window.__AGY_REVEAL_WAIT_CLEANUP__ = null;
        window.__AGY_REVEAL_DONE_ONCE__ = true;
        const ready = vidEl.readyState >= 2 && vidEl.videoWidth > 0;
        triggerSketchBloomReveal(!ready);
      };
      window.__AGY_REVEAL_WAIT_CLEANUP__ = () => {
        fired = true;
        cleanup();
      };
      vidEl.addEventListener('loadeddata', onFrameReady);
      vidEl.addEventListener('canplay', onFrameReady);
      timerId = setTimeout(onTimeout, 4500);
    } else if (!isVideoMode && imgEl && imgEl.getAttribute('data-src') && !imgEl.complete) {
      let fired = false;
      let timerId = null;
      const cleanup = () => {
        if (timerId) {
          clearTimeout(timerId);
          timerId = null;
        }
        imgEl.removeEventListener('load', fire);
      };
      const fire = () => {
        if (fired) return;
        fired = true;
        cleanup();
        window.__AGY_REVEAL_WAIT_CLEANUP__ = null;
        window.__AGY_REVEAL_DONE_ONCE__ = true;
        triggerSketchBloomReveal(false);
      };
      window.__AGY_REVEAL_WAIT_CLEANUP__ = () => {
        fired = true;
        cleanup();
      };
      imgEl.addEventListener('load', fire, { once: true });
      timerId = setTimeout(fire, 1500);
    } else {
      window.__AGY_REVEAL_DONE_ONCE__ = true;
      triggerSketchBloomReveal(false);
    }
  }

  function stopVideoWatchdog() {
    if (window.__AGY_VIDEO_WATCHDOG__) {
      clearInterval(window.__AGY_VIDEO_WATCHDOG__);
      window.__AGY_VIDEO_WATCHDOG__ = null;
    }
    window.__AGY_VIDEO_STALL_STATE__ = null;
  }

  function ensureVideoWatchdog() {
    if (window.__AGY_VIDEO_WATCHDOG__) return;
    window.__AGY_VIDEO_STALL_STATE__ = { lastTime: -1, stuckTicks: 0, lastSrc: '' };
    window.__AGY_VIDEO_WATCHDOG__ = setInterval(() => {
      if (document.hidden) return;
      const st = getState();
      if (!st.wpEnabled || st.wpMode !== 'video') {
        stopVideoWatchdog();
        return;
      }
      const videoEl = document.getElementById('agy-live-bg-video');
      if (!videoEl || !videoEl.getAttribute('data-src')) return;
      if (videoEl.style.display === 'none') return;

      const ws = window.__AGY_VIDEO_STALL_STATE__ || { lastTime: -1, stuckTicks: 0, lastSrc: '' };
      window.__AGY_VIDEO_STALL_STATE__ = ws;
      const curSrc = videoEl.getAttribute('data-src') || videoEl.src || '';

      if (ws.lastSrc !== curSrc) {
        ws.lastSrc = curSrc;
        ws.lastTime = videoEl.currentTime;
        ws.stuckTicks = 0;
        return;
      }

      if (videoEl.ended) {
        ws.stuckTicks = 0;
        try { videoEl.currentTime = 0; } catch (e) {}
        videoEl.play().catch(() => {});
        return;
      }

      if (videoEl.paused) {
        videoEl.play().catch(() => {});
        return;
      }

      const ct = videoEl.currentTime;
      if (videoEl.readyState >= 2 && Math.abs(ct - ws.lastTime) < 0.01) {
        ws.stuckTicks++;
        if (ws.stuckTicks === 2) {
          // Soft recovery: nudge playback head slightly to unstick Chromium media pipeline
          try {
            const dur = Number.isFinite(videoEl.duration) && videoEl.duration > 0 ? videoEl.duration : 0;
            const nextT = (dur > 0 && ct + 0.08 < dur) ? ct + 0.08 : 0;
            videoEl.pause();
            videoEl.currentTime = nextT;
            videoEl.play().catch(() => {});
          } catch (e) {}
        } else if (ws.stuckTicks >= 4) {
          // Hard recovery: reset hardware decoder cleanly preserving current playback position
          ws.stuckTicks = 0;
          try {
            const resumeAt = (Number.isFinite(videoEl.duration) && ct + 0.2 < videoEl.duration) ? ct : 0;
            videoEl.pause();
            videoEl.removeAttribute('src');
            videoEl.load();
            videoEl.src = curSrc;
            videoEl.load();
            videoEl.addEventListener('loadedmetadata', () => {
              try {
                if (resumeAt > 0 && videoEl.duration > resumeAt) videoEl.currentTime = resumeAt;
              } catch (e) {}
              videoEl.play().catch(() => {});
            }, { once: true });
            videoEl.play().catch(() => {});
          } catch (e) {}
        }
      } else {
        ws.stuckTicks = 0;
      }
      ws.lastTime = ct;
    }, 1500);
  }

  function releaseVideoDecoder(videoEl) {
    stopVideoWatchdog();
    if (!videoEl) return;
    videoEl.pause();
    videoEl.style.opacity = '0';
    videoEl.style.display = 'none';
    if (videoEl.getAttribute('src') || videoEl.getAttribute('data-src')) {
      videoEl.removeAttribute('src');
      videoEl.removeAttribute('data-src');
      videoEl.removeAttribute('poster');
      videoEl.load();
    }
  }

  function syncVideoAndRevealLayer(st, mainTheme, wpImageUrl, wpVideoUrl, isVideoMode, overlayRgb, overlayAlpha, bgPosition, blurStr) {
    const shell = findActiveShell();
    if (!shell) return;

    let layer = document.getElementById('agy-live-bg-layer');
    if (layer && (layer.tagName !== 'AGY-LIVE-BG' || layer.parentElement !== shell)) {
      layer.remove();
      layer = null;
    }
    if (!st.wpEnabled) {
      clearRevealRaf();
      releaseVideoDecoder(document.getElementById('agy-live-bg-video'));
      if (layer) layer.classList.add('agy-bg-hidden');
      return;
    }

    if (!layer) {
      layer = document.createElement('agy-live-bg');
      layer.id = 'agy-live-bg-layer';
      layer.style.cssText = 'display:block;position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;overflow:hidden;background:transparent;';
      layer.innerHTML = `
        <div id="agy-live-media-wrap" style="position:absolute;inset:0;overflow:hidden;">
          <video id="agy-live-bg-video" autoplay muted loop playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:none;opacity:0;transition:opacity 0.3s ease;"></video>
          <img id="agy-live-bg-img" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:none;" />
          <div id="agy-live-scrim" style="position:absolute;inset:0;pointer-events:none;z-index:2;opacity:0;transition:opacity 0.25s ease;"></div>
        </div>
        <canvas id="agy-sketch-reveal-canvas" style="position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:none;display:none;"></canvas>
      `;
      shell.insertBefore(layer, shell.firstChild);
    }

    const mediaWrap = document.getElementById('agy-live-media-wrap');
    const videoEl = document.getElementById('agy-live-bg-video');
    const imgEl = document.getElementById('agy-live-bg-img');
    const scrimEl = document.getElementById('agy-live-scrim');

    const secondaryGlowStop = mainTheme.secondaryGlow
      ? `, radial-gradient(circle at 22% 72%, ${mainTheme.secondaryGlow} 0%, transparent 55%)`
      : '';
    scrimEl.style.background = mainTheme.clearBackdrop
      ? `linear-gradient(180deg, rgba(${overlayRgb}, ${overlayAlpha}) 0%, rgba(${overlayRgb}, ${overlayAlpha}) 100%)`
      : `radial-gradient(circle at 75% 40%, ${mainTheme.glow} 0%, transparent 65%)${secondaryGlowStop}, linear-gradient(180deg, rgba(${overlayRgb}, ${overlayAlpha * 0.85}) 0%, rgba(${overlayRgb}, ${overlayAlpha}) 100%)`;

    if (videoEl) {
      videoEl.style.objectPosition = bgPosition || 'center center';
    }
    if (imgEl) {
      imgEl.style.objectPosition = bgPosition || 'center center';
    }

    if (isVideoMode && wpVideoUrl) {
      layer.classList.remove('agy-bg-hidden');
      if (imgEl) imgEl.style.display = 'none';
      if (videoEl) {
        videoEl.style.display = 'block';
        if (!/^(?:data|blob|file):/i.test(wpVideoUrl)) {
          videoEl.crossOrigin = 'anonymous';
        } else {
          videoEl.removeAttribute('crossorigin');
        }
        if (!st.customVideo && wpImageUrl) {
          videoEl.poster = wpImageUrl;
        } else {
          videoEl.removeAttribute('poster');
        }
        const markVideoReady = () => {
          videoEl.style.opacity = '1';
          if (scrimEl) scrimEl.style.opacity = '1';
        };
        const bakeGlassFromVideo = () => {
          if (!mainTheme.unifiedGlass) return;
          if (!wpImageUrl || Boolean(st.customVideo)) {
            if (videoEl.readyState < 2 || videoEl.videoWidth <= 0) return;
            try {
              const c = document.createElement('canvas');
              c.width = 480;
              c.height = Math.max(240, Math.round(480 * ((videoEl.videoHeight || 1080) / Math.max(1, videoEl.videoWidth || 1920))));
              const gctx = c.getContext('2d');
              if (gctx) {
                gctx.drawImage(videoEl, 0, 0, c.width, c.height);
                const frameUrl = c.toDataURL('image/webp', 0.82);
                syncPrebakedGlass(frameUrl, overlayRgb, overlayAlpha, mainTheme.headerBg || '', blurStr);
              }
            } catch (e) {}
          }
        };
        if (videoEl.getAttribute('data-src') !== wpVideoUrl) {
          videoEl.removeAttribute('data-fallback-tried');
          videoEl.removeAttribute('data-retry-stage');
          videoEl.style.opacity = '0';
          if (scrimEl) scrimEl.style.opacity = '0';
          videoEl.setAttribute('data-src', wpVideoUrl);
          videoEl.onloadeddata = () => {
            markVideoReady();
            bakeGlassFromVideo();
          };
          videoEl.onplaying = markVideoReady;
          videoEl.onended = () => {
            try { videoEl.currentTime = 0; } catch (e) {}
            videoEl.play().catch(() => {});
          };
          videoEl.onstalled = () => {
            if (!document.hidden && videoEl.readyState >= 2 && videoEl.paused) {
              videoEl.play().catch(() => {});
            }
          };
          videoEl.onerror = () => {
            const retryStage = parseInt(videoEl.getAttribute('data-retry-stage') || '0', 10);
            // Retry the selected video itself first (drop crossOrigin, then short delayed retry)
            // so transient load errors never replace the user's selected video with a built-in preset.
            if (retryStage === 0 && videoEl.hasAttribute('crossorigin')) {
              videoEl.setAttribute('data-retry-stage', '1');
              videoEl.removeAttribute('crossorigin');
              videoEl.src = wpVideoUrl;
              videoEl.load();
              videoEl.play().catch(() => {});
              return;
            }
            if (retryStage < 2) {
              videoEl.setAttribute('data-retry-stage', '2');
              setTimeout(() => {
                if (videoEl.getAttribute('data-src') !== wpVideoUrl) return;
                videoEl.src = wpVideoUrl;
                videoEl.load();
                videoEl.play().catch(() => {});
              }, 450);
              return;
            }
            // Only fall back to built-in theme video when no custom video was explicitly selected
            const fallbackVid = !st.customVideo ? resolveMediaUrl(mainTheme.wallpaperVideo || '') : '';
            if (fallbackVid && wpVideoUrl !== fallbackVid && !videoEl.getAttribute('data-fallback-tried')) {
              videoEl.setAttribute('data-fallback-tried', '1');
              videoEl.removeAttribute('crossorigin');
              videoEl.setAttribute('data-src', fallbackVid);
              videoEl.src = fallbackVid;
              videoEl.load();
              videoEl.play().catch(() => {});
              return;
            }
            videoEl.style.opacity = '0';
            if (scrimEl) scrimEl.style.opacity = '0';
          };
          videoEl.src = wpVideoUrl;
          videoEl.load();
          videoEl.play().catch(() => {});
        } else {
          if (videoEl.readyState >= 2) {
            markVideoReady();
            bakeGlassFromVideo();
          }
          if (videoEl.paused && !document.hidden) {
            videoEl.play().catch(() => {});
          }
        }
        ensureVideoWatchdog();
      }
      if (!window.__AGY_REVEAL_DONE_ONCE__ && (!st.bootIntro || window.__AGY_BOOT_FINISHED__)) {
        scheduleRevealWhenReady(false);
      } else if (!window.__AGY_REVEAL_RAF__ && mediaWrap) {
        mediaWrap.style.webkitMaskImage = 'none';
        mediaWrap.style.maskImage = 'none';
      }
    } else {
      if (scrimEl) scrimEl.style.opacity = '0';
      releaseVideoDecoder(videoEl);
      if (imgEl && wpImageUrl) {
        if (!/^(?:data|blob|file):/i.test(wpImageUrl)) {
          imgEl.crossOrigin = 'anonymous';
        } else {
          imgEl.removeAttribute('crossorigin');
        }
        imgEl.style.display = 'block';
        if (imgEl.getAttribute('data-src') !== wpImageUrl) {
          imgEl.setAttribute('data-src', wpImageUrl);
          imgEl.src = wpImageUrl;
        }
      }
      if (!window.__AGY_REVEAL_DONE_ONCE__ && (!st.bootIntro || window.__AGY_BOOT_FINISHED__)) {
        scheduleRevealWhenReady(false);
      } else if (!window.__AGY_REVEAL_RAF__) {
        layer.classList.add('agy-bg-hidden');
      }
    }
  }

  // ==================== MONOCHROME STARFIELD BOOT HUD + ARISU-TAWA VOICE ====================
  function clearBootTimers() {
    if (Array.isArray(window.__AGY_BOOT_TIMERS__)) {
      window.__AGY_BOOT_TIMERS__.forEach((id) => clearTimeout(id));
    }
    window.__AGY_BOOT_TIMERS__ = [];
    if (window.__AGY_BOOT_CLOCK__) {
      clearInterval(window.__AGY_BOOT_CLOCK__);
      window.__AGY_BOOT_CLOCK__ = null;
    }
    if (window.__AGY_BOOT_HEX__) {
      clearInterval(window.__AGY_BOOT_HEX__);
      window.__AGY_BOOT_HEX__ = null;
    }
    if (window.__AGY_BOOT_RAF__) {
      cancelAnimationFrame(window.__AGY_BOOT_RAF__);
      window.__AGY_BOOT_RAF__ = null;
    }
    if (window.__AGY_BOOT_KEYDOWN__) {
      window.removeEventListener('keydown', window.__AGY_BOOT_KEYDOWN__, true);
      window.__AGY_BOOT_KEYDOWN__ = null;
    }
  }

  function stopBootAudio() {
    if (window.__AGY_BOOT_AUDIO__) {
      try {
        window.__AGY_BOOT_AUDIO__.pause();
        window.__AGY_BOOT_AUDIO__.currentTime = 0;
      } catch (e) {}
      window.__AGY_BOOT_AUDIO__ = null;
    }
    try {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    } catch (e) {}
  }

  function teardownBootOverlay() {
    clearBootTimers();
    stopBootAudio();
    const pre = document.getElementById('agy-boot-precurtain');
    if (pre) pre.remove();
    const ov = document.getElementById('agy-boot-overlay');
    if (ov) ov.remove();
    const fl = document.getElementById('agy-flash-curtain');
    if (fl) fl.remove();
    const st = document.getElementById('agy-boot-styles');
    if (st) st.remove();
  }

  function mountHorizontalLineBoot(st) {
    const mainTheme = THEMES[st.themeName] || THEMES[DEFAULT_THEME_KEY] || {};
    const primary = mainTheme.primary || '#38bdf8';
    const secondary = mainTheme.secondary || '#a78bfa';
    const durationMs = 4500;

    const starDots = Array.from({ length: 36 }, (_, i) => {
      const top = ((i * 29 + 11) % 94) + 3;
      const left = ((i * 53 + 7) % 98) + 1;
      const size = (i % 4 === 0) ? 2.4 : 1.5;
      const dur = 5.5 + (i % 6) * 1.4;
      const delay = -((i * 0.7) % dur);
      const col = i % 5 === 0 ? primary : '#f1f5f9';
      return `<span class="agy-star-dot" style="top:${top}%;left:${left}%;width:${size}px;height:${size}px;background:${col};animation-duration:${dur.toFixed(1)}s;animation-delay:${delay.toFixed(1)}s;"></span>`;
    }).join('');

    const rulerTicks = Array.from({ length: 11 }, (_, i) => {
      const pct = i * 10;
      const major = (i === 0 || i === 5 || i === 10);
      const showLbl = (i === 0 || i === 2 || i === 5 || i === 8 || i === 10);
      return `<div class="agy-tick ${major ? 'major' : ''}" style="left:${pct}%;"><i></i>${showLbl ? `<b>${String(pct).padStart(2, '0')}</b>` : ''}</div>`;
    }).join('');

    const bootStyleEl = document.createElement('style');
    bootStyleEl.id = 'agy-boot-styles';
    bootStyleEl.textContent = `
      @keyframes agyLineFillRun {
        0% { transform: scaleX(0); }
        100% { transform: scaleX(1); }
      }
      @keyframes agyPlaneFlyRun {
        0% { transform: translate3d(0%, 0, 0); }
        100% { transform: translate3d(100%, 0, 0); }
      }
      @keyframes agyStarDrift {
        0% { transform: translate3d(28px, 0, 0); opacity: 0.22; }
        50% { opacity: 0.85; }
        100% { transform: translate3d(-48px, 0, 0); opacity: 0.22; }
      }
      @keyframes agyPulseDot {
        0%, 100% { opacity: 0.45; }
        50% { opacity: 1; }
      }
      @keyframes agyShockwave {
        0% { transform: translate(50%, -50%) scale(0.4); opacity: 0.92; }
        100% { transform: translate(50%, -50%) scale(3.2); opacity: 0; }
      }
      #agy-boot-overlay {
        position: fixed;
        inset: 0;
        z-index: 2147483000;
        background:
          radial-gradient(circle at 32% 42%, ${mainTheme.glow || 'rgba(56, 189, 248, 0.18)'} 0%, transparent 48%),
          radial-gradient(circle at 72% 58%, ${mainTheme.secondaryGlow || 'rgba(167, 139, 250, 0.14)'} 0%, transparent 46%),
          radial-gradient(circle at 50% 50%, transparent 42%, rgba(1, 3, 9, 0.65) 100%),
          linear-gradient(135deg, #030610 0%, #070c1c 52%, #040711 100%);
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        overflow: hidden;
        color: #f4f4f5;
        font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
        user-select: none;
        opacity: 1;
        transform: scale(1);
        transition: opacity 0.42s cubic-bezier(0.22, 1, 0.36, 1), transform 0.42s cubic-bezier(0.22, 1, 0.36, 1);
        contain: layout style paint;
      }
      #agy-boot-overlay.done {
        opacity: 0;
        transform: scale(1.035);
        pointer-events: none;
      }
      #agy-boot-overlay.done.instant {
        display: none;
        transition: none;
      }
      #agy-boot-overlay .agy-star-field {
        position: absolute;
        inset: 0;
        pointer-events: none;
        overflow: hidden;
      }
      #agy-boot-overlay .agy-star-dot {
        position: absolute;
        border-radius: 50%;
        will-change: transform, opacity;
        animation: agyStarDrift 7s linear infinite;
      }
      #agy-boot-overlay .agy-corner {
        position: absolute;
        width: 24px;
        height: 24px;
        border-color: ${primary};
        opacity: 0.42;
        pointer-events: none;
      }
      #agy-boot-overlay .agy-corner.tl { top: 26px; left: 26px; border-top: 1.5px solid; border-left: 1.5px solid; }
      #agy-boot-overlay .agy-corner.tr { top: 26px; right: 26px; border-top: 1.5px solid; border-right: 1.5px solid; }
      #agy-boot-overlay .agy-corner.bl { bottom: 26px; left: 26px; border-bottom: 1.5px solid; border-left: 1.5px solid; }
      #agy-boot-overlay .agy-corner.br { bottom: 26px; right: 26px; border-bottom: 1.5px solid; border-right: 1.5px solid; }
      #agy-boot-overlay .agy-hud-tl {
        position: absolute;
        top: 34px;
        left: 44px;
        font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
        font-size: 10.5px;
        color: rgba(148, 163, 184, 0.72);
        line-height: 1.5;
        pointer-events: none;
      }
      #agy-boot-overlay .agy-hud-tl b {
        display: block;
        font-weight: 500;
        color: ${primary};
        opacity: 0.85;
      }
      #agy-boot-overlay .agy-hud-bl {
        position: absolute;
        bottom: 34px;
        left: 44px;
        font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
        font-size: 10px;
        color: rgba(148, 163, 184, 0.5);
        pointer-events: none;
      }
      #agy-boot-overlay .agy-hud-br {
        position: absolute;
        bottom: 34px;
        right: 44px;
        font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
        font-size: 10px;
        color: rgba(148, 163, 184, 0.55);
        pointer-events: none;
      }
      #agy-boot-overlay .agy-line-skip {
        position: absolute;
        top: 32px;
        right: 44px;
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid ${mainTheme.borderColor || 'rgba(56, 189, 248, 0.35)'};
        color: #e2e8f0;
        font-size: 11px;
        letter-spacing: 0.16em;
        padding: 5px 12px;
        border-radius: 6px;
        cursor: pointer;
        transition: background-color 0.18s ease, border-color 0.18s ease, color 0.18s ease;
      }
      #agy-boot-overlay .agy-line-skip:hover {
        background: rgba(255, 255, 255, 0.15);
        border-color: #ffffff;
        color: #ffffff;
      }
      #agy-boot-overlay .agy-line-top {
        position: absolute;
        bottom: calc(50% + 44px);
        left: 0;
        right: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
        pointer-events: none;
      }
      #agy-boot-overlay .agy-line-brand span {
        font-size: 25px;
        font-weight: 600;
        letter-spacing: 0.34em;
        background: linear-gradient(90deg, #ffffff 0%, #e0f2fe 55%, ${primary} 100%);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        filter: drop-shadow(0 0 14px ${mainTheme.glow || 'rgba(56, 189, 248, 0.45)'});
      }
      #agy-boot-overlay .agy-status-pill {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 5px 14px;
        border-radius: 9999px;
        background: rgba(15, 23, 42, 0.48);
        border: 1px solid ${mainTheme.borderColor || 'rgba(56, 189, 248, 0.32)'};
      }
      #agy-boot-overlay .agy-status-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: ${primary};
        box-shadow: 0 0 8px ${primary};
        animation: agyPulseDot 1.1s ease-in-out infinite;
      }
      #agy-boot-overlay .agy-line-status {
        font-size: 11.5px;
        letter-spacing: 0.18em;
        color: #cbd5e1;
      }
      #agy-boot-overlay .agy-line-track-wrap {
        position: relative;
        width: 75vw;
        max-width: 1320px;
        min-width: 300px;
        margin: 0 auto;
        height: 62px;
        display: flex;
        align-items: center;
      }
      #agy-boot-overlay .agy-line-track {
        position: relative;
        width: 100%;
        height: 2.5px;
        border-radius: 9999px;
        background: rgba(255, 255, 255, 0.16);
        overflow: visible;
      }
      #agy-boot-overlay .agy-tick {
        position: absolute;
        top: 8px;
        transform: translateX(-50%);
        display: flex;
        flex-direction: column;
        align-items: center;
        pointer-events: none;
      }
      #agy-boot-overlay .agy-tick i {
        display: block;
        width: 1px;
        height: 4px;
        background: rgba(226, 232, 240, 0.25);
      }
      #agy-boot-overlay .agy-tick.major i {
        width: 1.5px;
        height: 8px;
        background: rgba(226, 232, 240, 0.55);
      }
      #agy-boot-overlay .agy-tick b {
        margin-top: 3px;
        font-family: ui-monospace, Consolas, monospace;
        font-size: 9px;
        font-weight: 400;
        color: rgba(148, 163, 184, 0.5);
      }
      #agy-boot-overlay .agy-beacon {
        position: absolute;
        top: 50%;
        width: 8px;
        height: 8px;
        border-radius: 50%;
        transform: translate(-50%, -50%);
        pointer-events: none;
      }
      #agy-boot-overlay .agy-beacon.start {
        left: 0;
        background: ${primary};
        box-shadow: 0 0 10px ${primary};
      }
      #agy-boot-overlay .agy-beacon.end {
        left: 100%;
        background: rgba(226, 232, 240, 0.45);
        border: 1.2px solid ${primary};
      }
      #agy-boot-overlay.complete .agy-beacon.end {
        background: #ffffff;
        box-shadow: 0 0 14px #ffffff;
      }
      #agy-boot-overlay .agy-dest-ring {
        position: absolute;
        top: 50%;
        right: 0;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        border: 1.8px solid #ffffff;
        opacity: 0;
        pointer-events: none;
      }
      #agy-boot-overlay.complete .agy-dest-ring {
        animation: agyShockwave 0.38s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
      #agy-boot-overlay .agy-line-fill-glow {
        position: absolute;
        left: 0;
        top: -2px;
        bottom: -2px;
        width: 100%;
        border-radius: 9999px;
        transform-origin: left center;
        transform: scaleX(0);
        background: linear-gradient(90deg, transparent 0%, ${primary} 70%, #ffffff 100%);
        opacity: 0.45;
        filter: blur(4px);
        will-change: transform;
        animation: agyLineFillRun ${durationMs}ms linear forwards;
      }
      #agy-boot-overlay .agy-line-fill {
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        width: 100%;
        border-radius: 9999px;
        transform-origin: left center;
        transform: scaleX(0);
        background: linear-gradient(90deg, ${primary} 0%, ${secondary} 70%, #ffffff 100%);
        will-change: transform;
        animation: agyLineFillRun ${durationMs}ms linear forwards;
      }
      #agy-boot-overlay .agy-line-plane-track {
        position: absolute;
        inset: 0;
        transform: translate3d(0%, 0, 0);
        pointer-events: none;
        will-change: transform;
        animation: agyPlaneFlyRun ${durationMs}ms linear forwards;
      }
      #agy-boot-overlay .agy-line-plane-group {
        position: absolute;
        top: 50%;
        left: 0;
        display: flex;
        align-items: center;
        transform: translate(calc(-100% + 14px), -50%);
        pointer-events: none;
      }
      #agy-boot-overlay .agy-plane-plume {
        width: 64px;
        height: 5px;
        margin-right: -8px;
        border-radius: 9999px;
        background: linear-gradient(90deg, transparent 0%, ${primary} 70%, #ffffff 100%);
        filter: blur(2.5px);
        opacity: 0.9;
      }
      #agy-boot-overlay .agy-line-plane {
        width: 28px;
        height: 28px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #ffffff;
        filter: drop-shadow(0 0 8px ${primary});
      }
      #agy-boot-overlay .agy-line-bottom {
        position: absolute;
        top: calc(50% + 44px);
        left: 0;
        right: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        pointer-events: none;
      }
      #agy-boot-overlay .agy-line-pct {
        font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
        font-variant-numeric: tabular-nums;
        font-size: 34px;
        font-weight: 700;
        letter-spacing: 0.06em;
        color: #f8fafc;
        text-shadow: 0 0 18px ${mainTheme.glow || 'rgba(56, 189, 248, 0.5)'};
      }
    `;
    (document.head || document.documentElement).appendChild(bootStyleEl);

    const overlay = document.createElement('section');
    overlay.id = 'agy-boot-overlay';
    overlay.setAttribute('aria-label', 'Màn hình khởi động thanh ngang');
    overlay.innerHTML = `
      <div class="agy-star-field">${starDots}</div>
      <div class="agy-corner tl"></div>
      <div class="agy-corner tr"></div>
      <div class="agy-corner bl"></div>
      <div class="agy-corner br"></div>
      <div class="agy-hud-tl">
        CHUYẾN BAY KHỞI ĐỘNG // AGY-01
        <b id="agy-line-clock">T+ 00.00s • TRẠNG THÁI: TRỰC TUYẾN</b>
      </div>
      <div class="agy-hud-bl">ĐỘNG CƠ GIAO DIỆN • 60/120FPS GPU</div>
      <div class="agy-hud-br">NHẤN ESC ĐỂ BỎ QUA</div>
      <button class="agy-line-skip" id="agy-boot-skip" type="button">BỎ QUA ▸</button>
      <div class="agy-line-top">
        <div class="agy-line-brand">
          <span>ANTIGRAVITY</span>
        </div>
        <div class="agy-status-pill">
          <span class="agy-status-dot"></span>
          <span class="agy-line-status" id="agy-line-status">ĐANG KHỞI TẠO HỆ THỐNG...</span>
        </div>
      </div>
      <div class="agy-line-track-wrap">
        <div class="agy-line-track">
          ${rulerTicks}
          <span class="agy-beacon start"></span>
          <span class="agy-beacon end"></span>
          <span class="agy-dest-ring"></span>
          <div class="agy-line-fill-glow"></div>
          <div class="agy-line-fill" id="agy-line-fill"></div>
          <div class="agy-line-plane-track">
            <div class="agy-line-plane-group">
              <div class="agy-plane-plume"></div>
              <div class="agy-line-plane" id="agy-line-tip" aria-hidden="true">
                <svg xmlns="http://www.w3.org/2000/svg" width="27" height="27" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M21.5 12c0-.95-.9-1.7-2.25-1.7h-4.6L9.4 3.2c-.25-.35-.65-.55-1.08-.55H6.9c-.4 0-.68.38-.56.76l2.35 6.89H4.8L3.1 7.95c-.18-.25-.46-.4-.77-.4H1.6c-.35 0-.6.33-.5.67L2.35 12 1.1 15.78c-.1.34.15.67.5.67h.73c.31 0 .59-.15.77-.4l1.7-2.35h3.89l-2.35 6.89c-.12.38.16.76.56.76h1.42c.43 0 .83-.2 1.08-.55l5.25-7.1h4.6c1.35 0 2.25-.75 2.25-1.7z"/>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="agy-line-bottom">
        <div class="agy-line-pct" id="agy-line-pct">0%</div>
      </div>
    `;
    (document.body || document.documentElement).appendChild(overlay);
    const preCurtain = document.getElementById('agy-boot-precurtain');
    if (preCurtain) preCurtain.remove();

    const pctEl = document.getElementById('agy-line-pct');
    const statusEl = document.getElementById('agy-line-status');
    const clockEl = document.getElementById('agy-line-clock');

    let finished = false;
    function finishLineBoot(instant = false) {
      if (finished) return;
      finished = true;
      clearBootTimers();
      window.__AGY_BOOT_FINISHED__ = true;
      if (instant) {
        overlay.classList.add('done', 'instant');
        overlay.remove();
        scheduleRevealWhenReady(false);
        return;
      }
      overlay.classList.add('complete');
      window.__AGY_BOOT_TIMERS__.push(
        setTimeout(() => {
          overlay.classList.add('done');
          window.__AGY_BOOT_TIMERS__.push(
            setTimeout(() => {
              if (overlay.isConnected) overlay.remove();
              scheduleRevealWhenReady(false);
            }, 420)
          );
        }, 280)
      );
    }

    const startMs = performance.now();
    let lastPct = -1;

    function tickPct(now) {
      if (finished || !overlay.isConnected) return;
      const elapsed = now - startMs;
      const t = Math.min(1, elapsed / durationMs);
      const pct = Math.min(100, Math.round(t * 100));

      if (clockEl) {
        clockEl.textContent = `T+ ${(elapsed / 1000).toFixed(2).padStart(5, '0')}s • TRẠNG THÁI: TRỰC TUYẾN`;
      }
      if (pct !== lastPct) {
        lastPct = pct;
        if (pctEl) pctEl.textContent = `${pct}%`;
        if (statusEl) {
          if (pct >= 100) statusEl.textContent = 'HOÀN TẤT • SẴN SÀNG';
          else if (pct >= 88) statusEl.textContent = 'SẮP HẠ CÁNH • HOÀN THIỆN...';
          else if (pct >= 58) statusEl.textContent = 'ĐANG ĐỒNG BỘ HÌNH NỀN...';
          else if (pct >= 24) statusEl.textContent = 'ĐANG NẠP GIAO DIỆN & TÀI NGUYÊN...';
          else statusEl.textContent = 'ĐANG KHỞI TẠO HỆ THỐNG...';
        }
      }

      if (t < 1) {
        window.__AGY_BOOT_RAF__ = requestAnimationFrame(tickPct);
      } else {
        window.__AGY_BOOT_RAF__ = null;
        finishLineBoot(false);
      }
    }

    window.__AGY_BOOT_RAF__ = requestAnimationFrame(tickPct);

    const skipBtn = document.getElementById('agy-boot-skip');
    if (skipBtn) skipBtn.addEventListener('click', () => finishLineBoot(true));

    window.__AGY_BOOT_KEYDOWN__ = (e) => {
      if (finished || overlay.classList.contains('done')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        finishLineBoot(true);
      }
    };
    window.addEventListener('keydown', window.__AGY_BOOT_KEYDOWN__, true);
  }

  function mountBootSequence(forceReplay = false) {
    const st = getState();
    if (!forceReplay && window.__AGY_LAUNCHER_SPLASH_HANDLED__ && st.bootStyle === 'line') {
      window.__AGY_BOOT_PLAYED__ = true;
      window.__AGY_BOOT_FINISHED__ = true;
      return;
    }
    if (!forceReplay && (!st.bootIntro || window.__AGY_BOOT_PLAYED__)) {
      return;
    }
    window.__AGY_BOOT_PLAYED__ = true;
    teardownBootOverlay();

    if (st.bootStyle === 'line') {
      mountHorizontalLineBoot(st);
      return;
    }

    const starfieldUrl = sanitizeCssUrl(BOOT_ASSETS.starfieldBg || resolveMediaUrl('assets/starfield-boot-bg.jpg'));
    const iconColorUrl = BOOT_ASSETS.agyColorIcon || resolveMediaUrl('assets/agy-icon-color.png');
    const voiceUrls = {
      1: BOOT_ASSETS.voice1 || resolveMediaUrl('assets/voice/tawa_voice1.mp3'),
      2: BOOT_ASSETS.voice2 || resolveMediaUrl('assets/voice/tawa_voice2.mp3'),
      3: BOOT_ASSETS.voice3 || resolveMediaUrl('assets/voice/tawa_voice3.mp3'),
      4: BOOT_ASSETS.voice4 || resolveMediaUrl('assets/voice/tawa_voice4.mp3')
    };

    const bootStyle = document.createElement('style');
    bootStyle.id = 'agy-boot-styles';
    bootStyle.textContent = `
      #agy-boot-overlay {
        position: fixed;
        inset: 0;
        z-index: 2147483000;
        background: #000000;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        padding: 22px 30px;
        font-family: ui-monospace, 'JetBrains Mono', 'Cascadia Mono', Consolas, monospace;
        color: #f4f4f5;
        overflow: hidden;
        transition: background-color 0.6s ease, opacity 0.65s ease;
        user-select: none;
      }
      #agy-boot-overlay.hud-mode { background: #050507; }
      #agy-boot-overlay.done { opacity: 0; pointer-events: none; }
      #agy-boot-overlay.done.instant { display: none; transition: none; }

      #agy-boot-overlay .agy-boot-starfield {
        position: absolute;
        inset: -8px;
        z-index: 0;
        background: url("${starfieldUrl}") center center / cover no-repeat;
        filter: blur(1.2px) brightness(0.62) contrast(1.08);
        opacity: 0;
        transition: opacity 0.85s ease;
        pointer-events: none;
      }
      #agy-boot-overlay.hud-mode .agy-boot-starfield { opacity: 0.55; }
      #agy-boot-overlay .agy-boot-vignette {
        position: absolute;
        inset: 0;
        z-index: 0;
        background: radial-gradient(circle at 50% 48%, rgba(4,4,6,0.25) 20%, rgba(4,4,6,0.74) 100%);
        opacity: 0;
        transition: opacity 0.85s ease;
        pointer-events: none;
      }
      #agy-boot-overlay.hud-mode .agy-boot-vignette { opacity: 1; }
      #agy-boot-overlay .agy-splash-sheen {
        position: absolute;
        inset: -30%;
        z-index: 3;
        pointer-events: none;
        transform: translateX(-85%);
        background: linear-gradient(112deg, transparent 38%, rgba(255,255,255,0.06) 48%, rgba(255,255,255,0.14) 50%, rgba(255,255,255,0.05) 52%, transparent 62%);
      }
      #agy-boot-overlay .agy-splash-sheen.run { animation: agyDiagSheen 1.25s cubic-bezier(0.25,0.1,0.25,1) forwards; }
      @keyframes agyDiagSheen { from { transform: translateX(-85%); } to { transform: translateX(85%); } }

      #agy-boot-overlay .agy-hud-scanline {
        position: absolute; left: 0; right: 0; height: 46px; z-index: 4; pointer-events: none; opacity: 0;
        background: linear-gradient(180deg, transparent, rgba(255,255,255,0.08), transparent);
      }
      #agy-boot-overlay .agy-hud-scanline.sweep { animation: agyHudScan 0.85s ease-out forwards; }
      @keyframes agyHudScan {
        0% { top: 8%; opacity: 0; }
        25% { opacity: 1; }
        100% { top: 92%; opacity: 0; }
      }

      #agy-flash-curtain {
        position: fixed;
        inset: 0;
        z-index: 2147483001;
        pointer-events: none;
        opacity: 0;
        background: radial-gradient(circle at 82% 85%, rgba(255,255,255,0.96) 0%, rgba(212,212,216,0.78) 48%, rgba(161,161,170,0.55) 100%);
      }
      #agy-flash-curtain.burst { animation: agyFlashBurst 1.15s cubic-bezier(0.22,1,0.36,1) forwards; }
      @keyframes agyFlashBurst { 0% { opacity: 0; } 28% { opacity: 0.92; } 100% { opacity: 0; } }

      #agy-boot-overlay .agy-boot-header,
      #agy-boot-overlay .agy-boot-footer {
        position: relative; z-index: 5; display: flex; justify-content: space-between;
        font-size: 10.5px; letter-spacing: 0.14em; color: #71717a; opacity: 0; transition: opacity 0.45s ease;
      }
      #agy-boot-overlay .agy-boot-header { align-items: flex-start; }
      #agy-boot-overlay .agy-boot-footer { align-items: center; padding-bottom: 18px; }
      #agy-boot-overlay.hud-mode .agy-boot-header,
      #agy-boot-overlay.hud-mode .agy-boot-footer { opacity: 1; }

      #agy-boot-overlay .agy-boot-brand { display: flex; flex-direction: column; gap: 3px; }
      #agy-boot-overlay .agy-boot-brand strong {
        font-size: 14px; color: #ffffff; letter-spacing: 0.16em;
        font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; font-weight: 700;
      }
      #agy-boot-overlay .agy-boot-brand .sub-line { font-size: 9px; color: #71717a; letter-spacing: 0.22em; }
      #agy-boot-overlay .agy-boot-rev { margin-top: 10px; font-size: 9.5px; color: #52525b; display: flex; align-items: center; gap: 8px; }
      #agy-boot-overlay .agy-boot-rev .blue-rev { color: #60a5fa; }

      #agy-boot-overlay .agy-boot-skip {
        cursor: pointer; background: transparent; border: none; color: #71717a;
        padding: 4px 8px; font-family: inherit; font-size: 10.5px; letter-spacing: 0.16em; transition: color 0.15s ease;
      }
      #agy-boot-overlay .agy-boot-skip:hover { color: #ffffff; }

      #agy-boot-overlay .agy-boot-stage-wrap {
        position: relative; z-index: 5; flex: 1; display: flex; align-items: center; justify-content: center;
      }
      #agy-boot-overlay .agy-boot-stage {
        display: none; flex-direction: column; align-items: center; text-align: center; max-width: 560px; width: 100%;
      }
      #agy-boot-overlay .agy-boot-stage.active { display: flex; }

      #agy-boot-overlay .agy-stagger-char {
        display: inline-block; opacity: 0; transform: translateY(2px); filter: blur(1.5px);
        animation: agyCharFadeIn 0.24s cubic-bezier(0.22,1,0.36,1) forwards;
      }
      #agy-boot-overlay .agy-stagger-space { display: inline-block; width: 0.32em; }
      @keyframes agyCharFadeIn { to { opacity: 1; transform: translateY(0); filter: blur(0); } }
      #agy-boot-overlay .wipe-out { opacity: 0; transition: opacity 0.28s ease; }
      #agy-boot-overlay .stage-fade-out { opacity: 0 !important; transform: scale(1.06); transition: opacity 0.58s ease, transform 0.58s cubic-bezier(0.22,1,0.36,1); }
      #agy-boot-overlay .agy-welcome-reveal { opacity: 0; transform: translateY(6px); animation: agyWelcomeIn 0.48s cubic-bezier(0.22,1,0.36,1) forwards; }
      @keyframes agyWelcomeIn { to { opacity: 1; transform: translateY(0); } }

      #agy-boot-overlay .agy-splash-logo {
        width: 68px; height: 68px; object-fit: contain; margin-bottom: 16px; opacity: 0;
        filter: drop-shadow(0 0 22px rgba(255,255,255,0.18)); animation: agySplashFade 2.5s ease forwards;
      }
      #agy-boot-overlay .agy-splash-wordmark {
        font-family: 'Segoe UI', system-ui, sans-serif; font-size: 15px; font-weight: 700; letter-spacing: 0.42em;
        color: #ffffff; margin-bottom: 5px; opacity: 0; animation: agySplashFade 2.5s ease 0.15s forwards;
      }
      #agy-boot-overlay .agy-splash-caption {
        font-size: 9px; letter-spacing: 0.36em; color: #71717a; opacity: 0; animation: agySplashFade 2.5s ease 0.25s forwards;
      }
      @keyframes agySplashFade {
        0% { opacity: 0; transform: scale(0.95); }
        20% { opacity: 1; transform: scale(1); }
        76% { opacity: 1; }
        100% { opacity: 0; }
      }

      #agy-boot-overlay .agy-hud-title {
        font-family: 'Segoe UI', system-ui, sans-serif; font-size: 26px; font-weight: 400; letter-spacing: 0.22em; color: #f4f4f5;
      }
      #agy-boot-overlay .agy-hud-subtitle { font-size: 10.5px; letter-spacing: 0.38em; color: #8c8c94; margin-bottom: 30px; }
      #agy-boot-overlay .agy-hud-btn {
        position: relative; overflow: hidden; cursor: pointer; background: rgba(255,255,255,0.03);
        border: 1px solid rgba(255,255,255,0.34); color: #e4e4e7; padding: 9px 26px;
        font-family: inherit; font-size: 11px; letter-spacing: 0.2em; transition: border-color 0.2s ease, color 0.2s ease;
      }
      #agy-boot-overlay .agy-hud-btn::before {
        content: ''; position: absolute; inset: 0; background: #ffffff; transform: scaleX(0); transform-origin: left center;
        transition: transform 0.28s cubic-bezier(0.22,1,0.36,1); z-index: 0;
      }
      #agy-boot-overlay .agy-hud-btn span { position: relative; z-index: 1; }
      #agy-boot-overlay .agy-hud-btn:hover::before,
      #agy-boot-overlay .agy-hud-btn.triggered::before { transform: scaleX(1); }
      #agy-boot-overlay .agy-hud-btn:hover,
      #agy-boot-overlay .agy-hud-btn.triggered { color: #000000; border-color: #ffffff; }
      #agy-boot-overlay .agy-hud-hint { margin-top: 12px; font-size: 9.5px; color: #52525b; letter-spacing: 0.14em; }

      #agy-boot-overlay .agy-id-table { width: 290px; padding: 12px 0; margin-bottom: 22px; display: flex; flex-direction: column; gap: 7px; font-size: 10.5px; }
      #agy-boot-overlay .agy-id-row { display: flex; justify-content: space-between; align-items: center; }
      #agy-boot-overlay .agy-id-row span:first-child { color: #52525b; letter-spacing: 0.14em; }
      #agy-boot-overlay .agy-id-row span:last-child { color: #f4f4f5; font-weight: 600; letter-spacing: 0.16em; }

      #agy-boot-overlay .agy-icon-morph-box { position: relative; width: 112px; height: 112px; margin: 8px 0 14px; display: flex; align-items: center; justify-content: center; }
      #agy-boot-overlay .agy-icon-outline-svg { position: absolute; inset: 0; width: 100%; height: 100%; transition: opacity 0.45s ease; }
      #agy-boot-overlay .agy-icon-outline-svg.fade-stroke { opacity: 0; }
      #agy-boot-overlay .agy-icon-outline-path { fill: none; stroke: url(#agyBootStrokeGrad); stroke-width: 3.2; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 0 6px rgba(255,255,255,0.28)); }
      #agy-boot-overlay .agy-icon-outline-path.trace { animation: agyTraceOutline 1.05s cubic-bezier(0.35,0.05,0.25,1) forwards; }
      @keyframes agyTraceOutline { to { stroke-dashoffset: 0; } }
      #agy-boot-overlay .agy-icon-color-fill {
        position: absolute; inset: 0; width: 100%; height: 100%; display: block; object-fit: fill;
        clip-path: inset(85% 0 0 0); opacity: 0;
        transition: clip-path 1.05s cubic-bezier(0.35,0.05,0.25,1), opacity 0.12s ease, filter 0.45s ease;
      }
      #agy-boot-overlay .agy-icon-color-fill.filled { clip-path: inset(13% 0 0 0); opacity: 1; filter: drop-shadow(0 0 14px rgba(59,130,246,0.28)); }

      #agy-boot-overlay .agy-dot-grid-small { font-size: 10px; letter-spacing: 0.48em; color: #52525b; line-height: 1.8; }
      #agy-boot-overlay .agy-hex-column {
        position: absolute; right: 36px; top: 50%; transform: translateY(-50%); font-size: 9.5px; line-height: 1.85;
        color: rgba(255,255,255,0.24); letter-spacing: 0.16em; text-align: right; pointer-events: none; opacity: 0; transition: opacity 0.3s ease;
      }
      #agy-boot-overlay .agy-hex-column.visible { opacity: 1; }

      #agy-boot-overlay .agy-verify-ring-stage { position: relative; width: 390px; height: 390px; display: flex; align-items: center; justify-content: center; }
      #agy-boot-overlay .agy-arc-svg { position: absolute; inset: 0; width: 100%; height: 100%; animation: agySpinCW 4.2s linear infinite; }
      #agy-boot-overlay .agy-arc-svg-inner { position: absolute; inset: 28px; width: calc(100% - 56px); height: calc(100% - 56px); animation: agySpinCCW 5.5s linear infinite; }
      #agy-boot-overlay .agy-orbit-dots { position: absolute; inset: 42px; border-radius: 50%; animation: agySpinCW 3.4s linear infinite; }
      #agy-boot-overlay .agy-orbit-dot { position: absolute; width: 4px; height: 4px; border-radius: 50%; background: #60a5fa; }
      #agy-boot-overlay .agy-orbit-dot.w { background: #ffffff; width: 3px; height: 3px; }
      @keyframes agySpinCW { to { transform: rotate(360deg); } }
      @keyframes agySpinCCW { to { transform: rotate(-360deg); } }

      #agy-boot-overlay .agy-welcome-eyebrow { font-size: 16px; font-weight: 700; letter-spacing: 0.26em; color: #f4f4f5; margin-bottom: 10px; }
      #agy-boot-overlay .agy-welcome-solid-box {
        background: #ffffff; color: #050505; padding: 4px 18px; font-family: 'Segoe UI', system-ui, sans-serif;
        font-size: 17px; font-weight: 800; letter-spacing: 0.16em; margin-bottom: 22px; box-shadow: 0 0 28px rgba(255,255,255,0.22);
      }
      #agy-boot-overlay .agy-welcome-flare-wrap { position: relative; width: 260px; height: 58px; display: flex; align-items: center; justify-content: center; margin-bottom: 10px; }
      #agy-boot-overlay .agy-welcome-flare-wrap img { width: 46px; height: 46px; object-fit: contain; position: relative; z-index: 2; }

      #agy-boot-overlay .agy-bottom-progress-track {
        position: absolute; left: 50%; transform: translateX(-50%); width: 33.33vw; max-width: 440px;
        bottom: 4px; height: 2px; background: rgba(255,255,255,0.12);
      }
      #agy-boot-overlay .agy-bottom-progress-bar { width: 0%; height: 100%; background: #ffffff; transition: width 0.55s cubic-bezier(0.22,1,0.36,1); }
      #agy-boot-overlay .agy-eq-bars { display: inline-flex; align-items: flex-end; gap: 2px; height: 11px; margin-right: 10px; }
      #agy-boot-overlay .agy-eq-bars span { width: 2px; background: #60a5fa; animation: agyEqPulse 0.9s ease-in-out infinite alternate; }
      #agy-boot-overlay .agy-eq-bars span:nth-child(2) { animation-delay: 0.2s; }
      #agy-boot-overlay .agy-eq-bars span:nth-child(3) { animation-delay: 0.4s; }
      @keyframes agyEqPulse { from { height: 3px; opacity: 0.45; } to { height: 11px; opacity: 1; } }
    `;
    (document.head || document.documentElement).appendChild(bootStyle);

    const flashCurtain = document.createElement('div');
    flashCurtain.id = 'agy-flash-curtain';
    (document.body || document.documentElement).appendChild(flashCurtain);

    const overlay = document.createElement('section');
    overlay.id = 'agy-boot-overlay';
    overlay.setAttribute('aria-label', 'Trình tự khởi động');
    overlay.innerHTML = `
      <div class="agy-boot-starfield"></div>
      <div class="agy-boot-vignette"></div>
      <div class="agy-splash-sheen" id="agy-splash-sheen"></div>
      <div class="agy-hud-scanline" id="agy-hud-scanline"></div>

      <header class="agy-boot-header">
        <div class="agy-boot-brand">
          <strong>ANTIGRAVITY</strong>
          <span class="sub-line">TỔNG HỢP TRÍ TUỆ</span>
          <div class="agy-boot-rev">
            <span>PHIÊN BẢN 0.1.9</span>
            <span>•</span>
            <span class="blue-rev" id="agy-hud-clock">HỒ SƠ 00:00:00</span>
          </div>
        </div>
        <button class="agy-boot-skip" id="agy-boot-skip" type="button">BỎ QUA ▸</button>
      </header>

      <div class="agy-boot-stage-wrap">
        <div class="agy-boot-stage active" id="agy-stage-0">
          <img class="agy-splash-logo" id="agy-splash-logo" src="${iconColorUrl}" alt="Antigravity" />
          <div class="agy-splash-wordmark">ANTIGRAVITY</div>
          <div class="agy-splash-caption">TỔNG HỢP TRÍ TUỆ</div>
        </div>

        <div class="agy-boot-stage" id="agy-stage-1">
          <div style="margin-bottom:6px"><span class="agy-hud-title" data-stagger="26">YÊU CẦU QUYỀN TRUY CẬP</span></div>
          <div class="agy-hud-subtitle" data-stagger="14">CẦN XÁC NHẬN QUYỀN TRUY CẬP</div>
          <button class="agy-hud-btn" id="agy-btn-grant" type="button">
            <span>CẤP QUYỀN TRUY CẬP</span>
          </button>
          <div class="agy-hud-hint">Nhấn Enter / Space hoặc bấm nút để tiếp tục</div>
        </div>

        <div class="agy-boot-stage" id="agy-stage-2">
          <div style="margin-bottom:6px"><span class="agy-hud-title" data-stagger="26">XÁC MINH DANH TÍNH</span></div>
          <div class="agy-hud-subtitle" data-stagger="14">KIỂM TRA DANH TÍNH NGƯỜI DÙNG</div>
          <div class="agy-id-table">
            <div class="agy-id-row"><span>NGƯỜI VẬN HÀNH</span><span>SENSEI</span></div>
            <div class="agy-id-row"><span>MÃ ĐỊNH DANH</span><span>0042</span></div>
            <div class="agy-id-row"><span>CẤP QUYỀN</span><span>∞</span></div>
          </div>
          <button class="agy-hud-btn" id="agy-btn-confirm" type="button">
            <span>XÁC NHẬN DANH TÍNH</span>
          </button>
          <div class="agy-hud-hint">Nhấn Enter / Space hoặc bấm nút để xác nhận</div>
        </div>

        <div class="agy-boot-stage" id="agy-stage-morph">
          <div style="margin-bottom:6px"><span class="agy-hud-title" id="agy-morph-title" data-stagger="16">ĐANG TIẾP NHẬN YÊU CẦU</span></div>
          <div class="agy-hud-subtitle" id="agy-morph-sub" data-stagger="10" style="margin-bottom:10px">ĐÃ GHI NHẬN YÊU CẦU TRUY CẬP</div>
          <div class="agy-icon-morph-box">
            <svg class="agy-icon-outline-svg" id="agy-icon-outline-svg" viewBox="0 0 256 256">
              <defs>
                <linearGradient id="agyBootStrokeGrad" x1="10%" y1="90%" x2="88%" y2="12%">
                  <stop offset="0%" stop-color="#3b82f6" />
                  <stop offset="38%" stop-color="#22c55e" />
                  <stop offset="68%" stop-color="#f59e0b" />
                  <stop offset="86%" stop-color="#ef4444" />
                  <stop offset="100%" stop-color="#3b82f6" />
                </linearGradient>
              </defs>
              <path
                id="agy-boot-outline-path"
                class="agy-icon-outline-path"
                d="M 116.50,42.00 Q 111.00,44.00 105.00,49.50 Q 99.00,55.00 94.00,64.00 Q 89.00,73.00 74.50,119.50 Q 60.00,166.00 53.50,178.00 Q 47.00,190.00 40.00,198.00 Q 33.00,206.00 32.50,209.00 Q 32.00,212.00 34.00,213.50 Q 36.00,215.00 39.00,215.00 Q 42.00,215.00 49.00,211.00 Q 56.00,207.00 64.50,198.00 Q 73.00,189.00 82.50,173.00 Q 92.00,157.00 98.00,149.50 Q 104.00,142.00 110.00,138.50 Q 116.00,135.00 125.50,134.50 Q 135.00,134.00 141.50,137.00 Q 148.00,140.00 152.50,144.50 Q 157.00,149.00 169.00,168.50 Q 181.00,188.00 187.50,195.50 Q 194.00,203.00 200.50,208.00 Q 207.00,213.00 210.00,214.00 Q 213.00,215.00 216.50,214.50 Q 220.00,214.00 221.00,213.00 Q 222.00,212.00 221.50,208.50 Q 221.00,205.00 212.00,194.00 Q 203.00,183.00 197.00,170.00 Q 191.00,157.00 182.50,127.00 Q 174.00,97.00 166.50,78.50 Q 159.00,60.00 153.50,53.50 Q 148.00,47.00 144.00,44.50 Q 140.00,42.00 131.00,41.00 Q 122.00,40.00 116.50,42.00 Z"
              />
            </svg>
            <img id="agy-boot-color-fill" class="agy-icon-color-fill" src="${iconColorUrl}" alt="Antigravity" />
          </div>
          <div class="agy-dot-grid-small">ANTIGRAVITY<br />· · · · · · · · · ·</div>
        </div>

        <div class="agy-boot-stage" id="agy-stage-5">
          <div class="agy-verify-ring-stage">
            <svg class="agy-arc-svg" viewBox="0 0 320 320">
              <circle cx="160" cy="160" r="146" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-dasharray="430 140 160 220" stroke-linecap="round" />
              <circle cx="160" cy="14" r="4.5" fill="#ffffff" />
            </svg>
            <svg class="agy-arc-svg-inner" viewBox="0 0 264 264">
              <circle cx="132" cy="132" r="122" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1" stroke-dasharray="6 10" />
            </svg>
            <div class="agy-orbit-dots">
              <div class="agy-orbit-dot" style="top:12%;left:32%"></div>
              <div class="agy-orbit-dot w" style="top:28%;right:14%"></div>
              <div class="agy-orbit-dot" style="bottom:18%;left:22%"></div>
              <div class="agy-orbit-dot w" style="bottom:24%;right:28%"></div>
            </div>
            <div>
              <div class="agy-hud-title" data-stagger="24" style="font-size:17px;letter-spacing:0.1em;margin-bottom:6px">HOÀN TẤT · ĐÃ XÁC THỰC</div>
              <div class="agy-hud-subtitle" data-stagger="14" style="margin-bottom:0;font-size:9px;letter-spacing:0.24em">ĐỌC HOÀN TẤT · ĐÃ XÁC MINH</div>
            </div>
          </div>
        </div>

        <div class="agy-boot-stage" id="agy-stage-6">
          <div class="agy-welcome-eyebrow" data-stagger="28">CHÀO MỪNG ĐẾN VỚI</div>
          <div class="agy-welcome-solid-box agy-welcome-reveal" style="animation-delay:240ms">ANTIGRAVITY</div>
          <div class="agy-welcome-flare-wrap agy-welcome-reveal" style="animation-delay:360ms">
            <img src="${iconColorUrl}" alt="Antigravity" />
          </div>
          <div class="agy-dot-grid-small agy-welcome-reveal" style="margin-bottom:8px;animation-delay:460ms">A N T I G R A V I T Y</div>
          <div class="agy-hud-hint agy-welcome-reveal" style="color:#a1a1aa;letter-spacing:0.2em;animation-delay:540ms">CHÀO MỪNG SENSEI • PHIÊN LÀM VIỆC SẴN SÀNG</div>
        </div>
      </div>

      <div class="agy-hex-column" id="agy-hex-column"></div>

      <footer class="agy-boot-footer">
        <div style="display:flex;align-items:center">
          <div class="agy-eq-bars"><span></span><span></span><span></span></div>
          <span id="agy-boot-step-label">[ 01 / 06 ] PHÂN QUYỀN</span>
        </div>
        <span id="agy-boot-status-bottom">ĐANG CHỜ NGƯỜI DÙNG XÁC NHẬN</span>
        <span>MÃ XÁC THỰC : 0042</span>
        <div class="agy-bottom-progress-track">
          <div class="agy-bottom-progress-bar" id="agy-bottom-progress"></div>
        </div>
      </footer>
    `;
    (document.body || document.documentElement).appendChild(overlay);

    const splashSheen = document.getElementById('agy-splash-sheen');
    const hudScanline = document.getElementById('agy-hud-scanline');
    const stepLabel = document.getElementById('agy-boot-step-label');
    const statusBottom = document.getElementById('agy-boot-status-bottom');
    const bottomProgress = document.getElementById('agy-bottom-progress');
    const hexColumn = document.getElementById('agy-hex-column');
    const hudClock = document.getElementById('agy-hud-clock');
    const morphTitle = document.getElementById('agy-morph-title');
    const morphSub = document.getElementById('agy-morph-sub');
    const iconOutlineSvg = document.getElementById('agy-icon-outline-svg');
    const outlinePath = document.getElementById('agy-boot-outline-path');
    const colorFillImg = document.getElementById('agy-boot-color-fill');
    const outlineTotalLen = Math.ceil(outlinePath.getTotalLength() || 673);
    outlinePath.style.strokeDasharray = `${outlineTotalLen}`;
    outlinePath.style.strokeDashoffset = `${outlineTotalLen}`;

    let currentStage = 0;
    let bootActx = null;
    const bootStartMs = performance.now();

    function playClickSfx(freq = 640, dur = 0.06, vol = 0.045) {
      try {
        bootActx = bootActx || new (window.AudioContext || window.webkitAudioContext)();
        if (bootActx.state === 'suspended') bootActx.resume();
        const osc = bootActx.createOscillator();
        const g = bootActx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, bootActx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.45, bootActx.currentTime + dur);
        g.gain.setValueAtTime(vol, bootActx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, bootActx.currentTime + dur);
        osc.connect(g);
        g.connect(bootActx.destination);
        osc.start();
        osc.stop(bootActx.currentTime + dur);
      } catch (e) {}
    }

    function playTawaVoice(slotNum) {
      stopBootAudio();
      const src = voiceUrls[slotNum];
      if (!src) return;
      try {
        const audio = new Audio(src);
        audio.volume = 0.92;
        window.__AGY_BOOT_AUDIO__ = audio;
        audio.play().catch(() => {});
      } catch (e) {}
    }

    function triggerScanline() {
      hudScanline.classList.remove('sweep');
      void hudScanline.offsetWidth;
      hudScanline.classList.add('sweep');
    }

    function startHexStream(active) {
      if (window.__AGY_BOOT_HEX__) {
        clearInterval(window.__AGY_BOOT_HEX__);
        window.__AGY_BOOT_HEX__ = null;
      }
      hexColumn.classList.toggle('visible', active);
      if (!active) return;
      const gen = () => {
        const lines = [];
        for (let i = 0; i < 6; i++) {
          const val = Math.floor(Math.random() * 0xffff).toString(16).toUpperCase().padStart(4, '0');
          lines.push(`0x${val} :: READ`);
        }
        hexColumn.innerHTML = lines.join('<br>');
      };
      gen();
      window.__AGY_BOOT_HEX__ = setInterval(gen, 110);
    }

    function applyCharStagger(el, stepMs = 24, baseDelayMs = 0) {
      if (!el) return;
      const raw = el.dataset.rawText || el.textContent.trim();
      el.dataset.rawText = raw;
      el.innerHTML = '';
      Array.from(raw).forEach((ch, idx) => {
        if (ch === ' ') {
          const sp = document.createElement('span');
          sp.className = 'agy-stagger-space';
          el.appendChild(sp);
        } else {
          const span = document.createElement('span');
          span.className = 'agy-stagger-char';
          span.textContent = ch;
          span.style.animationDelay = `${baseDelayMs + idx * stepMs}ms`;
          el.appendChild(span);
        }
      });
    }

    function showStage(idx, withCharAnim = true) {
      currentStage = idx;
      const ids = ['agy-stage-0', 'agy-stage-1', 'agy-stage-2', 'agy-stage-morph', 'agy-stage-morph', 'agy-stage-5', 'agy-stage-6'];
      const targetId = ids[idx];
      ['agy-stage-0', 'agy-stage-1', 'agy-stage-2', 'agy-stage-morph', 'agy-stage-5', 'agy-stage-6'].forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.classList.remove('wipe-out', 'stage-fade-out');
        el.classList.toggle('active', id === targetId);
      });
      if (withCharAnim && idx > 0) {
        const activeEl = document.getElementById(targetId);
        if (activeEl) {
          activeEl.querySelectorAll('[data-stagger]').forEach((el, tIdx) => {
            applyCharStagger(el, parseInt(el.getAttribute('data-stagger') || '24', 10), tIdx * 90);
          });
        }
      }
      const meta = [
        ['[ 00 / 06 ] KHỞI TẠO', 'ĐANG NẠP HỆ THỐNG...', 10],
        ['[ 01 / 06 ] PHÂN QUYỀN', 'ĐANG CHỜ NGƯỜI DÙNG XÁC NHẬN', 24],
        ['[ 02 / 06 ] XÁC MINH DANH TÍNH', 'MÃ 0042 / CẤP ∞ SẴN SÀNG', 42],
        ['[ 03 / 06 ] LUỒNG TRUY CẬP', 'ĐANG ĐỒNG BỘ LÕI XỬ LÝ', 58],
        ['[ 04 / 06 ] ĐỌC QUYỀN HẠN', 'ĐANG TẢI KHÓA XÁC THỰC', 74],
        ['[ 05 / 06 ] XÁC THỰC', 'ĐÃ CẤP QUYỀN THÀNH CÔNG', 90],
        ['[ 06 / 06 ] CHÀO MỪNG', 'PHIÊN LÀM VIỆC ĐÃ SẴN SÀNG', 100]
      ];
      stepLabel.textContent = meta[idx][0];
      statusBottom.textContent = meta[idx][1];
      bottomProgress.style.width = `${meta[idx][2]}%`;
    }

    function finishBoot(instant = false) {
      clearBootTimers();
      startHexStream(false);
      window.__AGY_BOOT_FINISHED__ = true;
      if (instant) {
        stopBootAudio();
        overlay.classList.add('done', 'instant');
        scheduleRevealWhenReady(false);
        return;
      }
      flashCurtain.classList.remove('burst');
      void flashCurtain.offsetWidth;
      flashCurtain.classList.add('burst');
      window.__AGY_BOOT_TIMERS__.push(
        setTimeout(() => {
          overlay.classList.add('done');
          scheduleRevealWhenReady(false);
          window.__AGY_BOOT_TIMERS__.push(setTimeout(() => {
            overlay.style.display = 'none';
          }, 700));
        }, 340)
      );
    }

    function runAutoSequenceAfterConfirm() {
      morphTitle.dataset.rawText = 'ĐANG TIẾP NHẬN YÊU CẦU';
      morphTitle.textContent = 'ĐANG TIẾP NHẬN YÊU CẦU';
      morphSub.dataset.rawText = 'ĐÃ GHI NHẬN YÊU CẦU TRUY CẬP';
      morphSub.textContent = 'ĐÃ GHI NHẬN YÊU CẦU TRUY CẬP';
      iconOutlineSvg.classList.remove('fade-stroke');
      colorFillImg.classList.remove('filled');
      outlinePath.classList.remove('trace');
      outlinePath.style.strokeDashoffset = String(outlineTotalLen);
      showStage(3, true);
      void outlinePath.offsetWidth;
      outlinePath.classList.add('trace');
      playClickSfx(520, 0.06, 0.045);

      let fillPhaseStarted = false;
      const startColorFillStage = () => {
        if (fillPhaseStarted || !overlay.isConnected || overlay.classList.contains('done')) return;
        fillPhaseStarted = true;

        // Fill immediately on stroke completion while swapping the caption concurrently
        morphTitle.dataset.rawText = 'BẮT ĐẦU ĐỌC QUYỀN HẠN';
        morphTitle.textContent = 'BẮT ĐẦU ĐỌC QUYỀN HẠN';
        morphSub.dataset.rawText = 'ĐANG ĐỌC THÔNG TIN QUYỀN HẠN';
        morphSub.textContent = 'ĐANG ĐỌC THÔNG TIN QUYỀN HẠN';
        showStage(4, true);
        startHexStream(true);
        void colorFillImg.offsetWidth;
        colorFillImg.classList.add('filled');
        playClickSfx(620, 0.05, 0.04);

        window.__AGY_BOOT_TIMERS__.push(setTimeout(() => iconOutlineSvg.classList.add('fade-stroke'), 520));

        window.__AGY_BOOT_TIMERS__.push(setTimeout(() => {
          startHexStream(false);
          showStage(5, true);
          triggerScanline();
          playClickSfx(780, 0.08, 0.05);
          playTawaVoice(3);
        }, 1250));

        window.__AGY_BOOT_TIMERS__.push(setTimeout(() => {
          const st5 = document.getElementById('agy-stage-5');
          if (st5) st5.classList.add('stage-fade-out');
        }, 2950));

        window.__AGY_BOOT_TIMERS__.push(setTimeout(() => {
          showStage(6, true);
          playClickSfx(880, 0.1, 0.045);
          playTawaVoice(4);
        }, 3620));

        window.__AGY_BOOT_TIMERS__.push(setTimeout(() => finishBoot(false), 5850));
      };

      outlinePath.addEventListener('animationend', startColorFillStage, { once: true });
      window.__AGY_BOOT_TIMERS__.push(setTimeout(startColorFillStage, 1080));
    }

    window.__AGY_BOOT_CLOCK__ = setInterval(() => {
      const sec = Math.floor((performance.now() - bootStartMs) / 1000);
      const mm = String(Math.floor(sec / 60)).padStart(2, '0');
      const ss = String(sec % 60).padStart(2, '0');
      hudClock.textContent = `HỒ SƠ 00:${mm}:${ss}`;
    }, 250);

    showStage(0, false);
    window.__AGY_BOOT_TIMERS__.push(setTimeout(() => {
      splashSheen.classList.remove('run');
      void splashSheen.offsetWidth;
      splashSheen.classList.add('run');
    }, 1050));

    window.__AGY_BOOT_TIMERS__.push(setTimeout(() => {
      overlay.classList.add('hud-mode');
      showStage(1, true);
      triggerScanline();
    }, 2600));

    document.getElementById('agy-btn-grant').addEventListener('click', (e) => {
      if (currentStage !== 1) return;
      e.currentTarget.classList.add('triggered');
      playClickSfx(680, 0.06, 0.05);
      playTawaVoice(1);
      const st1 = document.getElementById('agy-stage-1');
      window.__AGY_BOOT_TIMERS__.push(setTimeout(() => st1 && st1.classList.add('wipe-out'), 240));
      window.__AGY_BOOT_TIMERS__.push(setTimeout(() => showStage(2, true), 580));
    });

    document.getElementById('agy-btn-confirm').addEventListener('click', (e) => {
      if (currentStage !== 2) return;
      e.currentTarget.classList.add('triggered');
      playClickSfx(820, 0.06, 0.05);
      playTawaVoice(2);
      const st2 = document.getElementById('agy-stage-2');
      window.__AGY_BOOT_TIMERS__.push(setTimeout(() => st2 && st2.classList.add('wipe-out'), 240));
      window.__AGY_BOOT_TIMERS__.push(setTimeout(() => runAutoSequenceAfterConfirm(), 580));
    });

    document.getElementById('agy-boot-skip').addEventListener('click', () => finishBoot(true));

    window.__AGY_BOOT_KEYDOWN__ = (e) => {
      if (overlay.classList.contains('done')) return;
      if (e.key === 'Enter' || e.key === ' ') {
        if (currentStage === 1) {
          e.preventDefault();
          e.stopPropagation();
          const btn = document.getElementById('agy-btn-grant');
          if (btn) btn.click();
        } else if (currentStage === 2) {
          e.preventDefault();
          e.stopPropagation();
          const btn = document.getElementById('agy-btn-confirm');
          if (btn) btn.click();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        finishBoot(true);
      }
    };
    window.addEventListener('keydown', window.__AGY_BOOT_KEYDOWN__, true);
  }
  window.__ANTIGRAVITY_REPLAY_BOOT__ = () => mountBootSequence(true);

  /** Embed local Mali 500 handwriting WOFF2 subsets once to avoid re-parsing on theme slider drags. */
  function ensureGreetingFonts() {
    if (document.getElementById('agy-greeting-font-style')) return;
    const host = document.head || document.documentElement;
    if (!host) return;
    const subsets = [
      {
        src: BOOT_ASSETS.greetingFontVi || resolveMediaUrl('assets/fonts/mali-500-vi.woff2'),
        range: 'U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB'
      },
      {
        src: BOOT_ASSETS.greetingFontLatinExt || resolveMediaUrl('assets/fonts/mali-500-latin-ext.woff2'),
        range: 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF'
      },
      {
        src: BOOT_ASSETS.greetingFontLatin || resolveMediaUrl('assets/fonts/mali-500-latin.woff2'),
        range: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'
      }
    ];
    const fontEl = document.createElement('style');
    fontEl.id = 'agy-greeting-font-style';
    fontEl.textContent = subsets.map((s) => `
      @font-face {
        font-family: 'AgyTawaMali';
        font-style: normal;
        font-weight: 500;
        font-display: swap;
        src: url("${sanitizeCssUrl(s.src)}") format('woff2');
        unicode-range: ${s.range};
      }`).join('\n');
    host.appendChild(fontEl);
  }

  function applyTheme(overrides = {}) {
    const st = { ...getState(), ...overrides };
    if (st.tawaGreeting) ensureGreetingFonts();
    try {
      localStorage.setItem(STORAGE_THEME, st.themeName);
      localStorage.setItem(STORAGE_BUBBLE, st.bubbleName);
      localStorage.setItem(STORAGE_INPUT, st.inputStyle);
      localStorage.setItem(STORAGE_DIMMING, String(st.dimming));
      localStorage.setItem(STORAGE_WP_ENABLED, String(st.wpEnabled));
      localStorage.setItem(STORAGE_WP_MODE, st.wpMode);
      if (overrides.customWp !== undefined) {
        localStorage.setItem(STORAGE_CUSTOM_WP, overrides.customWp);
      }
      if (overrides.customVideo !== undefined) {
        localStorage.setItem(STORAGE_CUSTOM_VIDEO, overrides.customVideo);
      }
      if (overrides.savedImages !== undefined) {
        localStorage.setItem(STORAGE_SAVED_IMAGES, JSON.stringify(st.savedImages));
      }
      if (overrides.savedVideos !== undefined) {
        localStorage.setItem(STORAGE_SAVED_VIDEOS, JSON.stringify(st.savedVideos));
      }
      if (overrides.customGreetings !== undefined) {
        localStorage.setItem(STORAGE_CUSTOM_GREETINGS, JSON.stringify(st.customGreetings));
      }
      if (overrides.bootIntro !== undefined) {
        localStorage.setItem(STORAGE_BOOT_INTRO, String(st.bootIntro));
      }
      if (overrides.bootStyle !== undefined) {
        localStorage.setItem(STORAGE_BOOT_STYLE, st.bootStyle);
      }
      if (overrides.sketchReveal !== undefined) {
        localStorage.setItem(STORAGE_SKETCH_REVEAL, String(st.sketchReveal));
      }
      if (overrides.tawaGreeting !== undefined) {
        localStorage.setItem(STORAGE_TAWA_GREETING, String(st.tawaGreeting));
      }
      if (overrides.quotaWidget !== undefined) {
        localStorage.setItem(STORAGE_QUOTA_WIDGET, String(st.quotaWidget));
      }
      if (overrides.userAvatar !== undefined) {
        localStorage.setItem(STORAGE_USER_AVATAR, overrides.userAvatar);
      }
      if (overrides.agentAvatar !== undefined) {
        localStorage.setItem(STORAGE_AGENT_AVATAR, overrides.agentAvatar);
      }
      if (overrides.glassBlur !== undefined) {
        localStorage.setItem(STORAGE_GLASS_BLUR, String(overrides.glassBlur));
      }
      if (overrides.avatarSize !== undefined) {
        localStorage.setItem(STORAGE_AVATAR_SIZE, String(overrides.avatarSize));
      }
      if (overrides.avatarRadius !== undefined) {
        localStorage.setItem(STORAGE_AVATAR_RADIUS, String(overrides.avatarRadius));
      }
    } catch (e) {}

    if (window.agySaveThemeConfig) {
      try {
        window.agySaveThemeConfig(JSON.stringify(st));
      } catch (e) {}
    }

    const mainTheme = THEMES[st.themeName] || THEMES[DEFAULT_THEME_KEY];
    const bubbleTheme = THEMES[st.bubbleName] || mainTheme;
    const wpVideoUrl = resolveMediaUrl(st.customVideo || mainTheme.wallpaperVideo || '');
    const isVideoMode = Boolean(st.wpEnabled && st.wpMode === 'video' && wpVideoUrl);
    // Do not paint the built-in preset wallpaper underneath a user-selected custom video
    const isCustomVideoActive = Boolean(isVideoMode && st.customVideo);
    const wpUrl = isCustomVideoActive ? '' : resolveMediaUrl(st.customWp || mainTheme.wallpaper || '');

    const oldLegacy = document.getElementById('antigravity-ho-ly-chibi-theme');
    if (oldLegacy) oldLegacy.remove();

    let styleEl = document.getElementById('antigravity-custom-theme-active');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'antigravity-custom-theme-active';
      document.head.appendChild(styleEl);
    }

    const overlayAlpha = mainTheme.clearBackdrop
      ? Math.min(0.92, Math.max(0.0, ((st.dimming - 10) / 82) * 0.85))
      : Math.min(0.92, Math.max(0.12, (st.dimming / 100) * 0.78));
    const overlayRgb = mainTheme.overlayRgb || '10, 7, 6';
    const bgPosition = mainTheme.bgPosition || 'center center';
    const secondaryGlowStop = mainTheme.secondaryGlow
      ? `, radial-gradient(circle at 22% 72%, ${mainTheme.secondaryGlow} 0%, transparent 55%)`
      : '';

    let bgLayers = '';
    if (wpUrl) {
      bgLayers = mainTheme.clearBackdrop
        ? `linear-gradient(180deg, rgba(${overlayRgb}, ${overlayAlpha}) 0%, rgba(${overlayRgb}, ${overlayAlpha}) 100%), url("${wpUrl}")`
        : `radial-gradient(circle at 75% 40%, ${mainTheme.glow} 0%, transparent 65%)${secondaryGlowStop}, linear-gradient(180deg, rgba(${overlayRgb}, ${overlayAlpha * 0.85}) 0%, rgba(${overlayRgb}, ${overlayAlpha}) 100%), url("${wpUrl}")`;
    } else {
      bgLayers = mainTheme.pureBg || `radial-gradient(circle at 75% 30%, ${mainTheme.glow} 0%, transparent 60%), linear-gradient(160deg, rgba(${overlayRgb}, 0.96) 0%, #070910 100%)`;
    }

    const wpCss = st.wpEnabled ? `
      .agy-shell {
        background-image: ${bgLayers} !important;
        background-size: cover !important;
        background-position: ${bgPosition} !important;
        background-repeat: no-repeat !important;
        image-rendering: auto !important;
      }
      .agy-shell > :not(#agy-live-bg-layer):not([data-has-browser-hole="true"]) {
        position: relative;
        z-index: 1;
      }
      /* Keep transparent scrollers on GPU composited-scrolling layers */
      .agy-shell .overflow-y-auto {
        will-change: scroll-position;
      }
      .agy-sheet,
      .agy-inset-shell,
      .browser-hole-opaque,
      [data-main-content-body="true"],
      [data-side-panel-body="true"],
      [class*="agy-inset-shell"],
      [class*="--shell-canvas"],
      .agy-shell div.absolute.bottom-0.pointer-events-none,
      .agy-shell [class*="z-50"] .pointer-events-none.right-full,
      .agy-shell .bg-background:not(.settings-modal-container):not(.settings-modal-container *):not(#agy-custom-theme-modal-backdrop *):not(.sticky):not(.surface-opaque):not([data-browser-occluder="true"]) {
        background: transparent !important;
        background-color: transparent !important;
        background-image: none !important;
      }
      /* Browser split-pane hole cutout: keep wallpaper & L-glass visible outside [data-browser-hole] without covering live BrowserView */
      ${isVideoMode ? '' : `
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"]::after {
        content: "";
        position: absolute;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        background-image: ${bgLayers};
        background-size: cover;
        background-position: ${bgPosition};
        background-repeat: no-repeat;
        clip-path: var(--agy-hole-clip, none);
        will-change: transform;
      }
      `}
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] > :not([data-has-browser-hole="true"]):not([data-browser-hole]:not([data-browser-hole="false"])):not(.settings-modal-container),
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] .browser-hole-opaque:not([data-has-browser-hole="true"]),
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] [data-pane-id]:not([data-has-browser-hole="true"]),
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] [data-tiling-pane]:not([data-has-browser-hole="true"]),
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] [data-main-content-header]:not([data-has-browser-hole="true"]),
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] [data-side-panel-strip]:not([data-has-browser-hole="true"]) {
        background: transparent !important;
        background-color: transparent !important;
        background-image: none !important;
      }
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] :is([data-main-content-body], [data-side-panel-body]):not([data-has-browser-hole="true"]) {
        box-shadow: none !important;
      }
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] [data-split-sash] {
        background: rgba(56, 189, 248, 0.14) !important;
        background-image: none !important;
      }
    ` : `
      .agy-shell {
        background: #111113 !important;
      }
    `;

    const defaultCornerSvg = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Cpath d='M2 20 L2 6 Q2 2 6 2 L20 2' stroke='%23fbbf24' stroke-width='1.5' fill='none' opacity='0.65'/%3E%3Ccircle cx='6' cy='6' r='2' fill='%23fbbf24' opacity='0.75'/%3E%3C/svg%3E";
    const cornerFiligreeUrl = bubbleTheme.cornerSvg || defaultCornerSvg;

    const bubbleStickerCss = bubbleTheme.sticker ? (bubbleTheme.isOrnament ? `
      .group\\/user-input-step {
        padding-top: 18px !important;
      }
      .agy-user-bubble-frame::before {
        content: "";
        position: absolute;
        top: ${bubbleTheme.stickerTop}px;
        right: ${bubbleTheme.stickerRight}px;
        width: ${bubbleTheme.stickerW}px;
        height: ${bubbleTheme.stickerH}px;
        background-image: url("${bubbleTheme.sticker}");
        background-size: contain;
        background-position: center;
        background-repeat: no-repeat;
        z-index: 25;
        pointer-events: none;
        transition: transform 0.2s ease;
      }
    ` : `
      .group\\/user-input-step {
        padding-top: ${Math.max(36, Math.abs(bubbleTheme.stickerTop) + 8)}px !important;
      }
      .agy-user-bubble-frame::before {
        content: "";
        position: absolute;
        top: ${bubbleTheme.stickerTop}px;
        right: ${bubbleTheme.stickerRight}px;
        width: ${bubbleTheme.stickerW}px;
        height: ${bubbleTheme.stickerH}px;
        background-image: url("${bubbleTheme.sticker}");
        background-size: contain;
        background-position: bottom center;
        background-repeat: no-repeat;
        z-index: 25;
        pointer-events: none;
        transition: transform 0.2s ease;
      }
    `) : `
      .agy-user-bubble-frame::before { display: none !important; }
    `;

    const showInputSticker = st.inputStyle !== 'minimal' && bubbleTheme.sticker;
    const inputStickerCss = showInputSticker ? (bubbleTheme.isOrnament ? `
      .surface-composer {
        margin-top: 16px !important;
        overflow: visible !important;
      }
      .surface-composer::before {
        content: "";
        position: absolute;
        top: ${bubbleTheme.stickerTop}px;
        right: 16px;
        width: ${bubbleTheme.stickerW + 8}px;
        height: ${bubbleTheme.stickerH + 2}px;
        background-image: url("${bubbleTheme.sticker}");
        background-size: contain;
        background-position: center;
        background-repeat: no-repeat;
        z-index: 30;
        pointer-events: none;
      }
      .surface-composer::after {
        content: "";
        position: absolute;
        bottom: 3px;
        left: 4px;
        width: 16px;
        height: 16px;
        background-image: url("${cornerFiligreeUrl}");
        background-size: contain;
        background-repeat: no-repeat;
        transform: rotate(180deg);
        z-index: 25;
        pointer-events: none;
        opacity: 0.78;
      }
    ` : `
      .surface-composer {
        margin-top: 28px !important;
        overflow: visible !important;
      }
      .surface-composer::before {
        content: "";
        position: absolute;
        top: ${bubbleTheme.stickerTop - 4}px;
        right: 16px;
        width: ${bubbleTheme.stickerW + 6}px;
        height: ${bubbleTheme.stickerH + 6}px;
        background-image: url("${bubbleTheme.sticker}");
        background-size: contain;
        background-position: bottom center;
        background-repeat: no-repeat;
        z-index: 30;
        pointer-events: none;
      }
      .surface-composer::after { display: none !important; }
    `) : `
      .surface-composer::before,
      .surface-composer::after { display: none !important; }
    `;

    const inputCardBg =
      st.inputStyle === 'glass'
        ? (bubbleTheme.inputGlassBg || 'rgba(20, 15, 13, 0.52)')
        : st.inputStyle === 'double_gold'
        ? 'linear-gradient(145deg, rgba(44, 28, 20, 0.90) 0%, rgba(24, 15, 12, 0.92) 100%)'
        : (bubbleTheme.inputCardBg || 'rgba(28, 19, 16, 0.88)');

    const inputOuterBorder =
      st.inputStyle === 'double_gold'
        ? 'linear-gradient(135deg, #f59e0b 0%, rgba(217, 119, 6, 0.35) 50%, #fbbf24 100%)'
        : bubbleTheme.frameBg;

    const sidebarBg = mainTheme.sidebarBg || 'rgba(14, 10, 8, 0.68)';
    const sidebarHoverBg = mainTheme.sidebarHoverBg || 'rgba(255, 255, 255, 0.08)';
    const btnBg = mainTheme.btnBg || 'rgba(48, 30, 22, 0.62)';
    const modalBg = mainTheme.modalBg || 'rgba(14, 12, 12, 0.96)';
    const innerBubbleBorder = bubbleTheme.isScroll
      ? '2px solid #78350f'
      : (bubbleTheme.innerBorder || '1px solid rgba(255, 255, 255, 0.06)');

    const isLight = Boolean(mainTheme.isLight);
    const uiInk = mainTheme.uiTextColor || (isLight ? '#0f172a' : 'rgba(248, 250, 252, 0.96)');
    const uiMutedInk = mainTheme.uiMutedColor || (isLight ? '#334155' : 'rgba(241, 245, 249, 0.92)');
    const uiShadow = isLight ? 'none' : '0 1px 4px rgba(0, 0, 0, 0.92), 0 0 8px rgba(0, 0, 0, 0.68)';
    const pillBg = mainTheme.pillBg || (isLight ? 'rgba(255, 255, 255, 0.78)' : 'rgba(6, 11, 24, 0.78)');
    const pillHoverBg = mainTheme.pillHoverBg || (isLight ? 'rgba(255, 255, 255, 0.94)' : 'rgba(10, 18, 38, 0.92)');
    const pillText = mainTheme.pillTextColor || (isLight ? '#0f172a' : '#f8fafc');
    const pillBorder = mainTheme.pillBorder || (isLight ? 'rgba(15, 23, 42, 0.16)' : 'rgba(255, 255, 255, 0.16)');
    const preCodeBg = isLight ? `rgba(${overlayRgb}, 0.72)` : `rgba(${overlayRgb}, 0.56)`;

    const effectiveUserAvatar = st.userAvatar === 'none' ? '' : (st.userAvatar || mainTheme.userAvatar || '');
    const effectiveAgentAvatar = st.agentAvatar === 'none' ? '' : (st.agentAvatar || mainTheme.agentAvatar || '');
    const avSize = Math.min(52, Math.max(22, Number(st.avatarSize) || 32));
    const avAgentSize = Math.max(22, avSize - 2);
    const avRadius = Math.min(50, Math.max(0, Number.isFinite(Number(st.avatarRadius)) ? Number(st.avatarRadius) : 50));

    const avatarCss = `
      ${effectiveUserAvatar ? `
      .agy-shell [data-testid="user-message"] {
        position: relative !important;
        padding-right: ${avSize + 10}px !important;
      }
      .agy-shell [data-testid="user-message"]::after {
        content: "";
        position: absolute;
        right: 0;
        bottom: 6px;
        width: ${avSize}px;
        height: ${avSize}px;
        border-radius: ${avRadius}%;
        background-image: url("${effectiveUserAvatar}");
        background-size: cover;
        background-position: center;
        border: 1.5px solid ${mainTheme.primary};
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.4), 0 0 8px ${mainTheme.glow};
        pointer-events: none;
      }
      ` : ''}
      ${effectiveAgentAvatar ? `
      .agy-shell [data-testid="agent-response"] {
        position: relative !important;
        padding-left: ${avAgentSize + 22}px !important;
        min-height: ${avAgentSize + 20}px !important;
      }
      .agy-shell [data-testid="agent-response"]::before {
        content: "";
        position: absolute;
        top: 12px;
        left: 12px;
        width: ${avAgentSize}px;
        height: ${avAgentSize}px;
        border-radius: ${avRadius}%;
        background-image: url("${effectiveAgentAvatar}");
        background-size: cover;
        background-position: center;
        border: 1.5px solid ${mainTheme.secondary || mainTheme.primary};
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.4), 0 0 8px ${mainTheme.secondaryGlow || mainTheme.glow};
        pointer-events: none;
      }
      ` : ''}
    `;

    const sidebarEnhanceCss = (mainTheme.sidebarEnhanceText || isLight) ? `
      .agy-shell .bg-sidebar a,
      .agy-shell .bg-sidebar span,
      .agy-shell .bg-sidebar button {
        color: ${isLight ? uiInk : 'inherit'};
        text-shadow: ${isLight ? 'none' : '0 1px 3px rgba(0, 0, 0, 0.88)'};
      }
      .agy-shell .bg-sidebar .text-muted-foreground,
      .agy-shell .bg-sidebar .text-secondary-foreground {
        color: ${uiMutedInk} !important;
      }
    ` : '';

    const aiCardCss = mainTheme.aiCardBg ? `
      /* Translucent reading card for AI responses (zero live backdrop-filter for max 120fps scroll) */
      .agy-shell [data-testid="agent-response"] {
        background: ${mainTheme.aiCardBg} !important;
        ${isLight ? `color: ${uiInk} !important;` : ''}
        backdrop-filter: none !important;
        border: 1px solid ${mainTheme.aiCardBorder || (isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.1)')} !important;
        border-radius: 14px !important;
        padding: 12px 16px !important;
        box-shadow: ${isLight ? '0 4px 14px rgba(15, 23, 42, 0.08)' : '0 4px 14px rgba(0, 0, 0, 0.28)'} !important;
        box-sizing: border-box !important;
        overflow: hidden !important;
      }
      .agy-shell [data-testid="agent-response"] .md-table-bleed,
      .agy-shell [data-testid="agent-response"] .md-table-host {
        width: 100% !important;
        min-width: 0 !important;
        max-width: 100% !important;
        margin-left: 0 !important;
        margin-right: 0 !important;
        margin-inline: 0 !important;
        left: auto !important;
        right: auto !important;
        transform: none !important;
        box-sizing: border-box !important;
      }
      .agy-shell [data-testid="agent-response"] .md-table-scroll,
      .agy-shell [data-testid="agent-response"] :has(> table):not(.md-table-frame) {
        display: block !important;
        width: 100% !important;
        min-width: 0 !important;
        max-width: 100% !important;
        overflow-x: auto !important;
        overflow-y: hidden !important;
        padding-left: 0 !important;
        padding-right: 0 !important;
        padding-bottom: 2px !important;
        box-sizing: border-box !important;
        /* Keep standard scrollbar-width: auto so Chromium does not disable ::-webkit-scrollbar */
        scrollbar-width: auto !important;
        scrollbar-color: auto !important;
      }
      .agy-shell [data-testid="agent-response"] .md-table-frame {
        /* .md-table-frame sits INSIDE .md-table-scroll; forcing width:100% + overflow:hidden hid overflow from .md-table-scroll */
        width: fit-content !important;
        min-width: 100% !important;
        max-width: none !important;
        margin: 0 !important;
        transform: none !important;
        box-sizing: border-box !important;
      }
      .agy-shell [data-testid="agent-response"] .md-table-scroll::-webkit-scrollbar,
      .agy-shell [data-testid="agent-response"] :has(> table):not(.md-table-frame)::-webkit-scrollbar {
        height: 8px !important;
        display: block !important;
      }
      .agy-shell [data-testid="agent-response"] .md-table-scroll::-webkit-scrollbar-track,
      .agy-shell [data-testid="agent-response"] :has(> table):not(.md-table-frame)::-webkit-scrollbar-track {
        background: ${isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(255, 255, 255, 0.06)'} !important;
        border-radius: 9999px !important;
      }
      .agy-shell [data-testid="agent-response"] .md-table-scroll::-webkit-scrollbar-thumb,
      .agy-shell [data-testid="agent-response"] :has(> table):not(.md-table-frame)::-webkit-scrollbar-thumb {
        background: ${isLight ? 'rgba(15, 23, 42, 0.34)' : 'rgba(148, 163, 184, 0.48)'} !important;
        border-radius: 9999px !important;
      }
      .agy-shell [data-testid="agent-response"] .md-table-scroll::-webkit-scrollbar-thumb:hover,
      .agy-shell [data-testid="agent-response"] :has(> table):not(.md-table-frame)::-webkit-scrollbar-thumb:hover {
        background: ${isLight ? 'rgba(15, 23, 42, 0.54)' : 'rgba(148, 163, 184, 0.72)'} !important;
      }
      .agy-shell [data-testid="agent-response"] table {
        width: 100% !important;
        min-width: 100% !important;
        max-width: none !important;
        margin: 0 !important;
        table-layout: auto !important;
        box-sizing: border-box !important;
      }
      .agy-shell [data-testid="agent-response"] :is(th, td) {
        max-width: none !important;
        white-space: normal !important;
        word-break: normal !important;
        overflow-wrap: break-word !important;
        padding: 8px 12px !important;
      }
      .agy-shell [data-testid="agent-response"] :is(td, th) .inline-pill-wrap {
        min-width: 0 !important;
      }
      ${isLight ? `
      .agy-shell [data-main-content-body="true"],
      .agy-shell [data-testid="agent-response"] :is(p, li, span, code, h1, h2, h3, h4, strong, td, th) {
        color: ${uiInk};
      }
      ` : ''}
      .agy-shell [data-main-content-body="true"] h1,
      .agy-shell [data-main-content-body="true"] h2 {
        text-shadow: ${isLight ? 'none' : '0 2px 10px rgba(0, 0, 0, 0.85)'};
      }
    ` : '';

    const effectiveBlur = Number.isFinite(st.glassBlur) ? `${st.glassBlur}px` : (mainTheme.headerBlur || '3px');
    const useUnifiedGlass = Boolean(st.wpEnabled && (wpUrl || isVideoMode) && mainTheme.unifiedGlass);
    if (useUnifiedGlass && typeof syncShellMetrics === 'function') {
      syncShellMetrics();
    }
    if (useUnifiedGlass && wpUrl) {
      syncPrebakedGlass(wpUrl, overlayRgb, overlayAlpha, mainTheme.headerBg || '', effectiveBlur);
    } else if (!useUnifiedGlass) {
      syncPrebakedGlass(null);
    }
    syncVideoAndRevealLayer(st, mainTheme, wpUrl, wpVideoUrl, isVideoMode, overlayRgb, overlayAlpha, bgPosition, effectiveBlur);

    const sidePanelCss = st.wpEnabled ? `
      /* Frosted pre-baked glass + dark/light reading scrim for right-side Artifact / Text / Diff split panels */
      ${useUnifiedGlass ? `
      .agy-shell[data-agy-side-glass="1"]::before {
        clip-path: polygon(
          evenodd,
          0 0,
          100% 0,
          100% var(--agy-hdr-h, 75px),
          var(--agy-sidebar-w, 256px) var(--agy-hdr-h, 75px),
          var(--agy-sidebar-w, 256px) 100%,
          0 100%,
          0 0,
          var(--agy-side-l, 100%) var(--agy-side-t, 75px),
          var(--agy-side-r, 100%) var(--agy-side-t, 75px),
          var(--agy-side-r, 100%) var(--agy-side-b, 100%),
          var(--agy-side-l, 100%) var(--agy-side-b, 100%),
          var(--agy-side-l, 100%) var(--agy-side-t, 75px)
        ) !important;
      }
      ` : ''}
      body:not([data-has-browser-hole="true"]) .agy-shell [data-side-panel-body="true"]:not([data-has-browser-hole="true"]):not(:has([data-browser-hole]:not([data-browser-hole="false"]))) {
        background: ${mainTheme.aiCardBg || `rgba(${overlayRgb}, 0.72)`} !important;
        ${isLight ? `color: ${uiInk} !important;` : ''}
        backdrop-filter: none !important;
        border-left: 1px solid ${mainTheme.aiCardBorder || (isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.14)')} !important;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04) !important;
      }
      body:not([data-has-browser-hole="true"]) .agy-shell [data-side-panel-body="true"]:not([data-has-browser-hole="true"]):not(:has([data-browser-hole]:not([data-browser-hole="false"]))) pre {
        background: ${preCodeBg} !important;
        border: 1px solid ${mainTheme.aiCardBorder || (isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.14)')} !important;
        border-radius: 10px !important;
      }
      .agy-shell [data-side-panel-body="true"] :is(h1, h2, h3, h4) {
        ${isLight ? `color: ${uiInk} !important;` : ''}
        text-shadow: ${isLight ? 'none' : '0 1px 6px rgba(0, 0, 0, 0.85)'};
      }
    ` : '';

    const surfaceCardBg = mainTheme.aiCardBg || (isLight ? 'rgba(255, 255, 255, 0.84)' : `rgba(${overlayRgb}, 0.78)`);
    const surfaceCardHoverBg = isLight ? 'rgba(255, 255, 255, 0.94)' : `rgba(${overlayRgb}, 0.90)`;
    const surfaceCardBorder = mainTheme.aiCardBorder || (isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.16)');
    const surfaceStickyBg = isLight ? 'rgba(248, 250, 252, 0.90)' : `rgba(${overlayRgb}, 0.82)`;
    const surfaceMutedInk = mainTheme.uiMutedColor || (isLight ? '#334155' : 'rgba(226, 232, 240, 0.92)');
    const surfaceLinkInk = isLight ? '#1d4ed8' : '#7dd3fc';
    const pluginPagesCss = st.wpEnabled ? `
      /* Crisp reading cards & text contrast for Plugins, Customizations, Automations (zero live backdrop-filter) */
      .agy-shell [data-main-content-body="true"] .sticky.bg-background {
        background: ${surfaceStickyBg} !important;
        backdrop-filter: none !important;
        border-bottom: 1px solid ${surfaceCardBorder} !important;
      }
      .agy-shell [data-main-content-body="true"] .agy-card,
      .agy-shell [data-testid="sidecars-view"] [data-testid="remote-automation-oauth-consent-callout"],
      .agy-shell [data-testid="sidecars-view"] [data-testid="remote-automation-chat-card"],
      .agy-shell [data-testid="sidecars-view"] [data-testid="sidecar-list-empty"],
      .agy-shell [data-testid="sidecars-view"] .border.rounded-xl,
      .agy-shell [data-testid="sidecars-view"] .border.rounded-lg,
      .agy-shell [data-testid="plugin-detail"] .max-w-4xl > div {
        background: ${surfaceCardBg} !important;
        backdrop-filter: none !important;
        border: 1px solid ${surfaceCardBorder} !important;
        border-radius: 14px !important;
        color: ${uiInk} !important;
        box-shadow: ${isLight ? '0 4px 14px rgba(15, 23, 42, 0.08)' : '0 4px 16px rgba(0, 0, 0, 0.34)'} !important;
      }
      .agy-shell [data-testid="plugin-detail"] .max-w-4xl > div {
        padding: 20px 24px !important;
      }
      .agy-shell [data-testid="plugin-detail"] .agy-card {
        background: ${isLight ? 'rgba(255, 255, 255, 0.68)' : 'rgba(255, 255, 255, 0.04)'} !important;
        box-shadow: none !important;
      }
      .agy-shell [data-testid="sidecars-view"] [data-testid="sidecar-list-empty"] {
        padding: 36px 24px !important;
      }
      .agy-shell [data-main-content-body="true"] [data-testid="customization-card"]:hover {
        background: ${surfaceCardHoverBg} !important;
        border-color: ${mainTheme.borderColor || surfaceCardBorder} !important;
      }
      .agy-shell [data-main-content-body="true"] [data-testid="plugins-tabs"] {
        background: ${pillBg} !important;
        border-color: ${pillBorder} !important;
      }
      .agy-shell [data-main-content-body="true"] [data-testid="plugins-tabs"] .agy-pill:not(.active) {
        background: transparent !important;
        color: ${surfaceMutedInk} !important;
      }
      .agy-shell [data-main-content-body="true"] [data-testid="plugins-tabs"] .agy-pill.active,
      .agy-shell [data-main-content-body="true"] [data-testid="plugins-tabs"] .agy-pill:hover {
        background: ${pillHoverBg} !important;
        color: ${pillText} !important;
      }
      .agy-shell [data-main-content-body="true"] .agy-field {
        background: ${pillBg} !important;
        border-color: ${pillBorder} !important;
        color: ${uiInk} !important;
      }
      .agy-shell [data-main-content-body="true"] .agy-field input,
      .agy-shell [data-main-content-body="true"] .agy-field textarea {
        color: ${uiInk} !important;
      }
      .agy-shell [data-main-content-body="true"] .agy-field input::placeholder,
      .agy-shell [data-main-content-body="true"] .agy-field textarea::placeholder {
        color: ${surfaceMutedInk} !important;
        opacity: 0.78 !important;
      }
      .agy-shell :is([data-testid="sidecars-view"], [data-testid="customizations-marketplace"], [data-testid="plugin-detail"]) .agy-button:not(.bg-primary):not(.agy-button-icon):not(.agy-button-custom),
      .agy-shell [data-main-content-body="true"] [data-testid="plugins-create-with-prompt"] {
        background: ${pillBg} !important;
        color: ${pillText} !important;
        border: 1px solid ${pillBorder} !important;
        box-shadow: ${isLight ? '0 2px 6px rgba(15, 23, 42, 0.08)' : '0 2px 8px rgba(0, 0, 0, 0.28)'} !important;
      }
      .agy-shell :is([data-testid="sidecars-view"], [data-testid="customizations-marketplace"], [data-testid="plugin-detail"]) .agy-button:not(.bg-primary):not(.agy-button-icon):not(.agy-button-custom):hover,
      .agy-shell [data-main-content-body="true"] [data-testid="plugins-create-with-prompt"]:hover {
        background: ${pillHoverBg} !important;
      }
      .agy-shell :is([data-testid="sidecars-view"], [data-testid="customizations-marketplace"], [data-testid="plugin-detail"]) .text-foreground,
      .agy-shell [data-main-content-body="true"] .agy-card :is(.text-foreground, h1, h2, h3, h4, strong, a),
      .agy-shell [data-main-content-body="true"] .sticky.bg-background :is(h1, h2, h3, .text-foreground),
      .agy-shell [data-main-content-body="true"] .sticky.bg-background + .max-w-4xl :is(h1, h2, h3, h4, .text-foreground) {
        color: ${uiInk} !important;
      }
      .agy-shell :is([data-testid="sidecars-view"], [data-testid="customizations-marketplace"], [data-testid="plugin-detail"]) :is(.text-muted-foreground, .text-secondary-foreground),
      .agy-shell [data-main-content-body="true"] .agy-card :is(.text-muted-foreground, .text-secondary-foreground),
      .agy-shell [data-main-content-body="true"] .sticky.bg-background + .max-w-4xl :is(.text-muted-foreground, .text-secondary-foreground),
      .agy-shell [data-main-content-body="true"] [data-testid="third-party-tools-disclaimer"] {
        color: ${surfaceMutedInk} !important;
      }
      .agy-shell :is([data-testid="sidecars-view"], [data-testid="customizations-marketplace"], [data-testid="plugin-detail"]) .text-link,
      .agy-shell [data-main-content-body="true"] .agy-card .text-link {
        color: ${surfaceLinkInk} !important;
      }
      .agy-shell [data-main-content-body="true"] [data-testid="third-party-tools-disclaimer"] {
        background: ${surfaceCardBg} !important;
        border: 1px solid ${surfaceCardBorder} !important;
        border-radius: 12px !important;
        padding: 12px 16px !important;
      }
      .agy-shell [data-testid="plugin-detail"] [data-testid="plugin-detail-added-badge"] {
        background: ${pillBg} !important;
        border: 1px solid ${pillBorder} !important;
        color: ${uiInk} !important;
      }
      .agy-shell [data-testid="plugin-detail"] .bg-amber-500\\/10 {
        background: ${isLight ? 'rgba(245, 158, 11, 0.14)' : 'rgba(120, 53, 15, 0.58)'} !important;
        border-color: rgba(245, 158, 11, 0.45) !important;
        color: ${uiInk} !important;
      }
      .agy-shell [data-testid="sidecars-view"] :is(h1, h2, h3),
      .agy-shell [data-main-content-body="true"] .sticky.bg-background :is(h1, h2, h3),
      .agy-shell [data-main-content-body="true"] .sticky.bg-background + .max-w-4xl :is(h1, h2, h3) {
        color: ${uiInk} !important;
        text-shadow: ${isLight ? 'none' : '0 2px 10px rgba(0, 0, 0, 0.92), 0 0 18px rgba(0, 0, 0, 0.72)'} !important;
      }
      /* Readable agent Working / shimmer / status rows & loose conversation toolbars */
      .agy-shell .animate-shimmer-text,
      .agy-shell .animate-shimmer-text.text-muted-foreground,
      .agy-shell .animate-shimmer-text .shimmer-text-content {
        color: ${uiInk} !important;
        text-shadow: ${isLight ? 'none' : '0 1px 6px rgba(0, 0, 0, 0.88)'} !important;
      }
      .agy-shell .animate-shimmer-text > .shimmer-text-mask {
        mask-image: linear-gradient(90deg, rgba(0, 0, 0, 0.84) 0%, rgba(0, 0, 0, 0.84) 26.25%, rgba(0, 0, 0, 0.94) 32.25%, rgb(0, 0, 0) 37.5%, rgba(0, 0, 0, 0.94) 42.75%, rgba(0, 0, 0, 0.84) 48.75%, rgba(0, 0, 0, 0.84) 100%) !important;
        -webkit-mask-image: linear-gradient(90deg, rgba(0, 0, 0, 0.84) 0%, rgba(0, 0, 0, 0.84) 26.25%, rgba(0, 0, 0, 0.94) 32.25%, rgb(0, 0, 0) 37.5%, rgba(0, 0, 0, 0.94) 42.75%, rgba(0, 0, 0, 0.84) 48.75%, rgba(0, 0, 0, 0.84) 100%) !important;
      }
      .agy-shell [data-testid="agent-loading"],
      .agy-shell [data-testid="idle-status-text"],
      .agy-shell [data-testid="ephemeral-tool-status"],
      .agy-shell [data-testid="live-status-row"] > div {
        background: ${surfaceCardBg} !important;
        border: 1px solid ${surfaceCardBorder} !important;
        border-radius: 12px !important;
        padding: 4px 12px !important;
        width: fit-content !important;
        max-width: 100% !important;
        color: ${uiInk} !important;
        box-shadow: ${isLight ? '0 2px 8px rgba(15, 23, 42, 0.08)' : '0 2px 10px rgba(0, 0, 0, 0.34)'} !important;
        backdrop-filter: none !important;
      }
      .agy-shell [data-testid="agent-response"] [data-testid="ephemeral-tool-status"] {
        background: transparent !important;
        border: none !important;
        border-radius: 8px !important;
        padding: 4px 8px !important;
        width: 100% !important;
        box-shadow: none !important;
      }
      .agy-shell [data-testid="live-status-row"] .animate-pulse {
        background: ${uiInk} !important;
      }
      .agy-shell [data-testid="cascade-system-message-toolbar"],
      .agy-shell [data-testid="cascade-system-message-toolbar"] .text-muted-foreground {
        color: ${uiInk} !important;
        text-shadow: ${isLight ? 'none' : '0 1px 6px rgba(0, 0, 0, 0.92)'} !important;
      }
      .agy-shell [data-testid="agent-response"] :is(.text-muted-foreground, [data-testid="tool-group-elapsed"]) {
        color: ${surfaceMutedInk} !important;
      }
      .agy-shell [data-testid="agent-response"] [data-testid="agent-status-done"] {
        opacity: 0.88 !important;
        color: ${surfaceMutedInk} !important;
      }
    ` : '';

    const headerCss = mainTheme.headerBg ? `
      /* Frosted top titlebar & seamless L-shaped unified glass (zero live backdrop-filter) */
      ${useUnifiedGlass ? `
      .agy-shell {
        position: relative !important;
      }
      .agy-shell > div:first-of-type {
        position: relative !important;
        z-index: 3 !important;
      }
      .agy-shell > div:not(:first-of-type) {
        position: relative !important;
        z-index: 2 !important;
      }
      .agy-shell::before {
        content: "";
        position: absolute;
        inset: 0;
        z-index: 1;
        pointer-events: none;
        ${isVideoMode ? `
        background-color: ${mainTheme.sidebarBg || 'rgba(7, 10, 18, 0.34)'};
        background-image: none;
        ` : `
        background-color: ${mainTheme.headerBg};
        background-image: var(--agy-l-glass-bg, none);
        background-size: cover;
        background-position: ${bgPosition};
        background-repeat: no-repeat;
        `}
        backdrop-filter: none !important;
        transition: opacity 0.28s ease;
        will-change: transform;
        clip-path: polygon(
          0 0,
          100% 0,
          100% var(--agy-hdr-h, 75px),
          var(--agy-sidebar-w, 256px) var(--agy-hdr-h, 75px),
          var(--agy-sidebar-w, 256px) 100%,
          0 100%
        );
      }
      .agy-shell.agy-revealing::before {
        opacity: 0 !important;
      }
      .agy-shell [class*="@container/titlebar"] {
        background: transparent !important;
        backdrop-filter: none !important;
        border-bottom: 1px solid ${mainTheme.headerBorder || 'rgba(56, 189, 248, 0.10)'} !important;
      }
      ` : `
      .agy-shell [class*="@container/titlebar"] {
        background: ${mainTheme.headerBg} !important;
        backdrop-filter: none !important;
        border-bottom: 1px solid ${mainTheme.headerBorder || 'rgba(56, 189, 248, 0.15)'} !important;
      }
      `}
      .agy-shell [class*="@container/titlebar"] [data-testid="breadcrumb-segment"],
      .agy-shell [class*="@container/titlebar"] [data-testid="pane-titlebar-toolbar"] button,
      .agy-shell [class*="@container/titlebar"] [data-testid="pane-titlebar-toolbar"] span {
        color: ${uiInk} !important;
        text-shadow: ${uiShadow};
      }
      .agy-shell [class*="@container/titlebar"] [data-testid="pane-titlebar-toolbar"] button.border {
        background: ${isLight ? 'rgba(255, 255, 255, 0.56)' : 'rgba(6, 11, 24, 0.36)'} !important;
        border-color: ${pillBorder} !important;
      }
    ` : '';

    const sidebarOuterCss = useUnifiedGlass ? `
      .agy-shell aside,
      .agy-shell [data-sidebar="true"],
      .agy-shell .bg-sidebar:not(.surface-opaque):not([data-browser-occluder="true"]) {
        background: transparent !important;
        backdrop-filter: none !important;
      }
    ` : `
      .agy-shell aside,
      .agy-shell [data-sidebar="true"],
      .agy-shell .bg-sidebar:not(.surface-opaque):not([data-browser-occluder="true"]) {
        background: ${sidebarBg} !important;
        backdrop-filter: none !important;
      }
    `;

    styleEl.textContent = `
      ${wpCss}

      /* Translucent themed sidebar (unified via ::before when unifiedGlass is active) */
      ${sidebarOuterCss}
      .agy-shell .bg-sidebar .bg-sidebar:not(.surface-opaque):not([data-browser-occluder="true"]),
      .agy-shell [data-sidebar="true"] .bg-sidebar:not(.surface-opaque):not([data-browser-occluder="true"]),
      .agy-shell .bg-sidebar [class*="group/headerbtn"],
      .agy-shell .bg-sidebar [class*="group/section-header"] {
        background: transparent !important;
        backdrop-filter: none !important;
      }
      /* Top menu bar dropdowns & in-shell opaque popups */
      .agy-shell .surface-opaque,
      .agy-shell [data-testid="title-menu-bar"] [data-browser-occluder="true"] {
        background: ${isLight ? 'rgba(255, 255, 255, 0.96)' : (mainTheme.modalBg || 'rgba(18, 20, 28, 0.96)')} !important;
        color: ${uiInk} !important;
        border: 1px solid ${surfaceCardBorder} !important;
        border-radius: 10px !important;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.48) !important;
        backdrop-filter: none !important;
      }
      .agy-shell [data-testid="title-menu-bar-option"] {
        color: ${uiInk} !important;
      }
      .agy-shell [data-testid="title-menu-bar-option"]:hover {
        background: ${pillHoverBg} !important;
      }
      .agy-shell [data-testid="title-menu-bar-item"] {
        color: ${uiInk} !important;
        text-shadow: ${uiShadow};
      }
      /* Preserve virtual list positioning; hide sticky headers only while scrolled */
      .agy-shell .bg-sidebar .agy-scrolled > .w-full.relative > .bg-sidebar[style*="position: sticky"] {
        opacity: 0 !important;
        pointer-events: none !important;
        transition: opacity 0.14s ease !important;
      }
      .agy-shell .bg-sidebar [class*="group/headerbtn"]:hover,
      .agy-shell .bg-sidebar a:hover {
        background: ${sidebarHoverBg} !important;
      }
      ${sidebarEnhanceCss}
      ${aiCardCss}
      ${sidePanelCss}
      ${pluginPagesCss}
      ${avatarCss}
      ${headerCss}

      /* "+ New Conversation" button glow */
      .agy-button-custom.border.border-border {
        background: ${btnBg} !important;
        border-color: ${mainTheme.borderColor} !important;
        box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3) !important;
      }

      /* User Chat Bubble Double-Border Frame & Ornament */
      .agy-user-bubble-frame {
        background: ${bubbleTheme.frameBg} !important;
        border-radius: ${bubbleTheme.isScroll ? '6px' : '14px'} !important;
        box-shadow: 0 4px 18px rgba(0, 0, 0, 0.45), 0 0 12px ${bubbleTheme.glow} !important;
        position: relative !important;
        overflow: visible !important;
        padding: 1.2px !important;
      }

      .agy-user-bubble-frame::after {
        content: "";
        position: absolute;
        top: 3px;
        left: 3px;
        width: ${bubbleTheme.isOrnament ? '16px' : '14px'};
        height: ${bubbleTheme.isOrnament ? '16px' : '14px'};
        background-image: url("${cornerFiligreeUrl}");
        background-size: contain;
        background-repeat: no-repeat;
        pointer-events: none;
        opacity: ${bubbleTheme.isOrnament ? '0.85' : '0.65'};
      }

      .agy-user-bubble {
        background: ${bubbleTheme.bg} !important;
        border-radius: ${bubbleTheme.isScroll ? '5px' : '13px'} !important;
        padding: 8px 16px !important;
        color: ${bubbleTheme.textColor} !important;
        border: ${innerBubbleBorder} !important;
        position: relative !important;
        overflow: visible !important;
        font-weight: 450 !important;
      }

      .agy-user-bubble * {
        color: ${bubbleTheme.textColor} !important;
      }

      /* Double-Border Input Composer */
      .surface-composer {
        background: ${inputOuterBorder} !important;
        border-radius: 16px !important;
        padding: 1.5px !important;
        box-shadow: 0 6px 24px rgba(0, 0, 0, 0.5), 0 0 14px ${bubbleTheme.glow} !important;
        position: relative !important;
      }

      .surface-composer-card {
        background: ${inputCardBg} !important;
        backdrop-filter: none !important;
        border-radius: 14.5px !important;
        position: relative !important;
        border: ${bubbleTheme.innerBorder || '1px solid rgba(255, 255, 255, 0.07)'} !important;
      }

      /* High-contrast pill badges for top composer bar (adaptive light/dark theme) */
      .surface-composer [data-testid="project-selector-trigger"],
      .surface-composer [data-testid="branch-pill-trigger"],
      .surface-composer [aria-label="Select Environment"],
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] button,
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] [role="button"] {
        background: ${pillBg} !important;
        color: ${pillText} !important;
        border: 1px solid ${pillBorder} !important;
        border-radius: 9999px !important;
        font-weight: 500 !important;
        box-shadow: 0 1px 6px rgba(0, 0, 0, 0.25) !important;
        margin: 1px 2px !important;
        transition: background-color 0.15s ease, border-color 0.15s ease !important;
      }
      .surface-composer [data-testid="branch-pill-trigger"],
      .surface-composer [aria-label="Select Environment"],
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] button:not([data-testid="project-selector-trigger"]),
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] [role="button"]:not([data-testid="project-selector-trigger"]) {
        padding-left: 8px !important;
        padding-right: 7px !important;
        gap: 4px !important;
      }
      .surface-composer [data-testid="project-selector-trigger"]:hover,
      .surface-composer [data-testid="branch-pill-trigger"]:hover,
      .surface-composer [aria-label="Select Environment"]:hover,
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] button:hover,
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] [role="button"]:hover {
        background: ${pillHoverBg} !important;
        border-color: ${mainTheme.borderColor} !important;
        color: ${pillText} !important;
      }
      .surface-composer [data-testid="project-selector-trigger"] *,
      .surface-composer [data-testid="branch-pill-trigger"] *,
      .surface-composer [aria-label="Select Environment"] *,
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] button *,
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] [role="button"] * {
        color: ${pillText} !important;
      }
      .surface-composer > :not(.surface-composer-card) [data-testid="input-box-bottom-toolbar"] .ml-auto > * {
        background: ${pillBg} !important;
        color: ${pillText} !important;
        border-radius: 9999px !important;
        padding: 2px 8px !important;
      }

      /* Always-visible high-contrast pills for message timestamps & action icons (Copy / Undo / Feedback) */
      [data-testid="user-message-actions"] {
        opacity: 1 !important;
        pointer-events: auto !important;
        width: fit-content !important;
        background: ${pillBg} !important;
        border: 1px solid ${pillBorder} !important;
        border-radius: 9999px !important;
        padding: 2px 8px !important;
        margin-top: 2px !important;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.42) !important;
      }
      [data-testid="user-message-actions"],
      [data-testid="user-message-actions"] span,
      [data-testid="user-message-actions"] button,
      [data-testid="user-message-actions"] svg {
        color: ${pillText} !important;
        opacity: 1 !important;
      }
      [data-testid="user-message-actions"] button {
        border-radius: 9999px !important;
        padding: 3px !important;
        transition: background-color 0.15s ease, color 0.15s ease !important;
      }
      [data-testid="user-message-actions"] button:hover {
        background: ${pillHoverBg} !important;
        color: ${mainTheme.primary} !important;
      }
      [data-testid="user-message-actions"] button:hover svg {
        color: ${mainTheme.primary} !important;
      }

      [data-testid="cascade-system-message-toolbar"] > div {
        display: inline-flex !important;
        width: fit-content !important;
        background: ${pillBg} !important;
        border: 1px solid ${pillBorder} !important;
        border-radius: 9999px !important;
        padding: 2px 10px !important;
        margin-top: 6px !important;
        margin-left: 0 !important;
        margin-right: 0 !important;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.42) !important;
      }
      [data-testid="cascade-system-message-toolbar"] span,
      [data-testid="cascade-system-message-toolbar"] button,
      [data-testid="cascade-system-message-toolbar"] svg {
        color: ${pillText} !important;
      }
      [data-testid="cascade-system-message-toolbar"] button:hover {
        background: ${pillHoverBg} !important;
        color: ${mainTheme.primary} !important;
      }
      [data-testid="cascade-system-message-toolbar"] button:hover svg {
        color: ${mainTheme.primary} !important;
      }

      /* Silent hide for View Usage menus & Settings modal while syncing quota */
      body.agy-quota-silent-sync .settings-modal-container,
      body.agy-quota-silent-sync [data-base-ui-portal],
      body.agy-quota-silent-sync [data-floating-ui-portal],
      body.agy-quota-silent-sync [role="menu"] {
        opacity: 0 !important;
        pointer-events: none !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        box-shadow: none !important;
        animation: none !important;
        transition: none !important;
      }

      /* Floating Right-of-Chat Quota Widget */
      @keyframes agyQuotaSpin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
      #agy-quota-sidebar-widget {
        position: fixed !important;
        z-index: 40 !important;
        margin: 0 !important;
        padding: 10px 12px;
        border-radius: 12px;
        background: ${isLight ? 'rgba(255, 255, 255, 0.84)' : 'rgba(11, 15, 26, 0.84)'};
        border: 1px solid ${isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.14)'};
        box-shadow: 0 8px 24px rgba(0, 0, 0, ${isLight ? '0.10' : '0.42'});
        backdrop-filter: none !important;
        color: ${uiInk};
        font-size: 12px;
        line-height: 1.35;
        user-select: none;
        box-sizing: border-box;
        transition: opacity 0.18s ease;
      }
      #agy-quota-sidebar-widget.agy-q-hidden {
        display: none !important;
      }
      #agy-quota-sidebar-widget .agy-q-hdr {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }
      #agy-quota-sidebar-widget .agy-q-title {
        display: flex;
        align-items: center;
        gap: 7px;
        font-size: 13px;
        font-weight: 650;
        color: ${uiInk};
        min-width: 0;
      }
      #agy-quota-sidebar-widget .agy-q-tier {
        font-size: 10.5px;
        font-weight: 600;
        padding: 2px 9px;
        border-radius: 9999px;
        color: #60a5fa;
        background: rgba(37, 99, 235, 0.22);
        border: 1px solid rgba(96, 165, 250, 0.45);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        max-width: 116px;
      }
      #agy-quota-sidebar-widget .agy-q-actions {
        display: flex;
        align-items: center;
        gap: 2px;
        flex-shrink: 0;
      }
      #agy-quota-sidebar-widget .agy-q-icon-btn {
        width: 22px;
        height: 22px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 6px;
        border: none;
        background: transparent;
        color: ${uiMutedInk};
        cursor: pointer;
        padding: 0;
        transition: background-color 0.15s ease, color 0.15s ease;
      }
      #agy-quota-sidebar-widget .agy-q-icon-btn:hover {
        background: ${sidebarHoverBg};
        color: ${mainTheme.primary};
      }
      #agy-quota-sidebar-widget .agy-q-refresh-btn {
        position: relative;
        width: 24px;
        height: 24px;
        border-radius: 9999px;
        overflow: hidden;
        isolation: isolate;
        color: ${isLight ? '#0284c7' : '#38bdf8'};
      }
      #agy-quota-sidebar-widget .agy-q-refresh-btn:hover {
        color: ${isLight ? '#7c3aed' : '#f472b6'};
      }
      #agy-quota-sidebar-widget .agy-q-refresh-btn::before {
        content: "";
        position: absolute;
        inset: -6px;
        background: conic-gradient(#ff3b8d, #fbbf24, #34d399, #38bdf8, #a855f7, #ff3b8d);
        z-index: 0;
        pointer-events: none;
      }
      #agy-quota-sidebar-widget .agy-q-refresh-btn:hover::before {
        animation: agyQuotaSpin 2.2s linear infinite;
      }
      #agy-quota-sidebar-widget .agy-q-refresh-btn::after {
        content: "";
        position: absolute;
        inset: 1.5px;
        border-radius: 9999px;
        background: ${isLight ? 'rgba(248, 250, 252, 0.94)' : 'rgba(11, 15, 26, 0.94)'};
        z-index: 0;
        pointer-events: none;
        transition: background-color 0.15s ease;
      }
      #agy-quota-sidebar-widget .agy-q-refresh-btn:hover::after {
        background: ${isLight ? 'rgba(226, 232, 240, 0.96)' : 'rgba(22, 30, 48, 0.96)'};
      }
      #agy-quota-sidebar-widget .agy-q-refresh-btn svg {
        position: relative;
        z-index: 1;
      }
      #agy-quota-sidebar-widget .agy-q-refresh-btn.syncing::before {
        animation: agyQuotaSpin 0.9s linear infinite;
      }
      #agy-quota-sidebar-widget .agy-q-refresh-btn.syncing svg {
        animation: agyQuotaSpin 0.8s linear infinite;
      }
      #agy-quota-sidebar-widget .agy-q-body {
        margin-top: 10px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      #agy-quota-sidebar-widget.agy-q-collapsed .agy-q-body {
        display: none;
      }
      #agy-quota-sidebar-widget .agy-quota-group {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      #agy-quota-sidebar-widget .agy-qg-name {
        font-size: 12px;
        font-weight: 650;
        color: ${uiInk};
        letter-spacing: -0.01em;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      #agy-quota-sidebar-widget .agy-quota-row {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      #agy-quota-sidebar-widget .agy-qr-meta {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        font-size: 11px;
        color: ${isLight ? '#475569' : '#94a3b8'};
      }
      #agy-quota-sidebar-widget .agy-qr-left {
        display: flex;
        align-items: center;
        gap: 4px;
        min-width: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      #agy-quota-sidebar-widget .agy-qr-pct {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 11.5px;
        font-weight: 650;
        font-variant-numeric: tabular-nums;
        color: ${uiInk};
        white-space: nowrap;
      }
      #agy-quota-sidebar-widget .agy-q-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        flex-shrink: 0;
      }
      #agy-quota-sidebar-widget .agy-q-track {
        width: 100%;
        height: 4px;
        border-radius: 9999px;
        background: ${isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.10)'};
        overflow: hidden;
      }
      #agy-quota-sidebar-widget .agy-q-fill {
        height: 100%;
        border-radius: 9999px;
        transition: width 0.25s ease;
      }

      ${bubbleStickerCss}
      ${inputStickerCss}

      @media (max-width: 640px) {
        .agy-user-bubble-frame::before,
        .surface-composer::before {
          transform: scale(0.78);
          transform-origin: bottom right;
        }
      }

      .settings-modal-container {
        background: ${modalBg} !important;
        border: 1px solid ${mainTheme.borderColor} !important;
        box-shadow: 0 12px 48px rgba(0, 0, 0, 0.75), 0 0 24px ${mainTheme.glow} !important;
        backdrop-filter: none !important;
      }

      #agy-custom-theme-modal-dialog {
        background: ${modalBg} !important;
        border-color: ${mainTheme.borderColor} !important;
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.9), 0 0 32px ${mainTheme.glow} !important;
      }
      #agy-custom-theme-modal-header {
        background: ${mainTheme.modalHeaderBg || 'rgba(22, 16, 14, 0.85)'} !important;
      }
      #agy-custom-theme-badge {
        color: ${mainTheme.primary} !important;
        border-color: ${mainTheme.borderColor} !important;
        background: ${mainTheme.glow} !important;
      }
      #agy-custom-theme-sidebar-btn svg {
        color: ${mainTheme.primary} !important;
      }
      .agy-shell > #agy-live-bg-layer,
      #agy-live-bg-layer {
        display: block !important;
        position: absolute !important;
        inset: 0 !important;
        width: 100% !important;
        height: 100% !important;
        z-index: 0 !important;
        pointer-events: none !important;
        overflow: hidden !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      #agy-live-bg-layer.agy-bg-hidden {
        display: none !important;
      }
      body[data-has-browser-hole="true"] .agy-shell[data-agy-hole-active="1"] > #agy-live-bg-layer {
        clip-path: var(--agy-hole-clip, none) !important;
      }
      .agy-shell [data-agy-greeting] {
        font-size: 0 !important;
        line-height: 0 !important;
        color: transparent !important;
        text-shadow: none !important;
      }
      .agy-shell [data-agy-greeting]::after {
        content: attr(data-agy-greeting);
        font-family: 'AgyTawaMali', 'Mali', 'Segoe Print', 'Comic Sans MS', cursive !important;
        font-size: clamp(22px, 2.15vw, 29px) !important;
        line-height: 1.44 !important;
        font-weight: 500 !important;
        color: ${isLight ? '#0f172a' : '#f8fafc'} !important;
        text-shadow: ${isLight ? '0 1px 2px rgba(255, 255, 255, 0.55)' : '0 2px 15px rgba(0, 0, 0, 0.85), 0 1px 4px rgba(0, 0, 0, 0.65)'} !important;
        display: block !important;
        text-align: center !important;
        letter-spacing: 0.01em !important;
        max-width: 820px;
        margin: 0 auto;
        white-space: normal !important;
      }
    `;

    if (!st.quotaWidget) {
      const qw = document.getElementById('agy-quota-sidebar-widget');
      if (qw) qw.remove();
    } else if (typeof injectSidebarQuotaWidget === 'function') {
      injectSidebarQuotaWidget();
      if (typeof renderQuotaWidget === 'function') renderQuotaWidget();
    }
    syncTitleBarOverlay(st);
    scheduleTitleBarSync(st);
    syncEmptyGreeting(st);
  }

  function syncTitleBarOverlay(stOverride) {
    const st = stOverride || getState();
    const activeTh = THEMES[st.themeName] || THEMES[DEFAULT_THEME_KEY] || {};
    if (window.electronNative && typeof window.electronNative.setTitleBarOverlay === 'function') {
      try {
        window.electronNative.setTitleBarOverlay({
          color: st.wpEnabled ? '#00000000' : '#111114',
          symbolColor: (st.wpEnabled && activeTh.isLight) ? '#0f172a' : '#f8fafc'
        });
      } catch (e) {}
    }
  }

  function clearTitleBarTimers() {
    if (Array.isArray(window.__AGY_TBO_TIMERS__)) {
      window.__AGY_TBO_TIMERS__.forEach(id => clearTimeout(id));
    }
    window.__AGY_TBO_TIMERS__ = [];
  }

  function scheduleTitleBarSync(stOverride) {
    clearTitleBarTimers();
    const st = stOverride || getState();
    syncTitleBarOverlay(st);
    [300, 900, 2000, 4000, 7000].forEach(ms => {
      window.__AGY_TBO_TIMERS__.push(setTimeout(() => syncTitleBarOverlay(), ms));
    });
  }

  function removeCustomTheme() {
    clearTitleBarTimers();
    clearRevealRaf();
    stopVideoWatchdog();
    teardownBootOverlay();
    if (window.__AGY_MODAL_OBSERVER__) {
      try { window.__AGY_MODAL_OBSERVER__.disconnect(); } catch (e) {}
      window.__AGY_MODAL_OBSERVER__ = null;
    }
    if (window.__AGY_TICK_RAF__) {
      cancelAnimationFrame(window.__AGY_TICK_RAF__);
      window.__AGY_TICK_RAF__ = 0;
    }
    if (window.__AGY_SHELL_RO__) {
      try { window.__AGY_SHELL_RO__.disconnect(); } catch (e) {}
      window.__AGY_SHELL_RO__ = null;
    }
    if (window.__AGY_SCROLL_AC__) {
      try { window.__AGY_SCROLL_AC__.abort(); } catch (e) {}
    }
    const liveBgLayer = document.getElementById('agy-live-bg-layer');
    if (liveBgLayer) liveBgLayer.remove();
    if (window.__AGY_QUOTA_TIMER__) {
      clearInterval(window.__AGY_QUOTA_TIMER__);
      window.__AGY_QUOTA_TIMER__ = 0;
    }
    const quotaWidgetEl = document.getElementById('agy-quota-sidebar-widget');
    if (quotaWidgetEl) quotaWidgetEl.remove();
    document.body && document.body.classList.remove('agy-quota-silent-sync');
    const styleEl = document.getElementById('antigravity-custom-theme-active');
    if (styleEl) styleEl.remove();
    const fontStyleEl = document.getElementById('agy-greeting-font-style');
    if (fontStyleEl) fontStyleEl.remove();
    const navBtn = document.getElementById('agy-custom-theme-sidebar-btn');
    if (navBtn) navBtn.remove();
    const settingsBtn = document.getElementById('agy-custom-theme-settings-btn');
    if (settingsBtn) settingsBtn.remove();
    const modal = document.getElementById('agy-custom-theme-modal-backdrop');
    if (modal) modal.remove();
    document.querySelectorAll('[data-agy-greeting]').forEach((el) => {
      el.removeAttribute('data-agy-greeting');
      delete el.dataset.agyGreetingOrig;
    });
    const shell = findActiveShell();
    if (shell) {
      shell.classList.remove('agy-revealing');
      delete shell.dataset.agyHoleActive;
      shell.style.removeProperty('--agy-hole-clip');
      shell.style.removeProperty('--agy-l-glass-bg');
    }
    if (window.electronNative && typeof window.electronNative.setTitleBarOverlay === 'function') {
      try {
        window.electronNative.setTitleBarOverlay({ color: '#111114', symbolColor: '#f8fafc' });
      } catch (e) {}
    }
  }

  window.__ANTIGRAVITY_APPLY_CUSTOM_THEME__ = applyTheme;
  window.__ANTIGRAVITY_REMOVE_CUSTOM_THEME__ = removeCustomTheme;
  window.__ANTIGRAVITY_OPEN_THEME_MODAL__ = openCustomThemeModal;

  // Mount boot screen immediately on documentElement so it covers Antigravity's native splash icon on launch
  if (document.documentElement) {
    mountBootSequence(false);
  }
  function bootstrapEngineDom() {
    mountBootSequence(false);
    // If boot overlay is active, let the GPU compositor start the animation cleanly before heavy theme/video hydration
    const bootOv = document.getElementById('agy-boot-overlay');
    if (bootOv && !bootOv.classList.contains('done')) {
      setTimeout(() => applyTheme(), 120);
    } else {
      applyTheme();
    }
  }
  if (document.body && document.head) {
    bootstrapEngineDom();
  } else {
    document.addEventListener('DOMContentLoaded', bootstrapEngineDom, { once: true });
  }

  function openCustomThemeModal() {
    let backdrop = document.getElementById('agy-custom-theme-modal-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'agy-custom-theme-modal-backdrop';
      backdrop.style.cssText = `
        position: fixed;
        inset: 0;
        z-index: 99999;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 32px;
        background: rgba(0, 0, 0, 0.65);
        backdrop-filter: blur(10px);
      `;

      backdrop.innerHTML = `
        <div id="agy-custom-theme-modal-dialog" style="background: rgba(16, 12, 11, 0.97); border: 1.2px solid rgba(212, 148, 106, 0.35); border-radius: 18px; width: 100%; max-width: 900px; height: 86vh; max-height: 860px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 24px 64px rgba(0, 0, 0, 0.9), 0 0 32px rgba(224, 142, 85, 0.25); font-family: system-ui, -apple-system, sans-serif;">
          <div id="agy-custom-theme-modal-header" style="display: flex; justify-content: space-between; align-items: center; padding: 18px 26px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); background: rgba(22, 16, 14, 0.85);">
            <div style="display: flex; align-items: center; gap: 10px;">
              <span style="font-size: 17px; font-weight: 600; color: #f4f4f5; letter-spacing: -0.2px;">Trình Tùy Biến Giao Diện</span>
              <span id="agy-custom-theme-badge" style="font-size: 11.5px; padding: 2.5px 9px; border-radius: 9999px; background: rgba(224, 142, 85, 0.2); color: #e08e55; font-weight: 500; border: 1px solid rgba(224, 142, 85, 0.3);">${THEME_KEYS.length} Mẫu</span>
            </div>
            <button id="agy-theme-modal-close-btn" type="button" style="background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.1); color: #d4d4d8; cursor: pointer; width: 30px; height: 30px; border-radius: 8px; font-size: 15px; display: flex; align-items: center; justify-content: center; transition: all 0.15s ease;">✕</button>
          </div>
          <div id="agy-theme-modal-body" style="flex: 1; overflow-y: auto; height: 100%;"></div>
        </div>
      `;

      document.body.appendChild(backdrop);

      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.style.display = 'none';
      });
      backdrop.querySelector('#agy-theme-modal-close-btn').addEventListener('click', () => {
        backdrop.style.display = 'none';
      });
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && backdrop.style.display !== 'none') {
          backdrop.style.display = 'none';
        }
      });
    }

    backdrop.style.display = 'flex';
    const body = backdrop.querySelector('#agy-theme-modal-body');
    renderThemePanels(body);
  }

  function renderThemePanels(container) {
    const st = getState();
    const mainTheme = THEMES[st.themeName] || THEMES[DEFAULT_THEME_KEY];
    const effUserAv = st.userAvatar === 'none' ? '' : (st.userAvatar || mainTheme.userAvatar || '');
    const effAgentAv = st.agentAvatar === 'none' ? '' : (st.agentAvatar || mainTheme.agentAvatar || '');

    container.innerHTML = `
      <div id="agy-theme-scroll-container" style="padding: 24px 32px 48px 32px; max-width: 860px; margin: 0 auto; overflow-y: auto; height: 100%; color: #f4f4f5;">
        <div style="border: 1px solid ${mainTheme.borderColor}; background: ${mainTheme.cardBg || 'rgba(22, 16, 14, 0.72)'}; border-radius: 12px; padding: 16px 20px; margin-bottom: 14px; display: flex; flex-direction: column; gap: 12px;">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
            <div>
              <div style="font-size: 14.5px; font-weight: 600; color: #f4f4f5; margin-bottom: 2px;">Hình nền, Kính mờ &amp; Cấu hình</div>
              <div style="font-size: 12.5px; color: #a1a1aa;">Cân chỉnh độ sáng nền, độ mờ kính dựng sẵn mượt 120fps hoặc chia sẻ cấu hình JSON.</div>
            </div>
            <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
              <label style="display: flex; align-items: center; gap: 6px; font-size: 12.5px; color: #d4d4d8; cursor: pointer;">
                <input id="agy-wp-toggle" type="checkbox" ${st.wpEnabled ? 'checked' : ''} style="accent-color: ${mainTheme.primary}; cursor: pointer;" />
                Hiển thị nền
              </label>
              <label style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: #a1a1aa;">
                Làm tối
                <input id="agy-dim-slider" type="range" min="0" max="92" value="${st.dimming}" style="width: 96px; cursor: pointer; accent-color: #ffffff; height: 5px;" />
                <span id="agy-dim-val" style="min-width: 32px; text-align: right;">${st.dimming}%</span>
              </label>
              <label style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: #a1a1aa;">
                Độ mờ
                <input id="agy-blur-slider" type="range" min="0" max="16" value="${st.glassBlur}" style="width: 78px; cursor: pointer; accent-color: ${mainTheme.primary}; height: 5px;" />
                <span id="agy-blur-val" style="min-width: 30px; text-align: right;">${st.glassBlur}px</span>
              </label>
              <div style="display: inline-flex; border-radius: 8px; overflow: hidden; border: 1px solid ${mainTheme.borderColor}; background: rgba(0,0,0,0.28);">
                <button id="agy-mode-image" type="button" style="padding: 4px 10px; font-size: 11.5px; cursor: pointer; border: none; background: ${st.wpMode === 'image' ? 'rgba(255,255,255,0.18)' : 'transparent'}; color: ${st.wpMode === 'image' ? '#ffffff' : '#a1a1aa'}; font-weight: ${st.wpMode === 'image' ? '600' : '400'};">Ảnh tĩnh</button>
                <button id="agy-mode-video" type="button" style="padding: 4px 10px; font-size: 11.5px; cursor: pointer; border: none; border-left: 1px solid ${mainTheme.borderColor}; background: ${st.wpMode === 'video' ? 'rgba(255,255,255,0.18)' : 'transparent'}; color: ${st.wpMode === 'video' ? '#ffffff' : '#a1a1aa'}; font-weight: ${st.wpMode === 'video' ? '600' : '400'};">Video động</button>
              </div>
              <label style="padding: 5px 10px; border-radius: 8px; background: rgba(255, 255, 255, 0.08); border: 1px solid ${mainTheme.borderColor}; color: #f4f4f5; font-size: 12px; cursor: pointer; white-space: nowrap;">
                Chọn Ảnh / Video
                <input id="agy-wp-upload" type="file" accept="image/*,video/mp4,video/webm,video/quicktime,video/*" style="display: none;" />
              </label>
              <button id="agy-export-btn" type="button" style="padding: 5px 10px; border-radius: 8px; background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.16); color: #f4f4f5; font-size: 12px; cursor: pointer; white-space: nowrap;">
                Xuất JSON
              </button>
              <button id="agy-import-toggle" type="button" style="padding: 5px 10px; border-radius: 8px; background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.16); color: #f4f4f5; font-size: 12px; cursor: pointer; white-space: nowrap;">
                Nhập JSON
              </button>
              <button id="agy-reset-btn" type="button" style="padding: 5px 10px; border-radius: 8px; background: rgba(239, 68, 68, 0.14); border: 1px solid rgba(239, 68, 68, 0.35); color: #fca5a5; font-size: 12px; cursor: pointer; white-space: nowrap;">
                Đặt lại
              </button>
            </div>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; padding-top: 8px; border-top: 1px solid rgba(255,255,255,0.07);">
            <div style="display: flex; align-items: center; gap: 14px; flex-wrap: wrap;">
              <label style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: #d4d4d8; cursor: pointer;">
                <input id="agy-boot-toggle" type="checkbox" ${st.bootIntro ? 'checked' : ''} style="accent-color: ${mainTheme.primary}; cursor: pointer;" />
                Màn hình khởi động
              </label>
              <div style="display: inline-flex; border-radius: 7px; overflow: hidden; border: 1px solid ${mainTheme.borderColor}; background: rgba(0,0,0,0.28);">
                <button id="agy-boot-style-line" type="button" style="padding: 3px 9px; font-size: 11px; cursor: pointer; border: none; background: ${st.bootStyle === 'line' ? 'rgba(255,255,255,0.18)' : 'transparent'}; color: ${st.bootStyle === 'line' ? '#ffffff' : '#a1a1aa'}; font-weight: ${st.bootStyle === 'line' ? '600' : '400'};">Thanh ngang 0–100%</button>
                <button id="agy-boot-style-hud" type="button" style="padding: 3px 9px; font-size: 11px; cursor: pointer; border: none; border-left: 1px solid ${mainTheme.borderColor}; background: ${st.bootStyle === 'hud' ? 'rgba(255,255,255,0.18)' : 'transparent'}; color: ${st.bootStyle === 'hud' ? '#ffffff' : '#a1a1aa'}; font-weight: ${st.bootStyle === 'hud' ? '600' : '400'};">Starfield HUD</button>
              </div>
              <label style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: #d4d4d8; cursor: pointer;">
                <input id="agy-sketch-toggle" type="checkbox" ${st.sketchReveal ? 'checked' : ''} style="accent-color: ${mainTheme.primary}; cursor: pointer;" />
                Vẽ nét → Loang màu
              </label>
              <label style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: #d4d4d8; cursor: pointer;">
                <input id="agy-greeting-toggle" type="checkbox" ${st.tawaGreeting ? 'checked' : ''} style="accent-color: ${mainTheme.primary}; cursor: pointer;" />
                Câu chào tùy chỉnh
              </label>
              <label style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: #d4d4d8; cursor: pointer;">
                <input id="agy-quota-widget-toggle" type="checkbox" ${st.quotaWidget ? 'checked' : ''} style="accent-color: ${mainTheme.primary}; cursor: pointer;" />
                Bảng Quota
              </label>
              <span id="agy-upload-status" style="font-size: 11.5px; color: #93c5fd;"></span>
            </div>
            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
              <button id="agy-custom-vg-toggle" type="button" style="padding: 4px 10px; border-radius: 7px; background: rgba(255,255,255,0.08); border: 1px solid ${mainTheme.borderColor}; color: #e4e4e7; font-size: 11.5px; cursor: pointer;">
                Tùy chỉnh Câu chào ▾
              </button>
              <button id="agy-replay-boot-btn" type="button" style="padding: 4px 10px; border-radius: 7px; background: rgba(255,255,255,0.08); border: 1px solid ${mainTheme.borderColor}; color: #e4e4e7; font-size: 11.5px; cursor: pointer;">
                Phát lại khởi động
              </button>
              <button id="agy-replay-reveal-btn" type="button" style="padding: 4px 10px; border-radius: 7px; background: rgba(255,255,255,0.08); border: 1px solid ${mainTheme.borderColor}; color: #e4e4e7; font-size: 11.5px; cursor: pointer;">
                Phát lại vẽ nền
              </button>
            </div>
          </div>
          <div id="agy-custom-vg-box" style="display: none; grid-template-columns: 1fr; gap: 14px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.08);">
            <div style="display: flex; flex-direction: column; gap: 8px; background: rgba(0,0,0,0.25); border: 1px solid rgba(255,255,255,0.08); border-radius: 10px; padding: 12px;">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
                <span style="font-size: 12.5px; font-weight: 600; color: #f4f4f5;">Câu chào tùy chỉnh (mỗi dòng 1 câu)</span>
                <span id="agy-greeting-msg" style="font-size: 11px; color: #93c5fd;"></span>
              </div>
              <textarea id="agy-greeting-lines" rows="4" placeholder="Nhập câu chào riêng của bạn (mỗi dòng 1 câu)..." style="width: 100%; box-sizing: border-box; background: rgba(0,0,0,0.38); color: #f4f4f5; border: 1px solid ${mainTheme.borderColor}; border-radius: 7px; padding: 7px 9px; font-size: 12px; resize: vertical; line-height: 1.45;">${escapeHtml((st.customGreetings || []).join('\n'))}</textarea>
              <div style="display: flex; justify-content: flex-end; gap: 8px;">
                <button id="agy-greeting-reset" type="button" style="padding: 4px 10px; border-radius: 7px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.14); color: #d4d4d8; font-size: 11.5px; cursor: pointer;">Xóa hết</button>
                <button id="agy-greeting-save" type="button" style="padding: 4px 12px; border-radius: 7px; background: ${mainTheme.primary}; color: #090d16; font-weight: 600; font-size: 11.5px; border: none; cursor: pointer;">Lưu câu chào</button>
              </div>
            </div>
          </div>
          <div id="agy-import-box" style="display: none; flex-direction: column; gap: 8px; padding-top: 8px; border-top: 1px solid rgba(255,255,255,0.08);">
            <textarea id="agy-import-text" rows="3" placeholder='Dán cấu hình JSON đã xuất vào đây (ví dụ: {"themeName":"WLOP Cosmic","dimming":45,...})' style="width: 100%; box-sizing: border-box; background: rgba(0,0,0,0.35); color: #f4f4f5; border: 1px solid ${mainTheme.borderColor}; border-radius: 8px; padding: 8px 10px; font-family: monospace; font-size: 12px; resize: vertical;"></textarea>
            <div style="display: flex; justify-content: flex-end; align-items: center; gap: 8px;">
              <span id="agy-import-msg" style="font-size: 12px; color: #fca5a5;"></span>
              <button id="agy-import-apply" type="button" style="padding: 5px 12px; border-radius: 7px; background: ${mainTheme.primary}; color: #090d16; font-weight: 600; font-size: 12px; border: none; cursor: pointer;">Áp dụng JSON</button>
            </div>
          </div>
        </div>

        <div style="border: 1px solid ${mainTheme.borderColor}; background: ${mainTheme.cardBg || 'rgba(22, 16, 14, 0.72)'}; border-radius: 12px; padding: 14px 20px; margin-bottom: 24px; display: flex; flex-direction: column; gap: 10px;">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
            <div>
              <div style="font-size: 14px; font-weight: 600; color: #f4f4f5; margin-bottom: 2px;">Ảnh đại diện trò chuyện (Bạn &amp; Trợ lý AI)</div>
              <div style="font-size: 12px; color: #a1a1aa;">Ảnh đại diện hiển thị cạnh tin nhắn (tự động nén sang WebP).</div>
            </div>
            <div style="display: flex; align-items: center; gap: 16px; flex-wrap: wrap;">
              <div style="display: flex; align-items: center; gap: 8px;">
                <div id="agy-user-av-preview" style="width: 30px; height: 30px; border-radius: ${st.avatarRadius}%; border: 1.5px solid ${mainTheme.primary}; background: rgba(255,255,255,0.06) ${effUserAv ? `url('${effUserAv}') center/cover no-repeat` : ''}; display: flex; align-items: center; justify-content: center; font-size: 11px; color: #a1a1aa;">${effUserAv ? '' : 'U'}</div>
                <label style="padding: 4px 10px; border-radius: 7px; background: rgba(255, 255, 255, 0.08); border: 1px solid ${mainTheme.borderColor}; color: #f4f4f5; font-size: 12px; cursor: pointer; white-space: nowrap;">
                  Bạn
                  <input id="agy-user-av-upload" type="file" accept="image/*" style="display: none;" />
                </label>
                <button id="agy-user-av-clear" type="button" style="padding: 4px 8px; border-radius: 7px; background: transparent; border: 1px solid rgba(255, 255, 255, 0.14); color: #a1a1aa; font-size: 11.5px; cursor: pointer;">Tắt</button>
              </div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <div id="agy-agent-av-preview" style="width: 30px; height: 30px; border-radius: ${st.avatarRadius}%; border: 1.5px solid ${mainTheme.secondary || mainTheme.primary}; background: rgba(255,255,255,0.06) ${effAgentAv ? `url('${effAgentAv}') center/cover no-repeat` : ''}; display: flex; align-items: center; justify-content: center; font-size: 11px; color: #a1a1aa;">${effAgentAv ? '' : 'AI'}</div>
                <label style="padding: 4px 10px; border-radius: 7px; background: rgba(255, 255, 255, 0.08); border: 1px solid ${mainTheme.borderColor}; color: #f4f4f5; font-size: 12px; cursor: pointer; white-space: nowrap;">
                  Trợ lý AI
                  <input id="agy-agent-av-upload" type="file" accept="image/*" style="display: none;" />
                </label>
                <button id="agy-agent-av-clear" type="button" style="padding: 4px 8px; border-radius: 7px; background: transparent; border: 1px solid rgba(255, 255, 255, 0.14); color: #a1a1aa; font-size: 11.5px; cursor: pointer;">Tắt</button>
              </div>
            </div>
          </div>
          <div style="display: flex; align-items: center; gap: 20px; flex-wrap: wrap; padding-top: 6px; border-top: 1px solid rgba(255,255,255,0.07);">
            <label style="display: flex; align-items: center; gap: 8px; font-size: 12px; color: #a1a1aa;">
              Kích thước
              <input id="agy-av-size" type="range" min="22" max="52" value="${st.avatarSize}" style="width: 100px; cursor: pointer; accent-color: ${mainTheme.primary}; height: 5px;" />
              <span id="agy-av-size-val" style="min-width: 34px;">${st.avatarSize}px</span>
            </label>
            <label style="display: flex; align-items: center; gap: 8px; font-size: 12px; color: #a1a1aa;">
              Bo góc
              <input id="agy-av-rad" type="range" min="0" max="50" value="${st.avatarRadius}" style="width: 100px; cursor: pointer; accent-color: ${mainTheme.primary}; height: 5px;" />
              <span id="agy-av-rad-val" style="min-width: 34px;">${st.avatarRadius}%</span>
            </label>
          </div>
        </div>

        <div style="margin-bottom: 28px;">
          <div style="font-size: 15px; font-weight: 600; color: #ffffff; margin-bottom: 4px;">Bong bóng tin nhắn của bạn</div>
          <div style="font-size: 12.5px; color: #a1a1aa; margin-bottom: 14px;">Tự do phối khung tin nhắn và họa tiết độc lập với hình nền hiện tại.</div>
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;">
            ${THEME_KEYS.map(name => {
              const th = THEMES[name];
              const isSelected = name === st.bubbleName;
              const stickerTop = th.isOrnament ? Math.round((th.stickerTop || 0) * 0.85) : Math.round((th.stickerTop || 0) * 0.74);
              const stickerW = Math.round((th.stickerW || 0) * 0.78);
              const stickerH = th.isOrnament ? Math.round((th.stickerH || 0) * 0.8) : Math.round((th.stickerH || 0) * 0.78);
              return `
                <div class="agy-bubble-card" data-name="${name}" style="position: relative; border-radius: 12px; border: ${isSelected ? '1.5px solid #f4f4f5' : '1px solid rgba(255, 255, 255, 0.12)'}; background: ${isSelected ? 'rgba(42, 34, 30, 0.68)' : 'rgba(14, 12, 12, 0.78)'}; padding: 24px 18px 14px 18px; cursor: pointer; display: flex; flex-direction: column; justify-content: space-between; min-height: 112px; transition: border-color 0.15s ease, background-color 0.15s ease;">
                  <div style="display: flex; justify-content: center; align-items: center; width: 100%; margin-top: 6px; margin-bottom: 10px;">
                    <div style="position: relative; width: 192px; height: 46px; padding: 1.2px; border-radius: ${th.isScroll ? '6px' : '12px'}; background: ${th.frameBg}; box-shadow: 0 4px 14px rgba(0,0,0,0.45), 0 0 10px ${th.glow};">
                      <div style="position: relative; width: 100%; height: 100%; background: ${th.bg}; border: ${th.innerBorder || '1px solid ' + th.borderColor}; border-radius: ${th.isScroll ? '4px' : '11px'}; display: flex; align-items: center; padding: 0 16px;">
                        ${th.sticker ? `<div style="position: absolute; top: ${stickerTop}px; right: 8px; width: ${stickerW}px; height: ${stickerH}px; background-image: url('${th.sticker}'); background-size: contain; background-position: ${th.isOrnament ? 'center' : 'bottom center'}; background-repeat: no-repeat; pointer-events: none;"></div>` : ''}
                        <span style="font-size: 13.5px; font-weight: 500; color: ${th.textColor};">Xin chào ✨</span>
                      </div>
                    </div>
                  </div>
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-size: 13.5px; font-weight: 500; color: #e4e4e7;">${name}</span>
                    <div class="agy-card-check-slot">${isSelected ? CHECK_SVG : ''}</div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div style="margin-bottom: 28px;">
          <div style="font-size: 15px; font-weight: 600; color: #ffffff; margin-bottom: 4px;">Kiểu khung nhập liệu</div>
          <div style="font-size: 12.5px; color: #a1a1aa; margin-bottom: 14px;">Tùy biến khung nhập tin nhắn mà không ảnh hưởng phím tắt hay đính kèm tệp.</div>
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;">
            ${Object.entries(INPUT_STYLES).map(([key, item]) => {
              const isSelected = key === st.inputStyle;
              const activeBubbleTh = THEMES[st.bubbleName] || mainTheme;
              const previewStickerStyle = activeBubbleTh.isOrnament
                ? 'top: -12px; right: 10px; width: 72px; height: 22px; background-position: center;'
                : 'top: -22px; right: 10px; width: 32px; height: 28px; background-position: bottom center;';
              const previewInnerBg = key === 'glass'
                ? (activeBubbleTh.inputGlassBg || 'rgba(20, 15, 13, 0.45)')
                : (activeBubbleTh.inputCardBg || 'rgba(26, 18, 15, 0.92)');
              return `
                <div class="agy-input-card" data-style="${key}" style="border-radius: 12px; border: ${isSelected ? '1.5px solid #f4f4f5' : '1px solid rgba(255, 255, 255, 0.12)'}; background: ${isSelected ? 'rgba(42, 34, 30, 0.68)' : 'rgba(14, 12, 12, 0.78)'}; padding: 16px 18px; cursor: pointer; display: flex; flex-direction: column; gap: 12px; transition: border-color 0.15s ease, background-color 0.15s ease;">
                  <div class="agy-input-preview-outer" style="position: relative; margin-top: 8px; padding: 1.5px; border-radius: 10px; background: ${key === 'double_gold' ? 'linear-gradient(135deg, #f59e0b, #fbbf24)' : activeBubbleTh.frameBg};">
                    <div class="agy-input-preview-sticker" style="position: absolute; ${previewStickerStyle} background-image: url('${activeBubbleTh.sticker || ''}'); background-size: contain; background-repeat: no-repeat; display: ${key !== 'minimal' && activeBubbleTh.sticker ? 'block' : 'none'}; pointer-events: none;"></div>
                    <div class="agy-input-preview-inner" style="background: ${previewInnerBg}; border-radius: 9px; padding: 8px 12px; font-size: 12px; color: #a1a1aa; display: flex; justify-content: space-between; align-items: center;">
                      <span>Nhập nội dung bất kỳ, gõ @ để gắn thẻ...</span>
                      <span class="agy-input-preview-turbo" style="color: ${activeBubbleTh.primary}; font-size: 11px;">Gửi →</span>
                    </div>
                  </div>
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                      <div style="font-size: 13.5px; font-weight: 500; color: #e4e4e7;">${item.label}</div>
                      <div style="font-size: 11.5px; color: #a1a1aa;">${item.desc}</div>
                    </div>
                    <div class="agy-card-check-slot">${isSelected ? CHECK_SVG : ''}</div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div id="agy-presets-section"></div>
      </div>
    `;

    function updateInputPreviews(bName) {
      const activeTh = THEMES[bName] || THEMES[DEFAULT_THEME_KEY];
      container.querySelectorAll('.agy-input-card').forEach(card => {
        const key = card.dataset.style;
        const outer = card.querySelector('.agy-input-preview-outer');
        if (outer) {
          outer.style.background = key === 'double_gold'
            ? 'linear-gradient(135deg, #f59e0b, #fbbf24)'
            : activeTh.frameBg;
        }
        const inner = card.querySelector('.agy-input-preview-inner');
        if (inner) {
          inner.style.background = key === 'glass'
            ? (activeTh.inputGlassBg || 'rgba(20, 15, 13, 0.45)')
            : (activeTh.inputCardBg || 'rgba(26, 18, 15, 0.92)');
        }
        const sticker = card.querySelector('.agy-input-preview-sticker');
        if (sticker) {
          if (key !== 'minimal' && activeTh.sticker) {
            sticker.style.display = 'block';
            sticker.style.backgroundImage = `url('${activeTh.sticker}')`;
            if (activeTh.isOrnament) {
              sticker.style.top = '-12px';
              sticker.style.width = '72px';
              sticker.style.height = '22px';
              sticker.style.backgroundPosition = 'center';
            } else {
              sticker.style.top = '-22px';
              sticker.style.width = '32px';
              sticker.style.height = '28px';
              sticker.style.backgroundPosition = 'bottom center';
            }
          } else {
            sticker.style.display = 'none';
          }
        }
        const turbo = card.querySelector('.agy-input-preview-turbo');
        if (turbo) {
          turbo.style.color = activeTh.primary;
        }
      });
    }

    const slider = container.querySelector('#agy-dim-slider');
    const valLabel = container.querySelector('#agy-dim-val');
    slider.addEventListener('input', (e) => {
      const v = parseInt(e.target.value, 10);
      valLabel.textContent = v + '%';
      applyTheme({ dimming: v });
    });

    const wpToggle = container.querySelector('#agy-wp-toggle');
    wpToggle.addEventListener('change', (e) => {
      applyTheme({ wpEnabled: e.target.checked });
    });

    const modeImgBtn = container.querySelector('#agy-mode-image');
    const modeVidBtn = container.querySelector('#agy-mode-video');
    const uploadStatus = container.querySelector('#agy-upload-status');
    function syncModeButtons(activeMode) {
      if (modeImgBtn) {
        modeImgBtn.style.background = activeMode === 'image' ? 'rgba(255,255,255,0.18)' : 'transparent';
        modeImgBtn.style.color = activeMode === 'image' ? '#ffffff' : '#a1a1aa';
        modeImgBtn.style.fontWeight = activeMode === 'image' ? '600' : '400';
      }
      if (modeVidBtn) {
        modeVidBtn.style.background = activeMode === 'video' ? 'rgba(255,255,255,0.18)' : 'transparent';
        modeVidBtn.style.color = activeMode === 'video' ? '#ffffff' : '#a1a1aa';
        modeVidBtn.style.fontWeight = activeMode === 'video' ? '600' : '400';
      }
    }
    if (modeImgBtn) {
      modeImgBtn.addEventListener('click', () => {
        applyTheme({ wpMode: 'image', wpEnabled: true });
        syncModeButtons('image');
        if (wpToggle) wpToggle.checked = true;
        if (uploadStatus) uploadStatus.textContent = '';
        renderPresetsSection();
      });
    }
    if (modeVidBtn) {
      modeVidBtn.addEventListener('click', () => {
        const curSt = getState();
        const curTh = THEMES[curSt.themeName] || {};
        const hasVid = Boolean(curSt.customVideo || curTh.wallpaperVideo);
        applyTheme({ wpMode: 'video', wpEnabled: true });
        syncModeButtons('video');
        if (wpToggle) wpToggle.checked = true;
        if (uploadStatus) {
          uploadStatus.textContent = hasVid ? '' : 'Hãy chọn mẫu nền động hoặc một video đã lưu bên dưới';
        }
        renderPresetsSection();
      });
    }

    const bootToggle = container.querySelector('#agy-boot-toggle');
    const bootStyleLineBtn = container.querySelector('#agy-boot-style-line');
    const bootStyleHudBtn = container.querySelector('#agy-boot-style-hud');
    function syncBootStyleButtons(activeStyle) {
      if (bootStyleLineBtn) {
        bootStyleLineBtn.style.background = activeStyle === 'line' ? 'rgba(255,255,255,0.18)' : 'transparent';
        bootStyleLineBtn.style.color = activeStyle === 'line' ? '#ffffff' : '#a1a1aa';
        bootStyleLineBtn.style.fontWeight = activeStyle === 'line' ? '600' : '400';
      }
      if (bootStyleHudBtn) {
        bootStyleHudBtn.style.background = activeStyle === 'hud' ? 'rgba(255,255,255,0.18)' : 'transparent';
        bootStyleHudBtn.style.color = activeStyle === 'hud' ? '#ffffff' : '#a1a1aa';
        bootStyleHudBtn.style.fontWeight = activeStyle === 'hud' ? '600' : '400';
      }
    }
    if (bootToggle) {
      bootToggle.addEventListener('change', (e) => {
        applyTheme({ bootIntro: e.target.checked });
      });
    }
    if (bootStyleLineBtn) {
      bootStyleLineBtn.addEventListener('click', () => {
        applyTheme({ bootStyle: 'line', bootIntro: true });
        if (bootToggle) bootToggle.checked = true;
        syncBootStyleButtons('line');
      });
    }
    if (bootStyleHudBtn) {
      bootStyleHudBtn.addEventListener('click', () => {
        applyTheme({ bootStyle: 'hud', bootIntro: true });
        if (bootToggle) bootToggle.checked = true;
        syncBootStyleButtons('hud');
      });
    }
    const sketchToggle = container.querySelector('#agy-sketch-toggle');
    if (sketchToggle) {
      sketchToggle.addEventListener('change', (e) => {
        applyTheme({ sketchReveal: e.target.checked });
      });
    }
    const greetingToggle = container.querySelector('#agy-greeting-toggle');
    if (greetingToggle) {
      greetingToggle.addEventListener('change', (e) => {
        applyTheme({ tawaGreeting: e.target.checked });
      });
    }
    const quotaWidgetToggle = container.querySelector('#agy-quota-widget-toggle');
    if (quotaWidgetToggle) {
      quotaWidgetToggle.addEventListener('change', (e) => {
        applyTheme({ quotaWidget: e.target.checked });
      });
    }
    function closeHostModalsForPreview() {
      const bd = document.getElementById('agy-custom-theme-modal-backdrop');
      if (bd) bd.style.display = 'none';
      const settingsBox = document.querySelector('.settings-modal-container');
      if (settingsBox) {
        const sr = settingsBox.getBoundingClientRect();
        const closeBtn = Array.from(settingsBox.querySelectorAll('button')).find((b) => {
          const r = b.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && (r.top - sr.top) < 64 && (sr.right - r.right) < 64;
        });
        if (closeBtn) {
          closeBtn.click();
        } else {
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true, cancelable: true }));
        }
      }
    }
    const replayBootBtn = container.querySelector('#agy-replay-boot-btn');
    if (replayBootBtn) {
      replayBootBtn.addEventListener('click', () => {
        closeHostModalsForPreview();
        mountBootSequence(true);
      });
    }
    const replayRevealBtn = container.querySelector('#agy-replay-reveal-btn');
    if (replayRevealBtn) {
      replayRevealBtn.addEventListener('click', () => {
        closeHostModalsForPreview();
        setTimeout(() => triggerSketchBloomReveal(false), 120);
      });
    }

    async function uploadMediaToServer(file, fallbackName) {
      const base = window.__AGY_MEDIA_BASE_URL__ ? String(window.__AGY_MEDIA_BASE_URL__).replace(/\/+$/, '') : '';
      if (!base) return null;
      try {
        const resp = await fetch(`${base}/upload?name=${encodeURIComponent(file.name || fallbackName)}`, {
          method: 'POST',
          headers: { 'Content-Type': file.type || 'application/octet-stream' },
          body: file
        });
        if (resp.ok) {
          const info = await resp.json();
          if (info && info.url) return info;
        }
      } catch (err) {}
      return null;
    }

    function triggerRevealOnReady(kind) {
      if (!getState().sketchReveal) return;
      scheduleRevealWhenReady(false);
    }

    const wpUpload = container.querySelector('#agy-wp-upload');
    wpUpload.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const isVideo = (file.type && file.type.startsWith('video/')) || /\.(mp4|webm|mov|m4v)$/i.test(file.name || '');
      const kind = isVideo ? 'video' : 'image';
      if (uploadStatus) uploadStatus.textContent = isVideo ? 'Đang nạp video...' : 'Đang nạp ảnh nền...';

      const uploaded = await uploadMediaToServer(file, isVideo ? 'custom.mp4' : 'custom.png');
      let mediaUrl = uploaded && uploaded.url ? uploaded.url : '';
      const displayName = (uploaded && uploaded.name) || file.name || (isVideo ? 'Video tùy chỉnh' : 'Ảnh tùy chỉnh');

      if (!mediaUrl) {
        if (isVideo) {
          mediaUrl = URL.createObjectURL(file);
        } else {
          mediaUrl = await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => resolve('');
            reader.readAsDataURL(file);
          });
        }
      }

      wpUpload.value = '';
      if (!mediaUrl) {
        if (uploadStatus) uploadStatus.textContent = 'Không đọc được tệp đã chọn!';
        return;
      }

      const nextList = upsertSavedMedia(kind, {
        url: mediaUrl,
        name: displayName,
        addedAt: Date.now()
      });

      if (isVideo) {
        applyTheme({ wpMode: 'video', customVideo: mediaUrl, savedVideos: nextList, wpEnabled: true });
        syncModeButtons('video');
        if (uploadStatus) uploadStatus.textContent = uploaded && uploaded.duplicate ? 'Đã chọn lại video đã lưu!' : 'Đã lưu & cập nhật video nền!';
      } else {
        applyTheme({ wpMode: 'image', customWp: mediaUrl, savedImages: nextList, wpEnabled: true });
        syncModeButtons('image');
        if (uploadStatus) uploadStatus.textContent = uploaded && uploaded.duplicate ? 'Đã chọn lại ảnh đã lưu!' : 'Đã lưu & cập nhật ảnh nền!';
      }
      if (wpToggle) wpToggle.checked = true;
      renderPresetsSection();
      triggerRevealOnReady(kind);
    });

    const userAvUpload = container.querySelector('#agy-user-av-upload');
    const userAvPreview = container.querySelector('#agy-user-av-preview');
    const userAvClear = container.querySelector('#agy-user-av-clear');
    const agentAvUpload = container.querySelector('#agy-agent-av-upload');
    const agentAvPreview = container.querySelector('#agy-agent-av-preview');
    const agentAvClear = container.querySelector('#agy-agent-av-clear');

    function syncAvPreview(el, url, fallbackText) {
      if (!el) return;
      if (url) {
        el.style.backgroundImage = `url("${url}")`;
        el.style.backgroundSize = 'cover';
        el.style.backgroundPosition = 'center';
        el.textContent = '';
      } else {
        el.style.backgroundImage = 'none';
        el.textContent = fallbackText;
      }
    }

    if (userAvUpload) {
      userAvUpload.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        compressAvatarFile(file, (dataUrl) => {
          applyTheme({ userAvatar: dataUrl });
          syncAvPreview(userAvPreview, dataUrl, 'U');
        });
      });
    }
    if (userAvClear) {
      userAvClear.addEventListener('click', () => {
        applyTheme({ userAvatar: 'none' });
        syncAvPreview(userAvPreview, '', 'U');
      });
    }
    if (agentAvUpload) {
      agentAvUpload.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        compressAvatarFile(file, (dataUrl) => {
          applyTheme({ agentAvatar: dataUrl });
          syncAvPreview(agentAvPreview, dataUrl, 'AI');
        });
      });
    }
    if (agentAvClear) {
      agentAvClear.addEventListener('click', () => {
        applyTheme({ agentAvatar: 'none' });
        syncAvPreview(agentAvPreview, '', 'AI');
      });
    }

    const blurSlider = container.querySelector('#agy-blur-slider');
    const blurLabel = container.querySelector('#agy-blur-val');
    if (blurSlider) {
      blurSlider.addEventListener('input', (e) => {
        const v = parseInt(e.target.value, 10);
        if (blurLabel) blurLabel.textContent = v + 'px';
        applyTheme({ glassBlur: v });
      });
    }

    const avSizeSlider = container.querySelector('#agy-av-size');
    const avSizeVal = container.querySelector('#agy-av-size-val');
    if (avSizeSlider) {
      avSizeSlider.addEventListener('input', (e) => {
        const v = parseInt(e.target.value, 10);
        if (avSizeVal) avSizeVal.textContent = v + 'px';
        applyTheme({ avatarSize: v });
      });
    }

    const avRadSlider = container.querySelector('#agy-av-rad');
    const avRadVal = container.querySelector('#agy-av-rad-val');
    if (avRadSlider) {
      avRadSlider.addEventListener('input', (e) => {
        const v = parseInt(e.target.value, 10);
        if (avRadVal) avRadVal.textContent = v + '%';
        if (userAvPreview) userAvPreview.style.borderRadius = v + '%';
        if (agentAvPreview) agentAvPreview.style.borderRadius = v + '%';
        applyTheme({ avatarRadius: v });
      });
    }

    const exportBtn = container.querySelector('#agy-export-btn');
    const importToggle = container.querySelector('#agy-import-toggle');
    const importBox = container.querySelector('#agy-import-box');
    const importText = container.querySelector('#agy-import-text');
    const importApply = container.querySelector('#agy-import-apply');
    const importMsg = container.querySelector('#agy-import-msg');

    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        const json = JSON.stringify(getState(), null, 2);
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(json).then(() => {
            exportBtn.textContent = 'Đã chép ✓';
            setTimeout(() => { exportBtn.textContent = 'Xuất JSON'; }, 1500);
          }).catch(() => {
            if (importBox && importText) {
              importBox.style.display = 'flex';
              importText.value = json;
              importText.select();
            }
          });
        } else if (importBox && importText) {
          importBox.style.display = 'flex';
          importText.value = json;
          importText.select();
        }
      });
    }
    if (importToggle && importBox) {
      importToggle.addEventListener('click', () => {
        importBox.style.display = importBox.style.display === 'none' ? 'flex' : 'none';
        if (importMsg) importMsg.textContent = '';
      });
    }
    if (importApply && importText) {
      importApply.addEventListener('click', () => {
        try {
          const parsed = JSON.parse(importText.value.trim());
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            throw new Error('Cấu hình phải là một đối tượng JSON hợp lệ');
          }
          const allowed = {};
          const keys = ['themeName', 'bubbleName', 'inputStyle', 'dimming', 'wpEnabled', 'wpMode', 'customWp', 'customVideo', 'savedImages', 'savedVideos', 'customGreetings', 'userAvatar', 'agentAvatar', 'glassBlur', 'avatarSize', 'avatarRadius', 'bootIntro', 'bootStyle', 'sketchReveal', 'tawaGreeting', 'quotaWidget'];
          keys.forEach((k) => {
            if (parsed[k] !== undefined) allowed[k] = parsed[k];
          });
          applyTheme(allowed);
          renderThemePanels(container);
        } catch (err) {
          if (importMsg) importMsg.textContent = 'JSON không hợp lệ: ' + err.message;
        }
      });
    }

    const resetBtn = container.querySelector('#agy-reset-btn');
    resetBtn.addEventListener('click', () => {
      localStorage.removeItem(STORAGE_CUSTOM_WP);
      localStorage.removeItem(STORAGE_CUSTOM_VIDEO);
      localStorage.removeItem(STORAGE_WP_MODE);
      localStorage.removeItem(STORAGE_USER_AVATAR);
      localStorage.removeItem(STORAGE_AGENT_AVATAR);
      localStorage.removeItem(STORAGE_GLASS_BLUR);
      localStorage.removeItem(STORAGE_AVATAR_SIZE);
      localStorage.removeItem(STORAGE_AVATAR_RADIUS);
      localStorage.removeItem(STORAGE_THEME);
      localStorage.removeItem(STORAGE_BUBBLE);
      localStorage.removeItem(STORAGE_INPUT);
      localStorage.removeItem(STORAGE_DIMMING);
      localStorage.removeItem(STORAGE_WP_ENABLED);
      localStorage.removeItem(STORAGE_BOOT_INTRO);
      localStorage.removeItem(STORAGE_BOOT_STYLE);
      localStorage.removeItem(STORAGE_SKETCH_REVEAL);
      localStorage.removeItem(STORAGE_TAWA_GREETING);
      localStorage.removeItem(STORAGE_QUOTA_WIDGET);
      localStorage.removeItem(STORAGE_CUSTOM_GREETINGS);
      const defTh = THEMES[DEFAULT_THEME_KEY] || {};
      const defMode = defTh.wallpaperVideo ? 'video' : 'image';
      applyTheme({
        themeName: DEFAULT_THEME_KEY,
        bubbleName: DEFAULT_THEME_KEY,
        inputStyle: 'sync',
        dimming: 69,
        wpEnabled: true,
        wpMode: defMode,
        customWp: '',
        customVideo: '',
        customGreetings: [],
        userAvatar: '',
        agentAvatar: '',
        glassBlur: 3,
        avatarSize: 32,
        avatarRadius: 50,
        bootIntro: true,
        bootStyle: 'line',
        sketchReveal: true,
        tawaGreeting: true,
        quotaWidget: true
      });
      syncModeButtons(defMode);
      syncBootStyleButtons('line');
      if (bootToggle) bootToggle.checked = true;
      if (sketchToggle) sketchToggle.checked = true;
      if (greetingToggle) greetingToggle.checked = true;
      if (quotaWidgetToggle) quotaWidgetToggle.checked = true;
      if (greetingLinesEl) greetingLinesEl.value = '';
      window.__AGY_GREETING_NEED_FRESH__ = true;
      syncEmptyGreeting();
      if (uploadStatus) uploadStatus.textContent = '';
      syncAvPreview(userAvPreview, defTh.userAvatar || '', 'U');
      syncAvPreview(agentAvPreview, defTh.agentAvatar || '', 'AI');
      if (userAvPreview) userAvPreview.style.borderRadius = '50%';
      if (agentAvPreview) agentAvPreview.style.borderRadius = '50%';
      if (slider) slider.value = 69;
      if (valLabel) valLabel.textContent = '69%';
      if (blurSlider) blurSlider.value = 3;
      if (blurLabel) blurLabel.textContent = '3px';
      if (avSizeSlider) avSizeSlider.value = 32;
      if (avSizeVal) avSizeVal.textContent = '32px';
      if (avRadSlider) avRadSlider.value = 50;
      if (avRadVal) avRadVal.textContent = '50%';
      if (wpToggle) wpToggle.checked = true;

      renderPresetsSection();
      container.querySelectorAll('.agy-bubble-card').forEach(b => {
        const isSel = b.dataset.name === DEFAULT_THEME_KEY;
        b.style.border = isSel ? '1.5px solid #f4f4f5' : '1px solid rgba(255, 255, 255, 0.12)';
        b.style.background = isSel ? 'rgba(42, 34, 30, 0.68)' : 'rgba(14, 12, 12, 0.78)';
        const slot = b.querySelector('.agy-card-check-slot');
        if (slot) slot.innerHTML = isSel ? CHECK_SVG : '';
      });
      container.querySelectorAll('.agy-input-card').forEach(c => {
        const isSel = c.dataset.style === 'sync';
        c.style.border = isSel ? '1.5px solid #f4f4f5' : '1px solid rgba(255, 255, 255, 0.12)';
        c.style.background = isSel ? 'rgba(42, 34, 30, 0.68)' : 'rgba(14, 12, 12, 0.78)';
        const slot = c.querySelector('.agy-card-check-slot');
        if (slot) slot.innerHTML = isSel ? CHECK_SVG : '';
      });
      updateInputPreviews(DEFAULT_THEME_KEY);
    });

    const customVgToggle = container.querySelector('#agy-custom-vg-toggle');
    const customVgBox = container.querySelector('#agy-custom-vg-box');
    const greetingLinesEl = container.querySelector('#agy-greeting-lines');
    const greetingSaveBtn = container.querySelector('#agy-greeting-save');
    const greetingResetBtn = container.querySelector('#agy-greeting-reset');
    const greetingMsgEl = container.querySelector('#agy-greeting-msg');

    if (customVgToggle && customVgBox) {
      customVgToggle.addEventListener('click', () => {
        const isHidden = customVgBox.style.display === 'none';
        customVgBox.style.display = isHidden ? 'grid' : 'none';
        customVgToggle.textContent = isHidden ? 'Tùy chỉnh Câu chào ▴' : 'Tùy chỉnh Câu chào ▾';
      });
    }
    if (greetingSaveBtn && greetingLinesEl) {
      greetingSaveBtn.addEventListener('click', () => {
        const lines = normalizeGreetingLines(greetingLinesEl.value.split(/\r?\n/));
        applyTheme({ customGreetings: lines, tawaGreeting: true });
        if (greetingToggle) greetingToggle.checked = true;
        window.__AGY_GREETING_NEED_FRESH__ = true;
        syncEmptyGreeting();
        if (greetingMsgEl) {
          greetingMsgEl.textContent = lines.length > 0 ? `Đã lưu (${lines.length} câu)` : 'Đã xóa câu chào tùy chỉnh';
          setTimeout(() => { if (greetingMsgEl) greetingMsgEl.textContent = ''; }, 2000);
        }
      });
    }
    if (greetingResetBtn && greetingLinesEl) {
      greetingResetBtn.addEventListener('click', () => {
        greetingLinesEl.value = '';
        applyTheme({ customGreetings: [] });
        window.__AGY_GREETING_NEED_FRESH__ = true;
        syncEmptyGreeting();
        if (greetingMsgEl) {
          greetingMsgEl.textContent = 'Đã xóa danh sách câu chào';
          setTimeout(() => { if (greetingMsgEl) greetingMsgEl.textContent = ''; }, 2000);
        }
      });
    }

    async function deleteSavedMediaItem(kind, targetUrl) {
      const isVideo = kind === 'video';
      const base = window.__AGY_MEDIA_BASE_URL__ ? String(window.__AGY_MEDIA_BASE_URL__).replace(/\/+$/, '') : '';
      if (base && canonicalMediaKey(targetUrl).startsWith('user_media/')) {
        try {
          const resp = await fetch(`${base}/delete_media`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: targetUrl })
          });
          if (resp.ok) {
            const info = await resp.json();
            if (info && info.media) {
              window.__AGY_USER_MEDIA__ = info.media;
            }
          }
        } catch (err) {}
      }

      const nextList = removeSavedMediaFromStore(kind, targetUrl);
      const curSt = getState();
      const patch = isVideo ? { savedVideos: nextList } : { savedImages: nextList };
      if (isVideo && isSameMediaUrl(curSt.customVideo, targetUrl)) {
        patch.customVideo = '';
      } else if (!isVideo && isSameMediaUrl(curSt.customWp, targetUrl)) {
        patch.customWp = '';
      }
      applyTheme(patch);
      if (uploadStatus) {
        uploadStatus.textContent = isVideo ? 'Đã xóa video khỏi thư viện!' : 'Đã xóa ảnh khỏi thư viện!';
      }
      renderPresetsSection();
    }

    function renderPresetsSection() {
      const host = container.querySelector('#agy-presets-section');
      if (!host) return;
      const curSt = getState();
      const isVideoTab = curSt.wpMode === 'video';
      const builtInKeys = THEME_KEYS.filter((name) => {
        const th = THEMES[name] || {};
        const isLive = Boolean(th.wallpaperVideo || th.mediaType === 'video');
        return isVideoTab ? isLive : !isLive;
      });
      const savedItems = getMediaLibrary(isVideoTab ? 'video' : 'image');
      const totalCount = builtInKeys.length + savedItems.length;

      const headerBadge = document.getElementById('agy-custom-theme-badge');
      if (headerBadge) {
        headerBadge.textContent = `${totalCount} ${isVideoTab ? 'Video' : 'Ảnh'}`;
      }

      const builtInHtml = builtInKeys.map((name) => {
        const th = THEMES[name];
        const activeCustom = isVideoTab ? curSt.customVideo : curSt.customWp;
        const isSelected = name === curSt.themeName && !activeCustom;
        const wpThumb = resolveMediaUrl(th.wallpaper);
        const thumbBg = wpThumb
          ? `linear-gradient(180deg, rgba(0,0,0,0.15), rgba(14,12,12,0.85)), url('${sanitizeCssUrl(wpThumb)}')`
          : (th.pureBg || th.bg);
        const thumbOrnamentStyle = th.isOrnament
          ? 'right: 10px; bottom: 8px; width: 76px; height: 24px; background-position: center;'
          : 'right: 12px; bottom: 4px; width: 42px; height: 38px; background-position: bottom center;';
        return `
          <div class="agy-preset-card" data-name="${escapeHtml(name)}" style="border-radius: 12px; border: ${isSelected ? '1.5px solid #f4f4f5' : '1px solid rgba(255, 255, 255, 0.12)'}; background: rgba(14, 12, 12, 0.82); overflow: hidden; cursor: pointer; display: flex; flex-direction: column; transition: border-color 0.15s ease;">
            <div style="height: 68px; width: 100%; background-image: ${thumbBg}; background-size: cover; background-position: ${th.bgPosition || 'center'}; position: relative; display: flex; align-items: flex-end; padding: 8px 14px;">
              ${th.sticker ? `<div style="position: absolute; ${thumbOrnamentStyle} background-image: url('${th.sticker}'); background-size: contain; background-repeat: no-repeat; pointer-events: none;"></div>` : ''}
              <span style="font-size: 13.5px; font-weight: 600; color: #fff; text-shadow: 0 1px 4px rgba(0,0,0,0.7);">${escapeHtml(name)}</span>
            </div>
            <div style="padding: 10px 14px; display: flex; justify-content: space-between; align-items: center;">
              <span style="font-size: 12px; color: #a1a1aa;">${escapeHtml(th.concept || '')}</span>
              <div class="agy-card-check-slot">${isSelected ? CHECK_SVG : ''}</div>
            </div>
          </div>
        `;
      }).join('');

      const savedHtml = savedItems.map((item) => {
        const resolvedUrl = resolveMediaUrl(item.url);
        const isSelected = isVideoTab
          ? isSameMediaUrl(curSt.customVideo, item.url)
          : isSameMediaUrl(curSt.customWp, item.url);
        const displayName = item.name || deriveMediaName(item.url, isVideoTab ? 'Video đã lưu' : 'Ảnh đã lưu');
        const deleteBtnHtml = `
          <button type="button" class="agy-saved-delete-btn" data-url="${escapeHtml(item.url)}" title="Xóa khỏi thư viện" style="position: absolute; top: 8px; right: 8px; z-index: 4; width: 24px; height: 24px; border-radius: 9999px; border: 1px solid rgba(255, 255, 255, 0.22); background: rgba(10, 12, 18, 0.72); color: #fca5a5; display: flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; transition: background-color 0.15s ease, border-color 0.15s ease;">
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>
          </button>
        `;
        const previewInner = isVideoTab
          ? `
            <video class="agy-saved-vid-thumb" src="${escapeHtml(resolvedUrl)}#t=0.5" muted loop playsinline preload="metadata" style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; pointer-events: none;"></video>
            <div style="position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,0.12), rgba(14,12,12,0.86)); pointer-events: none;"></div>
            <span style="position: absolute; top: 8px; left: 10px; z-index: 3; font-size: 10px; font-weight: 600; letter-spacing: 0.4px; padding: 2px 6px; border-radius: 9999px; background: rgba(15, 23, 42, 0.75); border: 1px solid rgba(56, 189, 248, 0.35); color: #bae6fd;">VIDEO</span>
          `
          : `
            <div style="position: absolute; inset: 0; background-image: linear-gradient(180deg, rgba(0,0,0,0.12), rgba(14,12,12,0.86)), url('${sanitizeCssUrl(resolvedUrl)}'); background-size: cover; background-position: center; pointer-events: none;"></div>
            <span style="position: absolute; top: 8px; left: 10px; z-index: 3; font-size: 10px; font-weight: 600; letter-spacing: 0.4px; padding: 2px 6px; border-radius: 9999px; background: rgba(15, 23, 42, 0.75); border: 1px solid rgba(251, 191, 36, 0.35); color: #fde68a;">ẢNH</span>
          `;

        return `
          <div class="agy-saved-media-card" data-url="${escapeHtml(item.url)}" data-kind="${isVideoTab ? 'video' : 'image'}" style="border-radius: 12px; border: ${isSelected ? '1.5px solid #f4f4f5' : '1px solid rgba(255, 255, 255, 0.12)'}; background: rgba(14, 12, 12, 0.82); overflow: hidden; cursor: pointer; display: flex; flex-direction: column; transition: border-color 0.15s ease;">
            <div style="height: 68px; width: 100%; position: relative; display: flex; align-items: flex-end; padding: 8px 14px; background: rgba(18, 20, 28, 0.9);">
              ${previewInner}
              ${deleteBtnHtml}
              <span style="position: relative; z-index: 3; font-size: 13px; font-weight: 600; color: #fff; text-shadow: 0 1px 4px rgba(0,0,0,0.85); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%;">${escapeHtml(displayName)}</span>
            </div>
            <div style="padding: 10px 14px; display: flex; justify-content: space-between; align-items: center;">
              <span style="font-size: 12px; color: #a1a1aa;">${isVideoTab ? 'Video đã lưu' : 'Ảnh tĩnh đã lưu'}</span>
              <div class="agy-card-check-slot">${isSelected ? CHECK_SVG : ''}</div>
            </div>
          </div>
        `;
      }).join('');

      host.innerHTML = `
        <div style="font-size: 15px; font-weight: 600; color: #ffffff; margin-bottom: 4px;">Bộ giao diện mẫu — ${isVideoTab ? 'Video động' : 'Ảnh tĩnh'} (${totalCount})</div>
        <div style="font-size: 12.5px; color: #a1a1aa; margin-bottom: 14px;">${isVideoTab ? 'Hình nền động mặc định và toàn bộ video nền bạn đã tải lên.' : 'Giao diện ảnh tĩnh mặc định và toàn bộ ảnh nền bạn đã tải lên.'}</div>
        <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;">
          ${builtInHtml}
          ${savedHtml}
        </div>
      `;

      host.querySelectorAll('.agy-preset-card').forEach((card) => {
        card.addEventListener('click', () => {
          const name = card.dataset.name;
          if (isVideoTab) {
            applyTheme({ themeName: name, bubbleName: name, customVideo: '', wpMode: 'video', wpEnabled: true });
          } else {
            applyTheme({ themeName: name, bubbleName: name, customWp: '', wpMode: 'image', wpEnabled: true });
          }
          if (wpToggle) wpToggle.checked = true;
          if (uploadStatus) uploadStatus.textContent = '';

          container.querySelectorAll('.agy-bubble-card').forEach((b) => {
            const isSel = b.dataset.name === name;
            b.style.border = isSel ? '1.5px solid #f4f4f5' : '1px solid rgba(255, 255, 255, 0.12)';
            b.style.background = isSel ? 'rgba(42, 34, 30, 0.68)' : 'rgba(14, 12, 12, 0.78)';
            const slot = b.querySelector('.agy-card-check-slot');
            if (slot) slot.innerHTML = isSel ? CHECK_SVG : '';
          });

          updateInputPreviews(name);
          renderPresetsSection();
        });
      });

      host.querySelectorAll('.agy-saved-media-card').forEach((card) => {
        const vidThumb = card.querySelector('.agy-saved-vid-thumb');
        if (vidThumb) {
          card.addEventListener('mouseenter', () => {
            vidThumb.play().catch(() => {});
          });
          card.addEventListener('mouseleave', () => {
            vidThumb.pause();
          });
        }
        card.addEventListener('click', () => {
          const url = card.dataset.url || '';
          const kind = card.dataset.kind || 'image';
          if (!url) return;
          if (kind === 'video') {
            applyTheme({ wpMode: 'video', customVideo: url, wpEnabled: true });
            syncModeButtons('video');
            if (uploadStatus) uploadStatus.textContent = '';
          } else {
            applyTheme({ wpMode: 'image', customWp: url, wpEnabled: true });
            syncModeButtons('image');
            if (uploadStatus) uploadStatus.textContent = '';
          }
          if (wpToggle) wpToggle.checked = true;
          renderPresetsSection();
          triggerRevealOnReady(kind);
        });
      });

      host.querySelectorAll('.agy-saved-delete-btn').forEach((btn) => {
        btn.addEventListener('mouseenter', () => {
          btn.style.background = 'rgba(220, 38, 38, 0.85)';
          btn.style.borderColor = 'rgba(248, 113, 113, 0.9)';
          btn.style.color = '#ffffff';
        });
        btn.addEventListener('mouseleave', () => {
          btn.style.background = 'rgba(10, 12, 18, 0.72)';
          btn.style.borderColor = 'rgba(255, 255, 255, 0.22)';
          btn.style.color = '#fca5a5';
        });
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          e.preventDefault();
          const url = btn.dataset.url || '';
          if (!url) return;
          deleteSavedMediaItem(isVideoTab ? 'video' : 'image', url);
        });
      });
    }

    renderPresetsSection();

    (async () => {
      const base = window.__AGY_MEDIA_BASE_URL__ ? String(window.__AGY_MEDIA_BASE_URL__).replace(/\/+$/, '') : '';
      if (!base) return;
      try {
        const resp = await fetch(`${base}/user_media_list`);
        if (!resp.ok) return;
        const info = await resp.json();
        if (info && info.ok) {
          window.__AGY_USER_MEDIA__ = {
            images: Array.isArray(info.images) ? info.images : [],
            videos: Array.isArray(info.videos) ? info.videos : []
          };
          if (document.body.contains(container)) {
            renderPresetsSection();
          }
        }
      } catch (err) {}
    })();

    container.querySelectorAll('.agy-bubble-card').forEach(card => {
      card.addEventListener('click', () => {
        const name = card.dataset.name;
        applyTheme({ bubbleName: name });

        container.querySelectorAll('.agy-bubble-card').forEach(b => {
          const isSel = b.dataset.name === name;
          b.style.border = isSel ? '1.5px solid #f4f4f5' : '1px solid rgba(255, 255, 255, 0.12)';
          b.style.background = isSel ? 'rgba(42, 34, 30, 0.68)' : 'rgba(14, 12, 12, 0.78)';
          const slot = b.querySelector('.agy-card-check-slot');
          if (slot) slot.innerHTML = isSel ? CHECK_SVG : '';
        });

        updateInputPreviews(name);
      });
    });

    container.querySelectorAll('.agy-input-card').forEach(card => {
      card.addEventListener('click', () => {
        const styleKey = card.dataset.style;
        applyTheme({ inputStyle: styleKey });

        container.querySelectorAll('.agy-input-card').forEach(c => {
          const isSel = c.dataset.style === styleKey;
          c.style.border = isSel ? '1.5px solid #f4f4f5' : '1px solid rgba(255, 255, 255, 0.12)';
          c.style.background = isSel ? 'rgba(42, 34, 30, 0.68)' : 'rgba(14, 12, 12, 0.78)';
          const slot = c.querySelector('.agy-card-check-slot');
          if (slot) slot.innerHTML = isSel ? CHECK_SVG : '';
        });
      });
    });
  }

  function injectMainSidebarButton() {
    if (document.getElementById('agy-custom-theme-sidebar-btn')) return;

    const sidebar = document.querySelector('.bg-sidebar');
    if (!sidebar) return;

    const spans = Array.from(sidebar.querySelectorAll('span'));
    const customSpan = spans.find(s => s.textContent?.trim() === 'Customizations');
    if (!customSpan) return;

    const row = customSpan.closest('a, button, div[role="button"], .group\\/headerbtn') || customSpan.parentElement;
    if (!row || !row.parentNode) return;

    const btn = document.createElement('button');
    btn.id = 'agy-custom-theme-sidebar-btn';
    btn.type = 'button';
    btn.className = 'w-full flex items-center gap-2.5 px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground rounded-lg transition-colors cursor-pointer select-none';
    btn.style.cssText = 'text-align: left;';
    btn.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
      <span style="flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">Tùy biến giao diện</span>
    `;

    row.parentNode.insertBefore(btn, row.nextSibling);

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      window.__ANTIGRAVITY_OPEN_THEME_MODAL__();
    });
  }

  function parseRefreshDurationMs(text) {
    if (!text) return 0;
    const s = String(text);
    let totalMs = 0;
    const dM = s.match(/(\d+)\s*d(?:ay)?s?/i);
    const hM = s.match(/(\d+)\s*h(?:our)?s?/i);
    const mM = s.match(/(\d+)\s*m(?:in(?:ute)?)?s?/i);
    const sM = s.match(/(\d+)\s*s(?:ec(?:ond)?)?s?/i);
    if (dM) totalMs += parseInt(dM[1], 10) * 86400000;
    if (hM) totalMs += parseInt(hM[1], 10) * 3600000;
    if (mM) totalMs += parseInt(mM[1], 10) * 60000;
    if (sM) totalMs += parseInt(sM[1], 10) * 1000;
    return totalMs;
  }

  function parseQuotaFromModelsText(rawText, fallbackTier = '') {
    if (!rawText || typeof rawText !== 'string') return null;
    if (!/Models\s*&\s*Usage/i.test(rawText) && !/Limit\s+Remaining/i.test(rawText) && !/Weekly\s+limit|5h\s+limit/i.test(rawText)) {
      return null;
    }

    const now = Date.now();
    const planMatch = rawText.match(/Your\s+plan:\s*([^\r\n]+)/i);
    const cachedTier = (window.__AGY_QUOTA_DATA__ && window.__AGY_QUOTA_DATA__.tier) || '';
    const tier = (planMatch ? planMatch[1].trim() : '') || fallbackTier || cachedTier;

    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const groupsMap = new Map();
    const groupsOrder = [];
    let currentGroup = '';

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const isWeekly = /^Weekly\s+(?:Limit\s+Remaining|limit)$/i.test(line);
      const isFiveHour = /^(?:Five\s+Hour\s+Limit\s+Remaining|5h\s+limit)$/i.test(line);

      if (isWeekly || isFiveHour) {
        if (!currentGroup) {
          for (let j = i - 1; j >= Math.max(0, i - 6); j--) {
            const cand = lines[j];
            if (
              !/Limit\s+Remaining/i.test(cand) &&
              !/^(?:Weekly|5h)\s+limit$/i.test(cand) &&
              !/^Usage$/i.test(cand) &&
              !/^Refreshing/i.test(cand) &&
              !/^\d{1,3}\s*%(?:\s*left)?$/i.test(cand) &&
              !/(?:refresh(?:es)?|resets?)\s+in/i.test(cand) &&
              cand.length >= 3 &&
              cand.length <= 48
            ) {
              currentGroup = cand;
              break;
            }
          }
        }
        const groupTitle = currentGroup || 'Models';
        let remaining = null;
        let resetAtMs = 0;

        for (let k = i + 1; k <= Math.min(lines.length - 1, i + 4); k++) {
          const nextLine = lines[k];
          if (/^(?:Weekly|Five\s+Hour|5h)\s+(?:Limit\s+Remaining|limit)$/i.test(nextLine)) break;
          if (/models$/i.test(nextLine) && nextLine.length <= 48) break;
          const refMatch = nextLine.match(/(?:refresh(?:es)?|resets?)\s+in\s+([^\r\n]+)/i);
          if (refMatch) {
            const deltaMs = parseRefreshDurationMs(refMatch[1]);
            if (deltaMs > 0) resetAtMs = now + deltaMs;
          }
          const pctMatch = nextLine.match(/^(\d{1,3})\s*%(?:\s*left)?$/i);
          if (pctMatch && remaining === null) {
            remaining = Math.max(0, Math.min(100, parseInt(pctMatch[1], 10)));
          }
        }

        if (remaining !== null) {
          if (!groupsMap.has(groupTitle)) {
            const grp = { title: groupTitle, quotas: [] };
            groupsMap.set(groupTitle, grp);
            groupsOrder.push(grp);
          }
          const grp = groupsMap.get(groupTitle);
          const winKey = isFiveHour ? '5h' : 'weekly';
          const existingIdx = grp.quotas.findIndex((q) => q.window === winKey);
          const item = {
            window: winKey,
            label: isFiveHour ? '5h' : 'Weekly',
            remaining,
            resetAtMs
          };
          if (existingIdx >= 0) grp.quotas[existingIdx] = item;
          else grp.quotas.push(item);
        }
        continue;
      }

      // Track group heading lines (e.g., "Gemini Models", "Claude and GPT models")
      if (
        /models$/i.test(line) &&
        !/^Orchestrator/i.test(line) &&
        !/^Executor/i.test(line) &&
        !/^Your\s+plan/i.test(line) &&
        line.length <= 48
      ) {
        currentGroup = line;
      }
    }

    if (groupsOrder.length === 0) return null;
    groupsOrder.forEach((grp) => {
      grp.quotas.sort((a, b) => (a.window === '5h' ? -1 : b.window === '5h' ? 1 : 0));
    });

    return {
      ok: true,
      updatedAtMs: now,
      tier,
      groups: groupsOrder
    };
  }

  function isFreshQuotaSnapshot(snapshot) {
    if (!snapshot || !Array.isArray(snapshot.groups) || snapshot.groups.length === 0) return false;
    const updatedAtMs = Number(snapshot.updatedAtMs) || 0;
    if (!updatedAtMs || (Date.now() - updatedAtMs > QUOTA_CACHE_MAX_AGE_MS)) return false;
    // Also reject if any non-100% window already passed its reset timestamp more than 20s ago
    for (let i = 0; i < snapshot.groups.length; i++) {
      const qs = snapshot.groups[i].quotas || [];
      for (let j = 0; j < qs.length; j++) {
        const q = qs[j];
        if (q.resetAtMs > 0 && Number(q.remaining) < 100 && Date.now() - q.resetAtMs > 20000) {
          return false;
        }
      }
    }
    return true;
  }

  function readQuotaCache() {
    if (isFreshQuotaSnapshot(window.__AGY_QUOTA_DATA__)) {
      return window.__AGY_QUOTA_DATA__;
    }
    window.__AGY_QUOTA_DATA__ = null;
    try {
      const raw = localStorage.getItem(STORAGE_QUOTA_CACHE);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (isFreshQuotaSnapshot(parsed)) {
          window.__AGY_QUOTA_DATA__ = parsed;
          return parsed;
        }
        localStorage.removeItem(STORAGE_QUOTA_CACHE);
      }
    } catch (e) {}
    return null;
  }

  function saveQuotaCache(snapshot) {
    if (!snapshot || !Array.isArray(snapshot.groups) || snapshot.groups.length === 0) return;
    window.__AGY_QUOTA_DATA__ = snapshot;
    try {
      localStorage.setItem(STORAGE_QUOTA_CACHE, JSON.stringify(snapshot));
    } catch (e) {}
  }

  function formatQuotaCountdown(resetAtMs, remaining) {
    if (!resetAtMs || resetAtMs <= 0) {
      return remaining >= 100 ? 'Ready' : '';
    }
    const diff = resetAtMs - Date.now();
    if (diff <= 0) return remaining >= 100 ? 'Ready' : 'Đang làm mới';
    const totalMin = Math.ceil(diff / 60000);
    const days = Math.floor(totalMin / 1440);
    const hours = Math.floor((totalMin % 1440) / 60);
    const mins = totalMin % 60;
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${Math.max(1, mins)}m`;
  }

  function quotaHealthColor(pct) {
    if (pct >= 50) return '#34d399';
    if (pct >= 20) return '#fbbf24';
    return '#f87171';
  }

  function renderQuotaWidget() {
    const widget = document.getElementById('agy-quota-sidebar-widget');
    if (!widget) return;
    const data = readQuotaCache();
    const tierEl = widget.querySelector('.agy-q-tier');
    const bodyEl = widget.querySelector('.agy-q-body');
    if (!bodyEl) return;

    if (tierEl) {
      if (data && data.tier) {
        tierEl.textContent = data.tier;
        tierEl.style.display = 'inline-block';
      } else {
        tierEl.style.display = 'none';
      }
    }

    if (!data || !Array.isArray(data.groups) || data.groups.length === 0) {
      const emptyHtml = `<div style="font-size:11px;opacity:0.78;line-height:1.4;">Đang đồng bộ quota mới nhất...</div>`;
      if (bodyEl.dataset.agyLastHtml !== emptyHtml) {
        bodyEl.dataset.agyLastHtml = emptyHtml;
        bodyEl.innerHTML = emptyHtml;
      }
      return;
    }

    const nextHtml = data.groups.map((grp) => {
      const rows = (Array.isArray(grp.quotas) ? grp.quotas : []).map((q) => {
        const pct = Math.max(0, Math.min(100, Number(q.remaining) || 0));
        const color = quotaHealthColor(pct);
        const winText = q.window === '5h' ? '5h' : q.window === 'weekly' ? 'Weekly' : escapeHtml(q.label || 'Quota');
        const resetText = formatQuotaCountdown(q.resetAtMs, pct);
        const leftLabel = resetText ? `${winText} - ${resetText}` : winText;
        return `
          <div class="agy-quota-row">
            <div class="agy-qr-meta">
              <span class="agy-qr-left">${escapeHtml(leftLabel)}</span>
              <span class="agy-qr-pct"><span class="agy-q-dot" style="background:${color};"></span>${pct}%</span>
            </div>
            <div class="agy-q-track"><div class="agy-q-fill" style="width:${pct}%;background:${color};"></div></div>
          </div>
        `;
      }).join('');
      return `
        <div class="agy-quota-group">
          <div class="agy-qg-name">${escapeHtml(grp.title || 'Models')}</div>
          ${rows}
        </div>
      `;
    }).join('');
    if (bodyEl.dataset.agyLastHtml !== nextHtml) {
      bodyEl.dataset.agyLastHtml = nextHtml;
      bodyEl.innerHTML = nextHtml;
    }
  }

  function getModelSelectorFiberProps() {
    const trigger = document.querySelector('[data-testid="model-selector-trigger"]');
    if (!trigger) return null;
    const fiberKey = Object.keys(trigger).find((k) => k.startsWith('__reactFiber'));
    if (!fiberKey) return null;
    let f = trigger[fiberKey];
    for (let i = 0; i < 32 && f; i++) {
      const p = f.memoizedProps;
      if (p && typeof p.setIsOpen === 'function') {
        return p;
      }
      f = f.return;
    }
    return null;
  }

  function passiveScrapeModelsQuota() {
    // Fast exit: avoid walking React fibers unless a menu or settings modal is actually open
    const openMenus = document.querySelectorAll('[role="menu"]');
    let matchedMenuText = '';
    for (let i = 0; i < openMenus.length; i++) {
      const txt = openMenus[i].innerText || '';
      if (/Weekly\s+limit|5h\s+limit/i.test(txt) && !/Refreshing/i.test(txt)) {
        matchedMenuText = txt;
        break;
      }
    }

    const modal = matchedMenuText ? null : document.querySelector('.settings-modal-container');
    if (!matchedMenuText && !modal) return false;

    const modelProps = getModelSelectorFiberProps();
    const fallbackTier = (modelProps && modelProps.userStatus && modelProps.userStatus.userTier && modelProps.userStatus.userTier.name) || '';

    if (matchedMenuText) {
      const parsed = parseQuotaFromModelsText(matchedMenuText, fallbackTier);
      if (parsed) {
        const prev = readQuotaCache();
        const changed = !prev || prev.tier !== parsed.tier || JSON.stringify(prev.groups.map(g => [g.title, g.quotas.map(q => q.remaining)])) !== JSON.stringify(parsed.groups.map(g => [g.title, g.quotas.map(q => q.remaining)])) || (Date.now() - (prev.updatedAtMs || 0) > 15000);
        if (changed) {
          saveQuotaCache(parsed);
          renderQuotaWidget();
        }
        return true;
      }
    }

    if (!modal) return false;
    const text = modal.innerText || '';
    if (!/Models\s*&\s*Usage/i.test(text) && !/Limit\s+Remaining/i.test(text)) return false;
    const parsed = parseQuotaFromModelsText(text, fallbackTier);
    if (!parsed) return false;

    const prev = readQuotaCache();
    const changed = !prev || prev.tier !== parsed.tier || JSON.stringify(prev.groups.map(g => [g.title, g.quotas.map(q => q.remaining)])) !== JSON.stringify(parsed.groups.map(g => [g.title, g.quotas.map(q => q.remaining)])) || (Date.now() - (prev.updatedAtMs || 0) > 45000);
    if (changed) {
      saveQuotaCache(parsed);
      renderQuotaWidget();
    }
    return true;
  }

  function isQuotaBlockedFocusTarget(el) {
    if (!el || typeof el.getAttribute !== 'function') return false;
    if (el.hasAttribute('data-focus-guard')) return true;
    const tid = el.getAttribute('data-testid');
    if (tid === 'model-selector-trigger' || tid === 'load-older-messages-button') return true;
    if (typeof el.closest === 'function' && el.closest('[role="menu"], [role="menuitem"], [data-base-ui-portal], [data-floating-ui-portal]')) {
      return true;
    }
    return false;
  }

  function getQuotaReduxStore() {
    if (window.__AGY_QUOTA_STORE__ && typeof window.__AGY_QUOTA_STORE__.getState === 'function') {
      return window.__AGY_QUOTA_STORE__;
    }
    const trigger = document.querySelector('[data-testid="model-selector-trigger"]');
    if (!trigger) return null;
    const fk = Object.keys(trigger).find((k) => k.startsWith('__reactFiber'));
    if (!fk) return null;
    let cur = trigger[fk];
    for (let i = 0; i < 400 && cur; i++) {
      const val = cur.memoizedProps && cur.memoizedProps.value;
      if (val && val.store && typeof val.store.getState === 'function' && typeof val.store.dispatch === 'function') {
        window.__AGY_QUOTA_STORE__ = val.store;
        return val.store;
      }
      cur = cur.return;
    }
    return null;
  }

  function parseQuotaFromReduxState(st, fallbackTier = '') {
    const qEntry = st && st.modelQuotaApi && st.modelQuotaApi.queries && st.modelQuotaApi.queries.all;
    const rawGroups = qEntry && qEntry.data && qEntry.data.groups;
    if (!Array.isArray(rawGroups) || rawGroups.length === 0) return null;
    const tier = (st.userStatus && st.userStatus.userTier && st.userStatus.userTier.name) || fallbackTier || (window.__AGY_QUOTA_DATA__ && window.__AGY_QUOTA_DATA__.tier) || '';
    const groups = [];
    for (let i = 0; i < rawGroups.length; i++) {
      const g = rawGroups[i];
      const buckets = Array.isArray(g && g.buckets) ? g.buckets : [];
      if (buckets.length === 0) continue;
      const quotas = [];
      for (let j = 0; j < buckets.length; j++) {
        const b = buckets[j];
        if (!b || b.disabled) continue;
        const winKey = b.window === '5h' ? '5h' : b.window === 'weekly' ? 'weekly' : '';
        if (!winKey) continue;
        const frac = b.remaining && b.remaining.case === 'remainingFraction' ? Number(b.remaining.value) : NaN;
        if (!Number.isFinite(frac)) continue;
        const remaining = Math.max(0, Math.min(100, Math.round(frac * 100)));
        const secs = b.resetTime && b.resetTime.seconds ? Number(b.resetTime.seconds) : 0;
        const resetAtMs = secs > 0 ? secs * 1000 : 0;
        quotas.push({
          window: winKey,
          label: winKey === '5h' ? '5h' : 'Weekly',
          remaining,
          resetAtMs
        });
      }
      if (quotas.length > 0) {
        quotas.sort((a, b) => (a.window === '5h' ? -1 : b.window === '5h' ? 1 : 0));
        groups.push({ title: g.displayName || 'Models', quotas });
      }
    }
    if (groups.length === 0) return null;
    return {
      ok: true,
      updatedAtMs: Date.now(),
      tier,
      groups
    };
  }

  async function syncQuotaViaReduxThunk() {
    const store = getQuotaReduxStore();
    const thunk = window.__AGY_QUOTA_THUNK__;
    if (!store || typeof thunk !== 'function') return false;
    const prevEntry = store.getState()?.modelQuotaApi?.queries?.all;
    const tsBefore = prevEntry ? (prevEntry.fulfilledTimeStamp || 0) : 0;
    try {
      await store.dispatch(thunk);
    } catch (e) {
      return false;
    }
    const nextState = store.getState();
    const nextEntry = nextState?.modelQuotaApi?.queries?.all;
    const tsAfter = nextEntry ? (nextEntry.fulfilledTimeStamp || 0) : 0;
    const parsed = parseQuotaFromReduxState(nextState);
    if (!parsed) return false;
    // Update when timestamp advanced OR cache is missing/older than 6s (built-in thunk dedupes <5s calls)
    if (tsAfter > tsBefore || Date.now() - tsBefore < 6000) {
      saveQuotaCache(parsed);
      renderQuotaWidget();
      return true;
    }
    return false;
  }

  async function syncQuotaFromViewUsage() {
    const targetProps = getModelSelectorFiberProps();
    if (!targetProps) return false;
    const fallbackTier = (targetProps.userStatus && targetProps.userStatus.userTier && targetProps.userStatus.userTier.name) || '';

    // If user already has a menu open, read passively without closing their menu
    if (document.querySelectorAll('[role="menu"]').length > 0) {
      return passiveScrapeModelsQuota();
    }

    // Snapshot scroller positions so opening/closing hidden menus can never jump chat scroll
    const scrollSnapshot = [];
    document.querySelectorAll('.overflow-y-auto').forEach((el) => {
      if (el.scrollHeight > el.clientHeight + 8) {
        scrollSnapshot.push([el, el.scrollTop]);
      }
    });

    const origFocus = HTMLElement.prototype.focus;
    const origScrollIntoView = Element.prototype.scrollIntoView;
    HTMLElement.prototype.focus = function (...args) {
      if (isQuotaBlockedFocusTarget(this)) return;
      return origFocus.apply(this, args);
    };
    Element.prototype.scrollIntoView = function () {};

    // Pause MutationObserver during the one-time menu mount to avoid mid-mount reflow ticks
    const mo = window.__AGY_MODAL_OBSERVER__;
    if (mo) {
      try { mo.disconnect(); } catch (e) {}
    }

    // Intercept Redux dispatch during View Usage mount once so future refreshes require ZERO menu mounting
    const store = getQuotaReduxStore();
    const origDispatch = store ? store.dispatch : null;
    if (store && origDispatch && typeof window.__AGY_QUOTA_THUNK__ !== 'function') {
      store.dispatch = function (act) {
        if (typeof window.__AGY_QUOTA_THUNK__ !== 'function' && typeof act === 'function') {
          try {
            if (act.toString().includes('getModelQuota')) {
              window.__AGY_QUOTA_THUNK__ = act;
            }
          } catch (e) {}
        }
        return origDispatch.apply(this, arguments);
      };
    }

    let synced = false;
    try {
      targetProps.setIsOpen(true);
      let vuItem = null;
      for (let i = 0; i < 18; i++) {
        await new Promise((r) => setTimeout(r, 30));
        vuItem = document.querySelector('[data-testid="model-selector-view-usage"]') || Array.from(document.querySelectorAll('[role="menuitem"]')).find((el) => /View\s+Usage/i.test(el.textContent || ''));
        if (vuItem) break;
      }

      if (vuItem) {
        const fk = Object.keys(vuItem).find((k) => k.startsWith('__reactFiber'));
        let vf = fk ? vuItem[fk] : null;
        let subStore = null;
        for (let k = 0; k < 14 && vf; k++) {
          const val = vf.memoizedProps && vf.memoizedProps.value;
          if (val && val.store && typeof val.store.setOpen === 'function') {
            subStore = val.store;
            break;
          }
          vf = vf.return;
        }

        if (subStore) {
          subStore.setOpen(true, { reason: 'trigger-hover' });
        } else {
          vuItem.dispatchEvent(new PointerEvent('pointerenter', { bubbles: true, pointerType: 'mouse' }));
          vuItem.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
        }

        let bestParsed = null;
        for (let i = 0; i < 32; i++) {
          await new Promise((r) => setTimeout(r, 45));
          const panel = document.querySelector('[data-testid="model-quota-panel"]');
          if (panel) {
            const refreshing = panel.querySelector('[data-testid="model-quota-refreshing"]');
            const storeParsed = store ? parseQuotaFromReduxState(store.getState(), fallbackTier) : null;
            if (storeParsed) {
              bestParsed = storeParsed;
              if (!refreshing) break;
            } else {
              const text = panel.textContent || '';
              if (!refreshing && /Weekly\s+limit|5h\s+limit/i.test(text)) {
                const parsed = parseQuotaFromModelsText(panel.innerText || '', fallbackTier);
                if (parsed) {
                  bestParsed = parsed;
                  break;
                }
              }
            }
          } else {
            const usageMenu = Array.from(document.querySelectorAll('[role="menu"]')).find((m) => /Weekly\s+limit|5h\s+limit/i.test(m.textContent || ''));
            if (usageMenu && !/Refreshing/i.test(usageMenu.textContent || '')) {
              const parsed = parseQuotaFromModelsText(usageMenu.innerText || '', fallbackTier);
              if (parsed) {
                bestParsed = parsed;
                break;
              }
            }
          }
        }

        if (bestParsed) {
          saveQuotaCache(bestParsed);
          renderQuotaWidget();
          synced = true;
        }
      }
    } catch (e) {
    } finally {
      if (store && origDispatch) {
        store.dispatch = origDispatch;
      }
      try { targetProps.setIsOpen(false); } catch (e) {}
      for (let i = 0; i < 14; i++) {
        await new Promise((r) => setTimeout(r, 25));
        if (document.querySelectorAll('[role="menu"]').length === 0) break;
        if (i === 6) {
          document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true, cancelable: true }));
        }
      }
      HTMLElement.prototype.focus = origFocus;
      Element.prototype.scrollIntoView = origScrollIntoView;
      for (let i = 0; i < scrollSnapshot.length; i++) {
        const [el, prevTop] = scrollSnapshot[i];
        if (el.isConnected && Math.abs(el.scrollTop - prevTop) > 2) {
          el.scrollTop = prevTop;
        }
      }
      if (mo) {
        const observeRoot = document.body || document.documentElement;
        if (observeRoot) {
          try {
            mo.observe(observeRoot, {
              childList: true,
              subtree: true,
              attributes: true,
              attributeFilter: ['data-has-browser-hole', 'data-browser-hole']
            });
          } catch (e) {}
        }
      }
    }
    return synced;
  }

  async function syncQuotaFromModelsUI(isManual = false) {
    if (window.__AGY_QUOTA_SYNCING__ && (Date.now() - (window.__AGY_QUOTA_SYNC_STARTED_AT__ || 0) < 12000)) {
      return false;
    }
    if (!getState().quotaWidget) return false;

    const existingModal = document.querySelector('.settings-modal-container');
    if (existingModal) {
      window.__AGY_QUOTA_LAST_ATTEMPT_AT__ = Date.now();
      return passiveScrapeModelsQuota();
    }

    // Fast path: if Redux quota thunk is already captured, sync with ZERO menu mount (~10ms, zero stutter)
    if (typeof window.__AGY_QUOTA_THUNK__ === 'function' && getQuotaReduxStore()) {
      window.__AGY_QUOTA_SYNCING__ = true;
      window.__AGY_QUOTA_SYNC_STARTED_AT__ = Date.now();
      const refreshBtn = document.querySelector('#agy-quota-sidebar-widget .agy-q-refresh-btn');
      if (refreshBtn) refreshBtn.classList.add('syncing');
      let fastOk = false;
      try {
        fastOk = await syncQuotaViaReduxThunk();
      } catch (e) {
        fastOk = false;
      } finally {
        if (refreshBtn) refreshBtn.classList.remove('syncing');
        window.__AGY_QUOTA_SYNCING__ = false;
      }
      if (fastOk) {
        window.__AGY_QUOTA_LAST_ATTEMPT_AT__ = Date.now();
        return true;
      }
    }

    // Only defer for active typing/scrolling when we have to fall back to mounting the UI menu
    if (!isManual) {
      const now = Date.now();
      const typingActive = Boolean(window.__AGY_IS_COMPOSING__) || (now - (window.__AGY_LAST_KEYSTROKE_AT__ || 0) < 1800);
      const scrollingActive = now - (window.__AGY_LAST_SCROLL_AT__ || 0) < 900;
      if (typingActive || scrollingActive) {
        if (!window.__AGY_QUOTA_DEFER_TIMER__) {
          window.__AGY_QUOTA_DEFER_TIMER__ = setTimeout(() => {
            window.__AGY_QUOTA_DEFER_TIMER__ = null;
            syncQuotaFromModelsUI(false);
          }, 1900);
        }
        return false;
      }
    }

    if (window.__AGY_QUOTA_DEFER_TIMER__) {
      clearTimeout(window.__AGY_QUOTA_DEFER_TIMER__);
      window.__AGY_QUOTA_DEFER_TIMER__ = null;
    }
    window.__AGY_QUOTA_LAST_ATTEMPT_AT__ = Date.now();

    window.__AGY_QUOTA_SYNCING__ = true;
    window.__AGY_QUOTA_SYNC_STARTED_AT__ = Date.now();
    const refreshBtn = document.querySelector('#agy-quota-sidebar-widget .agy-q-refresh-btn');
    if (refreshBtn) refreshBtn.classList.add('syncing');

    const prevFocus = document.activeElement;
    document.body && document.body.classList.add('agy-quota-silent-sync');

    let synced = false;
    try {
      // Primary one-time bootstrap: read from View Usage and capture the official Redux thunk
      synced = await syncQuotaFromViewUsage();

      // Fallback: Settings -> Models only if composer model selector isn't mounted on this page
      if (!synced && !document.querySelector('[data-testid="model-selector-trigger"]')) {
        const sidebars = Array.from(document.querySelectorAll('[data-testid="sidebar-split"] > :first-child, aside, [data-sidebar="true"], .bg-sidebar'));
        let settingsSpan = null;
        for (const sb of sidebars) {
          settingsSpan = Array.from(sb.querySelectorAll('span')).find((s) => s.textContent?.trim() === 'Settings');
          if (settingsSpan) break;
        }
        if (!settingsSpan) {
          settingsSpan = Array.from(document.querySelectorAll('span')).find((s) => s.textContent?.trim() === 'Settings') || null;
        }
        const settingsBtn = settingsSpan ? (settingsSpan.closest('a, button, div[role="button"]') || settingsSpan.parentElement) : null;
        if (settingsBtn) {
          settingsBtn.click();
        } else {
          document.dispatchEvent(new KeyboardEvent('keydown', { key: ',', code: 'Comma', ctrlKey: true, bubbles: true, cancelable: true }));
        }
        let modal = null;
        for (let i = 0; i < 24; i++) {
          await new Promise((r) => setTimeout(r, 50));
          modal = document.querySelector('.settings-modal-container');
          if (modal) break;
        }
        if (modal) {
          const modelsItem = Array.from(modal.querySelectorAll('button, a, div[role="button"], span')).find((el) => el.textContent?.trim() === 'Models');
          const modelsBtn = modelsItem ? (modelsItem.closest('button, a, div[role="button"]') || modelsItem) : null;
          if (modelsBtn) modelsBtn.click();

          for (let i = 0; i < 30; i++) {
            await new Promise((r) => setTimeout(r, 60));
            let parsed = parseQuotaFromModelsText(modal.innerText || '');
            if (parsed) {
              await new Promise((r) => setTimeout(r, 240));
              const refreshed = parseQuotaFromModelsText(modal.innerText || '');
              if (refreshed) parsed = refreshed;
              saveQuotaCache(parsed);
              renderQuotaWidget();
              synced = true;
              break;
            }
          }

          const sr = modal.getBoundingClientRect();
          const closeBtn = Array.from(modal.querySelectorAll('button')).find((b) => {
            const aria = (b.getAttribute('aria-label') || '').toLowerCase();
            if (aria.includes('close')) return true;
            const r = b.getBoundingClientRect();
            return r.width > 0 && r.height > 0 && (r.top - sr.top) < 64 && (sr.right - r.right) < 64;
          });
          if (closeBtn) {
            closeBtn.click();
          } else {
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true, cancelable: true }));
          }
          for (let i = 0; i < 16; i++) {
            await new Promise((r) => setTimeout(r, 40));
            if (!document.querySelector('.settings-modal-container')) break;
            if (i === 7) {
              document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true, cancelable: true }));
            }
          }
        }
      }
    } catch (e) {
    } finally {
      document.body && document.body.classList.remove('agy-quota-silent-sync');
      if (refreshBtn) refreshBtn.classList.remove('syncing');
      window.__AGY_QUOTA_SYNCING__ = false;
      if (!synced) {
        // Retry quickly (~3s) if boot/UI wasn't ready yet instead of waiting a full 30s
        window.__AGY_QUOTA_LAST_ATTEMPT_AT__ = Date.now() - 27000;
      } else {
        window.__AGY_QUOTA_LAST_ATTEMPT_AT__ = Date.now();
      }
      if (prevFocus && prevFocus !== document.body && prevFocus.isConnected && document.activeElement !== prevFocus && typeof prevFocus.focus === 'function') {
        try { prevFocus.focus({ preventScroll: true }); } catch (e) {}
      }
    }
    return synced;
  }

  function positionQuotaWidget() {
    const widget = document.getElementById('agy-quota-sidebar-widget');
    if (!widget) return;
    if (!getState().quotaWidget) {
      widget.classList.add('agy-q-hidden');
      return;
    }

    const shell = findActiveShell();
    const comp = (shell && shell.querySelector('.surface-composer')) || document.querySelector('.surface-composer');
    if (!comp) {
      widget.classList.add('agy-q-hidden');
      return;
    }
    const compRect = comp.getBoundingClientRect();
    if (compRect.width < 120 || compRect.height < 20) {
      widget.classList.add('agy-q-hidden');
      return;
    }

    // Respect right-side split browser hole or artifact side panel so we never overlap them
    let rightBound = window.innerWidth;
    if (shell) {
      const holeEl = shell.querySelector('[data-browser-hole]:not([data-browser-hole="false"])');
      if (holeEl) {
        const hr = holeEl.getBoundingClientRect();
        if (hr.width > 24 && hr.left > compRect.right - 20) {
          rightBound = Math.min(rightBound, hr.left);
        }
      }
      const sideBody = shell.querySelector('[data-side-panel-body="true"]');
      if (sideBody && sideBody.children.length > 0) {
        const sr = sideBody.getBoundingClientRect();
        if (sr.width > 24 && sr.left > compRect.right - 20) {
          rightBound = Math.min(rightBound, sr.left);
        }
      }
    }

    const gap = 12;
    const edgePad = 14;
    const availRight = rightBound - compRect.right - gap - edgePad;
    if (availRight < 175) {
      widget.classList.add('agy-q-hidden');
      return;
    }

    const cardWidth = Math.min(238, Math.max(185, Math.floor(availRight)));
    const leftPx = Math.round(compRect.right + gap);
    const bottomPx = Math.max(12, Math.round(window.innerHeight - compRect.bottom));

    widget.classList.remove('agy-q-hidden');
    const posKey = `${leftPx}:${bottomPx}:${cardWidth}`;
    if (widget.dataset.agyPos !== posKey) {
      widget.dataset.agyPos = posKey;
      widget.style.left = `${leftPx}px`;
      widget.style.bottom = `${bottomPx}px`;
      widget.style.top = 'auto';
      widget.style.right = 'auto';
      widget.style.width = `${cardWidth}px`;
    }
  }

  function ensureInitialQuotaSync() {
    const cached = readQuotaCache();
    if (cached && cached.updatedAtMs && !window.__AGY_QUOTA_LAST_ATTEMPT_AT__) {
      window.__AGY_QUOTA_LAST_ATTEMPT_AT__ = cached.updatedAtMs;
    }
    if (!window.__AGY_QUOTA_INITIAL_SYNCED__ && document.querySelector('[data-testid="model-selector-trigger"]')) {
      window.__AGY_QUOTA_INITIAL_SYNCED__ = true;
      if (!cached || Date.now() - (cached.updatedAtMs || 0) >= 25 * 1000) {
        setTimeout(() => {
          syncQuotaFromModelsUI(false);
        }, 350);
      }
    }
  }

  function injectSidebarQuotaWidget() {
    if (!getState().quotaWidget) {
      const existing = document.getElementById('agy-quota-sidebar-widget');
      if (existing) existing.remove();
      return;
    }

    let widget = document.getElementById('agy-quota-sidebar-widget');
    if (widget) {
      positionQuotaWidget();
      ensureInitialQuotaSync();
      return;
    }

    const host = document.body || document.documentElement;
    if (!host) return;

    const collapsed = localStorage.getItem(STORAGE_QUOTA_COLLAPSED) === '1';
    widget = document.createElement('div');
    widget.id = 'agy-quota-sidebar-widget';
    if (collapsed) widget.classList.add('agy-q-collapsed');
    widget.innerHTML = `
      <div class="agy-q-hdr">
        <div class="agy-q-title">
          <span>Quota</span>
          <span class="agy-q-tier" style="display:none;"></span>
        </div>
        <div class="agy-q-actions">
          <button type="button" class="agy-q-icon-btn agy-q-refresh-btn" title="Đồng bộ ngay từ View Usage" aria-label="Đồng bộ Quota">
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>
          </button>
          <button type="button" class="agy-q-icon-btn agy-q-toggle-btn" title="Thu gọn / Mở rộng" aria-label="Thu gọn Quota">
            <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="transform:${collapsed ? 'rotate(-90deg)' : 'rotate(0deg)'};transition:transform 0.15s ease;"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
        </div>
      </div>
      <div class="agy-q-body"></div>
    `;

    host.appendChild(widget);

    const refreshBtn = widget.querySelector('.agy-q-refresh-btn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        syncQuotaFromModelsUI(true);
      });
    }
    const toggleBtn = widget.querySelector('.agy-q-toggle-btn');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const isCollapsed = widget.classList.toggle('agy-q-collapsed');
        localStorage.setItem(STORAGE_QUOTA_COLLAPSED, isCollapsed ? '1' : '0');
        const svg = toggleBtn.querySelector('svg');
        if (svg) svg.style.transform = isCollapsed ? 'rotate(-90deg)' : 'rotate(0deg)';
      });
    }

    renderQuotaWidget();
    positionQuotaWidget();
    ensureInitialQuotaSync();
  }
  window.__ANTIGRAVITY_SYNC_QUOTA__ = (isManual = true) => syncQuotaFromModelsUI(Boolean(isManual));

  function injectSettingsModalButton() {
    const modal = document.querySelector('.settings-modal-container');
    if (!modal || document.getElementById('agy-custom-theme-settings-btn')) return;

    const headers = Array.from(modal.querySelectorAll('h2, h3'));
    const appearanceHeader = headers.find(h => h.textContent?.trim() === 'Appearance');
    if (!appearanceHeader) return;

    let targetContainer = appearanceHeader.parentElement;
    while (targetContainer && !targetContainer.className.includes('justify-between') && targetContainer !== modal) {
      targetContainer = targetContainer.parentElement;
    }

    if (!targetContainer || !targetContainer.parentNode) return;

    Array.from(targetContainer.parentNode.children).forEach(child => {
      if (child.id === 'agy-custom-theme-settings-btn') child.remove();
    });

    const btn = document.createElement('button');
    btn.id = 'agy-custom-theme-settings-btn';
    btn.type = 'button';
    btn.className = 'select-none rounded px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer text-white';
    btn.style.cssText = 'background: linear-gradient(135deg, #e08e55 0%, #b45309 100%); border: 1px solid rgba(251, 191, 36, 0.4); box-shadow: 0 2px 10px rgba(224, 142, 85, 0.3); margin-top: 8px; margin-bottom: 8px; display: inline-flex; align-items: center; gap: 6px;';
    btn.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>
      <span>Mở Trình tùy biến giao diện</span>
    `;

    targetContainer.parentNode.insertBefore(btn, targetContainer.nextSibling);

    btn.addEventListener('click', () => {
      window.__ANTIGRAVITY_OPEN_THEME_MODAL__();
    });
  }

  function hookSidebarScroll() {
    if (!window.__AGY_SCROLL_AC__) return;
    const scrollers = document.querySelectorAll('.agy-shell .bg-sidebar .overflow-y-auto');
    scrollers.forEach(sc => {
      if (sc.dataset.agyScrollBound) return;
      sc.dataset.agyScrollBound = '1';
      const sync = () => sc.classList.toggle('agy-scrolled', sc.scrollTop > 2);
      sync();
      sc.addEventListener('scroll', sync, { passive: true, signal: window.__AGY_SCROLL_AC__.signal });
    });
  }

  function syncShellMetrics() {
    const shell = findActiveShell();
    if (!shell) return;
    const split = shell.querySelector('[data-testid="sidebar-split"]');
    const sidebarPane = split ? split.firstElementChild : null;
    const titleBar = shell.querySelector('[class*="@container/titlebar"]');
    const sw = sidebarPane ? Math.round(sidebarPane.getBoundingClientRect().width) : 0;
    const shellRect = shell.getBoundingClientRect();
    const hdrBottom = titleBar ? Math.round(titleBar.getBoundingClientRect().bottom - shellRect.top) : 35;
    shell.style.setProperty('--agy-sidebar-w', sw + 'px');
    shell.style.setProperty('--agy-hdr-h', hdrBottom + 'px');
    if (typeof positionQuotaWidget === 'function') positionQuotaWidget();

    const hasHoleAttr = document.body.getAttribute('data-has-browser-hole') === 'true';
    const holeEl = hasHoleAttr ? shell.querySelector('[data-browser-hole]:not([data-browser-hole="false"])') : null;
    if (holeEl) {
      if (window.__AGY_SHELL_RO__ && window.__AGY_HOLE_EL__ !== holeEl) {
        try { window.__AGY_SHELL_RO__.observe(holeEl); } catch (e) {}
        window.__AGY_HOLE_EL__ = holeEl;
      }
      const hRect = holeEl.getBoundingClientRect();
      if (hRect.width > 1 && hRect.height > 1) {
        const l = Math.max(0, Math.round(hRect.left - shellRect.left));
        const t = Math.max(0, Math.round(hRect.top - shellRect.top));
        const r = Math.max(l, Math.round(hRect.right - shellRect.left));
        const b = Math.max(t, Math.round(hRect.bottom - shellRect.top));
        shell.style.setProperty(
          '--agy-hole-clip',
          `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${l}px ${t}px, ${r}px ${t}px, ${r}px ${b}px, ${l}px ${b}px, ${l}px ${t}px)`
        );
        shell.dataset.agyHoleActive = '1';
        delete shell.dataset.agySideGlass;
        return;
      }
    }
    window.__AGY_HOLE_EL__ = null;
    delete shell.dataset.agyHoleActive;
    shell.style.removeProperty('--agy-hole-clip');

    const sideBody = shell.querySelector('[data-side-panel-body="true"]');
    if (sideBody) {
      if (window.__AGY_SHELL_RO__ && window.__AGY_SIDE_EL__ !== sideBody) {
        try { window.__AGY_SHELL_RO__.observe(sideBody); } catch (e) {}
        window.__AGY_SIDE_EL__ = sideBody;
      }
      const sRect = sideBody.getBoundingClientRect();
      const hasContent = sideBody.children.length > 0;
      if (hasContent && sRect.width > 24 && sRect.height > 24 && sRect.left < shellRect.right - 8 && sRect.right > shellRect.left + 8) {
        const sl = Math.max(sw, Math.round(sRect.left - shellRect.left));
        const st = Math.max(hdrBottom, Math.round(sRect.top - shellRect.top));
        const sr = Math.min(Math.round(shellRect.width), Math.max(sl, Math.round(sRect.right - shellRect.left)));
        const sb = Math.min(Math.round(shellRect.height), Math.max(st, Math.round(sRect.bottom - shellRect.top)));
        if (sr - sl > 20 && sb - st > 20) {
          shell.style.setProperty('--agy-side-l', sl + 'px');
          shell.style.setProperty('--agy-side-t', st + 'px');
          shell.style.setProperty('--agy-side-r', sr + 'px');
          shell.style.setProperty('--agy-side-b', sb + 'px');
          shell.dataset.agySideGlass = '1';
          return;
        }
      }
    }
    delete shell.dataset.agySideGlass;
  }

  function hookShellMetrics() {
    const shell = findActiveShell();
    if (!shell) return;
    if (!shell.dataset.agyTboMounted) {
      shell.dataset.agyTboMounted = '1';
      scheduleTitleBarSync();
    }
    if (!window.__AGY_SHELL_RO__ && typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(syncShellMetrics);
      ro.observe(shell);
      const sidebarPane = shell.querySelector('[data-testid="sidebar-split"]')?.firstElementChild;
      if (sidebarPane) ro.observe(sidebarPane);
      const compEl = shell.querySelector('.surface-composer');
      if (compEl) {
        ro.observe(compEl);
        window.__AGY_COMP_EL__ = compEl;
      }
      window.__AGY_SHELL_RO__ = ro;
    } else if (window.__AGY_SHELL_RO__) {
      const compEl = shell.querySelector('.surface-composer');
      if (compEl && window.__AGY_COMP_EL__ !== compEl) {
        try { window.__AGY_SHELL_RO__.observe(compEl); } catch (e) {}
        window.__AGY_COMP_EL__ = compEl;
      }
    }
    if (!shell.dataset.agyMetricsSynced) {
      shell.dataset.agyMetricsSynced = '1';
      syncShellMetrics();
    }
  }

  function pickTawaGreeting() {
    const st = getState();
    const customList = Array.isArray(st.customGreetings) ? st.customGreetings.filter(Boolean) : [];
    const pool = customList.length > 0 ? customList : DEFAULT_CUSTOM_GREETINGS;
    if (!pool.length) return '';
    const prev = window.__AGY_LAST_GREETING__;
    const choices = pool.length > 1 ? pool.filter(s => s !== prev) : pool;
    const picked = choices[Math.floor(Math.random() * choices.length)] || pool[0];
    window.__AGY_LAST_GREETING__ = picked;
    return picked;
  }

  function syncEmptyGreeting(stOverride) {
    const st = stOverride || getState();
    const shell = findActiveShell();
    if (!shell) return;
    const hasCustom = Array.isArray(st.customGreetings) && st.customGreetings.some(Boolean);
    if (!st.tawaGreeting || (!hasCustom && !DEFAULT_CUSTOM_GREETINGS.length)) {
      shell.querySelectorAll('[data-agy-greeting]').forEach((el) => {
        el.removeAttribute('data-agy-greeting');
        delete el.dataset.agyGreetingOrig;
      });
      return;
    }
    const root = shell.querySelector('[data-main-content-body="true"]') || shell;
    const hasChat = Boolean(root.querySelector('[data-testid="agent-response"], .agy-user-bubble-frame'));
    if (hasChat) {
      window.__AGY_GREETING_NEED_FRESH__ = true;
      return;
    }
    const candidates = root.querySelectorAll('h1, h2, h3, p, div, span');
    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (el.children.length > 0) continue;
      if (el.closest('.surface-composer, [data-testid="agent-response"], .agy-user-bubble-frame, .settings-modal-container, #agy-custom-theme-modal-backdrop, .bg-sidebar, [class*="@container/titlebar"], pre, code, button, input, textarea')) {
        continue;
      }
      const txt = (el.textContent || '').trim();
      if (!txt || txt.length > 85) continue;
      if (!GREETING_RX.test(txt)) continue;
      if (!el.hasAttribute('data-agy-greeting') || window.__AGY_GREETING_NEED_FRESH__ || el.dataset.agyGreetingOrig !== txt) {
        el.dataset.agyGreetingOrig = txt;
        el.setAttribute('data-agy-greeting', pickTawaGreeting());
        window.__AGY_GREETING_NEED_FRESH__ = false;
      }
      break;
    }
  }

  function tick() {
    const activeShell = findActiveShell();
    if (activeShell) {
      const liveLayer = document.getElementById('agy-live-bg-layer');
      if (!liveLayer || liveLayer.tagName !== 'AGY-LIVE-BG' || liveLayer.parentElement !== activeShell) {
        applyTheme();
      }
    }
    injectMainSidebarButton();
    injectSidebarQuotaWidget();
    injectSettingsModalButton();
    passiveScrapeModelsQuota();
    hookSidebarScroll();
    hookShellMetrics();
    syncEmptyGreeting();
  }

  function scheduleTick(mutations) {
    if (Array.isArray(mutations) && mutations.length > 0) {
      let hasRelevantMutation = false;
      for (let i = 0; i < mutations.length; i++) {
        const m = mutations[i];
        if (m.type === 'attributes') {
          hasRelevantMutation = true;
          break;
        }
        const t = m.target;
        const el = t && t.nodeType === 1 ? t : t && t.parentElement;
        if (!el || !el.closest) {
          hasRelevantMutation = true;
          break;
        }
        // Ignore pure text/typing mutations inside the composer or quota card so typing never triggers layout reflow
        if (el.closest('#agy-quota-sidebar-widget')) continue;
        if (el.closest('.surface-composer [contenteditable="true"], .surface-composer textarea')) continue;
        hasRelevantMutation = true;
        break;
      }
      if (!hasRelevantMutation) return;
    }
    if (window.__AGY_TICK_TIMER__) return;
    window.__AGY_TICK_TIMER__ = setTimeout(() => {
      window.__AGY_TICK_TIMER__ = 0;
      if (window.__AGY_TICK_RAF__) return;
      window.__AGY_TICK_RAF__ = requestAnimationFrame(() => {
        window.__AGY_TICK_RAF__ = 0;
        tick();
      });
    }, 120);
  }

  clearTitleBarTimers();
  stopVideoWatchdog();
  if (getState().wpEnabled && getState().wpMode === 'video') {
    ensureVideoWatchdog();
  }
  if (window.__AGY_TICK_TIMER__) {
    clearTimeout(window.__AGY_TICK_TIMER__);
    window.__AGY_TICK_TIMER__ = 0;
  }
  if (window.__AGY_QUOTA_DEFER_TIMER__) {
    clearTimeout(window.__AGY_QUOTA_DEFER_TIMER__);
    window.__AGY_QUOTA_DEFER_TIMER__ = null;
  }
  if (window.__AGY_TICK_RAF__) {
    cancelAnimationFrame(window.__AGY_TICK_RAF__);
    window.__AGY_TICK_RAF__ = 0;
  }
  if (window.__AGY_SHELL_RO__) {
    try { window.__AGY_SHELL_RO__.disconnect(); } catch (e) {}
    window.__AGY_SHELL_RO__ = null;
  }
  window.__AGY_COMP_EL__ = null;
  if (window.__AGY_SCROLL_AC__) {
    try { window.__AGY_SCROLL_AC__.abort(); } catch (e) {}
  }
  window.__AGY_IS_COMPOSING__ = false;
  window.__AGY_SCROLL_AC__ = new AbortController();
  if (window.__AGY_POST_PROMPT_QUOTA_TIMER__) {
    clearTimeout(window.__AGY_POST_PROMPT_QUOTA_TIMER__);
    window.__AGY_POST_PROMPT_QUOTA_TIMER__ = null;
  }
  document.addEventListener('compositionstart', () => {
    window.__AGY_IS_COMPOSING__ = true;
    window.__AGY_LAST_KEYSTROKE_AT__ = Date.now();
  }, { capture: true, signal: window.__AGY_SCROLL_AC__.signal });
  document.addEventListener('compositionend', () => {
    window.__AGY_IS_COMPOSING__ = false;
    window.__AGY_LAST_KEYSTROKE_AT__ = Date.now();
  }, { capture: true, signal: window.__AGY_SCROLL_AC__.signal });
  document.addEventListener('compositioncancel', () => {
    window.__AGY_IS_COMPOSING__ = false;
  }, { capture: true, signal: window.__AGY_SCROLL_AC__.signal });
  window.addEventListener('blur', () => {
    window.__AGY_IS_COMPOSING__ = false;
  }, { signal: window.__AGY_SCROLL_AC__.signal });
  document.addEventListener('input', () => {
    window.__AGY_LAST_KEYSTROKE_AT__ = Date.now();
  }, { capture: true, signal: window.__AGY_SCROLL_AC__.signal });
  document.addEventListener('scroll', () => {
    window.__AGY_LAST_SCROLL_AT__ = Date.now();
  }, { capture: true, passive: true, signal: window.__AGY_SCROLL_AC__.signal });
  document.addEventListener('keydown', () => {
    window.__AGY_LAST_KEYSTROKE_AT__ = Date.now();
  }, { capture: true, signal: window.__AGY_SCROLL_AC__.signal });
  window.addEventListener('load', () => scheduleTitleBarSync(), { signal: window.__AGY_SCROLL_AC__.signal });
  window.addEventListener('focus', () => {
    syncTitleBarOverlay();
    const v = document.getElementById('agy-live-bg-video');
    const st = getState();
    if (v && st.wpEnabled && st.wpMode === 'video' && v.getAttribute('data-src') && v.paused) {
      v.play().catch(() => {});
    }
  }, { signal: window.__AGY_SCROLL_AC__.signal });
  document.addEventListener('visibilitychange', () => {
    const v = document.getElementById('agy-live-bg-video');
    const st = getState();
    if (document.hidden) {
      if (v && !v.paused) v.pause();
    } else {
      syncTitleBarOverlay();
      if (v && st.wpEnabled && st.wpMode === 'video' && v.getAttribute('data-src')) {
        v.play().catch(() => {});
      }
    }
  }, { signal: window.__AGY_SCROLL_AC__.signal });
  document.querySelectorAll('[data-agy-scroll-bound]').forEach(el => delete el.dataset.agyScrollBound);
  document.querySelectorAll('[data-agy-tbo-mounted]').forEach(el => delete el.dataset.agyTboMounted);
  if (window.__AGY_QUOTA_TIMER__) {
    clearInterval(window.__AGY_QUOTA_TIMER__);
    window.__AGY_QUOTA_TIMER__ = 0;
  }
  const staleQuotaWidget = document.getElementById('agy-quota-sidebar-widget');
  if (staleQuotaWidget) staleQuotaWidget.remove();
  const staleRgbFrame = document.getElementById('agy-screen-rgb-frame');
  if (staleRgbFrame) staleRgbFrame.remove();
  try {
    if (window.__AGY_TASK_AUDIO__) {
      window.__AGY_TASK_AUDIO__.pause();
      window.__AGY_TASK_AUDIO__ = null;
    }
    window.__ANTIGRAVITY_TEST_TASK_VOICE__ = undefined;
    try { delete window.__ANTIGRAVITY_TEST_TASK_VOICE__; } catch (err) {}
  } catch (e) {}
  const staleBackdrop = document.getElementById('agy-custom-theme-modal-backdrop');
  if (staleBackdrop) staleBackdrop.remove();
  const staleSidebarBtn = document.getElementById('agy-custom-theme-sidebar-btn');
  if (staleSidebarBtn) staleSidebarBtn.remove();
  const staleSettingsBtn = document.getElementById('agy-custom-theme-settings-btn');
  if (staleSettingsBtn) staleSettingsBtn.remove();

  window.__AGY_HOLE_EL__ = null;
  if (window.__AGY_MODAL_OBSERVER__) {
    window.__AGY_MODAL_OBSERVER__.disconnect();
  }
  window.__AGY_MODAL_OBSERVER__ = new MutationObserver(scheduleTick);
  const observeRoot = document.body || document.documentElement;
  if (observeRoot) {
    window.__AGY_MODAL_OBSERVER__.observe(observeRoot, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-has-browser-hole', 'data-browser-hole']
    });
  }
  window.addEventListener('resize', () => positionQuotaWidget(), { passive: true, signal: window.__AGY_SCROLL_AC__.signal });
  window.__AGY_QUOTA_TIMER__ = setInterval(() => {
    if (!getState().quotaWidget) return;
    renderQuotaWidget();
    positionQuotaWidget();
    const lastAttempt = window.__AGY_QUOTA_LAST_ATTEMPT_AT__ || 0;
    if (Date.now() - lastAttempt >= 30 * 1000) {
      syncQuotaFromModelsUI(false);
    }
  }, 5000);
  tick();

  return 'Bộ máy tùy biến giao diện Antigravity đã sẵn sàng!';
})();
