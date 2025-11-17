import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";

export default function Visualizer({
  modelPath = "gh-pages/assets/watch.glb",
  config = { caseId: "indigo", bandId: "purple" },
}) {
  const mountRef = useRef(null);

  const refs = useRef({
    scene: null,
    camera: null,
    renderer: null,
    controls: null,
    root: null,
    group: null,
    raf: 0,
    envRT: null,
    materials: {
      caseMat: null,        // aluminium_yellow_brushed
      screenMat: null,      // screen
      glassMat: null,       // glass_screen (not used right now)
      bandBaseMat: null,    // mat_cyan
      bandTransMat: null,   // mat_transparent_cyan
      grayMat: null,        // mat_gray
    },
    textureLoader: new THREE.TextureLoader(),
  });

  // ---------- MATERIAL DISCOVERY ------------------------

  const findMaterialsByName = (root) => {
    const found = {
      caseMat: null,
      screenMat: null,
      glassMat: null,
      bandBaseMat: null,
      bandTransMat: null,
      grayMat: null,
    };

    root.traverse((obj) => {
      if (!obj.isMesh) return;

      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];

      mats.forEach((mat) => {
        if (!mat || !mat.name) return;
        const name = mat.name.toLowerCase();

        if (name === "aluminium_yellow_brushed") {
          found.caseMat = mat;
        } else if (name === "screen") {
          found.screenMat = mat;
        } else if (name === "glass_screen") {
          found.glassMat = mat;
        } else if (name === "mat_cyan") {
          found.bandBaseMat = mat;
        } else if (name === "mat_transparent_cyan") {
          found.bandTransMat = mat;
        } else if (name === "mat_gray") {
          found.grayMat = mat;
        }
      });
    });

    return found;
  };

  // ---------- CASE LOGIC --------------------------------

  const applyCaseConfig = (caseId) => {
    const { caseMat, screenMat, grayMat } = refs.current.materials;
    const loader = refs.current.textureLoader;

    if (!caseMat) return;

    let caseHex = "#3b2475"; // dark indigo
    let grayHex = "#262932"; // default dark gray for indigo
    let screenTexPath = null;

    if (caseId === "indigo") {
      caseHex = "#3b2475";
      grayHex = "#262932"; // dark gray
      screenTexPath = "gh-pages/assets/indigo_screen.png";
    } else if (caseId === "slate") {
      caseHex = "#3a3f4a";
      grayHex = "#70757f"; // medium gray
      screenTexPath = "gh-pages/assets/slategray_screen.png";
    } else if (caseId === "yellow") {
      caseHex = "#8c9416";
      grayHex = "#dfe2ea"; // light gray
      screenTexPath =
        "gh-pages/assets/Garmin_Forerunner_570_47mm_2025_Turquoise_Screen.png";
    }

    if (caseMat?.color) {
      caseMat.color.set(caseHex);
      caseMat.needsUpdate = true;
    }

    if (grayMat?.color) {
      grayMat.color.set(grayHex);
      grayMat.needsUpdate = true;
    }

    if (screenMat && screenTexPath) {
      loader.load(
        screenTexPath,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.flipY = false;
          screenMat.map = tex;
          screenMat.needsUpdate = true;
        },
        undefined,
        (err) => {
          console.warn("Failed to load screen texture:", screenTexPath, err);
        }
      );
    }
  };

  // ---------- BAND LOGIC -------------------------------

  const applyBandConfig = (bandId) => {
    const { bandBaseMat, bandTransMat } = refs.current.materials;
    if (!bandBaseMat || !bandTransMat) return;

    let baseColorHex = "#111111";
    let transColorHex = "#333333";

    if (bandId === "purple") {
      // darker purple than before
      baseColorHex = "#251848";
      transColorHex = "#5b5374";
    } else if (bandId === "cyan") {
      baseColorHex = "#478B98"; // mat_cyan
      transColorHex = "#C7DFE4"; // mat_transparent_cyan
    } else if (bandId === "black") {
      baseColorHex = "#111111";
      transColorHex = "#333333";
    }

    if (bandBaseMat.color) {
      bandBaseMat.color.set(baseColorHex);
      bandBaseMat.needsUpdate = true;
    }
    if (bandTransMat.color) {
      bandTransMat.color.set(transColorHex);
      bandTransMat.needsUpdate = true;
    }
  };

  // ---------- CAMERA FRAMING ---------------------------

  const frameObject = (cam, controls, object, fitOffset = 1.4) => {
    const box = new THREE.Box3().setFromObject(object);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxSize = Math.max(size.x, size.y, size.z);
    const fitHeightDistance =
      maxSize / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));
    const fitWidthDistance = fitHeightDistance / cam.aspect;
    const distance = fitOffset * Math.max(fitHeightDistance, fitWidthDistance);

    // Slight three-quarter view
    cam.position.set(
      center.x + distance * 0.35,
      center.y + distance * 0.1,
      center.z + distance * 1.1
    );

    cam.near = distance * 0.1;
    cam.far = distance * 6.0;
    cam.updateProjectionMatrix();

    controls.target.copy(center);
    controls.minDistance = distance * 0.4;
    controls.maxDistance = distance * 1.8;
    controls.update();
  };

  // ---------- MOUNT / UNMOUNT --------------------------

  useEffect(() => {
    const el = mountRef.current;
    const w = el.clientWidth || el.offsetWidth || 800;
    const h = el.clientHeight || el.offsetHeight || 600;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
    });
    renderer.setSize(w, h);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.physicallyCorrectLights = true;

    el.innerHTML = "";
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    const camera = new THREE.PerspectiveCamera(35, w / h, 0.1, 2000);

    // ---- STUDIO LIGHT RIG (direct lights) ----
    const key = new THREE.DirectionalLight(0xffffff, 1.8);
    key.position.set(4, 6, 6);
    scene.add(key);

    const fill = new THREE.DirectionalLight(0xffffff, 0.9);
    fill.position.set(-4, 3, 5);
    scene.add(fill);

    const topLight = new THREE.DirectionalLight(0xffffff, 1.2);
    topLight.position.set(0, 8, 0);
    scene.add(topLight);

    const rim = new THREE.DirectionalLight(0x88aaff, 1.3);
    rim.position.set(-5, 3, -6);
    scene.add(rim);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x111111, 0.25);
    scene.add(hemi);

    // ---- ENVIRONMENT (HDR reflections) ----
    const pmremGen = new THREE.PMREMGenerator(renderer);

    new RGBELoader()
      .setPath("/assets/")
      .load(
        "studio.hdr",
        (hdrTex) => {
          hdrTex.mapping = THREE.EquirectangularReflectionMapping;
          const envMap = pmremGen.fromEquirectangular(hdrTex).texture;
          scene.environment = envMap;
          hdrTex.dispose();
        },
        undefined,
        (err) => {
          console.warn("HDR load failed, using RoomEnvironment fallback", err);
          const envRT = pmremGen.fromScene(new RoomEnvironment(), 0.04);
          scene.environment = envRT.texture;
          refs.current.envRT = envRT;
        }
      );

    const controls = new OrbitControls(camera, renderer.domElement);
    // rotation & pan damping
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.rotateSpeed = 0.9;
    controls.panSpeed = 0.5;
    controls.enablePan = true;

    // we will handle zoom manually for smooth behavior
    controls.enableZoom = false;

    const group = new THREE.Group();
    scene.add(group);

    refs.current.scene = scene;
    refs.current.camera = camera;
    refs.current.renderer = renderer;
    refs.current.controls = controls;
    refs.current.group = group;

    // ---- CUSTOM SMOOTH ZOOM STATE ----
    let targetDistance = null;

    // ---- LOAD GLB ----
    new GLTFLoader().load(
      modelPath,
      (gltf) => {
        const root = gltf.scene || gltf.scenes?.[0];

        root.traverse((obj) => {
          if (!obj.isMesh || !obj.material) return;
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];

          mats.forEach((mat) => {
            if (mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial) {
              if (mat.envMapIntensity === undefined) {
                mat.envMapIntensity = 0.9;
              }
            }
            mat.needsUpdate = true;
          });
        });

        // Center & scale
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        root.position.sub(center);
        const maxDim = Math.max(size.x, size.y, size.z || 1);
        root.scale.setScalar(3.2 / maxDim);

        group.add(root);
        refs.current.root = root;

        // Find specific materials, including mat_gray
        const mats = findMaterialsByName(root);
        refs.current.materials = mats;

        // Initial selections
        applyCaseConfig(config.caseId);
        applyBandConfig(config.bandId);

        // Camera framing
        frameObject(camera, controls, root, 1.4);

        // initialize targetDistance based on framed position
        targetDistance = camera.position.distanceTo(controls.target);
      },
      undefined,
      (err) => {
        console.error("GLB load error:", err);
      }
    );

    // ---- SMOOTH ZOOM VIA WHEEL ----
    const handleWheel = (event) => {
      event.preventDefault();
      if (!controls) return;

      if (targetDistance == null) {
        targetDistance = camera.position.distanceTo(controls.target);
      }

      const delta = event.deltaY;
      // smaller factor = gentler zoom per wheel tick
      const zoomFactor = delta > 0 ? 1.08 : 0.92;

      const min = controls.minDistance || 0.1;
      const max = controls.maxDistance || 100;

      targetDistance = THREE.MathUtils.clamp(
        targetDistance * zoomFactor,
        min,
        max
      );
    };

    renderer.domElement.addEventListener("wheel", handleWheel, {
      passive: false,
    });

    const onResize = () => {
      const W = el.clientWidth || el.offsetWidth || 800;
      const H = el.clientHeight || el.offsetHeight || 600;
      renderer.setSize(W, H);
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", onResize);

    const animate = () => {
      // smooth zoom interpolation
      if (targetDistance != null) {
        const currentDistance = camera.position.distanceTo(controls.target);
        const smoothed = THREE.MathUtils.lerp(
          currentDistance,
          targetDistance,
          0.15 // smoothing factor; lower = more glide
        );

        const dir = camera.position
          .clone()
          .sub(controls.target)
          .normalize();
        camera.position.copy(controls.target).add(dir.multiplyScalar(smoothed));
      }

      controls.update();
      renderer.render(scene, camera);
      refs.current.raf = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("wheel", handleWheel);
      cancelAnimationFrame(refs.current.raf);
      controls.dispose();
      try {
        el.removeChild(renderer.domElement);
      } catch {}
      renderer.dispose();
      pmremGen.dispose();
      if (refs.current.envRT) refs.current.envRT.dispose();
    };
  }, [modelPath]);

  // ---------- REACT TO SELECTION CHANGES -----------

  useEffect(() => {
    applyCaseConfig(config.caseId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.caseId]);

  useEffect(() => {
    applyBandConfig(config.bandId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.bandId]);

  return <div className="visualizer" ref={mountRef} />;
}
