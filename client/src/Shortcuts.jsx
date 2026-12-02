import { useEffect, useRef } from 'react';
import { useLang } from './i18n.jsx';

const isMac = typeof navigator !== 'undefined' && /Mac/i.test(navigator.platform);
const MOD = isMac ? '⌘' : 'Ctrl';

export default function Shortcuts({ open, onClose }) {
  const { t } = useLang();
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) (d.showModal ? d.showModal() : d.setAttribute('open', ''));
    if (!open && d.open) (d.close ? d.close() : d.removeAttribute('open'));
  }, [open]);

  const rows = [
    [`${MOD} + Enter`, t('keys.check')],
    ['Alt + 1', t('keys.screen1')],
    ['Alt + 2', t('keys.screen2')],
    ['?', t('keys.help')]
  ];
  return (
    <dialog ref={ref} className="shortcuts" aria-labelledby="shortcuts-title" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <h2 id="shortcuts-title">{t('keys.title')}</h2>
      <dl>
        {rows.map(([k, label]) => (
          <div key={k}><dt><kbd>{k}</kbd></dt><dd>{label}</dd></div>
        ))}
      </dl>
      <button type="button" className="btn btn-ghost" onClick={onClose}>{t('keys.close')}</button>
    </dialog>
  );
}
