import * as THREE from "three";

const PHONE_W = 3.02;
const PHONE_H = 6.28;
const PHONE_RAD = 0.44;
const PHONE_DEPTH = 0.24;
const BEVEL = 0.055;
const CAM_VIEW_H = 7.4;
const ASPECT_HW = PHONE_H / PHONE_W;

/** Layar yang cukup tinggi: satu section satu layar. Samakan dengan media query di playful.css. */
export const PAGED_QUERY = "(min-height: 560px)";

export type PhoneScrollState = {
  x: number;
  y: number;
  h: number;
  rx: number;
  ry: number;
  rz: number;
};

export type PhoneController = {
  setPointer: (px: number, py: number) => void;
  setScroll: (y: number) => PhoneScrollState;
  destroy: () => void;
  canvas: HTMLElement;
};

/** Tangkapan layar beranda aplikasi, dipakai di semua posisi HP. */
const HOME_SHOT = "/assets/layar/beranda.webp";

function createHomeScreenCanvas(onReady: () => void): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 840;
  canvas.height = 1816;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.fillStyle = "#c00101";
  ctx.fillRect(0, 0, 840, 1816);
  const img = new Image();
  img.onload = () => {
    ctx.drawImage(img, 0, 0, 840, 1816);
    onReady();
  };
  img.src = HOME_SHOT;
  return canvas;
}

function createRoundedShape(w: number, h: number, r: number) {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

function createUVRoundedMesh(w: number, h: number, r: number, material: THREE.Material) {
  const geo = new THREE.ShapeGeometry(createRoundedShape(w, h, r), 24);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h);
  }
  return new THREE.Mesh(geo, material);
}

function createGlareTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 256, 300);
  g.addColorStop(0, "rgba(255,255,255,.10)");
  g.addColorStop(0.38, "rgba(255,255,255,.035)");
  g.addColorStop(0.62, "rgba(255,255,255,0)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);
  return new THREE.CanvasTexture(canvas);
}

type PoseRect = { x: number; y: number; h: number };

function setupScrollPoseController(
  { reduce }: { reduce: boolean },
  renderPose: (state: PhoneScrollState) => void,
  onResize: (() => void) | null,
  canvasEl: HTMLElement,
  cleanupExtras: () => void,
): PhoneController {
  const hero = document.getElementById("hero");
  const selanjutnya = document.getElementById("selanjutnya");
  const fitur = document.getElementById("fitur");
  const sixPhone = document.getElementById("six-phone");
  const ctaPhone = document.getElementById("cta-phone-space");
  const heroPhoneSpace = hero?.querySelector<HTMLElement>(".hero-phone-space") ?? null;

  if (!hero || !selanjutnya || !fitur || !sixPhone) {
    return {
      setPointer: () => {},
      setScroll: () => ({ x: 0, y: 0, h: 0, rx: 0, ry: 0, rz: 0 }),
      destroy: cleanupExtras,
      canvas: canvasEl,
    };
  }

  let layout = {
    vw: 0,
    vh: 0,
    heroDoc: { x: 0, y: 0, h: 0 } as PoseRect,
    ctaDoc: null as PoseRect | null,
    paged: false,
    stops: [0, 0, 0],
    slots: [] as PoseRect[],
  };

  let scrollY = 0;
  let elapsed = 0;
  let prevNow = 0;
  let animating = false;
  let rafId = 0;

  const targetPtr = { px: 0, py: 0 };
  const entrance = reduce
    ? { ex: 0, ey: 0, erx: 0, ery: 0, erz: 0, px: 0, py: 0 }
    : { ex: 190, ey: 170, erx: 0.16, ery: -0.5, erz: -0.15, px: 0, py: 0 };

  const offsetTopOf = (el: HTMLElement | null) => {
    let top = 0;
    let cur: HTMLElement | null = el;
    while (cur) {
      top += cur.offsetTop;
      cur = cur.offsetParent as HTMLElement | null;
    }
    return top;
  };

  const offsetLeftOf = (el: HTMLElement | null) => {
    let left = 0;
    let cur: HTMLElement | null = el;
    while (cur) {
      left += cur.offsetLeft;
      cur = cur.offsetParent as HTMLElement | null;
    }
    return left;
  };

  const measure = () => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const heroH = hero.offsetHeight;
    const mobile = vw <= 820;

    const heroDoc: PoseRect =
      mobile && heroPhoneSpace
        ? {
            x: vw / 2,
            y: offsetTopOf(heroPhoneSpace) + heroPhoneSpace.offsetHeight / 2 + 8,
            // lebar HP ~56% layar (maks. 300px), dibatasi tinggi ruang yang tersedia
            h: Math.min(heroPhoneSpace.offsetHeight * 0.94, Math.min(vw * 0.56, 300) * ASPECT_HW),
          }
        : { x: vw * 0.78, y: heroH * 0.52, h: Math.min(heroH * 0.84, vw * 0.58) };

    // Posisi HP di tiap layar, relatif terhadap awal section-nya.
    const paged = window.matchMedia(PAGED_QUERY).matches;
    const stops = [0, offsetTopOf(selanjutnya), offsetTopOf(fitur)];
    const slotOf = (el: HTMLElement | null, top: number, fill: number): PoseRect => ({
      x: el ? offsetLeftOf(el) + el.offsetWidth / 2 : vw / 2,
      y: el ? offsetTopOf(el) + el.offsetHeight / 2 - top : vh * 0.6,
      // Dibatasi juga oleh lebar kolom, supaya tidak menimpa teks di layar sempit.
      h: el ? Math.min(el.offsetHeight * fill, el.offsetWidth * ASPECT_HW * 0.85) : 0,
    });
    // Mobile, layar angka: HP lebih besar dengan pusat di tepi bawah, jadi yang terlihat setengah atasnya.
    // Ukurannya harus sama dengan padding-bottom .next-sticky di playful.css.
    // Layar 2: HP setengah, bagian bawahnya terpotong batas section.
    // statsGap = ruang di antara angka kiri dan kanan (ukurannya sama dengan .next-stat di playful.css).
    const statsGap = document.documentElement.clientWidth - 2 * (Math.max(32, vw * 0.06) + Math.min(292, vw * 0.24)) - 56;
    const halfPhone = (h: number): PoseRect => ({ x: vw / 2, y: selanjutnya.offsetHeight + h * 0.025, h });
    // Mobile: HP mulai tepat di bawah kartu angka (tanpa celah), bagian bawahnya terpotong batas section.
    const phoneBelowStats = (): PoseRect => {
      const stats = selanjutnya.querySelector<HTMLElement>(".next-stats");
      const top = stats ? offsetTopOf(stats) - offsetTopOf(selanjutnya) + stats.offsetHeight + 24 : vh * 0.5;
      const h = Math.min(vw * 0.74 * ASPECT_HW, (selanjutnya.offsetHeight - top) * 2.4);
      return { x: vw / 2, y: top + h / 2, h };
    };
    const statsSlot: PoseRect = mobile
      ? phoneBelowStats()
      : halfPhone(Math.min(vh * 1.27, vw * 0.44 * ASPECT_HW, statsGap * ASPECT_HW));
    const slots = paged ? [heroDoc, statsSlot, slotOf(sixPhone, stops[2], mobile ? 0.93 : 0.9)] : [];

    const ctaDoc: PoseRect | null = ctaPhone
      ? {
          x: offsetLeftOf(ctaPhone) + ctaPhone.offsetWidth / 2,
          y: offsetTopOf(ctaPhone),
          h: ctaPhone.offsetHeight,
        }
      : null;

    layout = { vw, vh, heroDoc, ctaDoc, paged, stops, slots };
  };

  const baseRot = { rx: 0.055, ry: -0.34, rz: -0.185 };

  // Kemiringan tambahan saat kursor berada di atas HP (layar 2 dan 3).
  const hover = { x: 0, y: 0, tx: 0, ty: 0 };
  let lastPose: PhoneScrollState | null = null;

  // HP di posisi hero; dipakai sendiri pada layar pendek supaya tidak menimpa teks di bawahnya.
  const heroPose = (): PhoneScrollState => {
    const idleFade = reduce ? 0 : 1 - Math.exp(-elapsed * 0.9);
    return {
      x: layout.heroDoc.x + entrance.ex + entrance.px * 13,
      y: layout.heroDoc.y - scrollY + entrance.ey + Math.sin(elapsed * 1.05) * 8 * idleFade,
      h: layout.heroDoc.h,
      rx: baseRot.rx + entrance.erx - entrance.py * 0.13,
      ry: baseRot.ry + entrance.ery + entrance.px * 0.3,
      rz: baseRot.rz + entrance.erz,
    };
  };

  // HP meluncur dari satu layar ke layar berikutnya, berdiri lurus, lalu ikut tergulung setelah section fitur.
  const pagedPose = (): PhoneScrollState => {
    const hero = heroPose();
    const { stops, slots, ctaDoc, vh } = layout;
    const hoverRx = hover.y * 0.24;
    const hoverRy = hover.x * 0.42;
    if (ctaDoc && scrollY > stops[2] && scrollY + vh > ctaDoc.y - ctaDoc.h / 2) {
      return { x: ctaDoc.x, y: ctaDoc.y - scrollY, h: ctaDoc.h, rx: baseRot.rx + hoverRx, ry: baseRot.ry + hoverRy, rz: baseRot.rz };
    }
    const i = scrollY < stops[1] ? 0 : 1;
    const raw = Math.min(1, Math.max(0, (scrollY - stops[i]) / Math.max(1, stops[i + 1] - stops[i])));
    const c = Math.min(1, Math.max(0, (raw - 0.06) / 0.88));
    const k = c * c * (3 - 2 * c);
    const a = slots[i];
    const b = slots[i + 1];
    // tilt = 1 hanya di hero; di layar 2 dan 3 HP lurus.
    const tilt = i === 0 ? 1 - k : 0;
    const sway = Math.sin(k * Math.PI);
    const heroShiftX = hero.x - layout.heroDoc.x;
    const heroShiftY = hero.y - layout.heroDoc.y + scrollY;
    return {
      x: a.x + (b.x - a.x) * k + heroShiftX * tilt,
      y: a.y + (b.y - a.y) * k - Math.max(0, scrollY - stops[2]) + heroShiftY * tilt,
      h: a.h + (b.h - a.h) * k,
      rx: hero.rx * tilt + hoverRx * (1 - tilt),
      ry: hero.ry * tilt + sway * 0.55 + hoverRy * (1 - tilt),
      rz: hero.rz * tilt - sway * 0.08,
    };
  };

  const computePose = (): PhoneScrollState => (layout.paged ? pagedPose() : heroPose());

  const onHoverMove = (e: PointerEvent) => {
    if (e.pointerType === "touch" || !lastPose) return;
    const halfW = lastPose.h / ASPECT_HW / 2;
    const halfH = lastPose.h / 2;
    const dx = (e.clientX - lastPose.x) / halfW;
    const dy = (e.clientY - lastPose.y) / halfH;
    const inside = Math.abs(dx) <= 1 && Math.abs(dy) <= 1;
    hover.tx = inside ? dx : 0;
    hover.ty = inside ? dy : 0;
  };
  if (!reduce) window.addEventListener("pointermove", onHoverMove, { passive: true });

  const loop = (now: number, forceStatic = false) => {
    rafId = 0;
    const dt = prevNow ? Math.min((now - prevNow) / 1000, 0.05) : 1 / 60;
    prevNow = now;
    elapsed += dt;
    if (!reduce && !forceStatic) {
      const k = 1 - Math.exp(-dt * 2.6);
      entrance.ex += (0 - entrance.ex) * k;
      entrance.ey += (0 - entrance.ey) * k;
      entrance.erx += (0 - entrance.erx) * k;
      entrance.ery += (0 - entrance.ery) * k;
      entrance.erz += (0 - entrance.erz) * k;
      entrance.px += (targetPtr.px - entrance.px) * k;
      entrance.py += (targetPtr.py - entrance.py) * k;
      const hk = 1 - Math.exp(-dt * 7);
      hover.x += (hover.tx - hover.x) * hk;
      hover.y += (hover.ty - hover.y) * hk;
    }
    const pose = computePose();
    lastPose = pose;
    if (pose.y + pose.h / 2 > -80 && pose.y - pose.h / 2 < layout.vh + 80) {
      renderPose(pose);
    }
    if (!forceStatic && !reduce) {
      rafId = requestAnimationFrame((t) => loop(t, false));
    } else {
      animating = false;
    }
  };

  const handleResize = () => {
    onResize?.();
    measure();
    if (reduce) loop(performance.now(), true);
  };

  measure();
  window.addEventListener("resize", handleResize);
  const ro = new ResizeObserver(() => {
    measure();
    if (reduce) loop(performance.now(), true);
  });
  ro.observe(hero);
  ro.observe(fitur);
  if (ctaPhone) ro.observe(ctaPhone);
  ro.observe(document.body);

  if (!animating && !reduce) {
    animating = true;
    prevNow = 0;
    rafId = requestAnimationFrame((t) => loop(t, false));
  } else if (reduce) {
    loop(performance.now(), true);
  }

  return {
    setPointer: (px: number, py: number) => {
      targetPtr.px = px;
      targetPtr.py = py;
    },
    setScroll: (y: number) => {
      scrollY = y;
      const pose = computePose();
      if (reduce) renderPose(pose);
      return pose;
    },
    destroy: () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", onHoverMove);
      ro.disconnect();
      cleanupExtras();
    },
    canvas: canvasEl,
  };
}

function mount2DFallback(stage: HTMLElement, reduce: boolean): PhoneController {
  const canvas = document.createElement("canvas");
  canvas.width = 700;
  canvas.height = 1400;
  canvas.className = "phone-canvas phone-2d";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "HP menampilkan aplikasi Piposmart dengan omzet hari ini dan pesanan terbaru.");
  const ctx = canvas.getContext("2d")!;
  ctx.translate(350, 700);
  const w = 500;
  const h = 1040;
  const r = 74;

  ctx.save();
  ctx.fillStyle = "#17171c";
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, r);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = "#9a9aa5";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, r);
  ctx.stroke();

  const paintScreen = (screen: HTMLCanvasElement) => {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(-w / 2 + 14, -h / 2 + 14, w - 28, h - 28, r - 12);
    ctx.clip();
    ctx.drawImage(screen, -w / 2 + 14, -h / 2 + 14, w - 28, h - 28);
    ctx.restore();
  };
  const home = createHomeScreenCanvas(() => paintScreen(home));

  canvas.style.cssText = "position:absolute;left:0;top:0;width:700px;height:1400px;transform-origin:0 0";
  stage.appendChild(canvas);

  return setupScrollPoseController(
    { reduce },
    (pose) => {
      canvas.style.transform = `translate(${pose.x}px,${pose.y}px) rotate(${pose.rz}rad) scale(${pose.h / 1040}) translate(-350px,-700px)`;
    },
    null,
    canvas,
    () => {
      canvas.remove();
    },
  );
}

export function mountHeroPhone(stage: HTMLElement, reduce: boolean): PhoneController {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    if (!renderer.getContext()) throw new Error("no webgl");
  } catch {
    return mount2DFallback(stage, reduce);
  }

  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.className = "phone-canvas";
  renderer.domElement.setAttribute("role", "img");
  renderer.domElement.setAttribute(
    "aria-label",
    "HP menampilkan beranda aplikasi Piposmart: ringkasan keuangan dan menu fitur.",
  );
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60);
  camera.position.z = CAM_VIEW_H / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));

  scene.add(new THREE.HemisphereLight(0xffffff, 0x7a0912, 1.15));
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.6);
  keyLight.position.set(-5, 7, 8);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffdada, 2.2);
  rimLight.position.set(7, 2, -4);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0xff8b90, 0.7);
  fillLight.position.set(3, -6, 5);
  scene.add(fillLight);

  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  const phoneGroup = new THREE.Group();
  rootGroup.add(phoneGroup);

  const bodyGeo = new THREE.ExtrudeGeometry(createRoundedShape(PHONE_W, PHONE_H, PHONE_RAD), {
    depth: PHONE_DEPTH,
    bevelEnabled: true,
    bevelThickness: BEVEL,
    bevelSize: BEVEL,
    bevelSegments: 6,
    curveSegments: 32,
  });
  bodyGeo.translate(0, 0, -PHONE_DEPTH / 2);

  const frameMat = new THREE.MeshStandardMaterial({ color: 0xb0b0ba, metalness: 0.68, roughness: 0.3 });
  const backMat = new THREE.MeshStandardMaterial({ color: 0x35353d, metalness: 0.55, roughness: 0.42 });
  const bodyMesh = new THREE.Mesh(bodyGeo, [backMat, frameMat]);
  phoneGroup.add(bodyMesh);

  const zFace = PHONE_DEPTH / 2 + BEVEL;
  const bezelMesh = createUVRoundedMesh(
    PHONE_W - 0.05,
    PHONE_H - 0.05,
    PHONE_RAD - 0.02,
    new THREE.MeshStandardMaterial({ color: 0x0a0a0d, metalness: 0.2, roughness: 0.35 }),
  );
  bezelMesh.position.z = zFace + 0.002;
  phoneGroup.add(bezelMesh);

  // Muat ulang pose setelah gambar siap, supaya mode tanpa animasi ikut tergambar.
  const homeTex = new THREE.CanvasTexture(
    createHomeScreenCanvas(() => {
      homeTex.needsUpdate = true;
      window.dispatchEvent(new Event("resize"));
    }),
  );
  homeTex.colorSpace = THREE.SRGBColorSpace;
  homeTex.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  const screenMat = new THREE.MeshBasicMaterial({ map: homeTex, toneMapped: false });
  const screenMesh = createUVRoundedMesh(
    PHONE_W - 0.19,
    PHONE_H - 0.19,
    PHONE_RAD - 0.09,
    screenMat,
  );
  screenMesh.position.z = zFace + 0.008;
  phoneGroup.add(screenMesh);

  const glareTex = createGlareTexture();
  const glareMesh = createUVRoundedMesh(
    PHONE_W - 0.19,
    PHONE_H - 0.19,
    PHONE_RAD - 0.09,
    new THREE.MeshBasicMaterial({ map: glareTex, transparent: true, depthWrite: false }),
  );
  glareMesh.position.z = zFace + 0.014;
  phoneGroup.add(glareMesh);

  const btnMat = new THREE.MeshStandardMaterial({ color: 0x6d6d78, metalness: 0.9, roughness: 0.3 });
  [
    [1, 1.55, 0.62],
    [-1, 1.85, 0.42],
    [-1, 1.28, 0.42],
  ].forEach(([side, posY, btnH]) => {
    const btn = new THREE.Mesh(new THREE.BoxGeometry(0.07, btnH, 0.13), btnMat);
    btn.position.set(side * (PHONE_W / 2 + BEVEL + 0.012), posY, 0);
    phoneGroup.add(btn);
  });

  const updateViewport = () => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    // Selalu 2x: di layar 1x, teks kecil pada layar HP jadi lembek kalau dirender apa adanya.
    renderer.setPixelRatio(2);
    renderer.setSize(vw, vh);
    camera.aspect = vw / vh;
    camera.updateProjectionMatrix();
  };
  updateViewport();

  return setupScrollPoseController(
    { reduce },
    (pose) => {
      const pxPerUnit = window.innerHeight / CAM_VIEW_H;
      rootGroup.scale.setScalar(pose.h / (PHONE_H * pxPerUnit));
      rootGroup.position.set(
        (pose.x - window.innerWidth / 2) / pxPerUnit,
        (window.innerHeight / 2 - pose.y) / pxPerUnit,
        0,
      );
      phoneGroup.rotation.set(pose.rx, pose.ry, pose.rz);
      renderer.render(scene, camera);
    },
    updateViewport,
    renderer.domElement,
    () => {
      homeTex.dispose();
      glareTex.dispose();
      bodyGeo.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  );
}
