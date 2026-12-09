import * as THREE from 'three';

function makeCanvasTex(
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

let roomTexturesCache = null;

export function getRoomTextures() {
  if (roomTexturesCache || typeof document === 'undefined') return roomTexturesCache;

  // Warm reddish-chestnut wooden wall planks with rich grain, bevel edges & seams
  const woodWall = makeCanvasTex(
    128,
    128,
    (ctx, w, h) => {
      const tones = ['#7A4222', '#874B27', '#6C391D', '#93542D', '#733D1F', '#814624'];
      const plankW = 16;
      for (let x = 0; x < w; x += plankW) {
        const col = Math.floor(x / plankW);
        const base = tones[col % tones.length];
        ctx.fillStyle = base;
        ctx.fillRect(x, 0, plankW, h);

        // Dark recessed plank seam + warm left bevel highlight
        ctx.fillStyle = '#33190C';
        ctx.fillRect(x, 0, 2, h);
        ctx.fillStyle = 'rgba(255, 210, 150, 0.14)';
        ctx.fillRect(x + 2, 0, 1, h);
        ctx.fillStyle = 'rgba(30, 14, 6, 0.16)';
        ctx.fillRect(x + plankW - 1, 0, 1, h);

        // Staggered horizontal plank end joint
        const jointY = ((col * 37 + 20) % 96) + 16;
        ctx.fillStyle = '#33190C';
        ctx.fillRect(x, jointY, plankW, 2);
        ctx.fillStyle = 'rgba(255, 215, 160, 0.14)';
        ctx.fillRect(x + 2, jointY + 2, plankW - 3, 1);

        // Organic wood grain streaks & knots
        for (let gy = 0; gy < h; gy += 4) {
          for (let gx = 3; gx < plankW - 2; gx += 2) {
            const r = hash2D(x + gx, Math.floor(gy / 4) + col * 11, 13);
            if (r < 0.22) {
              ctx.fillStyle = 'rgba(42, 20, 10, 0.18)';
              ctx.fillRect(x + gx, gy, 1, 4);
            } else if (r > 0.86) {
              ctx.fillStyle = 'rgba(255, 224, 175, 0.08)';
              ctx.fillRect(x + gx, gy, 1, 4);
            }
          }
        }
        // Wood knot & nail heads
        ctx.fillStyle = '#422211';
        ctx.fillRect(x + 7, (jointY + 28) % (h - 6), 3, 4);
        ctx.fillStyle = '#2B160B';
        ctx.fillRect(x + 4, jointY - 4, 2, 2);
        ctx.fillRect(x + 11, jointY - 4, 2, 2);
      }
    },
    { repeatX: 4, repeatY: 2 }
  );

  const woodWallBump = makeCanvasTex(
    128,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#C8C8C8';
      ctx.fillRect(0, 0, w, h);
      const plankW = 16;
      for (let x = 0; x < w; x += plankW) {
        const col = Math.floor(x / plankW);
        ctx.fillStyle = '#282828';
        ctx.fillRect(x, 0, 2, h);
        const jointY = ((col * 37 + 20) % 96) + 16;
        ctx.fillRect(x, jointY, plankW, 2);
        for (let gy = 0; gy < h; gy += 4) {
          const r = hash2D(col, gy, 17);
          const v = Math.floor(150 + r * 65);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(x + 2, gy, plankW - 2, 4);
        }
      }
    },
    { repeatX: 4, repeatY: 2, srgb: false }
  );

  // Rich warm wooden tabletop / desk planks
  const woodDesk = makeCanvasTex(
    128,
    64,
    (ctx, w, h) => {
      const tones = ['#8D522D', '#9B5C35', '#7F4826', '#A4643A'];
      for (let y = 0; y < h; y += 16) {
        const row = y / 16;
        ctx.fillStyle = tones[row % tones.length];
        ctx.fillRect(0, y, w, 16);
        ctx.fillStyle = '#381C0E';
        ctx.fillRect(0, y, w, 2);
        ctx.fillStyle = 'rgba(255, 224, 170, 0.16)';
        ctx.fillRect(0, y + 2, w, 1);

        for (let x = 0; x < w; x += 4) {
          const r = hash2D(Math.floor(x / 4) + row * 9, y, 29);
          if (r < 0.25) {
            ctx.fillStyle = 'rgba(42, 20, 10, 0.16)';
            ctx.fillRect(x, y + 4, 8, 2);
          } else if (r > 0.85) {
            ctx.fillStyle = 'rgba(255, 232, 185, 0.09)';
            ctx.fillRect(x, y + 8, 10, 2);
          }
        }
      }
    },
    { repeatX: 3, repeatY: 2 }
  );

  // Vibrant woven crimson-orange-gold geometric pixel carpet matching IMAGE 1
  const carpet = makeCanvasTex(96, 48, (ctx, w, h) => {
    // Deep crimson outer trim
    ctx.fillStyle = '#8F1919';
    ctx.fillRect(0, 0, w, h);
    // Golden-yellow woven border
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = '#FBBF24';
    ctx.fillRect(4, 3, w - 8, 2);
    ctx.fillRect(4, h - 5, w - 8, 2);
    // Inner dark red divider
    ctx.fillStyle = '#7F1D1D';
    ctx.fillRect(6, 6, w - 12, h - 12);

    // Woven geometric diamond/checker pattern inside rug
    for (let y = 8; y < h - 8; y += 2) {
      for (let x = 8; x < w - 8; x += 2) {
        const dx = Math.abs(((x - 8) % 16) - 7);
        const dy = Math.abs(((y - 8) % 16) - 7);
        const ring = dx + dy;
        let color = '#C82323';
        if (ring <= 4) color = '#F59E0B';
        else if (ring <= 7) color = '#EA580C';
        else if (ring <= 10) color = '#DC2626';
        else color = '#991B1B';

        // Subtle woven weft texture
        if ((x + y) % 4 === 0) {
          ctx.fillStyle = color;
          ctx.fillRect(x, y, 2, 2);
        } else {
          ctx.fillStyle = color;
          ctx.fillRect(x, y, 2, 2);
          ctx.fillStyle = 'rgba(255, 230, 170, 0.09)';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }

    // Golden tassels on left/right rug edges
    for (let y = 2; y < h - 2; y += 4) {
      ctx.fillStyle = '#FBBF24';
      ctx.fillRect(0, y, 2, 2);
      ctx.fillRect(w - 2, y, 2, 2);
    }
  });

  const carpetBump = makeCanvasTex(
    96,
    48,
    (ctx, w, h) => {
      for (let y = 0; y < h; y += 2) {
        for (let x = 0; x < w; x += 2) {
          const weave = (x + y) % 4 === 0 ? 190 : 120;
          ctx.fillStyle = `rgb(${weave},${weave},${weave})`;
          ctx.fillRect(x, y, 2, 2);
        }
      }
    },
    { srgb: false }
  );

  // Subtle textured CRT bezel plastic (rich warm purplish-slate)
  const crtCasing = makeCanvasTex(
    64,
    64,
    (ctx, w, h) => {
      const tones = ['#524046', '#4B3B40', '#5A474D', '#443439'];
      for (let y = 0; y < h; y += 2) {
        for (let x = 0; x < w; x += 2) {
          const idx = Math.floor(hash2D(x, y, 61) * tones.length);
          ctx.fillStyle = tones[idx];
          ctx.fillRect(x, y, 2, 2);
        }
      }
    },
    { repeatX: 3, repeatY: 2 }
  );

  // Mossy green Minecraft-style mascot head texture for top-right shelf
  const creeperFace = makeCanvasTex(32, 32, (ctx, w, h) => {
    const greens = ['#5EB942', '#4E9E35', '#74CF54', '#428A2B', '#85E063'];
    for (let y = 0; y < h; y += 4) {
      for (let x = 0; x < w; x += 4) {
        const idx = Math.floor(hash2D(x, y, 83) * greens.length);
        ctx.fillStyle = greens[idx];
        ctx.fillRect(x, y, 4, 4);
      }
    }
    // Iconic pixelated face
    ctx.fillStyle = '#181410';
    ctx.fillRect(6, 8, 6, 6);
    ctx.fillRect(20, 8, 6, 6);
    ctx.fillRect(12, 14, 8, 4);
    ctx.fillRect(9, 18, 14, 6);
    ctx.fillRect(9, 24, 4, 4);
    ctx.fillRect(19, 24, 4, 4);
  });

  // Pixel-art face texture for Voxel Construction Worker
  const workerFace = makeCanvasTex(32, 32, (ctx) => {
    // Warm skin base + forehead shadow under hard hat
    ctx.fillStyle = '#F4BA8B';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#E29E6E';
    ctx.fillRect(0, 0, 32, 5);
    // Brown hair bangs & sideburns
    ctx.fillStyle = '#5B321B';
    ctx.fillRect(0, 0, 32, 4);
    ctx.fillRect(0, 4, 4, 12);
    ctx.fillRect(28, 4, 4, 12);
    ctx.fillRect(4, 4, 6, 3);
    ctx.fillRect(22, 4, 6, 3);
    // Expressive eyes with white sclera & blue iris
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(6, 13, 6, 5);
    ctx.fillRect(20, 13, 6, 5);
    ctx.fillStyle = '#1E40AF';
    ctx.fillRect(8, 13, 4, 5);
    ctx.fillRect(20, 13, 4, 5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(9, 14, 1, 2);
    ctx.fillRect(21, 14, 1, 2);
    // Eyebrows
    ctx.fillStyle = '#4A2613';
    ctx.fillRect(6, 10, 6, 2);
    ctx.fillRect(20, 10, 6, 2);
    // Rosy cheeks & subtle nose
    ctx.fillStyle = '#EA8F75';
    ctx.fillRect(4, 20, 5, 3);
    ctx.fillRect(23, 20, 5, 3);
    ctx.fillStyle = '#D99164';
    ctx.fillRect(14, 18, 4, 3);
    // Warm smile
    ctx.fillStyle = '#8F4229';
    ctx.fillRect(11, 24, 10, 2);
    ctx.fillStyle = '#FFF5E4';
    ctx.fillRect(13, 24, 6, 1);
  });

  // Framed pixel-art excavator illustration for right wall matching IMAGE 1
  const framedArt = makeCanvasTex(96, 80, (ctx, w, h) => {
    // Warm cream matte background
    ctx.fillStyle = '#FBF0D9';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#D7C29E';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    // Ground line
    ctx.fillStyle = '#50301F';
    ctx.fillRect(14, 60, 68, 3);
    // Dark outline & treads
    ctx.fillStyle = '#241A16';
    ctx.fillRect(18, 52, 28, 8);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(21, 54, 4, 4);
    ctx.fillRect(30, 54, 4, 4);
    ctx.fillRect(39, 54, 4, 4);
    // Excavator yellow body & counterweight
    ctx.fillStyle = '#241A16';
    ctx.fillRect(16, 40, 29, 13);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(18, 42, 25, 9);
    ctx.fillStyle = '#D97706';
    ctx.fillRect(18, 42, 8, 9);
    // Cab
    ctx.fillStyle = '#241A16';
    ctx.fillRect(25, 25, 16, 16);
    ctx.fillStyle = '#FBBF24';
    ctx.fillRect(27, 27, 12, 12);
    ctx.fillStyle = '#7DD3FC';
    ctx.fillRect(29, 29, 8, 7);
    // Articulated boom & dipper
    ctx.fillStyle = '#241A16';
    ctx.fillRect(43, 33, 14, 8);
    ctx.fillRect(53, 21, 14, 14);
    ctx.fillRect(63, 24, 10, 22);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(45, 35, 11, 5);
    ctx.fillRect(55, 23, 10, 10);
    ctx.fillRect(65, 26, 6, 18);
    // Bucket
    ctx.fillStyle = '#241A16';
    ctx.fillRect(60, 45, 16, 11);
    ctx.fillStyle = '#574B45';
    ctx.fillRect(62, 47, 11, 7);
  });

  // TV lower plaque "JCB DIGGER"
  const tvPlaque = makeCanvasTex(320, 56, (ctx, w, h) => {
    ctx.fillStyle = '#2E2225';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1E1517';
    ctx.fillRect(6, 5, w - 12, h - 10);
    ctx.strokeStyle = '#4B3A3E';
    ctx.lineWidth = 2;
    ctx.strokeRect(6, 5, w - 12, h - 10);
    ctx.fillStyle = '#FFF3D4';
    ctx.font = 'bold 26px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('JCB DIGGER', w / 2, h / 2 + 1);
  });

  // Recessed 3D-shaded speaker grille dots
  const speakerGrille = makeCanvasTex(32, 24, (ctx, w, h) => {
    ctx.fillStyle = '#332528';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#211719';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);
    for (let y = 4; y < h - 3; y += 4) {
      for (let x = 4; x < w - 3; x += 4) {
        ctx.fillStyle = '#130D0E';
        ctx.fillRect(x, y, 2, 2);
        ctx.fillStyle = 'rgba(255, 230, 210, 0.12)';
        ctx.fillRect(x, y + 2, 2, 1);
      }
    }
  });

  // Right console front yellow plate with crisp black pixel excavator emblem
  const miniLogo = makeCanvasTex(96, 48, (ctx, w, h) => {
    ctx.fillStyle = '#FFC928';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#C97B00';
    ctx.lineWidth = 3;
    ctx.strokeRect(1, 1, w - 2, h - 2);
    // Crisp black excavator icon matching IMAGE 1
    ctx.fillStyle = '#1F1612';
    ctx.fillRect(24, 30, 32, 7);
    ctx.fillRect(28, 20, 18, 10);
    ctx.fillStyle = '#FFC928';
    ctx.fillRect(32, 22, 8, 6);
    ctx.fillStyle = '#1F1612';
    ctx.fillRect(46, 22, 11, 5);
    ctx.fillRect(54, 13, 12, 10);
    ctx.fillRect(63, 16, 7, 15);
    ctx.fillRect(61, 30, 11, 7);
  });

  // Smooth soft radial glow halo for lanterns & LEDs (non-pixelated for smooth light falloff)
  const softGlow = makeCanvasTex(
    128,
    128,
    (ctx, w, h) => {
      const grad = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
      grad.addColorStop(0.0, 'rgba(255, 240, 180, 0.95)');
      grad.addColorStop(0.28, 'rgba(255, 180, 50, 0.55)');
      grad.addColorStop(0.65, 'rgba(255, 120, 20, 0.18)');
      grad.addColorStop(1.0, 'rgba(255, 100, 0, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    },
    { nearest: false }
  );

  roomTexturesCache = {
    woodWall,
    woodWallBump,
    woodDesk,
    carpet,
    carpetBump,
    crtCasing,
    creeperFace,
    workerFace,
    framedArt,
    tvPlaque,
    speakerGrille,
    miniLogo,
    softGlow,
  };
  return roomTexturesCache;
}
