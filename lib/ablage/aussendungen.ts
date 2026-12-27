import 'server-only';
import { aussendungAlsFelder, aussendungAusFeldern, type Aussendung } from '@/lib/modell';
import { zeilenablage, type Tabellenzugriff, type Zeilenablage } from './tabelle';

export type Aussendungsablage = Zeilenablage<Aussendung>;

export function aussendungsablage(zugriff: Tabellenzugriff): Aussendungsablage {
  return zeilenablage<Aussendung>('aussendungen', zugriff, { ausFeldern: aussendungAusFeldern, alsFelder: aussendungAlsFelder });
}
