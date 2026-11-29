import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import {
  getCardImageUrl,
  PALETTES,
  PORTFOLIO_ITEMS,
  type PaletteKey,
  type PortfolioItem,
} from '../portfolio/data';
import {
  cardPt,
  clamp,
  computeGridRect,
  findCenterCard,
  generateScrambleCode,
  getStripMetrics,
  hitTestCard,
  ITEM_COUNT,
  stepGridMorph,
  stepInertia,
  TOTAL_SLOTS,
  wrapStripX,
  type CardSlotState,
} from '../portfolio/math';
import { createProceduralCardCanvas } from '../portfolio/procedural';
import {
  CARD_FRAGMENT_SHADER,
  CARD_VERTEX_SHADER,
  GLASS_FRAGMENT_SHADER,
  GLASS_VERTEX_SHADER,
} from '../portfolio/shaders';

export interface WebGLGalleryHandle {
  jumpAhead: (cardsCount: number) => void;
  triggerReveal: () => void;
}

interface WebGLGalleryProps {
  gridMode: boolean;
  palette: PaletteKey;
  overlayOpen: boolean;
  onActiveChange: (itemIndex: number) => void;
  onCardSelect: (item: PortfolioItem) => void;
  titleRef: React.RefObject<HTMLDivElement | null>;
  crossVideoRef: React.RefObject<HTMLVideoElement | null>;
  crossFallbackRef: React.RefObject<HTMLDivElement | null>;
}

interface CardRuntime {
  slotIndex: number;
  itemIndex: number;
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  uX: number;
  scale: number;
  hover: number;
  rev: number;
  revStart: number;
  revDuration: number;
  wasVisible: boolean;
  initialRevealDone: boolean;
  gridRect: ReturnType<typeof computeGridRect>;
}

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export const WebGLGallery = forwardRef<WebGLGalleryHandle, WebGLGalleryProps>(
  function WebGLGallery(
    {
      gridMode,
      palette,
      overlayOpen,
      onActiveChange,
      onCardSelect,
      titleRef,
      crossVideoRef,
      crossFallbackRef,
    },
    ref,
  ) {
    const canvasMountRef = useRef<HTMLDivElement | null>(null);
    const labelRefs = useRef<Array<HTMLDivElement | null>>([]);

    // Mutable refs so React UI updates never tear down the WebGLRenderer
    const gridModeRef = useRef(gridMode);
    const overlayOpenRef = useRef(overlayOpen);
    const targetPaletteRgbRef = useRef<[number, number, number]>(
      PALETTES.find((p) => p.key === palette)?.rgb ?? [0.059, 0.055, 0.078],
    );
    const onActiveChangeRef = useRef(onActiveChange);
    const onCardSelectRef = useRef(onCardSelect);

    const motionRef = useRef({
      pos: 0,
      target: 0,
      gridT: 0,
      activeItem: 0,
      hoveredSlot: -1,
      retriggerRevealAt: -1,
    });

    useEffect(() => {
      const prev = gridModeRef.current;
      gridModeRef.current = gridMode;
      if (prev !== gridMode) {
        motionRef.current.retriggerRevealAt = performance.now();
      }
    }, [gridMode]);

    useEffect(() => {
      overlayOpenRef.current = overlayOpen;
    }, [overlayOpen]);

    useEffect(() => {
      const found = PALETTES.find((p) => p.key === palette);
      if (found) {
        targetPaletteRgbRef.current = found.rgb;
      }
    }, [palette]);

    useEffect(() => {
      onActiveChangeRef.current = onActiveChange;
    }, [onActiveChange]);

    useEffect(() => {
      onCardSelectRef.current = onCardSelect;
    }, [onCardSelect]);

    useImperativeHandle(ref, () => ({
      jumpAhead(cardsCount: number) {
        if (gridModeRef.current || overlayOpenRef.current) return;
        const { pitchFrac } = getStripMetrics(window.innerWidth);
        const currentPitch = Math.round(motionRef.current.target / pitchFrac);
        motionRef.current.target = (currentPitch + cardsCount) * pitchFrac;
      },
      triggerReveal() {
        motionRef.current.retriggerRevealAt = performance.now();
      },
    }));

    useEffect(() => {
      const mount = canvasMountRef.current;
      if (!mount) return;

      let disposed = false;
      let frameId = 0;
      let timeoutId = 0;

      const isSoftwareGl = detectSoftwareGl();
      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
      const pixelRatio = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(pixelRatio);
      renderer.setClearColor(0x000000, 0);

      const canvas = renderer.domElement;
      canvas.setAttribute('data-testid', 'webgl-gallery-canvas');
      canvas.style.position = 'absolute';
      canvas.style.inset = '0';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      canvas.style.touchAction = 'pan-y';
      mount.innerHTML = '';
      mount.appendChild(canvas);

      let W = mount.clientWidth || window.innerWidth;
      let H = mount.clientHeight || window.innerHeight;
      renderer.setSize(W, H, false);

      // Orthographic camera in CSS pixels (origin bottom-left)
      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(0, W, H, 0, -10, 10);
      camera.position.z = 5;

      // Offscreen render target at device-pixel size
      const renderTarget = new THREE.WebGLRenderTarget(
        Math.max(1, Math.round(W * pixelRatio)),
        Math.max(1, Math.round(H * pixelRatio)),
        {
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
          format: THREE.RGBAFormat,
          depthBuffer: false,
          stencilBuffer: false,
        },
      );

      // Post-process scene & glass-rim shader quad
      const postScene = new THREE.Scene();
      const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const currentBase = new THREE.Vector3(...targetPaletteRgbRef.current);

      const glassMaterial = new THREE.ShaderMaterial({
        uniforms: {
          tScene: { value: renderTarget.texture },
          uRes: { value: new THREE.Vector2(W, H) },
          uBase: { value: currentBase },
          uTime: { value: 0 },
        },
        vertexShader: GLASS_VERTEX_SHADER,
        fragmentShader: GLASS_FRAGMENT_SHADER,
        depthTest: false,
        depthWrite: false,
      });
      const postQuadGeo = new THREE.PlaneGeometry(2, 2);
      const postQuad = new THREE.Mesh(postQuadGeo, glassMaterial);
      postScene.add(postQuad);

      // Shared PlaneGeometry(1, 1, 48, 1) for all 30 card meshes
      const cardGeometry = new THREE.PlaneGeometry(1, 1, 48, 1);

      // Texture management: 10 shared textures with procedural fallbacks
      const itemTextures: Array<{
        texture: THREE.Texture | null;
        width: number;
        height: number;
        loaded: boolean;
      }> = PORTFOLIO_ITEMS.map(() => ({
        texture: null,
        width: 680,
        height: 1000,
        loaded: false,
      }));

      const cards: CardRuntime[] = [];
      const metrics0 = getStripMetrics(W);

      for (let slot = 0; slot < TOTAL_SLOTS; slot++) {
        const itemIndex = slot % ITEM_COUNT;
        const gridRect = computeGridRect(itemIndex, W, H);
        const uX = wrapStripX(slot, 0, metrics0.pitchFrac, TOTAL_SLOTS);

        const material = new THREE.ShaderMaterial({
          uniforms: {
            uX: { value: uX },
            uRes: { value: new THREE.Vector2(W, H) },
            uS: { value: 1.0 },
            uGrid: { value: 0.0 },
            uGR: { value: new THREE.Vector4(gridRect.cx, gridRect.cy, gridRect.w, gridRect.h) },
            uMobile: { value: metrics0.isMobile ? 1.0 : 0.0 },
            uCardW: { value: metrics0.cardW },
            uMap: { value: null },
            uTexRes: { value: new THREE.Vector2(680, 1000) },
            uRev: { value: 0.0 },
            uSeed: { value: (slot * 17.31 + itemIndex * 5.17) % 97.0 },
            uLoaded: { value: 0.0 },
            uHover: { value: 0.0 },
            uGridKeep: { value: slot < ITEM_COUNT ? 1.0 : 0.0 },
          },
          vertexShader: CARD_VERTEX_SHADER,
          fragmentShader: CARD_FRAGMENT_SHADER,
          transparent: true,
          depthTest: false,
          depthWrite: false,
        });

        const mesh = new THREE.Mesh(cardGeometry, material);
        mesh.frustumCulled = false;
        scene.add(mesh);

        cards.push({
          slotIndex: slot,
          itemIndex,
          mesh,
          material,
          uX,
          scale: 1.0,
          hover: 0.0,
          rev: 0.0,
          revStart: 0,
          revDuration: 750,
          wasVisible: Math.abs(uX) < 0.62,
          initialRevealDone: false,
          gridRect,
        });
      }

      const applyTextureToItem = (itemIdx: number, tex: THREE.Texture, w: number, h: number) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        tex.needsUpdate = true;

        const prev = itemTextures[itemIdx].texture;
        if (prev && prev !== tex) {
          prev.dispose();
        }
        itemTextures[itemIdx] = { texture: tex, width: w, height: h, loaded: true };

        for (let i = 0; i < cards.length; i++) {
          if (cards[i].itemIndex === itemIdx) {
            cards[i].material.uniforms.uMap.value = tex;
            cards[i].material.uniforms.uTexRes.value.set(w, h);
            cards[i].material.uniforms.uLoaded.value = 1.0;
          }
        }
      };

      const applyProceduralFallback = (item: PortfolioItem) => {
        const procCanvas = createProceduralCardCanvas(item, 680, 1000);
        const tex = new THREE.CanvasTexture(procCanvas);
        applyTextureToItem(item.index, tex, procCanvas.width, procCanvas.height);
      };

      const textureLoader = new THREE.TextureLoader();
      textureLoader.setCrossOrigin('anonymous');

      PORTFOLIO_ITEMS.forEach((item) => {
        const url = getCardImageUrl(item);
        // Immediately install procedural fallback for local video thumbs if fetch fails quickly,
        // and attempt to load real asset via TextureLoader
        textureLoader.load(
          url,
          (tex) => {
            const img = tex.image as { width?: number; height?: number } | undefined;
            const tw = img?.width || 800;
            const th = img?.height || 1176;
            applyTextureToItem(item.index, tex, tw, th);
          },
          undefined,
          () => {
            applyProceduralFallback(item);
          },
        );
      });

      // Slot states buffer for zero-allocation hit testing & center detection
      const slotStates: CardSlotState[] = cards.map((c) => ({
        slotIndex: c.slotIndex,
        itemIndex: c.itemIndex,
        uX: c.uX,
        scale: c.scale,
        gridRect: c.gridRect,
      }));

      // Pointer drag & click state
      let isDragging = false;
      let dragMoved = false;
      let pointerStartX = 0;
      let pointerStartY = 0;
      let dragStartTarget = 0;
      let activePointerId = -1;
      let isHeroInView = true;

      const getCanvasPoint = (clientX: number, clientY: number) => {
        const rect = canvas.getBoundingClientRect();
        return { x: clientX - rect.left, y: clientY - rect.top };
      };

      // Allow horizontal wheel / Shift+wheel to glide the card strip while preserving smooth vertical page scrolling
      const handleWheel = (e: WheelEvent) => {
        if (overlayOpenRef.current || gridModeRef.current) return;
        const absX = Math.abs(e.deltaX);
        const absY = Math.abs(e.deltaY);
        if (e.shiftKey || absX > absY) {
          e.preventDefault();
          const delta = absX >= absY ? e.deltaX : e.deltaY;
          const mul = W < 760 ? 2.0 : 1.0;
          motionRef.current.target += delta * 0.00042 * mul;
        }
      };

      const handlePointerDown = (e: PointerEvent) => {
        if (overlayOpenRef.current) return;
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        isDragging = true;
        dragMoved = false;
        pointerStartX = e.clientX;
        pointerStartY = e.clientY;
        dragStartTarget = motionRef.current.target;
        activePointerId = e.pointerId;
        if (e.pointerType === 'mouse') {
          canvas.setPointerCapture?.(e.pointerId);
        }
      };

      const handlePointerMove = (e: PointerEvent) => {
        if (overlayOpenRef.current) return;
        if (isDragging && e.pointerId === activePointerId) {
          const dx = e.clientX - pointerStartX;
          const dy = e.clientY - pointerStartY;
          if (Math.hypot(dx, dy) > 6) {
            dragMoved = true;
          }
          // On touch devices, only drag the strip when horizontal motion dominates so vertical scroll remains smooth
          if (!gridModeRef.current && (e.pointerType === 'mouse' || Math.abs(dx) >= Math.abs(dy))) {
            motionRef.current.target = dragStartTarget - (dx / Math.max(1, W)) * 1.1;
          }
          return;
        }

        if (!isHeroInView) return;
        // Hover detection relative to canvas
        const pt = getCanvasPoint(e.clientX, e.clientY);
        if (pt.y < 0 || pt.y > H || pt.x < 0 || pt.x > W) {
          motionRef.current.hoveredSlot = -1;
          return;
        }
        const hit = hitTestCard(pt.x, pt.y, slotStates, motionRef.current.gridT, W, H);
        motionRef.current.hoveredSlot = hit ? hit.slotIndex : -1;
        canvas.style.cursor = hit ? 'pointer' : gridModeRef.current ? 'default' : 'grab';
      };

      const handlePointerUp = (e: PointerEvent) => {
        if (!isDragging || e.pointerId !== activePointerId) return;
        isDragging = false;
        activePointerId = -1;
        if (e.pointerType === 'mouse') {
          canvas.releasePointerCapture?.(e.pointerId);
        }

        if (!dragMoved && !overlayOpenRef.current) {
          const pt = getCanvasPoint(e.clientX, e.clientY);
          const hit = hitTestCard(pt.x, pt.y, slotStates, motionRef.current.gridT, W, H);
          if (hit) {
            onCardSelectRef.current(PORTFOLIO_ITEMS[hit.itemIndex]);
          }
        }
      };

      const handlePointerLeave = () => {
        motionRef.current.hoveredSlot = -1;
        if (!isDragging) {
          canvas.style.cursor = 'default';
        }
      };

      const handleKeyDown = (e: KeyboardEvent) => {
        if (overlayOpenRef.current || gridModeRef.current || !isHeroInView) return;
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const { pitchFrac } = getStripMetrics(W);
          const dir = e.key === 'ArrowRight' ? 1 : -1;
          const nextSlot = Math.round(motionRef.current.target / pitchFrac) + dir;
          motionRef.current.target = nextSlot * pitchFrac;
        }
      };

      const handleResize = () => {
        const prevPitch = getStripMetrics(W).pitchFrac;
        W = mount.clientWidth || window.innerWidth;
        H = mount.clientHeight || window.innerHeight;
        const m = getStripMetrics(W);
        if (Math.abs(m.pitchFrac - prevPitch) > 1e-6) {
          const ratio = m.pitchFrac / prevPitch;
          motionRef.current.pos *= ratio;
          motionRef.current.target *= ratio;
        }
        renderer.setSize(W, H, false);
        camera.right = W;
        camera.top = H;
        camera.updateProjectionMatrix();

        renderTarget.setSize(
          Math.max(1, Math.round(W * pixelRatio)),
          Math.max(1, Math.round(H * pixelRatio)),
        );
        glassMaterial.uniforms.uRes.value.set(W, H);

        for (let i = 0; i < cards.length; i++) {
          const c = cards[i];
          c.gridRect = computeGridRect(c.itemIndex, W, H);
          slotStates[i].gridRect = c.gridRect;
          c.material.uniforms.uRes.value.set(W, H);
          c.material.uniforms.uMobile.value = m.isMobile ? 1.0 : 0.0;
          c.material.uniforms.uCardW.value = m.cardW;
          c.material.uniforms.uGR.value.set(
            c.gridRect.cx,
            c.gridRect.cy,
            c.gridRect.w,
            c.gridRect.h,
          );
        }
      };

      const heroObserver =
        typeof IntersectionObserver !== 'undefined'
          ? new IntersectionObserver(
              (entries) => {
                isHeroInView = entries[0]?.isIntersecting ?? true;
              },
              { threshold: 0.02 },
            )
          : null;
      heroObserver?.observe(mount);

      canvas.addEventListener('wheel', handleWheel, { passive: false });
      canvas.addEventListener('pointerdown', handlePointerDown);
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
      canvas.addEventListener('pointerleave', handlePointerLeave);
      window.addEventListener('keydown', handleKeyDown);
      window.addEventListener('resize', handleResize);

      // Software WebGL fence-based pacing (prevents headless Chromium main-thread starvation)
      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext();
        if (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext) {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) {
              if (sync) gl.deleteSync(sync);
              return;
            }
            const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
            if (status === gl.UNSIGNALED) {
              timeoutId = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              timeoutId = window.setTimeout(cb, 80);
            }
          };
          timeoutId = window.setTimeout(poll, 5);
        } else {
          timeoutId = window.setTimeout(cb, 80);
        }
      };

      let startTimeMs = 0;
      let lastTimeMs = 0;
      let frameCount = 0;
      let scrambleText = PORTFOLIO_ITEMS[0].code;
      let fallbackCrossAngle = 0;
      let lastRetrigger = -1;

      const tick = () => {
        if (disposed) return;

        const nowMs = performance.now();
        if (startTimeMs === 0) {
          startTimeMs = nowMs;
          lastTimeMs = nowMs;
        }
        const dt = clamp((nowMs - lastTimeMs) / 1000, 0.001, 0.1);
        lastTimeMs = nowMs;
        const elapsed = (nowMs - startTimeMs) / 1000;
        frameCount++;

        const motion = motionRef.current;
        const m = getStripMetrics(W);

        // Motion inertia & grid morph
        const prevPos = motion.pos;
        motion.pos = stepInertia(motion.pos, motion.target, dt);
        const speed = Math.abs(motion.pos - prevPos) / Math.max(dt, 0.001);
        const targetGrid = gridModeRef.current ? 1 : 0;
        motion.gridT = stepGridMorph(motion.gridT, targetGrid, dt);

        // Palette smooth 5% per-frame lerp
        const tRgb = targetPaletteRgbRef.current;
        const paletteLerp = 1 - Math.pow(1 - 0.05, dt * 60);
        currentBase.x += (tRgb[0] - currentBase.x) * paletteLerp;
        currentBase.y += (tRgb[1] - currentBase.y) * paletteLerp;
        currentBase.z += (tRgb[2] - currentBase.z) * paletteLerp;
        glassMaterial.uniforms.uTime.value = elapsed;

        // Re-run block reveal when LIST/GRID toggles
        const retriggerNow = motion.retriggerRevealAt !== lastRetrigger && motion.retriggerRevealAt > 0;
        if (retriggerNow) {
          lastRetrigger = motion.retriggerRevealAt;
        }

        // Update 30 card meshes & DOM labels
        for (let i = 0; i < cards.length; i++) {
          const c = cards[i];
          c.uX = wrapStripX(c.slotIndex, motion.pos, m.pitchFrac, TOTAL_SLOTS);

          const isHovered = motion.hoveredSlot === c.slotIndex && !overlayOpenRef.current;
          const targetHover = isHovered ? 1 : 0;
          const targetScale = isHovered ? 1.015 : 1.0;
          const hoverLerp = 1 - Math.pow(0.84, dt * 60);
          c.hover += (targetHover - c.hover) * hoverLerp;
          c.scale += (targetScale - c.scale) * hoverLerp;

          const isVisible = Math.abs(c.uX) < 0.62;

          if (retriggerNow) {
            c.initialRevealDone = true;
            c.revStart = nowMs + Math.random() * 140;
            c.revDuration = 750;
            c.rev = 0;
          } else if (!c.initialRevealDone) {
            const loadRev = clamp((elapsed - 0.2 - Math.abs(c.uX) * 0.8) / 0.9, 0, 1);
            c.rev = loadRev;
            if (elapsed > 1.8) {
              c.initialRevealDone = true;
              c.rev = isVisible ? 1 : 0;
            }
          } else {
            if (isVisible && !c.wasVisible) {
              c.revStart = nowMs + Math.random() * 120;
              c.revDuration = 750;
              c.rev = 0;
            }
            if (c.revStart > 0) {
              c.rev = clamp((nowMs - c.revStart) / c.revDuration, 0, 1);
              if (c.rev >= 1) {
                c.revStart = 0;
              }
            }
          }
          c.wasVisible = isVisible;

          c.material.uniforms.uX.value = c.uX;
          c.material.uniforms.uS.value = c.scale;
          c.material.uniforms.uHover.value = c.hover;
          c.material.uniforms.uGrid.value = motion.gridT;
          c.material.uniforms.uRev.value = c.rev;

          // Keep CPU mirror synced
          slotStates[i].uX = c.uX;
          slotStates[i].scale = c.scale;

          // Position floating DOM label 0.6% H above card's top-left corner (+2px right), tilted along top edge
          const labelEl = labelRefs.current[i];
          if (labelEl) {
            const showInGrid = c.slotIndex < ITEM_COUNT;
            const visibleInStrip = Math.abs(c.uX) < 0.66;
            const shouldShow =
              (motion.gridT > 0.5 ? showInGrid : visibleInStrip) &&
              (motion.gridT < 0.05 || showInGrid);

            if (!shouldShow) {
              labelEl.style.opacity = '0';
            } else {
              const tl = cardPt(c.uX, c.gridRect, motion.gridT, 0, 0, c.scale, W, H);
              const tr = cardPt(c.uX, c.gridRect, motion.gridT, 1, 0, c.scale, W, H);
              const angleRad = Math.atan2(tr.y - tl.y, Math.max(1, tr.x - tl.x));
              const lx = tl.x + 2;
              const ly = tl.y - H * 0.006;

              const copyFade =
                c.slotIndex < ITEM_COUNT ? 1 : clamp(1 - motion.gridT * 2.5, 0, 1);
              const revFade = clamp(c.rev * 1.4, 0, 1);
              labelEl.style.opacity = String((copyFade * revFade).toFixed(3));
              labelEl.style.transform = `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0) translateY(-100%) rotate(${angleRad.toFixed(4)}rad)`;
            }
          }
        }

        // Update center card index & notify React only on change
        const center = findCenterCard(slotStates);
        if (center.itemIndex !== motion.activeItem) {
          motion.activeItem = center.itemIndex;
          onActiveChangeRef.current(center.itemIndex);
        }

        // Giant monospace title scramble while |target - pos| > 0.004
        const titleEl = titleRef.current;
        if (titleEl) {
          const dist = Math.abs(motion.target - motion.pos);
          if (dist > 0.004) {
            if (frameCount % 3 === 0) {
              scrambleText = generateScrambleCode();
            }
            if (titleEl.textContent !== scrambleText) {
              titleEl.textContent = scrambleText;
            }
          } else {
            const settled = PORTFOLIO_ITEMS[motion.activeItem].code;
            if (titleEl.textContent !== settled) {
              titleEl.textContent = settled;
            }
          }
        }

        // Modulate spinning cross speed with scroll velocity
        const rate = clamp(1.0 + speed * 4.5, 1.0, 5.5);
        const vid = crossVideoRef.current;
        if (vid && !vid.paused && vid.readyState >= 2) {
          vid.playbackRate = rate;
        }
        const fallbackCross = crossFallbackRef.current;
        if (fallbackCross) {
          fallbackCrossAngle = (fallbackCrossAngle + dt * 72 * rate) % 360;
          fallbackCross.style.transform = `rotateY(${fallbackCrossAngle.toFixed(1)}deg) rotateZ(${(Math.sin(elapsed * 0.9) * 14).toFixed(1)}deg)`;
        }

        // Pause GPU/CPU draws when hero is scrolled out of view so editorial scrolling stays silky
        if (isHeroInView) {
          // Pass 1: Render cards into offscreen WebGLRenderTarget
          renderer.setRenderTarget(renderTarget);
          renderer.clear();
          renderer.render(scene, camera);

          // Pass 2: Render glass-rim post-process quad to screen
          renderer.setRenderTarget(null);
          renderer.render(postScene, postCamera);

          if (isSoftwareGl) {
            afterDraw(tick);
          } else {
            frameId = window.requestAnimationFrame(tick);
          }
        } else {
          timeoutId = window.setTimeout(tick, 180);
        }
      };

      // Start render loop after document.fonts.ready (with safe fallback)
      const startLoop = () => {
        if (!disposed) {
          tick();
        }
      };

      if (document.fonts && document.fonts.ready) {
        void document.fonts.ready.then(startLoop);
      } else {
        startLoop();
      }

      return () => {
        disposed = true;
        heroObserver?.disconnect();
        window.cancelAnimationFrame(frameId);
        window.clearTimeout(timeoutId);
        canvas.removeEventListener('wheel', handleWheel);
        canvas.removeEventListener('pointerdown', handlePointerDown);
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
        canvas.removeEventListener('pointerleave', handlePointerLeave);
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('resize', handleResize);

        cardGeometry.dispose();
        postQuadGeo.dispose();
        glassMaterial.dispose();
        renderTarget.dispose();
        cards.forEach((c) => c.material.dispose());
        itemTextures.forEach((t) => t.texture?.dispose());
        renderer.dispose();
      };
    }, [titleRef, crossVideoRef, crossFallbackRef]);

    return (
      <>
        <div
          ref={canvasMountRef}
          className="absolute inset-0 w-full h-full z-0"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 pointer-events-none z-10 overflow-hidden"
          aria-hidden="true"
          data-testid="card-labels-layer"
        >
          {Array.from({ length: TOTAL_SLOTS }, (_, slot) => {
            const item = PORTFOLIO_ITEMS[slot % ITEM_COUNT];
            return (
              <div
                key={slot}
                ref={(el) => {
                  labelRefs.current[slot] = el;
                }}
                className="card-code-label"
              >
                {item.code}
              </div>
            );
          })}
        </div>
      </>
    );
  },
);
