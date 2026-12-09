import * as THREE from 'three';

function createCanvasTexture(
  width,
  height,
  drawFn,
  { repeatX = 1, repeatY = 1, srgb = true, nearest = true } = {}
) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = nearest ? THREE.NearestFilter : THREE.LinearFilter;
  tex.minFilter = nearest ? THREE.NearestFilter : THREE.LinearMipmapLinearFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function hash2D(x, y, seed = 1) {
  let n = Math.imul(x * 374761393 + y * 668265263 + seed * 1442695041, 1274126177);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

let cachedTextures = null;

export function getPixelTextures() {
  if (cachedTextures || typeof document === 'undefined') return cachedTextures;

  // Rich terracotta / sienna / warm ochre soil voxel texture
  const soil = createCanvasTexture(32, 32, (ctx, w, h) => {
    const palette = ['#8E5026', '#7A421E', '#A15E2E', '#6B3818', '#B36C38', '#592E13'];
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const r = hash2D(x, y, 7);
        const idx = r < 0.14 ? 5 : r < 0.34 ? 3 : r < 0.62 ? 0 : r < 0.82 ? 1 : r < 0.94 ? 2 : 4;
        ctx.fillStyle = palette[idx];
        ctx.fillRect(x, y, 2, 2);
      }
    }
    // Subtle pebble & highlight pixels
    ctx.fillStyle = '#C6824B';
    ctx.fillRect(6, 4, 2, 2);
    ctx.fillRect(22, 18, 2, 2);
    ctx.fillStyle = '#4A250E';
    ctx.fillRect(14, 10, 4, 2);
    ctx.fillRect(4, 24, 2, 2);
  });

  const soilBump = createCanvasTexture(
    32,
    32,
    (ctx, w, h) => {
      for (let y = 0; y < h; y += 2) {
        for (let x = 0; x < w; x += 2) {
          const v = Math.floor(90 + hash2D(x, y, 7) * 145);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(x, y, 2, 2);
        }
      }
    },
    { srgb: false }
  );

  // Vibrant meadow-emerald voxel grass with organic pixel clovers & depth
  const grass = createCanvasTexture(
    32,
    32,
    (ctx, w, h) => {
      const palette = ['#56B43C', '#67C84A', '#4AA132', '#78D758', '#3F8E2A'];
      for (let y = 0; y < h; y += 2) {
        for (let x = 0; x < w; x += 2) {
          const r = hash2D(x, y, 19);
          const idx = r < 0.14 ? 4 : r < 0.38 ? 2 : r < 0.72 ? 0 : r < 0.9 ? 1 : 3;
          ctx.fillStyle = palette[idx];
          ctx.fillRect(x, y, 2, 2);
        }
      }
      // Little crisp grass blades & wildflower specks
      ctx.fillStyle = '#92EA6B';
      ctx.fillRect(4, 6, 2, 2);
      ctx.fillRect(18, 22, 2, 2);
      ctx.fillRect(26, 8, 2, 2);
      ctx.fillStyle = '#FFE066';
      ctx.fillRect(12, 14, 2, 2);
    },
    { repeatX: 22, repeatY: 22 }
  );

  // Minecraft-style grass-over-soil block side texture for terraced cliffs
  const grassSide = createCanvasTexture(32, 32, (ctx, w, h) => {
    const soilPalette = ['#8E5026', '#7A421E', '#A15E2E', '#6B3818', '#B36C38'];
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const idx = Math.floor(hash2D(x, y, 31) * soilPalette.length);
        ctx.fillStyle = soilPalette[idx];
        ctx.fillRect(x, y, 2, 2);
      }
    }
    // Overhanging vibrant grass lip
    for (let x = 0; x < w; x += 2) {
      const drop = 6 + Math.floor(hash2D(x, 1, 99) * 6);
      for (let y = 0; y < drop; y += 2) {
        ctx.fillStyle = y < 4 ? '#67C84A' : y < 8 ? '#56B43C' : '#43942D';
        ctx.fillRect(x, y, 2, 2);
      }
      ctx.fillStyle = 'rgba(36, 20, 12, 0.32)';
      ctx.fillRect(x, drop, 2, 2);
    }
  });

  // Warm golden-ochre packed construction site dirt ground (organic fine pixel grit)
  const dirtPad = createCanvasTexture(
    64,
    64,
    (ctx, w, h) => {
      const palette = ['#C68B46', '#B97E3B', '#D39752', '#AC7232', '#D8A25F', '#9A6228'];
      for (let y = 0; y < h; y += 2) {
        for (let x = 0; x < w; x += 2) {
          const r = hash2D(x, y, 53);
          const idx = r < 0.12 ? 5 : r < 0.32 ? 3 : r < 0.6 ? 0 : r < 0.8 ? 1 : r < 0.94 ? 2 : 4;
          ctx.fillStyle = palette[idx];
          ctx.fillRect(x, y, 2, 2);
        }
      }
      // Subtle scattered pebbles & tire-track warmth
      for (let i = 0; i < 18; i++) {
        const px = Math.floor(hash2D(i, 3, 71) * 30) * 2;
        const py = Math.floor(hash2D(i, 9, 71) * 30) * 2;
        ctx.fillStyle = i % 2 === 0 ? '#855220' : '#E2B472';
        ctx.fillRect(px, py, 2, 2);
      }
    },
    { repeatX: 5, repeatY: 5 }
  );

  const hazard = createCanvasTexture(32, 32, (ctx, w) => {
    ctx.fillStyle = '#FFC928';
    ctx.fillRect(0, 0, w, w);
    ctx.fillStyle = '#241A16';
    for (let i = -w; i < w * 2; i += 12) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 6, 0);
      ctx.lineTo(i - w + 6, w);
      ctx.lineTo(i - w, w);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(0, 0, w, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, w - 2, w, 2);
  });

  const redWhite = createCanvasTexture(32, 32, (ctx, w) => {
    ctx.fillStyle = '#FFF5DC';
    ctx.fillRect(0, 0, w, w);
    ctx.fillStyle = '#E12D2D';
    for (let i = -w; i < w * 2; i += 14) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 7, 0);
      ctx.lineTo(i - w + 7, w);
      ctx.lineTo(i - w, w);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = '#241A16';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, w, w);
  });

  const concrete = createCanvasTexture(32, 32, (ctx, w, h) => {
    const palette = ['#CFC6B8', '#C2B8A9', '#DBD3C5', '#B5AB9C'];
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const idx = Math.floor(hash2D(x, y, 41) * palette.length);
        ctx.fillStyle = palette[idx];
        ctx.fillRect(x, y, 2, 2);
      }
    }
    ctx.fillStyle = 'rgba(50, 40, 32, 0.25)';
    ctx.fillRect(0, 0, w, 2);
    ctx.fillRect(0, 16, w, 1);
    ctx.fillStyle = 'rgba(255, 250, 240, 0.22)';
    ctx.fillRect(0, 2, w, 1);
  });

  const brickWall = createCanvasTexture(32, 32, (ctx, w, h) => {
    ctx.fillStyle = '#9E9084';
    ctx.fillRect(0, 0, w, h);
    const brickTones = ['#B55239', '#A24630', '#C45E42', '#943D28'];
    for (let row = 0; row < 4; row++) {
      const y = row * 8;
      const offset = row % 2 === 0 ? 0 : 8;
      for (let col = -1; col < 3; col++) {
        const x = col * 16 + offset;
        ctx.fillStyle = brickTones[(row * 3 + col + 4) % brickTones.length];
        ctx.fillRect(x + 1, y + 1, 14, 6);
        ctx.fillStyle = 'rgba(255, 230, 200, 0.14)';
        ctx.fillRect(x + 1, y + 1, 14, 1);
      }
    }
  });

  const woodCrate = createCanvasTexture(32, 32, (ctx, w, h) => {
    ctx.fillStyle = '#A66338';
    ctx.fillRect(0, 0, w, h);
    // Plank lines
    for (let y = 4; y < h - 4; y += 6) {
      ctx.fillStyle = '#6B3B1E';
      ctx.fillRect(4, y, w - 8, 1);
      ctx.fillStyle = '#BD7746';
      ctx.fillRect(4, y + 1, w - 8, 1);
    }
    // Outer frame
    ctx.fillStyle = '#754122';
    ctx.fillRect(0, 0, w, 4);
    ctx.fillRect(0, h - 4, w, 4);
    ctx.fillRect(0, 0, 4, h);
    ctx.fillRect(w - 4, 0, 4, h);
    ctx.strokeStyle = '#3B1E0D';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);
    // Diagonal brace
    ctx.strokeStyle = '#874D29';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(4, h - 4);
    ctx.lineTo(w - 4, 4);
    ctx.stroke();
  });

  // Voxel tree bark & leaf clusters
  const bark = createCanvasTexture(32, 32, (ctx, w, h) => {
    const tones = ['#6B3E21', '#5A3219', '#7B4A2A', '#4B2813'];
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const stretch = hash2D(x, Math.floor(y / 6), 88);
        const idx = Math.floor(stretch * tones.length);
        ctx.fillStyle = tones[idx];
        ctx.fillRect(x, y, 2, 2);
      }
    }
  });

  const leaves = createCanvasTexture(32, 32, (ctx, w, h) => {
    const tones = ['#4FAE37', '#62C747', '#3E9329', '#77D75A', '#2E781E'];
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const r = hash2D(x, y, 105);
        const idx = r < 0.16 ? 4 : r < 0.36 ? 2 : r < 0.68 ? 0 : r < 0.88 ? 1 : 3;
        ctx.fillStyle = tones[idx];
        ctx.fillRect(x, y, 2, 2);
      }
    }
  });

  // Yellow construction steel panel & crane truss lattice
  const yellowSteel = createCanvasTexture(32, 32, (ctx, w, h) => {
    ctx.fillStyle = '#FFC928';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#FFD95A';
    ctx.fillRect(0, 0, w, 3);
    ctx.fillRect(0, 0, 3, h);
    ctx.fillStyle = '#E09B00';
    ctx.fillRect(0, h - 3, w, 3);
    ctx.fillRect(w - 3, 0, 3, h);
    ctx.fillStyle = 'rgba(36, 26, 22, 0.12)';
    ctx.fillRect(4, 4, 2, 2);
    ctx.fillRect(w - 6, 4, 2, 2);
    ctx.fillRect(4, h - 6, 2, 2);
    ctx.fillRect(w - 6, h - 6, 2, 2);
  });

  const craneLattice = createCanvasTexture(32, 32, (ctx, w, h) => {
    ctx.fillStyle = '#2B3642';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#FFC928';
    ctx.fillRect(0, 0, w, 4);
    ctx.fillRect(0, h - 4, w, 4);
    ctx.fillRect(0, 0, 4, h);
    ctx.fillRect(w - 4, 0, 4, h);
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(2, 2);
    ctx.lineTo(w - 2, h - 2);
    ctx.moveTo(w - 2, 2);
    ctx.lineTo(2, h - 2);
    ctx.stroke();
  });

  // Bright azure sky gradient texture for TV background dome/backdrop
  const skyGradient = createCanvasTexture(
    4,
    128,
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0.0, '#136CE0');
      grad.addColorStop(0.42, '#2896F3');
      grad.addColorStop(0.78, '#55C6FF');
      grad.addColorStop(1.0, '#8BE0FF');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    },
    { nearest: false }
  );

  cachedTextures = {
    soil,
    soilBump,
    grass,
    grassSide,
    dirtPad,
    hazard,
    redWhite,
    concrete,
    brickWall,
    woodCrate,
    bark,
    leaves,
    yellowSteel,
    craneLattice,
    skyGradient,
  };
  return cachedTextures;
}
