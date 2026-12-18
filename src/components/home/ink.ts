// Homepage behaviour: carousel (random start, expiry, auto-advance, arrows, dots, swipe, pause), live countdown,
// and a light desktop-only parallax. Everything quiet under prefers-reduced-motion. No popups.
const root = document.querySelector<HTMLElement>('.ink-home');
if (root) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const pad = (v: number) => String(v).padStart(2, '0');
  const now = new Date();
  const day = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  // ---- countdown: refresh the days left in the browser, hide what is over
  const t0 = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const items = [...root.querySelectorAll<HTMLElement>('.ink-cal li[data-d]')];
  for (const li of items) {
    const [y, m, d] = li.dataset.d!.split('-').map(Number) as [number, number, number];
    const left = Math.round((Date.UTC(y, m - 1, d) - t0) / 864e5);
    if (left < 0) li.hidden = true;
    else li.querySelector('b')!.textContent = String(left);
  }
  if (items.length > 0 && items.every((li) => li.hidden)) root.querySelector<HTMLElement>('.ink-band.b1')?.setAttribute('hidden', '');

  // ---- carousel
  const car = root.querySelector<HTMLElement>('.ink-car');
  const box = car?.querySelector<HTMLElement>('.ink-slides');
  if (car && box) {
    box.querySelectorAll<HTMLElement>('.ink-slide').forEach((s) => { if ((s.dataset.exp ?? '9999') < day) s.remove(); });
    const slides = [...box.children] as HTMLElement[];
    const ctl = car.querySelector<HTMLElement>('.ink-ctl')!;
    if (slides.length === 0) car.remove();
    else if (slides.length === 1) slides[0]!.classList.add('on');
    else {
      const dots = ctl.querySelector<HTMLElement>('.ink-dots')!;
      const play = ctl.querySelector<HTMLButtonElement>('.play')!;
      const label = car.dataset.story ?? '{n}';
      let i = Math.floor(Math.random() * Math.min(3, slides.length));
      let timer: number | undefined;
      let stopped = false, hover = false, focus = false, x0: number | null = null;
      const go = (k: number) => {
        i = (k + slides.length) % slides.length;
        slides.forEach((s, j) => s.classList.toggle('on', j === i));
        [...dots.children].forEach((d, j) => d.setAttribute('aria-current', String(j === i)));
      };
      const run = () => {
        clearInterval(timer);
        if (!stopped && !hover && !focus && !calm.matches && !document.hidden) timer = window.setInterval(() => go(i + 1), 6000);
      };
      slides.forEach((_s, j) => {
        const d = document.createElement('button');
        d.type = 'button';
        d.setAttribute('aria-label', label.replace('{n}', String(j + 1)));
        d.onclick = () => { go(j); run(); };
        dots.append(d);
      });
      ctl.querySelector<HTMLButtonElement>('.prev')!.onclick = () => { go(i - 1); run(); };
      ctl.querySelector<HTMLButtonElement>('.next')!.onclick = () => { go(i + 1); run(); };
      play.hidden = calm.matches;
      play.onclick = () => { stopped = !stopped; play.textContent = stopped ? play.dataset.play! : play.dataset.pause!; run(); };
      car.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hover = true; run(); } });
      car.addEventListener('pointerleave', () => { hover = false; run(); });
      car.addEventListener('focusin', (e) => { focus = (e.target as HTMLElement).matches(':focus-visible'); run(); });
      car.addEventListener('focusout', () => { focus = false; run(); });
      box.addEventListener('touchstart', (e) => { x0 = e.touches[0]!.clientX; clearInterval(timer); }, { passive: true });
      box.addEventListener('touchend', (e) => {
        const dx = e.changedTouches[0]!.clientX - (x0 ?? 0);
        if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1));
        run();
      });
      document.addEventListener('visibilitychange', run);
      ctl.hidden = false;
      go(i);
      run();
    }
  }

  // ---- parallax: desktop only, and only for readers who have not asked for less motion
  if (matchMedia('(min-width: 861px) and (prefers-reduced-motion: no-preference)').matches) {
    const hero = root.querySelector<HTMLElement>('.ink-hero img');
    const ridges = [...root.querySelectorAll<HTMLElement>('.ink-rule img')];
    let tick = false;
    const move = () => {
      tick = false;
      if (hero) { const y = Math.min(scrollY, 500); hero.style.transform = `translateY(${y * 0.08}px) scale(${1 + y * 0.0001})`; }
      for (const el of ridges) {
        const r = el.parentElement!.getBoundingClientRect();
        if (r.bottom > 0 && r.top < innerHeight) el.style.transform = `translateY(${(r.top - innerHeight / 2) * 0.04}px)`;
      }
    };
    addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(move); } }, { passive: true });
    move();
  }
}
