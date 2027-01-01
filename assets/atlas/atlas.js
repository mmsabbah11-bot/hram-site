/* HRAM Atlas Shared UI */
(() => {
  const btn = document.getElementById('menu-btn');
  const drawer = document.getElementById('mobile-drawer');
  if (btn && drawer) {
    btn.addEventListener('click', () => {
      const open = drawer.hidden;
      drawer.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'סגור ✕' : 'תפריט';
    });
    drawer.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        drawer.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
        btn.textContent = 'תפריט';
      });
    });
  }

  // Static inquiry composer (WhatsApp / Email)
  const form = document.getElementById('contact-form');
  if (form) {
    const buildMsg = () => {
      const name = (form.querySelector('[name="name"]')?.value || '').trim();
      const phone = (form.querySelector('[name="phone"]')?.value || '').trim();
      const service = (form.querySelector('[name="service"]')?.value || '').trim();
      const location = (form.querySelector('[name="location"]')?.value || '').trim();
      const notes = (form.querySelector('[name="notes"]')?.value || '').trim();
      return [
        'שלום, פנייה מאתר הרם הנדסה ותחבורה:',
        name ? 'שם: ' + name : '',
        phone ? 'טלפון: ' + phone : '',
        service ? 'תחום: ' + service : '',
        location ? 'מיקום הפרויקט: ' + location : '',
        notes ? 'פרטים: ' + notes : ''
      ].filter(Boolean).join('\n');
    };
    form.addEventListener('submit', e => {
      e.preventDefault();
      const msg = buildMsg();
      window.open('https://wa.me/972543489357?text=' + encodeURIComponent(msg), '_blank', 'noopener,noreferrer');
    });
    const mailBtn = document.getElementById('send-mail-btn');
    if (mailBtn) {
      mailBtn.addEventListener('click', () => {
        const msg = buildMsg();
        const subj = 'פנייה מאתר הרם הנדסה ותחבורה';
        window.location.href = 'mailto:office@hram.co.il?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(msg);
      });
    }
  }
})();
