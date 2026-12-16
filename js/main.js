document.addEventListener('DOMContentLoaded', () => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // トップ：ブレた写真からピントが合う。同じタブでは1回だけ
  const hero = document.querySelector('.hero');
  if (hero && !document.documentElement.classList.contains('seen')) {
    const sharp = hero.querySelector('.hero__sharp');
    let done = false;
    const focus = () => {
      if (done) return;
      done = true;
      requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('is-focus')));
      try { sessionStorage.setItem('seen', '1'); } catch (e) { /* プライベートモードでは毎回出るだけ */ }
    };
    sharp.decode().then(() => setTimeout(focus, 250), focus);
    setTimeout(focus, 3000);
  }

  const intro = document.querySelector('.intro');
  if (intro) {
    const btn = intro.querySelector('.intro__btn');
    btn.addEventListener('click', () => btn.setAttribute('aria-expanded', String(intro.classList.toggle('is-open'))));
  }

  const menu = document.querySelector('.menu');
  const open = document.querySelector('.head__open');
  if (menu && open) {
    open.addEventListener('click', () => {
      menu.showModal();
      menu.focus();
      document.documentElement.classList.add('is-locked');
    });
    menu.querySelector('.menu__close').addEventListener('click', () => menu.close());
    menu.addEventListener('close', () => document.documentElement.classList.remove('is-locked'));
    matchMedia('(min-width: 900px)').addEventListener('change', e => { if (e.matches && menu.open) menu.close(); });
  }

  // 押されるまで YouTube には一切つながない
  document.querySelectorAll('[data-youtube]').forEach(a => {
    a.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      const box = document.createElement('div');
      box.className = 'film__frame';
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${a.dataset.youtube}?autoplay=1&playsinline=1&rel=0`;
      f.title = a.dataset.title;
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      box.append(f);
      a.replaceWith(box);
      f.focus();
    });
  });

  const form = document.querySelector('.form');
  if (form) {
    const state = form.querySelector('.form__state');
    const button = form.querySelector('button[type="submit"]');
    const fields = [...form.querySelectorAll('input[required]:not([type="radio"]), textarea[required]')];
    const radios = [...form.querySelectorAll('input[type="radio"]')];

    const check = el => {
      const ok = el.value.trim() !== '' && el.validity.valid;
      el.setAttribute('aria-invalid', String(!ok));
      document.getElementById(`${el.id}-err`).hidden = ok;
      return ok;
    };
    const checkTopic = () => {
      const ok = radios.some(r => r.checked);
      document.getElementById('topic-err').hidden = ok;
      return ok;
    };
    fields.forEach(el => el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') check(el); }));
    radios.forEach(r => r.addEventListener('change', checkTopic));

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const topicOk = checkTopic();
      const bad = fields.filter(el => !check(el));
      if (!topicOk || bad.length) {
        state.textContent = state.dataset.fix;
        (topicOk ? bad[0] : radios[0]).focus();
        return;
      }
      if (!form.dataset.ready) {
        state.textContent = state.dataset.wait;
        return;
      }
      button.disabled = true;
      try {
        const r = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        if (!r.ok) throw new Error(r.status);
        form.reset();
        state.textContent = state.dataset.ok;
      } catch (err) {
        state.textContent = state.dataset.ng;
      }
      button.disabled = false;
    });
  }

  if (!still && 'IntersectionObserver' in window) {
    const els = [...document.querySelectorAll('.sec .h2, .live__item, .news__row, .film, .more, .lead, .facts, .who, .song:not(.song--first)')]
      .filter(el => el.getBoundingClientRect().top > innerHeight);
    els.forEach(el => el.classList.add('rise'));
    const io = new IntersectionObserver(list => {
      list.filter(x => x.isIntersecting).forEach((x, i) => {
        x.target.style.setProperty('--d', `${i * 40}ms`);
        x.target.classList.add('is-in');
        io.unobserve(x.target);
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    els.forEach(el => io.observe(el));

    // 終わったライブのスタンプ：見える所まで来たら、ひと呼吸おいて押す
    const press = new IntersectionObserver(list => {
      list.filter(x => x.isIntersecting).forEach((x, i) => {
        press.unobserve(x.target);
        setTimeout(() => x.target.classList.replace('is-wait', 'is-hit'), 550 + i * 260);
      });
    }, { threshold: .8, rootMargin: '0px 0px -12% 0px' });
    document.querySelectorAll('.stamp').forEach(el => {
      el.classList.add('is-wait');
      press.observe(el);
    });
  }
});
