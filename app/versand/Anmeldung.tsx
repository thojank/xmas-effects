'use client';

import { useActionState } from 'react';
import { anmelden } from './aktionen';

export default function Anmeldung() {
  const [fehler, aktion, laeuft] = useActionState(anmelden, '');
  return (
    <form action={aktion} className="formular" style={{ maxWidth: '24rem' }}>
      <label className="breit">
        Zugangscode
        <input className="feld" type="password" name="code" autoComplete="current-password" required autoFocus />
      </label>
      <button className="taste haupt" disabled={laeuft}>Anmelden</button>
      {fehler && <p className="meldung breit" role="alert">{fehler}</p>}
    </form>
  );
}
