/* V.F appearance studio: device-local typography and personal photo skins. */
(() => {
  'use strict';

  const STORAGE_KEY = 'vf-appearance-v1';
  const FONTS = Object.freeze({
    original: {
      label: 'V.F Original · Clean',
      css: 'system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif'
    },
    modern: {
      label: 'Future · Space Grotesk',
      css: '"Space Grotesk",system-ui,sans-serif',
      url: 'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap'
    },
    elegant: {
      label: 'Elegant · Playfair Display',
      css: '"Playfair Display",Georgia,serif',
      url: 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&display=swap'
    },
    headline: {
      label: 'Cinema · Oswald',
      css: '"Oswald","Arial Narrow",sans-serif',
      url: 'https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600;700&display=swap'
    },
    friendly: {
      label: 'Friendly · Nunito',
      css: '"Nunito","Trebuchet MS",sans-serif',
      url: 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800&display=swap'
    },
    digital: {
      label: 'Digital · JetBrains Mono',
      css: '"JetBrains Mono","Courier New",monospace',
      url: 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&display=swap'
    }
  });
  const MODES = Object.freeze({
    cinematic: 'Cinematic · Moody film',
    neon: 'Neon · Electric glow',
    comic: 'Comic Pop · Bold outlines',
    dreamy: 'Dreamy · Soft colors'
  });
  // Presets emphasize readability on dark video cards; the original V.F logo stays unchanged.
  const PALETTES = Object.freeze({
    photo: {label:'Match my photo', bg:'#0c0b19', accent:null, glow:null},
    violet: {label:'Royal Violet', bg:'#111020', accent:'#c5a0ff', glow:'#8ed7ff'},
    ocean: {label:'Deep Ocean', bg:'#061c2d', accent:'#48d8f2', glow:'#7ec6ff'},
    sapphire: {label:'Electric Blue', bg:'#08152b', accent:'#74aaff', glow:'#4be7ff'},
    emerald: {label:'Emerald City', bg:'#071d19', accent:'#68e6ab', glow:'#73e2cd'},
    ruby: {label:'Ruby Night', bg:'#250b18', accent:'#ff7698', glow:'#ffb38a'},
    sunset: {label:'Sunset Gold', bg:'#291622', accent:'#ffb66c', glow:'#ff7fa3'},
    gold: {label:'Gold Luxe', bg:'#1a180f', accent:'#e9c772', glow:'#f6df99'},
    rose: {label:'Rose Quartz', bg:'#211222', accent:'#f8a3d0', glow:'#dbc0ff'},
    teal: {label:'Teal Aurora', bg:'#081e27', accent:'#56e0d5', glow:'#88b4ff'},
    crimson: {label:'Crimson Steel', bg:'#210e16', accent:'#f28283', glow:'#c1b3ff'},
    copper: {label:'Copper Glow', bg:'#201711', accent:'#dba374', glow:'#f2d1a2'},
    lavender: {label:'Lavender Sky', bg:'#191529', accent:'#ceb3ff', glow:'#a9dcff'},
    mint: {label:'Mint Fresh', bg:'#0e211c', accent:'#adf3c1', glow:'#7fe3d8'},
    amber: {label:'Amber Energy', bg:'#26190e', accent:'#ffd074', glow:'#ff9d68'},
    ice: {label:'Arctic Ice', bg:'#0c1d2c', accent:'#a5ecff', glow:'#bee0ff'},
    cyber: {label:'Cyberpunk', bg:'#160d2c', accent:'#fa93f7', glow:'#82f4ea'},
    monochrome: {label:'Silver Noir', bg:'#12141a', accent:'#d3d8e8', glow:'#a8b4c6'},
    custom: {label:'Custom Colors', bg:null, accent:null, glow:null}
  });
  const defaults = () => ({ font: 'original', mode: 'cinematic', image: null,
    accent: '#d1a3ff', glow: '#67dbe2', visibility: 85,
    palette:'photo',themeBg:'#0c0b19',themeAccent:'#d1a3ff',themeGlow:'#67dbe2',
    cardBg:null,cardTitle:null,cardMeta:null,bannerImage:null });
  const validImage = data => typeof data === 'string' &&
    /^data:image\/(?:webp|jpeg|png);base64,[a-zA-Z0-9+/=]+$/.test(data) &&
    data.length < 2500000;
  const validColor = value => typeof value === 'string' &&
    /^#[0-9a-f]{6}$/i.test(value);

  function validated(raw) {
    const value = raw && typeof raw === 'object' ? raw : {};
    return {
      font: Object.hasOwn(FONTS, value.font) ? value.font : 'original',
      mode: Object.hasOwn(MODES, value.mode) ? value.mode : 'cinematic',
      image: validImage(value.image) ? value.image : null,
      accent: validColor(value.accent) ? value.accent : '#d1a3ff',
      glow: validColor(value.glow) ? value.glow : '#67dbe2',
      visibility: Number.isFinite(value.visibility) ?
        Math.max(20, Math.min(100, Math.round(value.visibility / 5) * 5)) : 85,
      palette: Object.hasOwn(PALETTES,value.palette) ? value.palette : 'photo',
      themeBg: validColor(value.themeBg) ? value.themeBg : '#0c0b19',
      themeAccent: validColor(value.themeAccent) ? value.themeAccent : '#d1a3ff',
      themeGlow: validColor(value.themeGlow) ? value.themeGlow : '#67dbe2',
      cardBg: validColor(value.cardBg) ? value.cardBg : null,
      cardTitle: validColor(value.cardTitle) ? value.cardTitle : null,
      cardMeta: validColor(value.cardMeta) ? value.cardMeta : null,
      bannerImage: validImage(value.bannerImage) ? value.bannerImage : null
    };
  }
  function read() {
    try { return validated(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')); }
    catch { return defaults(); }
  }
  let state = read();
  let fontSelect = null, modeSelect = null, status = null, hasPhoto = null;
  let strengthSlider = null, strengthLabel = null;
  let paletteButtons = null, bgPicker = null, accentPicker = null, glowPicker = null;
  let cardBgPicker=null, cardTitlePicker=null, cardMetaPicker=null, cardSample=null;
  const loadedFonts = new Set();

  function loadFont(font) {
    const entry = FONTS[font];
    if (!entry?.url || loadedFonts.has(font)) return;
    loadedFonts.add(font);
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = entry.url;
    link.dataset.vfFont = font;
    document.head.append(link);
  }
  function blendHex(first,second,weight) {
    const a=first.slice(1).match(/../g).map(v=>parseInt(v,16));
    const b=second.slice(1).match(/../g).map(v=>parseInt(v,16));
    return '#'+a.map((v,i)=>Math.round(v*(1-weight)+b[i]*weight)
      .toString(16).padStart(2,'0')).join('');
  }
  function prefersDarkLetters(bg) {
    const rgb=bg.slice(1).match(/../g).map(v=>parseInt(v,16)/255);
    const linear=rgb.map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
    return linear[0]*0.2126+linear[1]*0.7152+linear[2]*0.0722>0.18;
  }
  function apply() {
    const root = document.documentElement;
    const entry = FONTS[state.font] || FONTS.original;
    root.style.setProperty('--vf-user-font', entry.css);
    const chosen = PALETTES[state.palette] || PALETTES.photo;
    const colors = state.palette === 'custom' ?
      {bg:state.themeBg,accent:state.themeAccent,glow:state.themeGlow} :
      state.palette === 'photo' ?
      {bg:'#0c0b19',accent:state.accent,glow:state.glow} : chosen;
    root.style.setProperty('--vf-theme-bg', colors.bg);
    root.style.setProperty('--vf-theme-accent', colors.accent);
    root.style.setProperty('--vf-theme-glow', colors.glow);
    root.style.setProperty('--vf-skin-accent', colors.accent);
    root.style.setProperty('--vf-skin-glow', colors.glow);
    const panelBg=state.cardBg || blendHex(colors.bg,colors.accent,0.24);
    const useDark= prefersDarkLetters(panelBg);
    const titleColor=state.cardTitle || (useDark?'#101422':'#f9f8ff');
    const detailColor=state.cardMeta || (useDark?'#28364b':'#dbe1f3');
    root.style.setProperty('--vf-card-info-bg',panelBg);
    root.style.setProperty('--vf-card-title-color',titleColor);
    root.style.setProperty('--vf-card-detail-color',detailColor);
    // Lower image visibility increases the protective dark overlay.
    // At the new 85% default, the uploaded photo remains easy to recognize.
    const hidden = 100 - state.visibility;
    root.style.setProperty('--vf-skin-overlay-strong', (0.12 + hidden * 0.007).toFixed(3));
    root.style.setProperty('--vf-skin-overlay-soft', (0.06 + hidden * 0.006).toFixed(3));
    root.classList.toggle('vf-has-skin', Boolean(state.image));
    root.classList.toggle('vf-has-banner',Boolean(state.bannerImage));
    if(state.bannerImage){
      root.style.setProperty('--vf-banner-image','url("'+state.bannerImage+'")');
    }else{
      root.style.removeProperty('--vf-banner-image');
    }
    for (const name of Object.keys(MODES)) root.classList.remove('vf-skin-' + name);
    if (state.image) {
      // Validated data URLs only; never inject user-entered CSS.
      root.style.setProperty('--vf-skin-image', 'url("' + state.image + '")');
      root.classList.add('vf-skin-' + state.mode);
    } else {
      root.style.removeProperty('--vf-skin-image');
    }
    loadFont(state.font);
    if (fontSelect) fontSelect.value = state.font;
    if (modeSelect) modeSelect.value = state.mode;
    if (strengthSlider) strengthSlider.value = String(state.visibility);
    if (strengthLabel) strengthLabel.textContent = state.visibility + '%';
    if (hasPhoto) hasPhoto.textContent = state.image ?
      'Personal skin active on this device' : 'No photo selected · V.F original background';
    if (paletteButtons) {
      for (const button of paletteButtons.children) {
        button.setAttribute('aria-pressed', String(button.dataset.palette === state.palette));
      }
    }
    if(bgPicker) bgPicker.value = colors.bg;
    if(accentPicker) accentPicker.value = colors.accent;
    if(glowPicker) glowPicker.value = colors.glow;
    if(cardBgPicker) cardBgPicker.value = panelBg;
    if(cardTitlePicker) cardTitlePicker.value = titleColor;
    if(cardMetaPicker) cardMetaPicker.value = detailColor;
    if(cardSample){
      cardSample.style.backgroundColor=panelBg;
      cardSample.querySelector('strong').style.color=titleColor;
      cardSample.querySelector('small').style.color=detailColor;
    }
  }
  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  }
  function notice(text) {
    if (status) status.textContent = text;
  }
  function change(patch, description) {
    state = validated({ ...state, ...patch });
    apply();
    notice(persist() ? description : description + ' (saving is blocked by this browser)');
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const hi = Math.max(r, g, b), lo = Math.min(r, g, b), diff = hi - lo;
    let h = 0;
    if (diff !== 0) {
      if (hi === r) h = ((g - b) / diff) % 6;
      else if (hi === g) h = (b - r) / diff + 2;
      else h = (r - g) / diff + 4;
    }
    return ((Math.round(h * 60) % 360) + 360) % 360;
  }
  function colorFromHue(h, shift = 0) {
    const hue = ((h + shift) % 360 + 360) % 360;
    const s = .76, l = .72;
    const x = s * (1 - Math.abs(2 * l - 1));
    const y = x * (1 - Math.abs((hue / 60) % 2 - 1));
    const m = l - x / 2;
    const base = hue < 60 ? [x, y, 0] : hue < 120 ? [y, x, 0] :
      hue < 180 ? [0, x, y] : hue < 240 ? [0, y, x] :
      hue < 300 ? [y, 0, x] : [x, 0, y];
    return '#' + base.map(v => Math.round((v + m) * 255)
      .toString(16).padStart(2, '0')).join('');
  }
  function colorsFromImage(image) {
    const sample = document.createElement('canvas');
    sample.width = 24; sample.height = 24;
    const ctx = sample.getContext('2d', { willReadFrequently: true });
    if (!ctx) return { accent: '#d1a3ff', glow: '#67dbe2' };
    ctx.drawImage(image, 0, 0, sample.width, sample.height);
    const pixels = ctx.getImageData(0, 0, 24, 24).data;
    let red = 0, green = 0, blue = 0, count = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const [r, g, b, a] = pixels.slice(i, i + 4);
      if (a < 160) continue;
      if (Math.max(r, g, b) - Math.min(r, g, b) < 28) continue;
      red += r; green += g; blue += b; count++;
    }
    const hue = count ? rgbToHsl(red / count, green / count, blue / count) : 275;
    return { accent: colorFromHue(hue), glow: colorFromHue(hue, 110) };
  }
  async function convertPhoto(file) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      throw Error('Choose a JPG, PNG, or WebP image.');
    }
    if (!file.size || file.size > 16 * 1024 * 1024) {
      throw Error('Choose an image smaller than 16 MB.');
    }
    const objectUrl = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = objectUrl;
      if (typeof image.decode === 'function') await image.decode();
      else await new Promise((resolve, reject) => {
        image.onload = resolve; image.onerror = () => reject(Error('Could not open image'));
      });
      if (!image.naturalWidth || !image.naturalHeight) {
        throw Error('Could not read this picture.');
      }
      const colors = colorsFromImage(image);
      const scale = Math.min(1, 1280 / image.naturalWidth, 960 / image.naturalHeight);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw Error('Image editing is unavailable on this device.');
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      let result = canvas.toDataURL('image/webp', .72);
      if (!result.startsWith('data:image/webp')) result = canvas.toDataURL('image/jpeg', .70);
      if (result.length >= 2500000) {
        // Reduce the image for browsers with smaller local-storage allowances.
        const smaller = document.createElement('canvas');
        smaller.width = Math.max(1, Math.round(canvas.width * .65));
        smaller.height = Math.max(1, Math.round(canvas.height * .65));
        smaller.getContext('2d').drawImage(canvas, 0, 0, smaller.width, smaller.height);
        result = smaller.toDataURL('image/jpeg', .58);
      }
      if (!validImage(result)) throw Error('Image is too large for a local skin. Try a smaller photo.');
      return { image: result, ...colors };
    } finally { URL.revokeObjectURL(objectUrl); }
  }

  const controlKey='vf-video-controls-v1';
  const controlDefaults={font:'default',color:'#ffffff',bg:'#17121d',opacity:80,shape:'pill',weight:'700',size:100,textSize:13,border:'#ffffff',skin:'solid',display:'both'};
  const controlFonts={default:'system-ui,sans-serif',bold:'Impact,Arial Black,sans-serif',valentine:'Brush Script MT, cursive',elegant:'Georgia,serif',retro:'Courier New,monospace'};
  function readControls(){try{return {...controlDefaults,...JSON.parse(localStorage.getItem(controlKey)||'{}')}}catch{return {...controlDefaults}}}
  function applyControls(v=readControls()){const root=document.documentElement.style;root.setProperty('--vf-control-font',controlFonts[v.font]||controlFonts.default);root.setProperty('--vf-control-color',/^#[0-9a-f]{6}$/i.test(v.color)?v.color:controlDefaults.color);root.setProperty('--vf-control-bg',/^#[0-9a-f]{6}$/i.test(v.bg)?v.bg:controlDefaults.bg);root.setProperty('--vf-control-opacity',Math.max(30,Math.min(100,Number(v.opacity)||80))+'%');root.setProperty('--vf-control-radius',({pill:'24px',square:'4px',rounded:'12px',circle:'50%',heart:'24px'})[v.shape]||'24px');root.setProperty('--vf-control-weight',v.weight==='400'?'400':'700');root.setProperty('--vf-control-size',Math.max(75,Math.min(150,Number(v.size)||100))/100);root.setProperty('--vf-control-text-size',Math.max(10,Math.min(22,Number(v.textSize)||13))+'px');root.setProperty('--vf-control-border',/^#[0-9a-f]{6}$/i.test(v.border)?v.border:'#ffffff');document.documentElement.dataset.vfControlSkin=['solid','gradient','metal','neon','glass','romantic'].includes(v.skin)?v.skin:'solid';document.documentElement.dataset.vfControlShape=v.shape;document.documentElement.dataset.vfControlDisplay=['both','icon','text'].includes(v.display)?v.display:'both'}
  applyControls();window.addEventListener('storage',e=>{if(e.key===controlKey)applyControls()});
  function buildPanel() {
    if (document.querySelector('[data-vf-personalize]')) return;
    const opener = document.createElement('button');
    opener.type = 'button'; opener.className = 'vf-appearance-launcher';
    opener.textContent = '✦ Customize';
    opener.setAttribute('aria-label', 'Customize fonts and personal photo skin');
    opener.setAttribute('aria-expanded', 'false');
    opener.dataset.vfPersonalize = 'true';

    const panel = document.createElement('section');
    panel.className = 'vf-appearance-panel';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Customize your V.F appearance');
    panel.innerHTML = `
      <div class="vf-top">
        <div><h2>Make V.F yours</h2><p>Choose your typeface and transform your artwork into a fun app skin.</p></div>
        <button type="button" class="vf-close" aria-label="Close appearance settings">×</button>
      </div>
      <fieldset class="vf-palette-fieldset">
        <legend>Choose a color scheme</legend>
        <div id="vf-palette-grid" class="vf-palette-grid" role="group" aria-label="Color theme presets"></div>
        <p class="vf-hint">Pick a preset or create your own. The colors carry across all V.F pages.</p>
        <div class="vf-palette-custom">
          <label for="vf-color-bg">Background color<input id="vf-color-bg" type="color" value="#0c0b19"></label>
          <label for="vf-color-accent">Main accent<input id="vf-color-accent" type="color" value="#d1a3ff"></label>
          <label for="vf-color-glow">Secondary accent<input id="vf-color-glow" type="color" value="#67dbe2"></label>
        </div>
      </fieldset>
      <fieldset class="vf-card-colors">
        <legend>Video title &amp; information panel</legend>
        <p class="vf-hint">Customize the inside of each video card separately from its border.</p>
        <div class="vf-card-color-grid">
          <label for="vf-card-bg">Information background<input id="vf-card-bg" type="color" value="#23243d"></label>
          <label for="vf-card-title">Video title text<input id="vf-card-title" type="color" value="#f9f8ff"></label>
          <label for="vf-card-meta">Creator &amp; details text<input id="vf-card-meta" type="color" value="#dbe1f3"></label>
        </div>
        <div class="vf-card-color-sample" id="vf-card-color-sample">
          <strong>Sample video title</strong><small>Creator name · Music · 3 min</small>
        </div>
        <button type="button" id="vf-match-card-colors">Match my color theme</button>
      </fieldset>
      <fieldset id="vf-control-settings"><legend>Video controls</legend><label>Button font <select data-control="font"><option value="default">Classic</option><option value="bold">Bold headline</option><option value="valentine">Valentine / romantic script</option><option value="elegant">Elegant serif</option><option value="retro">Retro</option></select></label><label>Font weight <select data-control="weight"><option value="700">Bold</option><option value="400">Regular</option></select></label><label>Text color <input type="color" data-control="color"></label><label>Button background <input type="color" data-control="bg"></label><label>Background opacity <input type="range" min="30" max="100" data-control="opacity"></label><label>Shape <select data-control="shape"><option value="pill">Pill</option><option value="rounded">Rounded</option><option value="square">Square</option><option value="circle">Circle</option><option value="heart">Heart</option></select></label><label>Bubble size <input type="range" min="75" max="150" data-control="size"></label><label>Text size <input type="range" min="10" max="22" data-control="textSize"></label><label>Border color <input type="color" data-control="border"></label><label>Bubble skin <select data-control="skin"><option value="solid">Solid</option><option value="gradient">Gradient</option><option value="metal">Metallic</option><option value="neon">Neon</option><option value="glass">Glass</option><option value="romantic">Romantic</option></select></label><label>Display <select data-control="display"><option value="both">Icons and text</option><option value="icon">Icons only</option><option value="text">Text only</option></select></label><div class="vf-control-preview"><span>♥ Like</span> <span>＋ Subscribe</span> <span>↗ Share</span></div><button type="button" id="vf-control-reset">Reset video controls</button></fieldset><label for="vf-font-picker">App-wide font</label>
      <select id="vf-font-picker"></select>
      <div class="vf-sample"><strong>Beyond the ordinary.</strong><div>Make every moment yours ✦</div></div>
      <label for="vf-photo-mode">Photo-skin effect</label>
      <select id="vf-photo-mode"></select>
      <label for="vf-photo-upload">Turn a favorite image into your skin</label>
      <input id="vf-photo-upload" type="file" accept="image/jpeg,image/png,image/webp">
      <p class="vf-hint">JPG, PNG or WebP, up to 16 MB. Compressed and saved only on this device — not uploaded to V.F.</p>
      <label for="vf-background-strength" class="vf-strength-line"><span>Background photo visibility</span><span id="vf-strength-value">85%</span></label>
      <input id="vf-background-strength" type="range" min="20" max="100" step="5" value="85" aria-label="Background photo visibility">
      <p class="vf-hint">Move right to see your photo more clearly; move left for a darker background.</p>
      <p id="vf-photo-state" class="vf-hint"></p>
      <label for="vf-banner-upload">Personal V.F banner image</label>
      <input id="vf-banner-upload" type="file" accept="image/jpeg,image/png,image/webp">
      <p class="vf-hint">Choose a wide image for the top V.F banner. It stays separate from your full-page skin.</p>
      <button type="button" id="vf-remove-banner">Restore default banner</button>
      <div class="vf-buttons">
        <button type="button" id="vf-remove-photo">Remove photo</button>
        <button type="button" id="vf-reset-appearance">Reset appearance</button>
      </div>
      <p id="vf-appearance-status" class="vf-message" role="status" aria-live="polite"></p>
    `;
    const isStudio = /(?:^|\/)earnings(?:\.html)?\/?$/.test(location.pathname);
    const toolbar = document.getElementById('vf-bottom');
    if (isStudio) {
      const dock=document.getElementById('vf-studio-customize-dock') || document.createElement('div');
      dock.id='vf-studio-customize-dock';
      Object.assign(dock.style,{display:'flex',justifyContent:'center',padding:'24px 16px calc(32px + env(safe-area-inset-bottom, 0px))'});
      for(const [name,value] of Object.entries({position:'static',inset:'auto',transform:'none',margin:'0',display:'flex',visibility:'visible','z-index':'auto'})){
        opener.style.setProperty(name,value,'important');
      }
      dock.append(opener);
      if(!dock.isConnected)document.body.append(dock);
      document.body.append(panel);
    } else {
      document.getElementById('vf-center-customize')?.remove();
      return;
    }
    const controlInputs=panel.querySelectorAll('[data-control]');let controls=readControls();function syncControls(){for(const input of controlInputs)input.value=controls[input.dataset.control];applyControls(controls)}function saveControls(){try{localStorage.setItem(controlKey,JSON.stringify(controls));notice('Video control style saved on this device.')}catch{notice('Style applied but could not be saved.')}}for(const input of controlInputs){input.oninput=()=>{controls[input.dataset.control]=input.value;applyControls(controls)};input.onchange=saveControls}panel.querySelector('#vf-control-reset').onclick=()=>{controls={...controlDefaults};syncControls();saveControls()};syncControls();
    fontSelect = panel.querySelector('#vf-font-picker');
    modeSelect = panel.querySelector('#vf-photo-mode');
    status = panel.querySelector('#vf-appearance-status');
    hasPhoto = panel.querySelector('#vf-photo-state');
    paletteButtons = panel.querySelector('#vf-palette-grid');
    bgPicker = panel.querySelector('#vf-color-bg');
    accentPicker = panel.querySelector('#vf-color-accent');
    glowPicker = panel.querySelector('#vf-color-glow');
    cardBgPicker=panel.querySelector('#vf-card-bg');
    cardTitlePicker=panel.querySelector('#vf-card-title');
    cardMetaPicker=panel.querySelector('#vf-card-meta');
    cardSample=panel.querySelector('#vf-card-color-sample');
    for(const [key,preset] of Object.entries(PALETTES)){
      const btn=document.createElement('button');
      btn.type='button';btn.className='vf-palette-option';
      btn.dataset.palette=key;btn.setAttribute('aria-pressed','false');
      btn.setAttribute('aria-label','Use '+preset.label+' color theme');
      const swatch=document.createElement('span');
      swatch.className='vf-palette-dot';
      swatch.style.background=key==='photo' ?
        'linear-gradient(125deg,#d1a3ff,#67dbe2,#40385e)' :
        key==='custom' ?
        'linear-gradient(120deg,#f7a4c5,#68baff,#8de2b5)' :
        'linear-gradient(125deg,'+preset.bg+','+preset.accent+' 63%,'+preset.glow+')';
      const label=document.createElement('span');label.textContent=preset.label;
      btn.append(swatch,label);paletteButtons.append(btn);
      btn.onclick=()=>change({palette:key},preset.label+' color scheme applied across V.F.');
    }
    strengthSlider = panel.querySelector('#vf-background-strength');
    strengthLabel = panel.querySelector('#vf-strength-value');
    for (const [key, font] of Object.entries(FONTS)) {
      const opt = document.createElement('option'); opt.value = key;
      opt.textContent = font.label; fontSelect.append(opt);
    }
    for (const [key, label] of Object.entries(MODES)) {
      const opt = document.createElement('option'); opt.value = key;
      opt.textContent = label; modeSelect.append(opt);
    }
    function closePanel() {
      panel.hidden = true; opener.setAttribute('aria-expanded', 'false');
      opener.focus();
    }
    opener.onclick = () => {
      panel.hidden = !panel.hidden;
      opener.setAttribute('aria-expanded', String(!panel.hidden));
      if (!panel.hidden) fontSelect.focus();
    };
    panel.querySelector('.vf-close').onclick = closePanel;
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !panel.hidden) closePanel();
    });
    function customColorChanged(){
      change({palette:'custom',themeBg:bgPicker.value,
        themeAccent:accentPicker.value,themeGlow:glowPicker.value},
        'Your custom colors are saved and applied across V.F.');
    }
    bgPicker.onchange=customColorChanged;
    accentPicker.onchange=customColorChanged;
    glowPicker.onchange=customColorChanged;
    // Preview the colors instantly; save only on commit so large local photo
    // skins are not rewritten to storage repeatedly while dragging on Android.
    function previewCardColor(field,value){
      state=validated({...state,[field]:value});
      apply();
      notice('Video information colors updated. Release to save.');
    }
    function saveCardColors(){
      notice(persist()?'Video information colors saved across V.F.':
        'Video colors applied, but this browser could not save them.');
    }
    cardBgPicker.oninput=()=>previewCardColor('cardBg',cardBgPicker.value);
    cardTitlePicker.oninput=()=>previewCardColor('cardTitle',cardTitlePicker.value);
    cardMetaPicker.oninput=()=>previewCardColor('cardMeta',cardMetaPicker.value);
    cardBgPicker.onchange=saveCardColors;
    cardTitlePicker.onchange=saveCardColors;
    cardMetaPicker.onchange=saveCardColors;
    panel.querySelector('#vf-match-card-colors').onclick=()=>
      change({cardBg:null,cardTitle:null,cardMeta:null},
        'Video information colors now match the selected theme.');
    fontSelect.onchange = () => change({ font: fontSelect.value }, 'Font applied across V.F.');
    modeSelect.onchange = () => change({ mode: modeSelect.value }, 'Skin effect updated.');
    // Update smoothly while dragging, but write the (possibly large) image to
    // localStorage only when released to avoid lag on Android phones.
    strengthSlider.oninput = () => {
      state = validated({ ...state, visibility: Number(strengthSlider.value) });
      apply();
      notice('Background visibility: ' + state.visibility + '%');
    };
    strengthSlider.onchange = () => {
      notice(persist() ? 'Photo visibility saved at ' + state.visibility + '%.' :
        'Photo visibility changed, but this browser could not save it.');
    };
    panel.querySelector('#vf-photo-upload').onchange = async event => {
      const input = event.currentTarget, photo = input.files?.[0];
      if (!photo) return;
      input.disabled = true;
      notice('Turning your image into a personal V.F skin…');
      try {
        const converted = await convertPhoto(photo);
        change(converted, 'Photo skin applied across V.F. Your image stays on this device.');
      } catch (error) {
        notice('Skin not applied: ' + error.message);
      } finally {
        input.disabled = false; input.value = '';
      }
    };
    panel.querySelector('#vf-banner-upload').onchange=async event=>{
      const input=event.currentTarget,photo=input.files?.[0];
      if(!photo)return;
      input.disabled=true;notice('Preparing your personal V.F banner…');
      try{
        const image=await convertPhoto(photo);
        change({bannerImage:image.image},
          'Your personal banner is applied to V.F. It remains on this device.');
      }catch(error){notice('Banner not applied: '+error.message);}
      finally{input.disabled=false;input.value='';}
    };
    panel.querySelector('#vf-remove-banner').onclick=()=>
      change({bannerImage:null},'Restored the original V.F banner.');
    panel.querySelector('#vf-remove-photo').onclick = () =>
      change({ image: null }, 'Photo removed. Your font choice was kept.');
    panel.querySelector('#vf-reset-appearance').onclick = () =>
      change(defaults(), 'Restored the original V.F appearance.');
    apply();
  }

  apply();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', buildPanel, { once: true });
  } else { buildPanel(); }

  // Ambient mode: local artwork only; never request a marketplace original.
  function initAmbient() {
    const home = /(?:^|\/)(?:index\.html)?$/.test(location.pathname);
    const studio = /(?:^|\/)earnings(?:\.html)?\/?$/.test(location.pathname);
    const key = 'vf-ambient-v1';
    const delays = [30,60,180,300,600];
    function settings() {
      let v={}; try { v=JSON.parse(localStorage.getItem(key)||'{}')||{}; } catch {}
      return {enabled:v.enabled!==false,delay:delays.includes(v.delay)?v.delay:60,fit:v.fit==='cover'?'cover':'contain'};
    }
    if(studio){
      const reset=document.getElementById('vf-reset-appearance');
      if(!reset)return;
      const section=document.createElement('fieldset');
      section.innerHTML='<legend>VF Ambient Mode</legend><label><input type="checkbox" id="vf-ambient-enabled"> Enable ambient mode</label><label>Idle time <select id="vf-ambient-delay"><option value="30">30 seconds</option><option value="60">1 minute</option><option value="180">3 minutes</option><option value="300">5 minutes</option><option value="600">10 minutes</option></select></label><label>Photo display <select id="vf-ambient-fit"><option value="contain">Show entire photo</option><option value="cover">Fill screen</option></select></label>';
      reset.parentElement.before(section);
      const e=section.querySelector('#vf-ambient-enabled'),d=section.querySelector('#vf-ambient-delay'),f=section.querySelector('#vf-ambient-fit');
      const v=settings();e.checked=v.enabled;d.value=String(v.delay);f.value=v.fit;
      section.addEventListener('change',()=>{try{localStorage.setItem(key,JSON.stringify({enabled:e.checked,delay:Number(d.value),fit:f.value}));notice('Ambient settings saved.');}catch{notice('Ambient settings could not be saved.');}});
    }
    if(!home)return;
    let last=Date.now(), overlay=null, previousFocus=null;
    function wake(){
      last=Date.now();
      if(!overlay)return;
      const leaving=overlay;overlay=null;
      leaving.style.pointerEvents='none';
      const opacity=getComputedStyle(leaving).opacity;
      leaving.getAnimations().forEach(a=>a.cancel());
      if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){leaving.remove();}
      else {const fade=leaving.animate([{opacity:Number(opacity)},{opacity:0}],{duration:1800,easing:'ease-in-out',fill:'forwards'});fade.finished.then(()=>leaving.remove(),()=>leaving.remove());}
      if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
    }
    function busy(){
      return document.hidden || document.fullscreenElement || document.pictureInPictureElement ||
        document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]:not([hidden]), input:focus, textarea:focus, select:focus, [contenteditable="true"]:focus') ||
        Array.from(document.querySelectorAll('video,audio')).some(m=>!m.paused&&!m.ended);
    }
    function tick(){
      const v=settings();
      if(!v.enabled||!validImage(state.image)||busy()){wake();return;}
      if(overlay||Date.now()-last<v.delay*1000)return;
      previousFocus=document.activeElement;
      overlay=document.createElement('div');
      overlay.setAttribute('role','button');overlay.setAttribute('aria-label','Exit ambient mode');overlay.tabIndex=0;
      Object.assign(overlay.style,{position:'fixed',inset:'0',zIndex:'2147483647',backgroundColor:'#000',backgroundImage:'url("'+state.image+'")',backgroundSize:v.fit,backgroundPosition:'center',backgroundRepeat:'no-repeat',touchAction:'none',cursor:'pointer'});
      document.body.append(overlay);overlay.focus({preventScroll:true});
      if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)overlay.animate([{opacity:0},{opacity:1}],{duration:3000,easing:'ease-in-out',fill:'both'});
    }
    for(const type of ['pointerdown','pointermove','touchstart','keydown','wheel','click']){
      document.addEventListener(type,event=>{
        if(overlay){event.preventDefault();event.stopImmediatePropagation();wake();}
        else last=Date.now();
      },{capture:true,passive:false});
    }
    document.addEventListener('visibilitychange',wake);
    document.addEventListener('play',wake,true);
    window.addEventListener('storage',wake);
    window.setInterval(tick,1000);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initAmbient,{once:true});
  else initAmbient();

  // Apply an approved free marketplace asset after the visitor explicitly chooses it.
  // The catalog decides which originals may be fetched; paid images remain restricted.
  window.VFApplyMarketplaceAsset=async (kind,blob)=>{
    if(kind!=='skin'&&kind!=='banner')throw Error('Unknown artwork category.');
    if(!(blob instanceof Blob) || blob.size>16*1024*1024)
      throw Error('Artwork is not a supported image.');
    const photo=await convertPhoto(blob);
    if(kind==='skin'){
      change({image:photo.image,accent:photo.accent,glow:photo.glow},
        'Creator skin applied. The artist retains ownership; this is a personal-use license.');
    }else{
      change({bannerImage:photo.image},
        'Creator banner applied. The artist retains ownership; this is a personal-use license.');
    }
    return true;
  };
  window.addEventListener('storage', event => {
    if (event.key === STORAGE_KEY) { state = read(); apply(); }
  });
})();
