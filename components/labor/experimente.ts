// Register der Experimente. Die Reihenfolge ist die der Kacheln auf `/versand/labor`.
// Ein neues Experiment kommt nur hier dazu, siehe `vertrag.ts`. `components/szenen.ts` und `BAUSTEINE` bleiben unberührt.

import { fenster } from './experimente/fenster';
import { feld } from './experimente/feld';
import { stapel } from './experimente/stapel';
import { takt } from './experimente/takt';
import { walze } from './experimente/walze';
import { schaerfe } from './experimente/schaerfe';
import { schmelzen } from './experimente/schmelzen';
import type { Experiment } from './vertrag';

export const EXPERIMENTE: readonly Experiment[] = [feld, stapel, takt, walze, schaerfe, schmelzen, fenster];
