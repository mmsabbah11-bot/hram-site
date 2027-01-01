// Header scroll transition + mobile menu + scroll reveal + quote calculator + lead forms
(function(){
  var hd = document.querySelector('header.rh.over-hero');
  if (hd) {
    var onScroll = function(){ hd.classList.toggle('scrolled', window.scrollY > 40); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
  var mb = document.getElementById('menuBtn');
  var nv = document.getElementById('rnv');
  if (mb && nv) {
    mb.addEventListener('click', function(){
      var open = nv.classList.toggle('open');
      mb.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
  // Scroll reveals
  var rvs = document.querySelectorAll('.rv');
  if (rvs.length && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.08 });
    rvs.forEach(function(el){ io.observe(el); });
  } else {
    rvs.forEach(function(el){ el.classList.add('in'); });
  }

  // Quote calculator
  var svcEl = document.getElementById('svc');
  if (svcEl) {
    var QC = {
      tt_gen: ['₪950–1,500', 1],
      tt_det: ['₪2,500–4,500', 1],
      pk_home: ['החל מ־₪1,500', 0],
      pk_com: ['החל מ־₪4,000', 0],
      pk_bts: ['לפי הצעת מחיר', 0],
      acc: ['לפי הצעת מחיר', 0],
      print: ['מחיר מיידי במחשבון ההדפסה', 0]
    };
    var urgEl = document.getElementById('urg');
    var urgWrap = document.getElementById('urgWrap');
    var outEl = document.getElementById('qcOut');
    var noteEl = document.getElementById('qcNote');
    function updateCalc() {
      var v = svcEl.value, u = urgEl && urgEl.checked;
      if (urgWrap) urgWrap.style.display = QC[v][1] ? 'block' : 'none';
      outEl.textContent = QC[v][0] + (u && QC[v][1] ? ' + דחוף' : '');
      noteEl.textContent = (u && QC[v][1]) ? 'מסירה דחופה בתוספת 30%–50%, בכפוף לזמינות.' : 'הערכה ראשונית. מחיר סופי יימסר בהצעת מחיר כתובה.';
    }
    svcEl.addEventListener('change', updateCalc);
    if (urgEl) urgEl.addEventListener('change', updateCalc);
    updateCalc();

    document.querySelectorAll('[data-qc-send]').forEach(function(btn){
      btn.addEventListener('click', function(){
        var m = btn.getAttribute('data-qc-send');
        var v = svcEl.value, u = urgEl && urgEl.checked && QC[v][1];
        var city = (document.getElementById('city') && document.getElementById('city').value || '').trim();
        if (v === 'print' && m === 'wa') { location.href = '/plan-printing/'; return; }
        var t = 'בקשת הצעת מחיר מהאתר\nשירות: ' + svcEl.options[svcEl.selectedIndex].text + (u ? '\nמסירה דחופה: כן' : '') + (city ? '\nיישוב: ' + city : '') + '\nטווח משוער: ' + QC[v][0];
        if (m === 'wa') window.open('https://wa.me/972543489357?text=' + encodeURIComponent(t), '_blank', 'noopener');
        else location.href = 'mailto:office@hram.co.il?subject=' + encodeURIComponent('בקשת הצעת מחיר מהאתר') + '&body=' + encodeURIComponent(t);
      });
    });
  }

  // Lead forms
  document.querySelectorAll('[data-lead-btn]').forEach(function(btn){
    btn.addEventListener('click', function(){
      var mode = btn.getAttribute('data-lead-btn');
      var fid = btn.getAttribute('data-form');
      var subj = btn.getAttribute('data-subj');
      var f = document.getElementById(fid);
      if (!f) return;
      var req = f.querySelector('[data-req]');
      if (req && !req.value.trim()) { req.focus(); alert('נא למלא שם מלא'); return; }
      var ph = f.querySelector('[data-phone]');
      if (ph && !ph.value.trim()) { ph.focus(); alert('נא למלא טלפון לחזרה'); return; }
      var lines = [subj];
      f.querySelectorAll('[data-l]').forEach(function(el){
        if (el.value && el.value.trim()) lines.push(el.getAttribute('data-l') + ': ' + el.value.trim());
      });
      var txt = lines.join('\n');
      if (mode === 'wa') window.open('https://wa.me/972543489357?text=' + encodeURIComponent(txt), '_blank', 'noopener');
      else location.href = 'mailto:office@hram.co.il?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(txt + '\n\n(את הקבצים נצרף למייל או נשלח בוואטסאפ)');
    });
  });
})();
