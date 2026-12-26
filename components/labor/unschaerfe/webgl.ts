// Weg `webgl`: Jede Fläche ist eine Textur auf einem Rechteck, die Unschärfe rechnet ein Shader. Diese Datei ist
// die einzige, die three.js einbindet, und sie wird erst geladen, wenn eine Kachel den Weg wählt (`wege.ts`).
//
// Die Unschärfe läuft je Fläche in zwei Durchgängen, quer und hoch, in ein kleines Zwischenbild. Je weicher, desto
// kleiner das Zwischenbild: Gelesen wird dann aus einer Verkleinerungsstufe der Textur (Mipmap), so kostet ein
// großer Radius nicht mehr als ein kleiner. Die Stärke kann je Bildpunkt aus einer Maske kommen (`staerke`).
// Für Fotos ist vorgesorgt: Mit `alsBild = 1` zeigt der Shader die Farben der Textur statt der Farbe der Karte.
// Das Bild liegt als eigene Zeichenfläche über der Kachel.

import {
  AddEquation, CanvasTexture, ClampToEdgeWrapping, CustomBlending, DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter,
  Mesh, NoBlending, OneFactor, OneMinusSrcAlphaFactor, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, WebGLRenderTarget, WebGLRenderer,
  type Texture,
} from 'three';
import { luftFuer, maleMaske } from './masken';
import { baueStufenwerk } from './stufen';
import {
  STANDARD_SCHWELLE, farbanteile, fliessen, schwelleFuer,
  type Flaeche, type Lage, type Male, type Schmelze, type Schmelzlage, type Umgebung, type Wegbau, type Weichwerk,
} from './vertrag';

const ECKEN = /* glsl */ `
  uniform vec2 anteil;
  varying vec2 vUv;
  void main() {
    vUv = uv * anteil;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** Für die Durchgänge der Unschärfe: ein Rechteck über das ganze Zwischenbild. */
const GANZ = /* glsl */ `
  uniform vec2 anteil;
  varying vec2 vUv;
  varying vec2 vOrt;
  void main() {
    vOrt = uv;
    vUv = uv * anteil;
    gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
  }
`;

/** Ein Durchgang der Glocke entlang `richtung`, 13 Proben genau auf den Bildpunkten der Quelle. */
const DURCHGANG = /* glsl */ `
  uniform sampler2D bild;
  uniform sampler2D staerke;
  uniform vec2 richtung;
  uniform float sigma;
  uniform float stufe;
  varying vec2 vUv;
  varying vec2 vOrt;
  void main() {
    float s = max(0.05, sigma * texture2D(staerke, vOrt).r);
    vec4 summe = vec4(0.0);
    float gewichte = 0.0;
    for (int i = -6; i <= 6; i++) {
      float gewicht = exp(-float(i * i) / (2.0 * s * s));
      summe += gewicht * textureLod(bild, vUv + float(i) * richtung, stufe);
      gewichte += gewicht;
    }
    gl_FragColor = summe / gewichte;
  }
`;

const FLAECHE = /* glsl */ `
  uniform sampler2D bild;
  uniform vec3 farbe;
  uniform float alpha;
  uniform float alsBild;
  varying vec2 vUv;
  void main() {
    // Die Texturen sind mit ihrer Deckkraft vormultipliziert, so entsteht beim Mitteln kein dunkler Rand.
    vec4 probe = texture2D(bild, vUv);
    gl_FragColor = mix(vec4(farbe * probe.a, probe.a), probe, alsBild) * alpha;
  }
`;

const SCHMELZE = /* glsl */ `
  uniform sampler2D bildA;
  uniform sampler2D bildB;
  uniform float k;
  uniform float mitte;
  uniform float halb;
  uniform vec3 farbe;
  uniform float alpha;
  varying vec2 vUv;
  void main() {
    float dicht = mix(texture2D(bildA, vUv).a, texture2D(bildB, vUv).a, k);
    float form = clamp((dicht - mitte) / (2.0 * halb) + 0.5, 0.0, 1.0);
    gl_FragColor = vec4(farbe * form, form) * alpha;
  }
`;

/** Unschärfe im Zwischenbild in dessen Bildpunkten: Darüber wird die Quelle weiter verkleinert. */
const SIGMA_HOECHSTENS = 3;

/** Vormultipliziert zeichnen, wie die Zeichenfläche darunter es erwartet. */
const MISCHEN = {
  transparent: true, depthTest: false, depthWrite: false, side: DoubleSide,
  blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
  blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor,
} as const;

/**
 * Die Maske auf einer Fläche mit Zweierpotenzen als Kanten. Nur dann halbiert die Grafikkarte beim Verkleinern
 * sauber. Bei anderen Größen lässt sie Zeilen aus, und im weichen Bild steht ein Gitter.
 */
function alsTextur(maske: HTMLCanvasElement): CanvasTexture {
  const bild = document.createElement('canvas');
  bild.width = 2 ** Math.ceil(Math.log2(maske.width));
  bild.height = 2 ** Math.ceil(Math.log2(maske.height));
  bild.getContext('2d')?.drawImage(maske, 0, 0);
  const textur = new CanvasTexture(bild);
  textur.premultiplyAlpha = true;
  // Die Kamera blickt mit y nach unten, wie die Zeichenfläche. Ungespiegelt stimmt oben mit oben überein.
  textur.flipY = false;
  textur.generateMipmaps = true;
  textur.minFilter = LinearMipmapLinearFilter;
  textur.magFilter = LinearFilter;
  textur.wrapS = textur.wrapT = ClampToEdgeWrapping;
  return textur;
}

function baue(umgebung: Umgebung): Weichwerk {
  const { buehne, dichte, breite: B, hoehe: H } = umgebung;
  if (!buehne) throw new Error('Der Weg „webgl“ braucht ein Element über der Kachel.');
  const flaecheBild = document.createElement('canvas');
  // Wirft, wenn der Browser keinen WebGL-Kontext hergibt. Die Kachel zeigt dann das Standbild.
  const zeichner = new WebGLRenderer({ canvas: flaecheBild, alpha: true, premultipliedAlpha: true, antialias: false });
  zeichner.setPixelRatio(1);
  zeichner.setSize(Math.max(1, Math.round(B * dichte)), Math.max(1, Math.round(H * dichte)), false);
  zeichner.setClearColor(0x000000, 0);
  flaecheBild.style.cssText = `position:absolute;left:0;top:0;width:${B}px;height:${H}px`;
  flaecheBild.setAttribute('aria-hidden', 'true');
  buehne.append(flaecheBild);
  const verloren = (ereignis: Event) => {
    ereignis.preventDefault();
    umgebung.verloren?.();
  };
  flaecheBild.addEventListener('webglcontextlost', verloren);

  const szene = new Scene();
  const kamera = new OrthographicCamera(0, B, 0, H, -1, 1);
  const rechteck = new PlaneGeometry(1, 1);
  // Volle Stärke überall. An diese Stelle tritt später eine Maske, die je Bildpunkt sagt, wie unscharf er ist.
  const ueberall = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  ueberall.needsUpdate = true;
  const kern = baueStufenwerk(umgebung);
  // ---- Unschärfe einer Maske in ein Zwischenbild
  const ganz = new Scene();
  const blick = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const durchgang = new ShaderMaterial({
    vertexShader: GANZ, fragmentShader: DURCHGANG, depthTest: false, depthWrite: false, blending: NoBlending,
    uniforms: {
      bild: { value: null as Texture | null }, staerke: { value: ueberall }, anteil: { value: [1, 1] },
      richtung: { value: [0, 0] }, sigma: { value: 1 }, stufe: { value: 0 },
    },
  });
  const blatt = new Mesh(rechteck, durchgang);
  blatt.frustumCulled = false;
  ganz.add(blatt);

  type Weichbild = { maske: HTMLCanvasElement; textur: CanvasTexture; quer: WebGLRenderTarget; hoch: WebGLRenderTarget };
  const weichbild = (maske: HTMLCanvasElement): Weichbild => {
    const ziel = () => new WebGLRenderTarget(maske.width, maske.height, { depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false });
    return { maske, textur: alsTextur(maske), quer: ziel(), hoch: ziel() };
  };
  /** Rechnet die Maske mit `sigma` (Bildpunkte des Puffers) weich. Liefert Textur und den Anteil, den die Maske darin belegt. */
  const rechneWeich = (w: Weichbild, sigma: number): { textur: Texture; anteil: [number, number] } => {
    const quelle = w.textur.image as HTMLCanvasElement;
    if (sigma < 0.3) return { textur: w.textur, anteil: [w.maske.width / quelle.width, w.maske.height / quelle.height] };
    const stufe = Math.max(0, Math.ceil(Math.log2(sigma / SIGMA_HOECHSTENS)));
    const faktor = 2 ** stufe;
    const b = Math.ceil(w.maske.width / faktor);
    const h = Math.ceil(w.maske.height / faktor);
    const { uniforms } = durchgang;
    uniforms.sigma.value = sigma / faktor;
    const laufe = (ziel: WebGLRenderTarget, bild: Texture, anteil: [number, number], richtung: [number, number], lesestufe: number) => {
      uniforms.bild.value = bild;
      uniforms.anteil.value = anteil;
      uniforms.richtung.value = richtung;
      uniforms.stufe.value = lesestufe;
      // Erst alles leeren: Neben dem benutzten Ausschnitt läge sonst das Bild eines früheren Radius.
      ziel.viewport.set(0, 0, ziel.width, ziel.height);
      zeichner.setRenderTarget(ziel);
      zeichner.clear();
      ziel.viewport.set(0, 0, b, h);
      zeichner.setRenderTarget(ziel);
      zeichner.render(ganz, blick);
    };
    laufe(w.quer, w.textur, [(b * faktor) / quelle.width, (h * faktor) / quelle.height], [faktor / quelle.width, 0], stufe);
    laufe(w.hoch, w.quer.texture, [b / w.quer.width, h / w.quer.height], [0, 1 / w.quer.height], 0);
    zeichner.setRenderTarget(null);
    return { textur: w.hoch.texture, anteil: [w.maske.width / faktor / w.hoch.width, w.maske.height / faktor / w.hoch.height] };
  };

  type Teil = { netz: Mesh<PlaneGeometry, ShaderMaterial>; bilder: Weichbild[] };
  let teile: Teil[] = [];
  let folge = 0;
  const lege = (material: ShaderMaterial, bilder: Weichbild[]) => {
    const netz = new Mesh(rechteck, material);
    netz.visible = false;
    netz.frustumCulled = false;
    szene.add(netz);
    teile.push({ netz, bilder });
    return netz;
  };
  const stelle = (netz: Mesh, maske: HTMLCanvasElement, x: number, y: number, sx: number, sy: number) => {
    netz.position.set(x, y, 0);
    netz.scale.set((maske.width / dichte) * sx, (maske.height / dichte) * sy, 1);
    netz.renderOrder = folge++;
    netz.visible = true;
  };

  const flaeche = (breite: number, hoehe: number, male: Male, groesster: number): Flaeche => {
    const bild = weichbild(maleMaske(breite, hoehe, luftFuer(groesster), dichte, male));
    const material = new ShaderMaterial({
      ...MISCHEN, vertexShader: ECKEN, fragmentShader: FLAECHE,
      uniforms: { bild: { value: bild.textur as Texture }, anteil: { value: [1, 1] }, farbe: { value: [1, 1, 1] }, alpha: { value: 1 }, alsBild: { value: 0 } },
    });
    const netz = lege(material, [bild]);
    const zeige = (lage: Lage) => {
      const sx = lage.massstab ?? 1;
      const sy = lage.massstabY ?? sx;
      const alpha = Math.min(1, lage.alpha ?? 1);
      if (alpha <= 0 || sx <= 0 || sy <= 0) return;
      const weichGerechnet = rechneWeich(bild, Math.min(groesster, (lage.radius ?? 0) / Math.sqrt(sx * sy)) * dichte);
      const { uniforms } = material;
      uniforms.bild.value = weichGerechnet.textur;
      uniforms.anteil.value = weichGerechnet.anteil;
      uniforms.farbe.value = farbanteile(lage.farbe);
      uniforms.alpha.value = alpha;
      stelle(netz, bild.maske, lage.x, lage.y, sx, sy);
    };
    return { breite, hoehe, zeige };
  };

  const schmelze = (breite: number, hoehe: number, maleA: Male, maleB: Male, groesster: number): Schmelze => {
    const luft = luftFuer(groesster);
    const bilder = [weichbild(maleMaske(breite, hoehe, luft, dichte, maleA)), weichbild(maleMaske(breite, hoehe, luft, dichte, maleB))];
    const material = new ShaderMaterial({
      ...MISCHEN, vertexShader: ECKEN, fragmentShader: SCHMELZE,
      uniforms: {
        bildA: { value: bilder[0].textur as Texture }, bildB: { value: bilder[1].textur as Texture }, anteil: { value: [1, 1] },
        k: { value: 0 }, mitte: { value: 0.5 }, halb: { value: 0.5 }, farbe: { value: [1, 1, 1] }, alpha: { value: 1 },
      },
    });
    const netz = lege(material, bilder);
    const zeige = (lage: Schmelzlage) => {
      const alpha = Math.min(1, lage.alpha ?? 1);
      if (alpha <= 0) return;
      const k = Math.min(1, Math.max(0, lage.k));
      const sigma = Math.min(1, Math.max(0, lage.zaehigkeit)) * groesster * fliessen(k) * dichte;
      const a = rechneWeich(bilder[0], sigma);
      const b = rechneWeich(bilder[1], sigma);
      const { mitte, halb } = schwelleFuer(sigma, lage.schwelle ?? STANDARD_SCHWELLE);
      const { uniforms } = material;
      uniforms.bildA.value = a.textur;
      uniforms.bildB.value = b.textur;
      uniforms.anteil.value = a.anteil;
      uniforms.mitte.value = mitte;
      uniforms.halb.value = halb;
      uniforms.k.value = k;
      uniforms.farbe.value = farbanteile(lage.farbe);
      uniforms.alpha.value = alpha;
      stelle(netz, bilder[0].maske, lage.x, lage.y, 1, 1);
    };
    return { breite, hoehe, zeige };
  };

  const leere = () => {
    for (const { netz, bilder } of teile) {
      szene.remove(netz);
      netz.material.dispose();
      for (const { textur, quer, hoch } of bilder) {
        textur.dispose();
        quer.dispose();
        hoch.dispose();
      }
    }
    teile = [];
  };

  return {
    weg: 'webgl',
    flaeche,
    schmelze,
    beginne: (ctx) => {
      folge = 0;
      for (const { netz } of teile) netz.visible = false;
      kern.beginne(ctx);
    },
    beende: () => {
      zeichner.render(szene, kamera);
      kern.beende();
    },
    leere,
    raeume: () => {
      leere();
      // Erst abmelden: Das Freigeben löst selbst einen verlorenen Kontext aus.
      flaecheBild.removeEventListener('webglcontextlost', verloren);
      durchgang.dispose();
      rechteck.dispose();
      ueberall.dispose();
      zeichner.dispose();
      zeichner.forceContextLoss();
      flaecheBild.remove();
      kern.raeume();
    },
  };
}

function kannWebgl(): boolean {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    // Manche Browser werfen, statt `null` zu liefern, wenn WebGL gesperrt ist.
    return false;
  }
}

export const webgl: Wegbau = { weg: 'webgl', verfuegbar: kannWebgl, baue };
