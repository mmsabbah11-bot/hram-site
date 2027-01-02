(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!reduce) {
    var nodes = document.querySelectorAll('.pcard, .pcd, .svc a, .svc .item, .steps > div, .frame, .buy, .exhibit');
    if (nodes.length && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          en.target.classList.add('in');
          io.unobserve(en.target);
        });
      }, { threshold: 0.16 });
      nodes.forEach(function (el, i) {
        el.classList.add('rise');
        el.style.transitionDelay = (i % 4) * 70 + 'ms';
        io.observe(el);
      });
    }
  }
  if (!fine || reduce) return;
  document.querySelectorAll('.pcard, .pcd, .tilt, .frame, .fold, .steps > div, .svc a, .svc .item').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = 'perspective(1200px) rotateY(' + (x * -3.5).toFixed(2) + 'deg) rotateX(' + (y * 2.5).toFixed(2) + 'deg)';
      el.style.setProperty('--gx', ((x + 0.5) * 100).toFixed(1) + '%');
      el.style.setProperty('--gy', ((y + 0.5) * 100).toFixed(1) + '%');
    });
    el.addEventListener('pointerleave', function () {
      el.style.transform = '';
    });
  });
})();
