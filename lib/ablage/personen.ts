import 'server-only';
import { personAlsFelder, personAusFeldern, type Person } from '@/lib/modell';
import { zeilenablage, type Tabellenzugriff, type Zeilenablage } from './tabelle';

export type Personenablage = Zeilenablage<Person>;

export function personenablage(zugriff: Tabellenzugriff): Personenablage {
  return zeilenablage<Person>('personen', zugriff, { ausFeldern: personAusFeldern, alsFelder: personAlsFelder });
}
