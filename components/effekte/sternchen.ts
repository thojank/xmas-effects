// Sternchen aus fünf Schriften, als fertige Umrisse. Kein Effekt, sondern gemeinsamer Bestand: Die Dateien in
// `public/umrisse/` enthalten kein Sternchen, und diese sollen in jeder Karte gleich aussehen, egal in welcher Schrift.
//
// Entstanden einmalig mit einem Wegwerfskript aus den Schriftdateien, je das fette Zeichen „*“: Mittelpunkt 0/0,
// größtes Maß 1000, y nach UNTEN (anders als bei `Form`).
//
// Playfair, Fraunces, Unbounded, Big Shoulders Display und Hepta Slab stehen unter der SIL Open Font License 1.1.
//
// Hier stehen nur Zeichenketten: Diese Datei wird auch auf dem Server geladen, und dort gibt es kein `Path2D`. Es
// entsteht erst in `baue`.

import type { Ctx } from './vertrag';

/** Halbes größtes Maß jedes Umrisses, vom Mittelpunkt aus. */
export const STERNCHEN_RADIUS = 500;

/** Umriss je Schrift, für `new Path2D(…)`. Die Schlüssel sind die IDs aus `lib/schriften.ts`. */
export const STERNCHEN = {
  playfair: 'M431 -251Q457 -206 453 -156Q450 -107 388 -71Q329 -38 235 -30Q141 -21 2 2L-3 -5Q82 -109 139 -190Q196 -270 253 -303Q314 -339 361 -316Q407 -294 431 -251ZM433 249Q409 294 363 315Q317 336 255 301Q196 268 143 190Q89 111 -1 2L2 -5Q134 17 233 26Q331 36 388 69Q450 104 454 155Q459 206 433 249ZM2 500Q-50 500 -92 472Q-133 443 -133 372Q-133 303 -94 218Q-55 133 -3 2L4 0Q51 126 93 214Q134 303 134 372Q134 443 92 472Q49 500 2 500ZM-432 251Q-458 206 -455 156Q-451 107 -389 71Q-330 38 -237 30Q-143 21 -3 0L2 5Q-84 109 -141 190Q-197 270 -254 303Q-316 339 -362 316Q-408 294 -432 251ZM-434 -249Q-408 -294 -363 -315Q-318 -336 -257 -301Q-197 -268 -143 -191Q-88 -114 -1 -2L-3 5Q-136 -17 -234 -26Q-332 -36 -389 -69Q-451 -104 -455 -155Q-458 -206 -434 -249ZM-1 -500Q49 -500 91 -472Q132 -443 132 -372Q132 -306 92 -219Q51 -133 2 0H-5Q-53 -126 -94 -216Q-136 -306 -136 -372Q-136 -443 -93 -472Q-50 -500 -1 -500Z',
  fraunces: 'M4 30H-4Q-4 -42 -26 -92Q-49 -141 -78 -179Q-107 -218 -130 -254Q-152 -290 -152 -334Q-152 -483 1 -483Q74 -483 114 -446Q153 -408 153 -334Q153 -289 130 -253Q108 -217 78 -179Q49 -141 27 -92Q4 -42 4 30ZM1 26 -1 34Q-69 12 -124 18Q-178 24 -223 40Q-269 56 -310 66Q-351 76 -393 62Q-535 16 -488 -129Q-465 -199 -417 -225Q-369 -251 -299 -228Q-257 -214 -229 -181Q-201 -148 -174 -109Q-147 -69 -107 -33Q-67 4 1 26ZM-3 28 3 32Q-39 90 -50 144Q-61 198 -59 246Q-58 294 -61 336Q-64 378 -90 414Q-178 535 -303 445Q-361 402 -370 349Q-380 295 -337 235Q-311 199 -272 183Q-232 167 -186 153Q-140 139 -93 113Q-45 86 -3 28ZM-3 32 3 28Q45 86 93 113Q141 140 187 154Q233 168 272 183Q311 199 337 235Q425 356 301 446Q243 490 189 482Q135 473 90 414Q64 378 61 336Q58 294 60 246Q61 198 50 144Q39 90 -3 32ZM-1 26Q67 4 108 -33Q148 -69 175 -109Q203 -148 230 -181Q257 -214 299 -228Q442 -274 489 -127Q512 -58 488 -9Q464 39 393 62Q351 76 310 66Q268 56 223 40Q178 24 124 18Q69 12 1 34Z',
  unbounded: 'M-156 -476H158L139 -190L405 -296L500 3L224 74L405 291L151 476L0 235L-151 476L-405 291L-224 74L-500 3L-405 -296L-137 -190Z',
  'big-shoulders-display': 'M-500 129 -219 0 -500 -129 -362 -369 -113 -189 -141 -498H141L108 -194L362 -369L500 -129L219 0L500 129L362 369L108 189L141 498H-141L-113 194L-362 369Z',
  'hepta-slab': 'M195 -464 52 1 195 464H-195L-52 1L-195 -464ZM304 -401 500 -62 24 45 -304 401 -500 62 -27 -45ZM-304 -401 27 -45 500 62 304 401 -24 45 -500 -62Z',
} as const;

/** Füllt ein Sternchen um seine Mitte `x/y` mit `ctx.fillStyle`. Ein einziger Faktor für Breite und Höhe. */
export function zeichneSternchen(ctx: Ctx, umriss: Path2D, x: number, y: number, durchmesser: number, winkel = 0): void {
  const s = durchmesser / (2 * STERNCHEN_RADIUS);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(winkel);
  ctx.scale(s, s);
  ctx.fill(umriss);
  ctx.restore();
}
