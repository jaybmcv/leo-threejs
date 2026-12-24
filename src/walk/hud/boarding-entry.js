// The public HUD loads before the ship. Let the ordinary guest edit the
// real form now. The walk alone owns identity, sign-in and live entry.
// A remembered login, invitation, return token or device warning must go
// through the original flow first.
export function offerBoarding(win, doc) {
  if (!win.LEO_PUBLIC_ASSETS?.['walk-prepared'] || win.LEO_PASS_BACK || win.LEO_WALK_PHONE ||
      win.self !== win.top || win.matchMedia('(pointer:coarse)').matches) return;
  const params = new URLSearchParams(win.location.search);
  const back = new URLSearchParams(win.location.hash.slice(1));
  if (params.has('invite') || params.has('leo-popup') || params.get('arrival') === '1' ||
      back.has('leo-pass') || back.has('leo-pass-error')) return;
  const by = id => doc.getElementById(id);
  const cover = by('loading'), who = by('who'), form = by('who-guest');
  if (!cover || cover.hasAttribute('data-failed') || cover.hasAttribute('data-form-bound') ||
      !who?.hidden || !form?.hidden || !by('memory')?.hidden) return;
  try {
    const store = win.localStorage;
    if (store.getItem('leo-pass') || store.getItem('leo-feedback-invite')) return;
    by('name-input').value ||= store.getItem('leo-live-name') || '';
  } catch { return; }

  const early = new AbortController();
  let choice;
  function choose(next) {
    if (choice) return;
    choice = next;
    by('name-input').blur();
    who.hidden = true;
    cover.dataset.boarding = '';
    by('boarding-hall').textContent = next === 'guest' ? 'Boarding' : 'Connecting';
  }
  form.addEventListener('submit', e => {
    e.preventDefault();
    choose('guest');
  }, { signal: early.signal });
  by('who-later').addEventListener('click', () => choose('login'), { signal: early.signal });
  cover.takeBoardingChoice = () => {
    early.abort();
    delete cover.takeBoardingChoice;
    return choice;
  };
  form.hidden = who.hidden = false;
}
