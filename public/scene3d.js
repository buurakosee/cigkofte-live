import * as THREE from "/vendor/three.module.js";

function createCharacter3D(gender, isBig = true) {
  const isF = gender === "f";
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4c29f, roughness: 0.6 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: isF ? 0xfda4af : 0x60a5fa, roughness: 0.7 });
  const apronMat = new THREE.MeshStandardMaterial({ color: isF ? 0xe11d48 : 0x1d4ed8, roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: isF ? 0x3b2316 : 0x1e293b, roughness: 0.8 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });

  // Gövde + Önlük
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.75, 16), shirtMat);
  torso.position.y = 0.4;
  torso.castShadow = true;
  group.add(torso);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.58, 0.08), apronMat);
  apron.position.set(0, 0.36, 0.28);
  apron.castShadow = true;
  group.add(apron);

  // Baş
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.02;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 16), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  // Gözler + Gülümseme
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
  eyeL.position.set(-0.085, 0.015, 0.23);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.085;
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 6, 12, Math.PI), new THREE.MeshBasicMaterial({ color: 0x991b1b }));
  smile.rotation.x = Math.PI;
  smile.position.set(0, -0.075, 0.22);
  headGroup.add(eyeL, eyeR, smile);

  if (isF) {
    // Kadın: arkaya eğimli saç + kırmızı bandana + pembe önlük
    const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.265, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), hairMat);
    hairTop.position.set(0, 0.04, -0.03);
    hairTop.rotation.x = -0.35;
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.18), hairMat);
    hairBack.position.set(0, -0.14, -0.16);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.032, 8, 20), apronMat);
    band.rotation.x = Math.PI / 2 - 0.35;
    band.position.set(0, 0.13, -0.02);
    headGroup.add(hairTop, hairBack, band);
  } else {
    // Erkek: kısa saç + beyaz aşçı kepi + bıyık
    const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.44), hairMat);
    hairTop.position.set(0, 0.04, -0.03);
    hairTop.rotation.x = -0.3;
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
    const hatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.16, 16), hatMat);
    hatBase.position.y = 0.24;
    const hatPuff = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), hatMat);
    hatPuff.position.y = 0.34;
    const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.035, 0.05), hairMat);
    mustache.position.set(0, -0.055, 0.23);
    headGroup.add(hairTop, hatBase, hatPuff, mustache);
  }
  group.add(headGroup);

  // Kollar & Eller (yoğurma hareketi için pivot)
  const armL = new THREE.Group();
  armL.position.set(-0.32, 0.68, 0.06);
  const armR = new THREE.Group();
  armR.position.set(0.32, 0.68, 0.06);

  const mkArm = (side) => {
    const g = side < 0 ? armL : armR;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.52, 10), skinMat);
    seg.rotation.x = Math.PI / 3;
    seg.position.set(side * -0.06, -0.14, 0.24);
    seg.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), skinMat);
    hand.position.set(side * -0.1, -0.27, 0.45);
    hand.castShadow = true;
    g.add(seg, hand);
  };
  mkArm(-1);
  mkArm(1);
  group.add(armL, armR);

  if (!isBig) group.scale.setScalar(0.56);
  return { group, headGroup, armL, armR };
}

export function initScene3D(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1.5, 0.1, 50);
  camera.position.set(0, 3.15, 4.35);
  camera.lookAt(0, 0.35, 0.1);

  // Aydınlatma
  scene.add(new THREE.AmbientLight(0xffffff, 0.72));
  const keyLight = new THREE.DirectionalLight(0xfff5e6, 1.5);
  keyLight.position.set(3, 6, 4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  scene.add(keyLight);

  const spiceGlow = new THREE.PointLight(0xff4500, 0.8, 7);
  spiceGlow.position.set(0, 1.4, 0.6);
  scene.add(spiceGlow);

  // Ahşap Mutfak Tezgahı
  const table = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.35, 3.8),
    new THREE.MeshStandardMaterial({ color: 0x3b2112, roughness: 0.75 })
  );
  table.position.set(0, -0.25, 0.2);
  table.receiveShadow = true;
  scene.add(table);

  // 3D Bakır Çiğköfte Tepsisi
  const trayGroup = new THREE.Group();
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.82, roughness: 0.24 });
  const copperDarkMat = new THREE.MeshStandardMaterial({ color: 0x92400e, metalness: 0.75, roughness: 0.34 });

  const trayBase = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.32, 0.08, 40), copperDarkMat);
  trayBase.position.y = 0.02;
  trayBase.receiveShadow = true;
  trayBase.castShadow = true;
  trayGroup.add(trayBase);

  const trayRim = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.085, 16, 48), copperMat);
  trayRim.rotation.x = Math.PI / 2;
  trayRim.position.y = 0.1;
  trayRim.castShadow = true;
  trayGroup.add(trayRim);

  // Garnitürler: Marul & Limon
  const lettuceMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 });
  [[-0.9, 0.12, 0.55], [-0.76, 0.11, 0.7]].forEach(([x, y, z]) => {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), lettuceMat);
    leaf.scale.set(1.2, 0.55, 1.0);
    leaf.position.set(x, y, z);
    trayGroup.add(leaf);
  });
  const lemon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.07, 16),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 })
  );
  lemon.position.set(0.88, 0.1, 0.55);
  lemon.rotation.z = 0.12;
  trayGroup.add(lemon);

  // 3D Çiğköfte Harcı (yoğruldukça ezilen & büyüyen küme)
  const moundGroup = new THREE.Group();
  const kofteMat = new THREE.MeshStandardMaterial({ color: 0x8f1d1d, roughness: 0.42, metalness: 0.05 });
  const mainMound = new THREE.Mesh(new THREE.SphereGeometry(0.68, 24, 18), kofteMat);
  mainMound.scale.set(1.25, 0.48, 1.05);
  mainMound.position.y = 0.22;
  mainMound.castShadow = true;
  moundGroup.add(mainMound);

  const isotMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.8 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = 0.2 + (i % 3) * 0.18;
    const speck = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), isotMat);
    speck.position.set(Math.cos(a) * r, 0.42 - (i % 3) * 0.04, Math.sin(a) * r * 0.85);
    moundGroup.add(speck);
  }
  trayGroup.add(moundGroup);
  trayGroup.position.set(0, 0, 0.55);
  scene.add(trayGroup);

  // Aktif Yoğuran Karakter Yuvası + Kuyruk Yuvası
  const activeSlot = new THREE.Group();
  activeSlot.position.set(0, 0.05, -0.58);
  scene.add(activeSlot);

  const queueSlot = new THREE.Group();
  scene.add(queueSlot);

  // 3D Parçacıklar
  const particles = [];
  const partGeo = new THREE.SphereGeometry(0.048, 8, 8);

  let activeChar = null;
  let activeKey = "";
  let queueKey = "";
  let queueChars = [];
  let kneadTimer = 0;
  let camShake = 0;
  let spiceLevel = 25;
  let progressPct = 0;

  function syncSize() {
    const w = canvas.clientWidth || 560;
    const h = canvas.clientHeight || 360;
    if (canvas.width !== w || canvas.height !== h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
  }

  function spawnParticles(colorHex, count = 12) {
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.35 });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(partGeo, mat);
      m.position.set((Math.random() - 0.5) * 0.7, 0.45, 0.55 + (Math.random() - 0.5) * 0.5);
      scene.add(m);
      particles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 2.4,
        vy: 1.5 + Math.random() * 2.2,
        vz: (Math.random() - 0.5) * 2.2,
        life: 1.0,
      });
    }
  }

  function setState(state) {
    spiceLevel = state.spice ?? 25;
    progressPct = state.pct ?? 0;

    const k = state.currentKneader;
    const nextActiveKey = k ? `${k.name}:${k.gender}` : "";
    if (nextActiveKey !== activeKey) {
      activeSlot.clear();
      activeChar = null;
      activeKey = nextActiveKey;
      if (k) {
        activeChar = createCharacter3D(k.gender, true);
        activeSlot.add(activeChar.group);
      }
    }

    const q = state.queue || [];
    const nextQueueKey = q.map((x) => `${x.name}:${x.gender}`).join("|");
    if (nextQueueKey !== queueKey) {
      queueSlot.clear();
      queueChars = [];
      queueKey = nextQueueKey;
      q.forEach((item, idx) => {
        const c = createCharacter3D(item.gender, false);
        const side = idx % 2 === 0 ? -1 : 1;
        const step = Math.floor(idx / 2);
        c.group.position.set(side * (1.55 + step * 0.58), 0.05, -0.45 - step * 0.42);
        c.group.rotation.y = side * -0.45;
        queueSlot.add(c.group);
        queueChars.push({ char: c, baseY: 0.05, phase: idx * 1.1 });
      });
    }
  }

  function triggerEffect(effect) {
    kneadTimer = 0.85;
    if (effect === "gift") camShake = 0.5;
    const colors = {
      knead: 0xf43f5e,
      spice: 0xdc2626,
      lemon: 0xfacc15,
      wrap: 0xf59e0b,
      gift: 0xfbbf24,
      follow: 0x38bdf8,
      gender_f: 0xf472b6,
      gender_m: 0x60a5fa,
    };
    spawnParticles(colors[effect] || 0xfbbf24, effect === "gift" ? 26 : 12);
  }

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    syncSize();
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;

    // Acı ışığı
    spiceGlow.intensity = 0.5 + (spiceLevel / 100) * 1.9;

    // Yoğurma el & harç animasyonu
    const baseScale = 0.88 + (progressPct / 100) * 0.28;
    if (kneadTimer > 0) {
      kneadTimer = Math.max(0, kneadTimer - dt);
      const wave = Math.sin(t * 22);
      if (activeChar) {
        activeChar.armL.rotation.x = 0.35 + wave * 0.45;
        activeChar.armR.rotation.x = 0.35 - wave * 0.45;
        activeChar.headGroup.position.y = 1.02 + Math.abs(wave) * 0.04;
      }
      const sq = 1 + Math.abs(wave) * 0.12;
      moundGroup.scale.set(baseScale * sq, baseScale / sq, baseScale * sq);
      trayGroup.rotation.z = wave * 0.025;
    } else {
      if (activeChar) {
        activeChar.armL.rotation.x *= 0.88;
        activeChar.armR.rotation.x *= 0.88;
        activeChar.headGroup.position.y = 1.02 + Math.sin(t * 2.5) * 0.015;
      }
      moundGroup.scale.setScalar(baseScale);
      trayGroup.rotation.z *= 0.88;
    }

    // Kuyrukta bekleyenler zıplasın
    for (const qc of queueChars) {
      qc.char.group.position.y = qc.baseY + Math.abs(Math.sin(t * 3.2 + qc.phase)) * 0.07;
    }

    // Kamera hafif hareket + hediye sarsıntısı
    if (camShake > 0) {
      camShake = Math.max(0, camShake - dt);
      camera.position.set(Math.sin(t * 45) * 0.08, 3.15 + Math.cos(t * 40) * 0.05, 4.35);
    } else {
      camera.position.set(Math.sin(t * 0.45) * 0.16, 3.15, 4.35);
    }
    camera.lookAt(0, 0.35, 0.1);

    // Parçacık fiziği
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vy -= 6.5 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.life -= dt * 1.4;
      p.mesh.scale.setScalar(Math.max(0.01, p.life));
      if (p.life <= 0) {
        scene.remove(p.mesh);
        particles.splice(i, 1);
      }
    }

    renderer.render(scene, camera);
  }
  animate();

  return { setState, triggerEffect };
}
