import {
  bindDelegatedPrismSpotlights,
  createToastStackController,
  getOpticalConfig,
  initAllOpticalSegmentedControls,
  initOpticalEngine,
  initOpticalScrollArea,
  initOpticalSliders,
  setOpticalConfig,
  subscribeOpticalConfig,
  syncOpticalSlider,
  type OpticalFontPreset,
  type OpticalTheme,
} from '../src/core/optical-engine';

initOpticalEngine({ injectSvgFilter: true });
bindDelegatedPrismSpotlights();
initOpticalSliders();

const toastStackEl = document.getElementById('optical-toast-stack');
const toasts = toastStackEl
  ? createToastStackController(toastStackEl, {
      closeLabel: '关闭通知',
      regionLabel: '实验室通知',
    })
  : null;

const exportScrollRoot = document.getElementById('export-scroll-root');
const exportScrollCtrl = exportScrollRoot ? initOpticalScrollArea(exportScrollRoot) : null;

/* ============================================================================
   1. VOLUMETRIC DIRECTIONAL PRISM ENGINE (WebGL Shader + 2D Fallback)
      - Respects prefers-reduced-motion & data-optical-reduced (renders 1 static
        frame and stops rAF idle burn)
      - Only mutates liveDirReadout DOM when string actually changes
   ============================================================================ */
const prismCanvas = document.getElementById('prism-canvas') as HTMLCanvasElement | null;
const heroEl = document.getElementById('hero');
const prismStage = document.getElementById('prism-stage');
const liveDirReadout = document.getElementById('live-dir-readout');

const lightState = {
  mouseActive: false,
  mouseInfluence: 0,
  mouseDirX: 0.866,
  mouseDirY: 0.5,
  curDirX: 0.866,
  curDirY: 0.5,
  wL: 0.25,
  wR: 0.85,
  wB: 0.22,
};

let lastReadoutText = '';

function setReadout(text: string) {
  if (!liveDirReadout || text === lastReadoutText) return;
  lastReadoutText = text;
  liveDirReadout.textContent = text;
}

if (heroEl && prismCanvas) {
  heroEl.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      const rect = prismCanvas.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.52;
      const dx = e.clientX - cx;
      const dy = -(e.clientY - cy);
      const len = Math.hypot(dx, dy);
      if (len > 8) {
        lightState.mouseDirX = dx / len;
        lightState.mouseDirY = dy / len;
        lightState.mouseActive = true;
      }
    },
    { passive: true }
  );
  heroEl.addEventListener('pointerleave', () => {
    lightState.mouseActive = false;
  });
}

const themeBgRGB: Record<OpticalTheme, [number, number, number]> = {
  oled: [0.0, 0.0, 0.0],
  white: [0.9686, 0.9725, 0.9804],
  'deep-cyan': [0.0078, 0.0118, 0.0196],
  'eclipse-red': [0.0118, 0.0078, 0.0078],
};
const themeCodeMap: Record<OpticalTheme, number> = {
  oled: 0.0,
  white: 1.0,
  'deep-cyan': 2.0,
  'eclipse-red': 3.0,
};

let customPrismOverride: { bg: [number, number, number]; bgHex: string; mode: 'dark' | 'light' } | null = null;

let gl: WebGLRenderingContext | null = null;
let glProgram: WebGLProgram | null = null;
let glUniforms: {
  res: WebGLUniformLocation | null;
  time: WebGLUniformLocation | null;
  weights: WebGLUniformLocation | null;
  bg: WebGLUniformLocation | null;
  theme: WebGLUniformLocation | null;
  apo: WebGLUniformLocation | null;
} | null = null;

if (prismCanvas) {
  try {
    gl = prismCanvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      preserveDrawingBuffer: false,
    });
  } catch {
    gl = null;
  }
}

if (gl) {
  const vsSrc = `attribute vec2 a_pos; void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;
  const fsSrc = `
    precision highp float;
    uniform vec2  u_res;
    uniform float u_time;
    uniform vec3  u_weights;
    uniform vec3  u_bg;
    uniform float u_theme;
    uniform float u_apo;

    vec2 segInfo(vec2 p, vec2 a, vec2 b) {
      vec2 pa = p - a;
      vec2 ba = b - a;
      float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
      return vec2(length(pa - ba * h), h);
    }

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      float scale = min(u_res.x, u_res.y);
      vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / scale;
      p.y += 0.035;

      float R = 0.205;
      vec2 A = vec2(0.0, R);
      vec2 B = vec2(-0.8660254 * R, -0.5 * R);
      vec2 C = vec2( 0.8660254 * R, -0.5 * R);

      vec2 nL = vec2(-0.8660254,  0.5);
      vec2 nR = vec2( 0.8660254,  0.5);
      vec2 nB = vec2( 0.0,       -1.0);

      float dL = dot(p - A, nL);
      float dR = dot(p - A, nR);
      float dB = dot(p - B, nB);

      float aa = 1.6 / scale;
      float triSdf = max(max(dL, dR), dB);
      float outside = smoothstep(-aa, aa, triSdf);

      vec2 infoL = segInfo(p, A, B);
      vec2 infoR = segInfo(p, A, C);
      vec2 infoB = segInfo(p, B, C);

      float sL = infoL.x; float tL = infoL.y;
      float sR = infoR.x; float tR = infoR.y;
      float sB = infoB.x; float tB = infoB.y;

      float coneL = smoothstep(-0.002 - 0.085 * sL, 0.008 + 0.19 * sL, dL);
      float coneR = smoothstep(-0.002 - 0.085 * sR, 0.008 + 0.19 * sR, dR);
      float coneB = smoothstep(-0.002 - 0.085 * sB, 0.008 + 0.19 * sB, dB);

      float wL = u_weights.x;
      float wR = u_weights.y;
      float wB = u_weights.z;

      float drift = 0.07 * sin(u_time * 0.65);
      float pL = clamp(tL + drift, 0.0, 1.0);
      float pR = clamp(tR - drift, 0.0, 1.0);
      float pB = clamp(tB + 0.06 * cos(u_time * 0.55), 0.0, 1.0);

      vec3 colL; vec3 colR; vec3 colB;
      if (u_theme < 0.5) {
        colL = mix(vec3(0.68, 0.22, 0.72), vec3(0.98, 0.34, 0.58), smoothstep(0.0, 0.62, pL));
        colL = mix(colL, vec3(0.98, 0.64, 0.66), smoothstep(0.62, 1.0, pL));
        colR = mix(vec3(0.76, 0.44, 0.98), vec3(0.24, 0.56, 0.98), smoothstep(0.0, 0.62, pR));
        colR = mix(colR, vec3(0.32, 0.84, 0.98), smoothstep(0.62, 1.0, pR));
        colB = mix(vec3(0.95, 0.62, 0.72), vec3(0.32, 0.86, 0.68), smoothstep(0.0, 0.50, pB));
        colB = mix(colB, vec3(0.28, 0.78, 0.96), smoothstep(0.50, 1.0, pB));
      } else if (u_theme > 2.5) {
        colL = mix(vec3(0.86, 0.12, 0.30), vec3(0.99, 0.44, 0.52), smoothstep(0.0, 1.0, pL));
        colR = mix(vec3(0.98, 0.48, 0.22), vec3(1.0, 0.78, 0.64), smoothstep(0.0, 1.0, pR));
        colB = mix(vec3(0.76, 0.24, 0.64), vec3(0.96, 0.25, 0.38), smoothstep(0.0, 1.0, pB));
      } else if (u_theme > 1.5) {
        colL = mix(vec3(0.54, 0.36, 0.96), vec3(0.30, 0.64, 0.98), smoothstep(0.0, 1.0, pL));
        colR = mix(vec3(0.22, 0.78, 0.98), vec3(0.56, 0.94, 0.98), smoothstep(0.0, 1.0, pR));
        colB = mix(vec3(0.18, 0.84, 0.76), vec3(0.22, 0.76, 0.96), smoothstep(0.0, 1.0, pB));
      } else {
        colL = mix(vec3(0.78, 0.16, 0.54), vec3(0.94, 0.26, 0.48), pL);
        colR = mix(vec3(0.46, 0.26, 0.92), vec3(0.02, 0.54, 0.90), pR);
        colB = mix(vec3(0.90, 0.36, 0.58), vec3(0.02, 0.66, 0.54), smoothstep(0.0, 0.55, pB));
        colB = mix(colB, vec3(0.02, 0.58, 0.88), smoothstep(0.55, 1.0, pB));
      }

      if (u_apo > 0.5) {
        vec3 mono = (u_theme > 2.5)
          ? vec3(0.99, 0.84, 0.86)
          : ((u_theme > 1.5)
              ? vec3(0.68, 0.92, 0.98)
              : ((u_theme > 0.5 && u_theme < 1.5) ? vec3(0.22, 0.27, 0.36) : vec3(0.92, 0.94, 0.98)));
        colL = mono; colR = mono; colB = mono;
      }

      float eL_rim  = exp(-sL * 40.0) * (0.14 + 0.86 * wL) * smoothstep(-0.002, 0.007, dL);
      float eL_mid  = exp(-sL * 10.5) * (0.04 + 0.64 * pow(wL, 1.25)) * coneL;
      float eL_beam = exp(-sL * 3.3)  * (0.01 + 0.48 * pow(wL, 1.75)) * coneL;

      float eR_rim  = exp(-sR * 40.0) * (0.14 + 0.86 * wR) * smoothstep(-0.002, 0.007, dR);
      float eR_mid  = exp(-sR * 10.5) * (0.04 + 0.64 * pow(wR, 1.25)) * coneR;
      float eR_beam = exp(-sR * 3.3)  * (0.01 + 0.48 * pow(wR, 1.75)) * coneR;

      float eB_rim  = exp(-sB * 40.0) * (0.12 + 0.86 * wB) * smoothstep(-0.002, 0.007, dB);
      float eB_mid  = exp(-sB * 10.5) * (0.04 + 0.62 * pow(wB, 1.25)) * coneB;
      float eB_beam = exp(-sB * 3.3)  * (0.01 + 0.46 * pow(wB, 1.75)) * coneB;

      vec3 outCol;
      float energy = 0.0;

      // Smooth radial aperture vignette so volumetric rays dissolve into --opt-canvas before the canvas edge
      float radialFade = 1.0 - smoothstep(0.24, 0.485, length(p - vec2(0.0, 0.02)));

      if (u_theme > 0.5 && u_theme < 1.5) {
        vec3 triInterior = vec3(1.0, 1.0, 1.0);
        float totL = clamp(eL_rim * 0.65 + eL_mid * 0.62 + eL_beam * 0.44, 0.0, 1.0) * radialFade;
        float totR = clamp(eR_rim * 0.65 + eR_mid * 0.62 + eR_beam * 0.44, 0.0, 1.0) * radialFade;
        float totB = clamp(eB_rim * 0.65 + eB_mid * 0.62 + eB_beam * 0.44, 0.0, 1.0) * radialFade;

        float mult = (u_apo > 0.5) ? 0.26 : 0.48;
        vec3 wash = u_bg;
        wash = mix(wash, colL, totL * mult);
        wash = mix(wash, colR, totR * mult);
        wash = mix(wash, colB, totB * mult);

        float edgeSoft = exp(-triSdf * 55.0) * 0.075 * radialFade;
        wash -= vec3(edgeSoft);

        energy = clamp(totL + totR + totB, 0.0, 1.0);
        outCol = mix(triInterior, wash, outside);
      } else {
        vec3 accum = vec3(0.0);
        vec3 hotWhite = (u_theme > 2.5)
          ? vec3(1.0, 0.94, 0.95)
          : ((u_theme > 1.5) ? vec3(0.90, 0.98, 1.0) : vec3(1.0, 0.99, 1.0));

        accum += colL * (eL_mid + eL_beam) + mix(colL, hotWhite, 0.62) * eL_rim;
        accum += colR * (eR_mid + eR_beam) + mix(colR, hotWhite, 0.62) * eR_rim;
        accum += colB * (eB_mid + eB_beam) + mix(colB, hotWhite, 0.62) * eB_rim;

        accum = (1.0 - exp(-accum * 1.12)) * radialFade;
        energy = clamp(max(accum.r, max(accum.g, accum.b)), 0.0, 1.0);
        outCol = u_bg + accum * outside;
      }

      float grain = (hash12(gl_FragCoord.xy + fract(u_time) * 19.0) - 0.5) * 0.032 * smoothstep(0.01, 0.25, energy) * outside;
      outCol = clamp(outCol + vec3(grain), 0.0, 1.0);
      gl_FragColor = vec4(outCol, 1.0);
    }
  `;

  const compileShader = (ctx: WebGLRenderingContext, type: number, src: string) => {
    const s = ctx.createShader(type);
    if (!s) return null;
    ctx.shaderSource(s, src);
    ctx.compileShader(s);
    if (!ctx.getShaderParameter(s, ctx.COMPILE_STATUS)) {
      ctx.deleteShader(s);
      return null;
    }
    return s;
  };

  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  if (vs && fs) {
    glProgram = gl.createProgram();
    if (glProgram) {
      gl.attachShader(glProgram, vs);
      gl.attachShader(glProgram, fs);
      gl.linkProgram(glProgram);
      if (gl.getProgramParameter(glProgram, gl.LINK_STATUS)) {
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(glProgram, 'a_pos');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        glUniforms = {
          res: gl.getUniformLocation(glProgram, 'u_res'),
          time: gl.getUniformLocation(glProgram, 'u_time'),
          weights: gl.getUniformLocation(glProgram, 'u_weights'),
          bg: gl.getUniformLocation(glProgram, 'u_bg'),
          theme: gl.getUniformLocation(glProgram, 'u_theme'),
          apo: gl.getUniformLocation(glProgram, 'u_apo'),
        };
      } else {
        gl = null;
      }
    }
  } else {
    gl = null;
  }
}

const ctx2d = !gl && prismCanvas ? prismCanvas.getContext('2d') : null;
const mediaReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
let startTs = performance.now();
let pausedAt: number | null = null;
let prismRafId: number | null = null;
let isStageVisible = true;

function isStaticMode(): boolean {
  return mediaReduced.matches || getOpticalConfig().reduced;
}

function resizePrismCanvas() {
  if (!prismCanvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(300, Math.round(prismCanvas.clientWidth * dpr));
  const h = Math.max(240, Math.round(prismCanvas.clientHeight * dpr));
  if (prismCanvas.width !== w || prismCanvas.height !== h) {
    prismCanvas.width = w;
    prismCanvas.height = h;
    if (gl) gl.viewport(0, 0, w, h);
  }
}

function drawFrame(now: number) {
  if (!prismCanvas) return;
  const cfg = getOpticalConfig();
  const staticMode = isStaticMode();
  const t = staticMode ? 1.2 : (now - startTs) * 0.001;
  const isAmbientOn = cfg.ambient === 'on';

  const autoAngle = t * 0.36 - 0.5;
  const autoX = Math.cos(autoAngle);
  const autoY = Math.sin(autoAngle);

  if (staticMode) {
    lightState.mouseInfluence = 0;
    lightState.curDirX = autoX;
    lightState.curDirY = autoY;
  } else {
    const targetInf = lightState.mouseActive ? 1.0 : 0.0;
    lightState.mouseInfluence += (targetInf - lightState.mouseInfluence) * 0.065;
    const targetX = autoX * (1 - lightState.mouseInfluence * 0.95) + lightState.mouseDirX * (lightState.mouseInfluence * 0.95);
    const targetY = autoY * (1 - lightState.mouseInfluence * 0.95) + lightState.mouseDirY * (lightState.mouseInfluence * 0.95);
    lightState.curDirX += (targetX - lightState.curDirX) * 0.09;
    lightState.curDirY += (targetY - lightState.curDirY) * 0.09;
  }
  const nLen = Math.hypot(lightState.curDirX, lightState.curDirY) || 1;
  const dx = lightState.curDirX / nLen;
  const dy = lightState.curDirY / nLen;

  const globalBreath = 0.80 + 0.20 * Math.sin(t * 1.2);
  const bL = 0.90 + 0.10 * Math.sin(t * 1.0);
  const bR = 0.90 + 0.10 * Math.sin(t * 1.0 + 2.09);
  const bB = 0.90 + 0.10 * Math.sin(t * 1.0 + 4.18);

  const aL = Math.max(0, dx * -0.8660254 + dy * 0.5);
  const aR = Math.max(0, dx * 0.8660254 + dy * 0.5);
  const aB = Math.max(0, dy * -1.0);

  const ambientGain = isAmbientOn ? 0.68 : 0.14;
  const boost = ambientGain + (1.58 - ambientGain) * lightState.mouseInfluence;
  const baseFloor = isAmbientOn ? 0.07 : 0.02;

  lightState.wL = (baseFloor + Math.pow(aL, 1.6) * boost) * globalBreath * bL;
  lightState.wR = (baseFloor + Math.pow(aR, 1.6) * boost) * globalBreath * bR;
  lightState.wB = (baseFloor + Math.pow(aB, 1.6) * boost) * globalBreath * bB;

  if (staticMode) {
    setReadout('REDUCED MOTION · STATIC FRAME');
  } else if (lightState.mouseInfluence > 0.25) {
    const dom =
      lightState.wL >= lightState.wR && lightState.wL >= lightState.wB
        ? 'LEFT EDGE BOOST'
        : lightState.wR >= lightState.wB
          ? 'RIGHT EDGE BOOST'
          : 'BOTTOM EDGE BOOST';
    setReadout(`${dom} · ${(globalBreath * 100).toFixed(0)}%`);
  } else {
    setReadout(
      isAmbientOn
        ? `RESTRAINED FLOW · ${(globalBreath * 100).toFixed(0)}%`
        : 'AMBIENT OFF · HOVER TO BLOOM'
    );
  }

  if (gl && glProgram && glUniforms) {
    const bg = customPrismOverride ? customPrismOverride.bg : themeBgRGB[cfg.theme];
    const themeCode = customPrismOverride
      ? customPrismOverride.mode === 'light'
        ? 1.0
        : themeCodeMap[cfg.theme] === 1.0
          ? 0.0
          : themeCodeMap[cfg.theme]
      : themeCodeMap[cfg.theme];
    gl.useProgram(glProgram);
    gl.uniform2f(glUniforms.res, prismCanvas.width, prismCanvas.height);
    gl.uniform1f(glUniforms.time, t);
    gl.uniform3f(glUniforms.weights, lightState.wL, lightState.wR, lightState.wB);
    gl.uniform3f(glUniforms.bg, bg[0], bg[1], bg[2]);
    gl.uniform1f(glUniforms.theme, themeCode);
    gl.uniform1f(glUniforms.apo, cfg.prism === 'apo' ? 1.0 : 0.0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  } else if (ctx2d) {
    const w = prismCanvas.width;
    const h = prismCanvas.height;
    const isLightBg = customPrismOverride ? customPrismOverride.mode === 'light' : cfg.theme === 'white';
    const bgHex = customPrismOverride
      ? customPrismOverride.bgHex
      : cfg.theme === 'white'
        ? '#f7f8fa'
        : cfg.theme === 'deep-cyan'
          ? '#020305'
          : cfg.theme === 'eclipse-red'
            ? '#030202'
            : '#000000';
    ctx2d.fillStyle = bgHex;
    ctx2d.fillRect(0, 0, w, h);
    const cx = w * 0.5;
    const cy = h * 0.535;
    const r = Math.min(w, h) * 0.235;
    ctx2d.beginPath();
    ctx2d.moveTo(cx, cy - r);
    ctx2d.lineTo(cx + 0.866 * r, cy + 0.5 * r);
    ctx2d.lineTo(cx - 0.866 * r, cy + 0.5 * r);
    ctx2d.closePath();
    ctx2d.fillStyle = isLightBg ? '#ffffff' : bgHex;
    ctx2d.fill();
  }
}

function sleepPrismLoop() {
  if (prismRafId !== null) {
    cancelAnimationFrame(prismRafId);
    prismRafId = null;
  }
  if (pausedAt === null) pausedAt = performance.now();
}

function tickPrism(now: number) {
  prismRafId = null;
  if (!isStageVisible || document.hidden) {
    if (pausedAt === null) pausedAt = now;
    return;
  }
  drawFrame(now);
  // Stop rAF loop completely in reduced-motion mode (zero idle GPU burn)
  if (!isStaticMode()) {
    prismRafId = requestAnimationFrame(tickPrism);
  }
}

function wakePrismLoop() {
  if (!isStageVisible || document.hidden) return;
  if (isStaticMode()) {
    sleepPrismLoop();
    drawFrame(performance.now());
    return;
  }
  if (prismRafId !== null) return;
  if (pausedAt !== null) {
    startTs += performance.now() - pausedAt;
    pausedAt = null;
  }
  prismRafId = requestAnimationFrame(tickPrism);
}

resizePrismCanvas();
window.addEventListener('resize', () => {
  resizePrismCanvas();
  if (isStaticMode()) drawFrame(performance.now());
});
mediaReduced.addEventListener('change', wakePrismLoop);

if (prismStage && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (entries) => {
      isStageVisible = entries[0]?.isIntersecting ?? true;
      if (isStageVisible && !document.hidden) wakePrismLoop();
      else sleepPrismLoop();
    },
    { threshold: 0.02 }
  );
  io.observe(prismStage);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) sleepPrismLoop();
  else wakePrismLoop();
});
wakePrismLoop();

/* ============================================================================
   2. CONTROLS, LIVE SWATCHES, FOUNDATION ELEMENTS & TRUE COMPUTED TOKENS
   ============================================================================ */
const labHomeLink = document.getElementById('lab-home-link') as HTMLAnchorElement | null;
if (labHomeLink && window.location.protocol === 'file:') {
  labHomeLink.setAttribute('href', '#hero');
  labHomeLink.addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: isStaticMode() ? 'auto' : 'smooth' });
  });
}

const themeButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-theme-choice]'));
const presetButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-preset-choice]'));
const fontButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-font-choice]'));
const labAmbientBtn = document.getElementById('lab-ambient-btn');
const labAmbientDot = document.getElementById('lab-ambient-dot');
const labAmbientText = document.getElementById('lab-ambient-text');
const labPrismBtn = document.getElementById('lab-prism-btn');
const labPrismDot = document.getElementById('lab-prism-dot');
const labPrismText = document.getElementById('lab-prism-text');
const labFontBtn = document.getElementById('lab-font-btn');
const heroAmbientBtn = document.getElementById('hero-ambient-btn');
const heroApoBtn = document.getElementById('hero-apo-btn');
const metaPrism = document.getElementById('meta-prism');
const metaAmbient = document.getElementById('meta-ambient');
const metaCanvas = document.getElementById('meta-canvas');
const metaFont = document.getElementById('meta-font');
const labAmbientSwitch = document.getElementById('lab-ambient-switch');
const labReducedSwitch = document.getElementById('lab-reduced-switch');
const labCaSlider = document.getElementById('lab-ca-slider') as HTMLInputElement | null;
const labCaVal = document.getElementById('lab-ca-val');
const swatchGrid = document.getElementById('swatch-grid');
const fontStackReadout = document.getElementById('font-stack-readout');
const tokensExportCode = document.getElementById('tokens-export-code');
const exportPanelTitle = document.getElementById('export-panel-title');
const copyTokensBtn = document.getElementById('copy-tokens-btn');

const customBadge = document.getElementById('custom-palette-badge');
const customModeButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-custom-mode]'));
const customCanvasColor = document.getElementById('custom-canvas-color') as HTMLInputElement | null;
const customCanvasHex = document.getElementById('custom-canvas-hex') as HTMLInputElement | null;
const customAccentColor = document.getElementById('custom-accent-color') as HTMLInputElement | null;
const customAccentHex = document.getElementById('custom-accent-hex') as HTMLInputElement | null;
const customThemeSlug = document.getElementById('custom-theme-slug') as HTMLInputElement | null;
const customStepSlider = document.getElementById('custom-step-slider') as HTMLInputElement | null;
const customStepVal = document.getElementById('custom-step-val');
const customSeedFromCurrentBtn = document.getElementById('custom-seed-from-current');
const customResetBtn = document.getElementById('custom-palette-reset');

let customCaIntensity: string | null = null;
let customPaletteActive = false;
let customDerivedTokens: Record<string, string> = {};
let customState: { mode: 'dark' | 'light'; canvas: string; accent: string; step: number; slug: string } = {
  mode: 'dark',
  canvas: '#030202',
  accent: '#fb7185',
  step: 1.0,
  slug: 'custom',
};

type RGB = [number, number, number];

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function parseHexColor(raw: string): RGB | null {
  const s = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(s)) {
    return [
      Number.parseInt(s[0]! + s[0]!, 16),
      Number.parseInt(s[1]! + s[1]!, 16),
      Number.parseInt(s[2]! + s[2]!, 16),
    ];
  }
  if (/^[0-9a-fA-F]{6}$/.test(s)) {
    return [
      Number.parseInt(s.slice(0, 2), 16),
      Number.parseInt(s.slice(2, 4), 16),
      Number.parseInt(s.slice(4, 6), 16),
    ];
  }
  const rgbMatch = raw.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbMatch) {
    return [Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])];
  }
  return null;
}

function rgbToHex([r, g, b]: RGB): string {
  return (
    '#' +
    [r, g, b]
      .map((c) => clampByte(c).toString(16).padStart(2, '0'))
      .join('')
  );
}

function rgbaStr([r, g, b]: RGB, alpha: number): string {
  return `rgba(${clampByte(r)}, ${clampByte(g)}, ${clampByte(b)}, ${Number(alpha.toFixed(3))})`;
}

function mixRgb(a: RGB, b: RGB, t: number): RGB {
  const w = Math.max(0, Math.min(1, t));
  return [
    clampByte(a[0] + (b[0] - a[0]) * w),
    clampByte(a[1] + (b[1] - a[1]) * w),
    clampByte(a[2] + (b[2] - a[2]) * w),
  ];
}

function rgbToHsl([r, g, b]: RGB): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return [h * 360, s, l];
}

function hslToRgb(h: number, s: number, l: number): RGB {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = Math.max(0, Math.min(1, s));
  const ln = Math.max(0, Math.min(1, l));
  if (sn === 0) {
    const v = clampByte(ln * 255);
    return [v, v, v];
  }
  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  const hue2rgb = (t: number) => {
    let tn = t;
    if (tn < 0) tn += 1;
    if (tn > 1) tn -= 1;
    if (tn < 1 / 6) return p + (q - p) * 6 * tn;
    if (tn < 1 / 2) return q;
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
    return p;
  };
  return [
    clampByte(hue2rgb(hn + 1 / 3) * 255),
    clampByte(hue2rgb(hn) * 255),
    clampByte(hue2rgb(hn - 1 / 3) * 255),
  ];
}

function relativeLuminance([r, g, b]: RGB): number {
  const lin = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * lin[0]! + 0.7152 * lin[1]! + 0.0722 * lin[2]!;
}

function contrastRatio(a: RGB, b: RGB): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/**
 * Guarantees WCAG 2.1 contrast ratio >= targetRatio against `bg` by moving candidate
 * smoothly toward white (dark mode) or deep ink (light mode).
 */
function ensureContrast(candidate: RGB, bg: RGB, targetRatio: number, mode: 'dark' | 'light'): RGB {
  if (contrastRatio(candidate, bg) >= targetRatio) return candidate;
  const extreme: RGB = mode === 'dark' ? [255, 255, 255] : [6, 9, 15];
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 16; i += 1) {
    const mid = (lo + hi) * 0.5;
    if (contrastRatio(mixRgb(candidate, extreme, mid), bg) >= targetRatio) {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return mixRgb(candidate, extreme, hi);
}

function deriveCustomTokens(seed: typeof customState): Record<string, string> {
  const canvasRgb = parseHexColor(seed.canvas) ?? (seed.mode === 'light' ? [247, 248, 250] : [8, 3, 5]);
  const accentRgb = parseHexColor(seed.accent) ?? [50, 145, 255];
  const [ch, cs, cl] = rgbToHsl(canvasRgb);
  const [ah, as] = rgbToHsl(accentRgb);
  const isDark = seed.mode === 'dark';
  const step = Math.max(0.65, Math.min(1.55, seed.step));

  let s1: RGB;
  let s2: RGB;
  let s3: RGB;
  if (isDark) {
    const tintSat = Math.min(cs * 0.72, 0.42);
    const liftTarget = hslToRgb(ch, tintSat, 0.94);
    const baseFloor = Math.max(cl, 0.02);
    s1 = mixRgb(canvasRgb, liftTarget, Math.min(0.14, (0.045 + baseFloor * 0.15) * step));
    s2 = mixRgb(canvasRgb, liftTarget, Math.min(0.24, (0.095 + baseFloor * 0.25) * step));
    s3 = mixRgb(canvasRgb, liftTarget, Math.min(0.34, (0.15 + baseFloor * 0.35) * step));
  } else {
    const coolInk = hslToRgb(ch, Math.min(cs * 0.55 + 0.12, 0.35), 0.16);
    if (cl >= 0.88) {
      s1 = mixRgb(canvasRgb, coolInk, Math.min(0.12, 0.048 * step));
      s2 = [255, 255, 255];
      s3 = mixRgb(canvasRgb, coolInk, Math.min(0.18, 0.092 * step));
    } else {
      s1 = mixRgb(canvasRgb, [255, 255, 255], Math.min(0.65, 0.32 * step));
      s2 = mixRgb(canvasRgb, [255, 255, 255], Math.min(0.92, 0.62 * step));
      s3 = mixRgb(canvasRgb, coolInk, Math.min(0.16, 0.08 * step));
    }
  }

  const surfaces: RGB[] = [canvasRgb, s1, s2, s3];
  const worstSurface = surfaces.reduce((worst, candidate) => {
    const lumC = relativeLuminance(candidate);
    const lumW = relativeLuminance(worst);
    return isDark ? (lumC > lumW ? candidate : worst) : (lumC < lumW ? candidate : worst);
  }, s2);

  const inkSat = isDark ? Math.min(cs * 0.16, 0.08) : Math.min(cs * 0.14 + 0.04, 0.10);
  const inkHue = cs > 0.04 ? ch : 220;
  const textPrimary = ensureContrast(
    hslToRgb(inkHue, inkSat * 0.6, isDark ? 0.96 : 0.07),
    worstSurface,
    12.5,
    seed.mode
  );
  const textSecondary = ensureContrast(
    hslToRgb(inkHue, inkSat * 0.8, isDark ? 0.78 : 0.25),
    worstSurface,
    7.6,
    seed.mode
  );
  const textMuted = ensureContrast(
    hslToRgb(inkHue, inkSat, isDark ? 0.62 : 0.36),
    worstSurface,
    5.3,
    seed.mode
  );
  const textSubtle = ensureContrast(
    hslToRgb(inkHue, inkSat, isDark ? 0.54 : 0.41),
    worstSurface,
    4.65,
    seed.mode
  );

  const accentBgAlpha = isDark ? 0.16 : 0.12;
  const compositedAccentBg = mixRgb(worstSurface, accentRgb, accentBgAlpha);
  const accentFg = ensureContrast(accentRgb, compositedAccentBg, 4.7, seed.mode);
  const accentBg = rgbaStr(accentRgb, accentBgAlpha);

  const statusInfo = ensureContrast(isDark ? [56, 189, 248] : [0, 96, 223], worstSurface, 4.7, seed.mode);
  const statusSuccess = ensureContrast(isDark ? [52, 211, 153] : [4, 108, 78], worstSurface, 4.7, seed.mode);
  const statusWarning = ensureContrast(isDark ? [251, 191, 36] : [154, 68, 6], worstSurface, 4.7, seed.mode);
  const statusDanger = ensureContrast(isDark ? [251, 113, 133] : [190, 18, 60], worstSurface, 4.7, seed.mode);

  const btnPrimaryBg = isDark ? textPrimary : hslToRgb(inkHue, inkSat * 0.5, 0.06);
  const btnPrimaryFg = isDark ? canvasRgb : [255, 255, 255] as RGB;
  const btnPrimaryHover = isDark ? mixRgb(btnPrimaryBg, s2, 0.18) : mixRgb(btnPrimaryBg, [255, 255, 255], 0.18);
  const btnTonalBg = isDark ? mixRgb(s1, s2, 0.45) : s1;
  const btnTonalHover = s3;
  const segTrack = isDark ? s2 : s3;
  const segBg = isDark ? mixRgb(s2, s3, 0.85) : [255, 255, 255] as RGB;

  const toastGlassRgb = isDark ? mixRgb(s3, [255, 255, 255], 0.08) : ([255, 255, 255] as RGB);
  const glassTopRgb = isDark ? mixRgb(s3, [255, 255, 255], 0.10) : ([255, 255, 255] as RGB);
  const glassMidRgb = isDark ? s2 : mixRgb([255, 255, 255], s1, 0.35);
  const glassBotRgb = isDark ? s1 : s1;
  const navTopRgb = isDark ? s2 : ([255, 255, 255] as RGB);
  const prismC1 = hslToRgb(ah, Math.min(as + 0.12, 0.95), isDark ? 0.66 : 0.46);
  const prismC2 = hslToRgb(ah + 36, Math.min(as + 0.08, 0.92), isDark ? 0.72 : 0.50);
  const prismC3 = hslToRgb(ah + 145, Math.min(as + 0.06, 0.88), isDark ? 0.64 : 0.46);
  const prismC4 = hslToRgb(ah - 38, Math.min(as + 0.1, 0.92), isDark ? 0.65 : 0.48);
  const prismC5 = hslToRgb(ah + 210, Math.min(as + 0.05, 0.84), isDark ? 0.66 : 0.44);
  const prismC6 = hslToRgb(ah + 175, Math.min(as + 0.07, 0.90), isDark ? 0.70 : 0.46);
  const caIntensityVal = customCaIntensity !== null
    ? Number.parseFloat(customCaIntensity).toFixed(2)
    : (isDark ? '0.90' : '0.96');

  return {
    '--opt-canvas': rgbToHex(canvasRgb),
    '--opt-surface-1': rgbToHex(s1),
    '--opt-surface-2': rgbToHex(s2),
    '--opt-surface-3': rgbToHex(s3),
    '--opt-surface-hover': isDark ? rgbaStr(textPrimary, 0.07) : rgbaStr(textPrimary, 0.055),
    '--opt-text-primary': rgbToHex(textPrimary),
    '--opt-text-secondary': rgbToHex(textSecondary),
    '--opt-text-muted': rgbToHex(textMuted),
    '--opt-text-subtle': rgbToHex(textSubtle),
    '--opt-divider': isDark ? rgbaStr(textPrimary, 0.095) : rgbaStr(textPrimary, 0.09),
    '--opt-focus-outline': rgbaStr(accentFg, 0.82),
    '--opt-accent-bg': accentBg,
    '--opt-accent-fg': rgbToHex(accentFg),
    '--opt-status-info': rgbToHex(statusInfo),
    '--opt-status-success': rgbToHex(statusSuccess),
    '--opt-status-warning': rgbToHex(statusWarning),
    '--opt-status-danger': rgbToHex(statusDanger),
    '--opt-btn-primary-bg': rgbToHex(btnPrimaryBg),
    '--opt-btn-primary-fg': rgbToHex(btnPrimaryFg),
    '--opt-btn-primary-hover': rgbToHex(btnPrimaryHover),
    '--opt-btn-tonal-bg': rgbToHex(btnTonalBg),
    '--opt-btn-tonal-hover': rgbToHex(btnTonalHover),
    '--opt-seg-track': rgbToHex(segTrack),
    '--opt-seg-bg': rgbToHex(segBg),
    '--opt-seg-shadow': isDark ? '0 1px 2px rgba(0, 0, 0, 0.50)' : '0 1px 2px rgba(15, 23, 42, 0.08)',
    '--opt-switch-track': rgbToHex(s3),
    '--opt-switch-thumb': rgbToHex(isDark ? textMuted : ([255, 255, 255] as RGB)),
    '--opt-switch-on-bg': rgbToHex(btnPrimaryBg),
    '--opt-switch-on-thumb': rgbToHex(btnPrimaryFg),
    '--opt-slider-track': isDark ? rgbaStr(textPrimary, 0.22) : rgbaStr(textPrimary, 0.16),
    '--opt-slider-ring': rgbaStr(accentFg, 0.28),
    '--opt-nav-bg': `linear-gradient(180deg, ${rgbaStr(navTopRgb, isDark ? 0.52 : 0.68)} 0%, ${rgbaStr(canvasRgb, isDark ? 0.16 : 0.24)} 72%, ${rgbaStr(canvasRgb, 0)} 100%)`,
    '--opt-glass-bg': `linear-gradient(155deg, ${rgbaStr(glassTopRgb, isDark ? 0.58 : 0.72)} 0%, ${rgbaStr(glassMidRgb, isDark ? 0.48 : 0.58)} 58%, ${rgbaStr(glassBotRgb, isDark ? 0.64 : 0.68)} 100%)`,
    '--opt-glass-rim': isDark
      ? `linear-gradient(155deg, ${rgbaStr(textPrimary, 0.18)} 0%, ${rgbaStr(accentFg, 0.07)} 40%, ${rgbaStr(textPrimary, 0.015)} 100%)`
      : `linear-gradient(155deg, rgba(255, 255, 255, 0.96) 0%, ${rgbaStr(textPrimary, 0.085)} 44%, ${rgbaStr(textPrimary, 0.03)} 100%)`,
    '--opt-glass-shadow': isDark
      ? '0 22px 50px -14px rgba(0, 0, 0, 0.88), 0 6px 18px -4px rgba(0, 0, 0, 0.58)'
      : '0 18px 42px -12px rgba(15, 23, 42, 0.15), 0 4px 12px -4px rgba(15, 23, 42, 0.07)',
    '--opt-glass-filter': isDark ? 'blur(22px) saturate(185%) brightness(1.06)' : 'blur(22px) saturate(175%)',
    '--opt-glass-filter-refract': isDark
      ? 'url(#optical-refract) blur(10px) saturate(185%) brightness(1.06)'
      : 'url(#optical-refract) blur(10px) saturate(175%)',
    '--opt-toast-bg': rgbaStr(toastGlassRgb, isDark ? 0.40 : 0.50),
    '--opt-toast-filter': isDark
      ? 'blur(22px) saturate(210%) brightness(1.12)'
      : 'blur(22px) saturate(205%) brightness(1)',
    '--opt-toast-shadow': isDark
      ? '0 10px 28px -10px rgba(0, 0, 0, 0.60)'
      : '0 8px 24px -8px rgba(15, 23, 42, 0.13), 0 1px 4px rgba(15, 23, 42, 0.06)',
    '--opt-card-shadow': isDark
      ? '0 28px 72px rgba(0, 0, 0, 0.90)'
      : '0 24px 56px -16px rgba(15, 23, 42, 0.12)',
    '--opt-dof-card-filter': isDark
      ? 'blur(3px) brightness(0.45)'
      : 'blur(2.6px) saturate(0.58) contrast(0.94)',
    '--opt-dof-viewport-filter': isDark
      ? 'blur(4px) brightness(0.42)'
      : 'blur(4px) brightness(0.93) saturate(0.86)',
    '--opt-dof-toast-1': isDark ? 'blur(1.2px) brightness(0.60)' : 'blur(1px) brightness(0.96)',
    '--opt-dof-toast-2': isDark ? 'blur(2.2px) brightness(0.40)' : 'blur(2px) brightness(0.92)',
    '--opt-pb-scrim-top': `linear-gradient(to bottom, ${rgbaStr(canvasRgb, 0.46)} 0%, transparent 100%)`,
    '--opt-pb-scrim-bot': `linear-gradient(to top, ${rgbaStr(canvasRgb, 0.90)} 0%, transparent 100%)`,
    '--opt-curtain-canvas': `linear-gradient(to bottom, transparent 0%, ${rgbaStr(canvasRgb, 0.88)} 68%, var(--opt-canvas) 100%)`,
    '--opt-melt-surface-1': `linear-gradient(to bottom, transparent 0%, ${rgbaStr(s1, 0.94)} 65%, var(--opt-surface-1) 100%)`,
    '--opt-melt-surface-2': `linear-gradient(to bottom, transparent 0%, ${rgbaStr(s2, 0.94)} 65%, var(--opt-surface-2) 100%)`,
    '--opt-backdrop-scrim': isDark ? rgbaStr(canvasRgb, 0.62) : 'rgba(15, 23, 42, 0.24)',
    '--opt-chart-stroke': rgbToHex(textPrimary),
    '--opt-chart-fill-top': rgbaStr(accentFg, isDark ? 0.22 : 0.15),
    '--opt-chart-grid': rgbaStr(textPrimary, 0.065),
    '--opt-shimmer-glint': isDark ? rgbaStr(textPrimary, 0.085) : 'rgba(255, 255, 255, 0.72)',
    '--opt-eclipse-halo': isDark
      ? `radial-gradient(circle, ${rgbaStr(accentFg, 0.72)} 0%, ${rgbaStr(accentFg, 0.18)} 48%, transparent 74%)`
      : `radial-gradient(circle, ${rgbaStr(textPrimary, 0.24)} 0%, ${rgbaStr(textPrimary, 0.08)} 50%, transparent 75%)`,
    '--opt-eclipse-core': rgbToHex(isDark ? canvasRgb : ([255, 255, 255] as RGB)),
    '--opt-prism-c1': rgbaStr(prismC1, 0.94),
    '--opt-prism-c2': rgbaStr(prismC2, 0.88),
    '--opt-prism-c3': rgbaStr(prismC3, 0.86),
    '--opt-prism-c4': rgbaStr(prismC4, 0.88),
    '--opt-prism-c5': rgbaStr(prismC5, 0.80),
    '--opt-prism-c6': rgbaStr(prismC6, 0.88),
    '--opt-ca-cyan': rgbaStr(prismC1, 0.48),
    '--opt-ca-red': rgbaStr(prismC4, 0.46),
    '--opt-ca-intensity': caIntensityVal,
    '--opt-ca-ambient-mult': isDark ? '0.46' : '0.50',
    '--opt-apo-spot': isDark ? rgbaStr(textPrimary, 0.46) : rgbaStr(textPrimary, 0.34),
    '--opt-apo-ambient': isDark ? rgbaStr(textPrimary, 0.20) : rgbaStr(textPrimary, 0.16),
    '--opt-scroll-thumb': isDark ? rgbaStr(textPrimary, 0.24) : rgbaStr(textPrimary, 0.20),
    '--opt-scroll-thumb-hover': isDark ? rgbaStr(textPrimary, 0.46) : rgbaStr(textPrimary, 0.38),
  };
}

function updateWcagReadout() {
  const styles = getComputedStyle(document.documentElement);
  const bgTokens = ['--opt-canvas', '--opt-surface-1', '--opt-surface-2', '--opt-surface-3'];
  const bgRgbs = bgTokens
    .map((tok) => parseHexColor(styles.getPropertyValue(tok).trim()))
    .filter((rgb): rgb is RGB => rgb !== null);
  if (bgRgbs.length === 0) return;
  const tiers: Array<['primary' | 'secondary' | 'muted' | 'subtle', string]> = [
    ['primary', '--opt-text-primary'],
    ['secondary', '--opt-text-secondary'],
    ['muted', '--opt-text-muted'],
    ['subtle', '--opt-text-subtle'],
  ];
  tiers.forEach(([tier, token]) => {
    const el = document.querySelector<HTMLElement>(`[data-wcag-tier="${tier}"]`);
    const fgRgb = parseHexColor(styles.getPropertyValue(token).trim());
    if (!el || !fgRgb) return;
    const ratio = Math.min(...bgRgbs.map((bg) => contrastRatio(fgRgb, bg)));
    const grade = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'LOW';
    el.textContent = `${ratio.toFixed(1)}:1 ${grade}`;
    el.className = `text-[11px] font-mono optical-tabular ${
      ratio >= 4.5 ? 'text-status-success' : 'text-status-warning'
    }`;
  });
}

function syncCustomInputsFromState() {
  customModeButtons.forEach((btn) => {
    btn.setAttribute('aria-selected', String(btn.dataset.customMode === customState.mode));
  });
  if (customCanvasColor) customCanvasColor.value = customState.canvas;
  if (customCanvasHex) customCanvasHex.value = customState.canvas.toUpperCase();
  if (customAccentColor) customAccentColor.value = customState.accent;
  if (customAccentHex) customAccentHex.value = customState.accent.toUpperCase();
  if (customStepSlider) {
    customStepSlider.value = customState.step.toFixed(2);
    syncOpticalSlider(customStepSlider);
  }
  if (customStepVal) customStepVal.textContent = `${customState.step.toFixed(2)}×`;
  if (customThemeSlug) customThemeSlug.value = customState.slug;
}

function seedEditorFromCurrentPreset() {
  const cfg = getOpticalConfig();
  const styles = getComputedStyle(document.documentElement);
  const canvasRgb = parseHexColor(styles.getPropertyValue('--opt-canvas').trim());
  const accentRgb = parseHexColor(styles.getPropertyValue('--opt-accent-fg').trim());
  customState = {
    mode: THEME_META[cfg.theme].scheme === 'light' ? 'light' : 'dark',
    canvas: canvasRgb ? rgbToHex(canvasRgb) : '#000000',
    accent: accentRgb ? rgbToHex(accentRgb) : '#3291ff',
    step: 1.0,
    slug: customState.slug || 'custom',
  };
  syncCustomInputsFromState();
}

let customApplyRaf = 0;

function cancelPendingCustomApply() {
  if (customApplyRaf) {
    cancelAnimationFrame(customApplyRaf);
    customApplyRaf = 0;
  }
}

function scheduleCustomApply() {
  if (!customApplyRaf) {
    customApplyRaf = requestAnimationFrame(() => {
      customApplyRaf = 0;
      applyCustomPalette();
    });
  }
}

function clearCustomPalette(reseedFromPreset = true) {
  cancelPendingCustomApply();
  Object.keys(customDerivedTokens).forEach((k) => {
    document.documentElement.style.removeProperty(k);
  });
  document.documentElement.style.removeProperty('color-scheme');
  customDerivedTokens = {};
  customPaletteActive = false;
  customPrismOverride = null;
  customBadge?.classList.add('hidden');
  if (exportPanelTitle) exportPanelTitle.textContent = 'LIVE COMPUTED TOKENS SNAPSHOT';
  if (reseedFromPreset) seedEditorFromCurrentPreset();
}

function applyCustomPalette() {
  const derived = deriveCustomTokens(customState);
  Object.entries(derived).forEach(([k, v]) => {
    document.documentElement.style.setProperty(k, v);
  });
  document.documentElement.style.colorScheme = customState.mode;
  customDerivedTokens = derived;
  customPaletteActive = true;
  const rgb = parseHexColor(customState.canvas) ?? [8, 3, 5];
  customPrismOverride = {
    bg: [rgb[0] / 255, rgb[1] / 255, rgb[2] / 255],
    bgHex: customState.canvas,
    mode: customState.mode,
  };
  customBadge?.classList.remove('hidden');
  if (exportPanelTitle) {
    const safeSlug = (customState.slug.trim().replace(/[^a-zA-Z0-9_-]/g, '') || 'custom').toLowerCase();
    exportPanelTitle.textContent = `EXPORT READY · html[data-theme="${safeSlug}"]`;
  }
  syncLabUI();
}

const THEME_META: Record<OpticalTheme, { label: string; scheme: string }> = {
  oled: { label: 'OLED 纯黑', scheme: 'dark' },
  white: { label: '光学极白', scheme: 'light' },
  'deep-cyan': { label: '深邃青蓝', scheme: 'dark' },
  'eclipse-red': { label: '日蚀绯红', scheme: 'dark' },
};

const SWATCH_TOKENS: Array<{
  name: string;
  token: string;
  desc: string;
  badge: string;
  isAccent?: boolean;
}> = [
  { name: 'Canvas', token: '--opt-canvas', desc: 'Z0 主画布底色', badge: 'Z0 · Canvas' },
  { name: 'Surface 1', token: '--opt-surface-1', desc: 'Z1 容器实色层', badge: 'Z1 · Card Base' },
  { name: 'Surface 2', token: '--opt-surface-2', desc: 'Z2 聚焦/浮起实色层', badge: 'Z2 · Elevated' },
  { name: 'Surface 3', token: '--opt-surface-3', desc: 'Z3 嵌套/轨道实色层', badge: 'Z3 · Nested' },
  { name: 'Accent', token: '--opt-accent-fg', desc: '唯一稀缺强调色', badge: 'Scarce Accent', isAccent: true },
];

const EXPORT_TOKEN_LIST = [
  '--opt-canvas',
  '--opt-surface-1',
  '--opt-surface-2',
  '--opt-surface-3',
  '--opt-text-primary',
  '--opt-text-secondary',
  '--opt-text-muted',
  '--opt-text-subtle',
  '--opt-divider',
  '--opt-accent-bg',
  '--opt-accent-fg',
  '--opt-btn-primary-bg',
  '--opt-seg-track',
  '--opt-seg-bg',
  '--opt-status-info',
  '--opt-status-success',
  '--opt-status-warning',
  '--opt-status-danger',
  '--opt-ca-intensity',
];

function buildExportSnippet(): string {
  const cfg = getOpticalConfig();
  if (customPaletteActive && Object.keys(customDerivedTokens).length > 0) {
    const safeSlug = (customState.slug.trim().replace(/[^a-zA-Z0-9_-]/g, '') || 'custom').toLowerCase();
    const tokensForExport: Record<string, string> = { ...customDerivedTokens };
    if (customCaIntensity !== null) {
      tokensForExport['--opt-ca-intensity'] = Number.parseFloat(customCaIntensity).toFixed(2);
    }
    const lines = Object.entries(tokensForExport).map(([k, v]) => `  ${k}: ${v};`);
    return [
      `/* Paste into src/core/optical-tokens.css inside @layer base.`,
      `   Also register "${safeSlug}" in src/core/optical-engine.ts (VALID_THEMES / getOpticalInitScript)`,
      `   and, if dark, in src/core/tailwind-theme.css (@custom-variant dark). */`,
      `html[data-theme="${safeSlug}"] {`,
      `  color-scheme: ${customState.mode};`,
      ...lines,
      `}`,
    ].join('\n');
  }

  const styles = getComputedStyle(document.documentElement);
  const lines = EXPORT_TOKEN_LIST.map((tok) => {
    const val = styles.getPropertyValue(tok).trim();
    return `  ${tok}: ${val};`;
  });

  return [
    `<!-- HTML 4D Attributes (Single Source of Truth) -->`,
    `<html data-theme="${cfg.theme}" data-prism="${cfg.prism}" data-ambient="${cfg.ambient}" data-font="${cfg.font}"${cfg.reduced ? ' data-optical-reduced="true"' : ''}>`,
    ``,
    `/* Computed Core Tokens for [data-theme="${cfg.theme}"] */`,
    `:root {`,
    ...lines,
    `}`,
  ].join('\n');
}

function renderSwatches() {
  if (!swatchGrid) return;
  const styles = getComputedStyle(document.documentElement);
  swatchGrid.replaceChildren();

  SWATCH_TOKENS.forEach((item) => {
    const hex = styles.getPropertyValue(item.token).trim();
    const card = document.createElement('div');
    card.className = 'optical-prism prism-hover rounded-2xl bg-surface-1 p-4 space-y-3';

    const preview = document.createElement('div');
    if (item.isAccent) {
      preview.className = 'h-14 rounded-xl flex items-center justify-center font-mono text-[11px] font-medium';
      preview.style.background = 'var(--opt-accent-bg)';
      preview.style.color = 'var(--opt-accent-fg)';
      preview.textContent = item.badge;
    } else {
      preview.className = 'h-14 rounded-xl flex items-center justify-center font-mono text-[10px] text-ink-subtle';
      preview.style.backgroundColor = `var(${item.token})`;
      preview.textContent = item.badge;
    }

    const meta = document.createElement('div');
    const title = document.createElement('div');
    title.className = 'text-xs font-medium text-ink-primary flex items-center justify-between gap-1';
    const nameSpan = document.createElement('span');
    nameSpan.textContent = item.name;
    const hexSpan = document.createElement('span');
    hexSpan.className = 'font-mono text-[11px] text-ink-muted optical-tabular';
    hexSpan.textContent = hex;
    title.append(nameSpan, hexSpan);

    const desc = document.createElement('div');
    desc.className = 'text-[11px] text-ink-subtle mt-1';
    desc.textContent = item.desc;

    meta.append(title, desc);
    card.append(preview, meta);
    swatchGrid.appendChild(card);
  });
}

function syncLabUI() {
  const cfg = getOpticalConfig();
  const styles = getComputedStyle(document.documentElement);
  const canvasHex = styles.getPropertyValue('--opt-canvas').trim();

  themeButtons.forEach((btn) => {
    btn.setAttribute('aria-selected', String(btn.dataset.themeChoice === cfg.theme));
  });
  const activePreset =
    cfg.prism === 'apo' ? 'apo' : cfg.ambient === 'off' ? 'quiet' : 'balanced';
  presetButtons.forEach((btn) => {
    btn.setAttribute('aria-selected', String(btn.dataset.presetChoice === activePreset));
  });
  fontButtons.forEach((btn) => {
    btn.setAttribute('aria-selected', String(btn.dataset.fontChoice === cfg.font));
  });

  if (labAmbientBtn) labAmbientBtn.setAttribute('aria-pressed', String(cfg.ambient === 'on'));
  if (labAmbientText) labAmbientText.textContent = `流光: ${cfg.ambient.toUpperCase()}`;
  if (labAmbientDot) {
    labAmbientDot.className = `w-1.5 h-1.5 rounded-full shrink-0 ${
      cfg.ambient === 'on' ? 'bg-status-success' : 'bg-ink-subtle'
    }`;
  }

  if (labPrismBtn) labPrismBtn.setAttribute('aria-pressed', String(cfg.prism === 'apo'));
  if (labPrismText) labPrismText.textContent = `APO: ${cfg.prism === 'apo' ? 'ON' : 'OFF'}`;
  if (labPrismDot) {
    labPrismDot.className = `w-1.5 h-1.5 rounded-full shrink-0 ${
      cfg.prism === 'apo' ? 'bg-ink-primary' : 'bg-status-info'
    }`;
  }

  if (labFontBtn) labFontBtn.textContent = cfg.font === 'inter' ? 'Inter' : 'Geist';
  if (heroAmbientBtn) {
    heroAmbientBtn.textContent = cfg.ambient === 'on' ? '关闭常驻流光' : '开启常驻流光';
  }
  if (heroApoBtn) {
    heroApoBtn.textContent = cfg.prism === 'apo' ? '恢复彩色色散' : '切换 APO 单色';
  }

  if (metaPrism) {
    metaPrism.textContent = cfg.prism === 'apo' ? '单色棱镜 · APO' : '色散棱镜 · ON';
  }
  if (metaAmbient) {
    metaAmbient.textContent = cfg.ambient === 'on' ? '节制常驻流光 · ON' : '常驻流光关闭 · OFF';
  }
  if (metaCanvas) metaCanvas.textContent = canvasHex;
  if (metaFont) metaFont.textContent = cfg.font === 'inter' ? 'Inter' : 'Geist';

  if (labAmbientSwitch) labAmbientSwitch.setAttribute('aria-checked', String(cfg.ambient === 'on'));
  if (labReducedSwitch) labReducedSwitch.setAttribute('aria-checked', String(cfg.reduced));

  if (labCaSlider && labCaVal && customCaIntensity === null) {
    const numeric = Number.parseFloat(styles.getPropertyValue('--opt-ca-intensity').trim() || '0.86');
    labCaSlider.value = numeric.toFixed(2);
    syncOpticalSlider(labCaSlider);
    labCaVal.textContent = numeric.toFixed(2);
  }

  if (fontStackReadout) {
    fontStackReadout.textContent =
      cfg.font === 'inter' ? 'Inter + JetBrains Mono + CJK' : 'Geist + Geist Mono + CJK';
  }

  document.querySelectorAll<HTMLTableRowElement>('[data-row-theme]').forEach((row) => {
    const rowTheme = row.dataset.rowTheme as OpticalTheme;
    const isCurrent = rowTheme === cfg.theme;
    row.setAttribute('aria-current', String(isCurrent));
    const stateCell = row.querySelector<HTMLElement>('[data-row-state]');
    if (stateCell) {
      stateCell.textContent = isCurrent ? 'ACTIVE' : THEME_META[rowTheme].scheme;
      stateCell.className = `py-3.5 px-3 font-mono text-right ${
        isCurrent ? 'text-status-success' : 'text-ink-subtle'
      }`;
    }
  });

  renderSwatches();
  updateWcagReadout();
  if (!customPaletteActive) {
    seedEditorFromCurrentPreset();
  }
  if (tokensExportCode) tokensExportCode.textContent = buildExportSnippet();
  exportScrollCtrl?.update();
  wakePrismLoop();
}

subscribeOpticalConfig(syncLabUI);
syncLabUI();
initAllOpticalSegmentedControls();

function applyLabTheme(theme: OpticalTheme) {
  customCaIntensity = null;
  document.documentElement.style.removeProperty('--opt-ca-intensity');
  if (customPaletteActive) {
    clearCustomPalette(false);
  }
  setOpticalConfig({ theme });
}

/* --- Custom Palette Editor Handlers --- */
customModeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const nextMode = btn.dataset.customMode === 'light' ? 'light' : 'dark';
    if (customState.mode !== nextMode) {
      customState.mode = nextMode;
      // Nudge canvas into appropriate luminance hemisphere when toggling dark/light if still extreme opposite
      const rgb = parseHexColor(customState.canvas);
      if (rgb) {
        const lum = relativeLuminance(rgb);
        if (nextMode === 'light' && lum < 0.25) customState.canvas = '#f7f8fa';
        if (nextMode === 'dark' && lum > 0.55) customState.canvas = '#030202';
      }
      syncCustomInputsFromState();
      applyCustomPalette();
    }
  });
});

customCanvasColor?.addEventListener('input', () => {
  customState.canvas = customCanvasColor.value.toLowerCase();
  if (customCanvasHex) customCanvasHex.value = customState.canvas.toUpperCase();
  scheduleCustomApply();
});

customCanvasHex?.addEventListener('input', () => {
  const val = customCanvasHex.value.trim();
  const normalized = val.startsWith('#') ? val : `#${val}`;
  if (/^#[0-9a-fA-F]{6}$/.test(normalized)) {
    customState.canvas = normalized.toLowerCase();
    if (customCanvasColor) customCanvasColor.value = customState.canvas;
    scheduleCustomApply();
  }
});
customCanvasHex?.addEventListener('blur', () => {
  if (customCanvasHex) customCanvasHex.value = customState.canvas.toUpperCase();
});

customAccentColor?.addEventListener('input', () => {
  customState.accent = customAccentColor.value.toLowerCase();
  if (customAccentHex) customAccentHex.value = customState.accent.toUpperCase();
  scheduleCustomApply();
});

customAccentHex?.addEventListener('input', () => {
  const val = customAccentHex.value.trim();
  const normalized = val.startsWith('#') ? val : `#${val}`;
  if (/^#[0-9a-fA-F]{6}$/.test(normalized)) {
    customState.accent = normalized.toLowerCase();
    if (customAccentColor) customAccentColor.value = customState.accent;
    scheduleCustomApply();
  }
});
customAccentHex?.addEventListener('blur', () => {
  if (customAccentHex) customAccentHex.value = customState.accent.toUpperCase();
});

customStepSlider?.addEventListener('input', () => {
  const val = Number.parseFloat(customStepSlider.value);
  if (Number.isFinite(val)) {
    customState.step = val;
    if (customStepVal) customStepVal.textContent = `${val.toFixed(2)}×`;
    scheduleCustomApply();
  }
});

customThemeSlug?.addEventListener('input', () => {
  customState.slug = customThemeSlug.value;
  if (customPaletteActive) {
    const safeSlug = (customState.slug.trim().replace(/[^a-zA-Z0-9_-]/g, '') || 'custom').toLowerCase();
    if (exportPanelTitle) exportPanelTitle.textContent = `EXPORT READY · html[data-theme="${safeSlug}"]`;
    if (tokensExportCode) tokensExportCode.textContent = buildExportSnippet();
    exportScrollCtrl?.update();
  }
});

customSeedFromCurrentBtn?.addEventListener('click', () => {
  clearCustomPalette(true);
  syncLabUI();
  toasts?.push({
    type: 'info',
    title: '已载入当前预设种子色',
    description: `${THEME_META[getOpticalConfig().theme].label} · 可直接微调底色与强调色`,
  });
});

customResetBtn?.addEventListener('click', () => {
  clearCustomPalette(true);
  syncLabUI();
  toasts?.push({
    type: 'success',
    title: '已恢复官方预设主题',
    description: `当前生效：${THEME_META[getOpticalConfig().theme].label}`,
  });
});

themeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    applyLabTheme(btn.dataset.themeChoice as OpticalTheme);
  });
});

presetButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const choice = btn.dataset.presetChoice;
    if (choice === 'balanced') setOpticalConfig({ prism: 'on', ambient: 'on' });
    else if (choice === 'quiet') setOpticalConfig({ prism: 'on', ambient: 'off' });
    else if (choice === 'apo') setOpticalConfig({ prism: 'apo', ambient: 'on' });
  });
});

fontButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    setOpticalConfig({ font: btn.dataset.fontChoice as OpticalFontPreset });
  });
});

function toggleAmbient() {
  setOpticalConfig({ ambient: getOpticalConfig().ambient === 'on' ? 'off' : 'on' });
}

function toggleApo() {
  setOpticalConfig({ prism: getOpticalConfig().prism === 'apo' ? 'on' : 'apo' });
}

labAmbientBtn?.addEventListener('click', toggleAmbient);
labAmbientSwitch?.addEventListener('click', toggleAmbient);
heroAmbientBtn?.addEventListener('click', toggleAmbient);

labPrismBtn?.addEventListener('click', toggleApo);
heroApoBtn?.addEventListener('click', toggleApo);

labFontBtn?.addEventListener('click', () => {
  setOpticalConfig({ font: getOpticalConfig().font === 'geist' ? 'inter' : 'geist' });
});

labReducedSwitch?.addEventListener('click', () => {
  setOpticalConfig({ reduced: !getOpticalConfig().reduced });
});

let labCaExportRaf = 0;
labCaSlider?.addEventListener('input', () => {
  const numeric = Number.parseFloat(labCaSlider.value);
  if (!Number.isFinite(numeric)) return;
  customCaIntensity = numeric.toFixed(4);
  document.documentElement.style.setProperty('--opt-ca-intensity', customCaIntensity);
  if (labCaVal) labCaVal.textContent = numeric.toFixed(2);
  if (tokensExportCode && !labCaExportRaf) {
    labCaExportRaf = requestAnimationFrame(() => {
      labCaExportRaf = 0;
      if (tokensExportCode) tokensExportCode.textContent = buildExportSnippet();
    });
  }
});

/* --- Foundation Elements Interactive Handlers --- */
document.getElementById('demo-btn-primary')?.addEventListener('click', () => {
  toasts?.push({ type: 'success', title: 'Primary 操作已触发', description: '实色高反差主按钮，明暗主题自动反色' });
});
document.getElementById('demo-btn-tonal')?.addEventListener('click', () => {
  toasts?.push({ type: 'info', title: 'Tonal 次级操作', description: '无描边实体色阶按压与微抬升反馈' });
});
document.getElementById('demo-btn-ghost')?.addEventListener('click', () => {
  toasts?.push({ type: 'warning', title: 'Ghost 轻量按钮', description: '默认透明，悬停渐入 --opt-surface-hover' });
});

const labToastTypes: Array<{ type: 'info' | 'success' | 'warning' | 'error'; title: string; description: string }> = [
  { type: 'info', title: '无描边浸润毛玻璃已就绪', description: '0px 外框 + 22px 高饱和背景模糊 + 2px 语义微条' },
  { type: 'success', title: 'WCAG AA 对比度校验通过', description: '当前主题四级文字层级均满足 ≥ 4.5:1' },
  { type: 'warning', title: '检测到高色散光斑增益', description: '户外强光下推荐切换至 APO 纯单色模式' },
  { type: 'error', title: '语义危险态最高优先级', description: '即使开启 APO 或关闭常驻流光仍强制显示' },
];
let labToastIdx = 0;
document.getElementById('lab-toast-btn')?.addEventListener('click', () => {
  const sample = labToastTypes[labToastIdx % labToastTypes.length]!;
  labToastIdx += 1;
  toasts?.push(sample);
});

/* --- Optical Input Invalid Toggle --- */
const labInputShell = document.getElementById('lab-input-shell');
const labInputError = document.getElementById('lab-input-error');
const toggleInvalidBtn = document.getElementById('toggle-invalid-btn');
let isLabInvalid = false;

toggleInvalidBtn?.addEventListener('click', () => {
  isLabInvalid = !isLabInvalid;
  labInputShell?.setAttribute('data-invalid', String(isLabInvalid));
  if (labInputError) {
    labInputError.textContent = isLabInvalid ? '1px 语义危险描边已激活（APO 模式下同样强制生效）' : '';
    labInputError.classList.toggle('opacity-0', !isLabInvalid);
  }
  toggleInvalidBtn.textContent = isLabInvalid ? '清除危险状态' : '模拟危险校验';
});

/* --- DOF Focus Plane Swap --- */
const labDofA = document.getElementById('lab-dof-a');
const labDofB = document.getElementById('lab-dof-b');

function focusLabDof(target: 'a' | 'b') {
  const aActive = target === 'a';
  labDofA?.setAttribute('data-focused', String(aActive));
  labDofA?.setAttribute('aria-pressed', String(aActive));
  labDofA?.classList.toggle('prism-active', aActive);

  labDofB?.setAttribute('data-focused', String(!aActive));
  labDofB?.setAttribute('aria-pressed', String(!aActive));
  labDofB?.classList.toggle('prism-active', !aActive);
}

[
  [labDofA, 'a'] as const,
  [labDofB, 'b'] as const,
].forEach(([el, key]) => {
  el?.addEventListener('click', () => focusLabDof(key));
  el?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      focusLabDof(key);
    }
  });
});

document.querySelectorAll<HTMLTableRowElement>('[data-row-theme]').forEach((row) => {
  const apply = () => {
    const theme = row.dataset.rowTheme as OpticalTheme;
    applyLabTheme(theme);
    toasts?.push({ type: 'info', title: `已切换至 ${THEME_META[theme].label}`, description: 'WebGL 着色器与 Design Tokens 已实时同步' });
  };
  row.addEventListener('click', apply);
  row.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      apply();
    }
  });
});

copyTokensBtn?.addEventListener('click', async () => {
  const snippet = buildExportSnippet();
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(snippet);
      toasts?.push({ type: 'success', title: 'Tokens 已复制', description: '已写入剪贴板，可直接粘贴至项目 CSS' });
    } else {
      throw new Error('Clipboard unavailable');
    }
  } catch {
    toasts?.push({ type: 'warning', title: '剪贴板权限受限', description: '请在安全上下文下重试，或直接选中下方代码块复制' });
  }
});

