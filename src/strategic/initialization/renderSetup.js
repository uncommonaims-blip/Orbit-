import { disposeThreeResources } from "../../core/three-resources.js";
import { createScheduling } from "../../core/scheduling.js";
// Ordered baseline initialization; invoked once by bootstrap.
export function initialize(orbitContext) {
const { requestAnimationFrame, setTimeout, clearTimeout, setInterval, clearInterval, addEventListener } = createScheduling(orbitContext.services.scope);
  orbitContext.initializeBinding("cosmosCache", null);
  orbitContext.initializeBinding("cosmosKey", "");
  orbitContext.initializeBinding("cosmosAt", -Infinity);

  orbitContext.initializeBinding("sphere3D", null);
  orbitContext.initializeBinding("sphereFailed", false);
  orbitContext.initializeBinding("orbitLite", false);

  import("https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js")
    .then((T) => {
      if (orbitContext.services.scope.disposed) return;
      try {
        const renderer = new T.WebGLRenderer({
          alpha: true,
          antialias: true,
          preserveDrawingBuffer: true,
        });
        renderer.setSize(256, 256);
        renderer.setClearColor(0, 0);
        renderer.outputColorSpace = T.SRGBColorSpace;
        const scene = new T.Scene(),
          camera = new T.OrthographicCamera(-1.12, 1.12, 1.12, -1.12, 0.1, 20);
        camera.position.z = 5;
        const geometry = new T.SphereGeometry(1, 40, 28),
          material = new T.MeshStandardMaterial({ roughness: 0.94 }),
          mesh = new T.Mesh(geometry, material);
        scene.add(mesh);
        const light = new T.DirectionalLight(0xffe4ba, 3);
        scene.add(light, new T.AmbientLight(0xffffff, 2.4));
        const textures = new Map(),
          cache = new Map();
        orbitContext.services.scope.own(() => {
          disposeThreeResources(scene,renderer,[...textures.values()]);textures.clear();cache.clear();orbitContext.render.sphere3D = null;
        });
        function texture(key, owner) {
          const k = key + ":" + owner;
          if (textures.has(k)) return textures.get(k);
          const cv = document.createElement("canvas");
          cv.width = 256;
          cv.height = 128;
          const g = cv.getContext("2d"),
            im = g.createImageData(256, 128),
            base =
              owner === "player"
                ? [65, 175, 250]
                : owner === "enemy"
                  ? [250, 82, 70]
                  : [190, 200, 220];
          for (let y = 0; y < 128; y++)
            for (let x = 0; x < 256; x++) {
              const a = (x / 256) * Math.PI * 2,
                b = (y / 128) * Math.PI,
                n =
                  Math.sin(a * 3 + Math.sin(b * 7 + key) * 2) +
                  0.55 * Math.sin(a * 9 - b * 13 + key) +
                  0.25 * Math.cos(a * 23 + b * 31);
              const land = n > 0.2,
                cloud =
                  Math.max(
                    0,
                    Math.sin(a * 7 + b * 19 + Math.sin(a * 4) * 3) - 0.72,
                  ) * 0.8;
              const i = (y * 256 + x) * 4;
              for (let j = 0; j < 3; j++)
                im.data[i + j] = Math.max(
                  0,
                  Math.min(
                    255,
                    base[j] * (land ? 1.25 : 0.82) + n * 13 + cloud * 180,
                  ),
                );
              im.data[i + 3] = 255;
            }
          g.putImageData(im, 0, 0);
          const tex = new T.CanvasTexture(cv);
          tex.colorSpace = T.SRGBColorSpace;
          textures.set(k, tex);
          return tex;
        }
        orbitContext.render.sphere3D = {
          paint(p, r) {
            const key = Number(p.id) || 0,
              owner = p.owner,
              angle = Math.atan2(
                orbitContext.render.center.y - p.y,
                orbitContext.render.center.x - p.x,
              ),
              bucket = 0,
              spin = 0,
              k = key + ":" + owner + ":" + bucket + ":" + spin;
            let img = cache.get(k);
            if (!img) {
              material.map = texture(key, owner);
              material.emissiveMap = material.map;
              material.emissive.set(0xffffff);
              material.emissiveIntensity = 0.48;
              material.needsUpdate = true;
              mesh.rotation.y = spin * 0.13 + key;
              mesh.rotation.x = 0.2;
              light.position.set(-2, 2, 3);
              renderer.render(scene, camera);
              img = document.createElement("canvas");
              img.width = img.height = 256;
              img.getContext("2d").drawImage(renderer.domElement, 0, 0);
              if (cache.size >= 128) cache.delete(cache.keys().next().value);
              cache.set(k, img);
            }
            orbitContext.render.context.save();
            orbitContext.render.context.drawImage(
              img,
              p.x - r * 1.12,
              p.y - r * 1.12,
              r * 2.24,
              r * 2.24,
            );
            orbitContext.render.context.restore();
          },
        };
        renderer.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          orbitContext.render.sphere3D = null;
          orbitContext.render.sphereFailed = true;
        });
      } catch (e) {
        orbitContext.render.sphereFailed = true;
      }
    })
    .catch(() => {
      orbitContext.render.sphereFailed = true;
    });

  orbitContext.initializeBinding("orbitRenderErrors", 0);

  orbitContext.initializeBinding("layerTest", 8);

  orbitContext.initializeBinding("fastFlags", {
    Stars: true,
    Neighbors: true,
    Orbits: true,
    Rings: true,
    Labels: true,
    Debris: true,
    Comets: true,
    Quantum: true,
    Crystals: true,
  });

  orbitContext.initializeBinding("nebulaImage", new Image());

  orbitContext.initializeBinding("nebulaStatus", "loading");

  orbitContext.render.nebulaImage.onload = () => {
    orbitContext.render.nebulaStatus =
      "ready " +
      orbitContext.render.nebulaImage.naturalWidth +
      "x" +
      orbitContext.render.nebulaImage.naturalHeight;
    orbitContext.render.nebulaCache = null;
  };

  orbitContext.render.nebulaImage.onerror = () => {
    if (orbitContext.render.nebulaStatus === "fallback loading") {
      orbitContext.render.nebulaStatus = "failed";
      return;
    }
    orbitContext.render.nebulaStatus = "fallback loading";
    orbitContext.render.nebulaImage.src =
      "https://raw.githubusercontent.com/uncommonaims-blip/Orbit-/main/assets/Orbit_Nebula_4K.png";
  };

  orbitContext.render.nebulaImage.src =
    "./assets/Orbit_Nebula_4K.png?v=0.58.94";

  orbitContext.initializeBinding("nebulaCache", null);
  orbitContext.initializeBinding("nebulaKey", "");

  orbitContext.initializeBinding("celestialAtlases", new Map());

  for (const name of [
    "Planets",
    "Stars",
    "SmallBodies",
    "PlanetStates",
    "Phenomena",
  ]) {
    const image = new Image();
    const entry = { image, frames: null };
    orbitContext.render.celestialAtlases.set(name, entry);
    const filename =
      name === "Planets" || name === "Stars"
        ? "Orbit_" + name + "(2).png"
        : "Orbit_" + name + ".png";
    image.onerror = () => console.warn("Orbit atlas image failed", filename);
    image.src = "./assets/" + encodeURIComponent(filename) + "?v=0.58.97";
    fetch("./assets/Orbit_" + name + ".json")
      .then((r) => {
        if (!r.ok) throw Error(r.status);
        return r.json();
      })
      .then((j) => {
        entry.frames = j.frames;
      })
      .catch((e) => console.warn("Orbit atlas", name, e));
  }

  orbitContext.initializeBinding("orbitPlanetArt", [
    "planet_terrestrial",
    "planet_rocky",
    "planet_desert",
    "planet_ocean",
    "planet_volcanic",
    "planet_icy",
    "planet_gas_giant",
    "planet_ice_giant",
    "planet_lava_world",
    "planet_toxic",
    "planet_biosphere",
    "planet_artificial",
    "planet_gas_giant_purple",
    "planet_gas_giant_storm",
    "planet_ice_giant_teal",
    "planet_atmospheric_pink",
  ]);

  orbitContext.initializeBinding("spriteAtlas", new Image());

  orbitContext.initializeBinding("spriteFrames", {
    asteroid_rock: { frame: { x: 0, y: 0, w: 256, h: 256 } },
    asteroid_rust: { frame: { x: 256, y: 0, w: 256, h: 256 } },
    asteroid_ice: { frame: { x: 512, y: 0, w: 256, h: 256 } },
    asteroid_magma: { frame: { x: 768, y: 0, w: 256, h: 256 } },
    asteroid_violet: { frame: { x: 1024, y: 0, w: 256, h: 256 } },
    atomic_probe: { frame: { x: 1280, y: 0, w: 256, h: 256 } },
    atomic_probe_alt: { frame: { x: 1536, y: 0, w: 256, h: 256 } },
    gravity: { frame: { x: 1792, y: 0, w: 256, h: 256 } },
    boost_blue: { frame: { x: 0, y: 256, w: 256, h: 256 } },
    boost_orange: { frame: { x: 256, y: 256, w: 256, h: 256 } },
    boost_core: { frame: { x: 512, y: 256, w: 256, h: 256 } },
    boost_cube: { frame: { x: 768, y: 256, w: 256, h: 256 } },
    boost_blue_alt: { frame: { x: 1024, y: 256, w: 256, h: 256 } },
    chrono: { frame: { x: 1280, y: 256, w: 256, h: 256 } },
    shield: { frame: { x: 1536, y: 256, w: 256, h: 256 } },
    drive: { frame: { x: 1792, y: 256, w: 256, h: 256 } },
    laser: { frame: { x: 0, y: 512, w: 256, h: 256 } },
    laser_alt: { frame: { x: 256, y: 512, w: 256, h: 256 } },
    photon: { frame: { x: 512, y: 512, w: 256, h: 256 } },
    photon_alt: { frame: { x: 768, y: 512, w: 256, h: 256 } },
    shuttle_1: { frame: { x: 1024, y: 512, w: 256, h: 256 } },
    shuttle_2: { frame: { x: 1280, y: 512, w: 256, h: 256 } },
    shuttle_3: { frame: { x: 1536, y: 512, w: 256, h: 256 } },
    shuttle_4: { frame: { x: 1792, y: 512, w: 256, h: 256 } },
    cube_1: { frame: { x: 0, y: 768, w: 256, h: 256 } },
    cube_2: { frame: { x: 256, y: 768, w: 256, h: 256 } },
    cube_3: { frame: { x: 512, y: 768, w: 256, h: 256 } },
    cube_4: { frame: { x: 768, y: 768, w: 256, h: 256 } },
    cube_5: { frame: { x: 1024, y: 768, w: 256, h: 256 } },
    cube_advanced_1: { frame: { x: 1280, y: 768, w: 256, h: 256 } },
    cube_advanced_2: { frame: { x: 1536, y: 768, w: 256, h: 256 } },
    cube_advanced_3: { frame: { x: 1792, y: 768, w: 256, h: 256 } },
    crystal_green: { frame: { x: 0, y: 1024, w: 256, h: 256 } },
    crystal_blue: { frame: { x: 256, y: 1024, w: 256, h: 256 } },
    crystal_gold: { frame: { x: 512, y: 1024, w: 256, h: 256 } },
    crystal_violet: { frame: { x: 768, y: 1024, w: 256, h: 256 } },
    crystal_red: { frame: { x: 1024, y: 1024, w: 256, h: 256 } },
    quantum: { frame: { x: 1280, y: 1024, w: 256, h: 256 } },
    quantum_alt: { frame: { x: 1536, y: 1024, w: 256, h: 256 } },
    quantum_cube: { frame: { x: 1792, y: 1024, w: 256, h: 256 } },
  });

  orbitContext.initializeBinding("spriteStatus", "loading");

  orbitContext.render.spriteAtlas.onload = () => {
    orbitContext.render.spriteStatus =
      "ready " +
      orbitContext.render.spriteAtlas.naturalWidth +
      "x" +
      orbitContext.render.spriteAtlas.naturalHeight;
  };

  orbitContext.render.spriteAtlas.onerror = () => {
    if (orbitContext.render.spriteStatus === "retrying") {
      orbitContext.render.spriteStatus = "failed";
      return;
    }
    orbitContext.render.spriteStatus = "retrying";
    orbitContext.render.spriteAtlas.src =
      "https://raw.githubusercontent.com/uncommonaims-blip/Orbit-/main/assets/Orbit_Sprites.png";
  };

  orbitContext.render.spriteAtlas.src = "./assets/Orbit_Sprites.png?v=0.58.94";

  orbitContext.initializeBinding("spriteVariants", {
    fleet: [
      "asteroid_rock",
      "asteroid_rust",
      "asteroid_ice",
      "asteroid_magma",
      "asteroid_violet",
    ],
    boost: [
      "boost_blue",
      "boost_orange",
      "boost_core",
      "boost_cube",
      "boost_blue_alt",
    ],
    atomic: ["atomic_probe", "atomic_probe_alt"],
    laser: ["laser", "laser_alt"],
    photon: ["photon", "photon_alt"],
    quantum: ["quantum", "quantum_alt", "quantum_cube"],
  });
}
