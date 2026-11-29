(function () {
  function findAgree(el) {
    var root = el.closest("article, aside, .qty-block");
    while (root) {
      var box = root.querySelector(".agree-cb");
      if (box) return box;
      var parent = root.parentElement;
      root = parent ? parent.closest("article, aside, .qty-block") : null;
    }
    return null;
  }

  document.querySelectorAll("[data-qty-select]").forEach(function (sel) {
    var root = sel.closest(".qty-block") || sel.parentElement;
    var btn = root.querySelector("[data-qty-btn]");
    var vatline = root.querySelector("[data-qty-vat]");
    function sync() {
      var opt = sel.options[sel.selectedIndex];
      if (!opt || !btn) return;
      var href = opt.getAttribute("data-href");
      var pay = opt.getAttribute("data-pay-label");
      var vat = opt.getAttribute("data-vat-label");
      var quote = opt.getAttribute("data-quote") === "1";
      var n = opt.getAttribute("data-qty");
      btn.setAttribute("href", href);
      if (quote) {
        btn.textContent = "בקשת הצעת מחיר";
        btn.className = "btn g";
        btn.removeAttribute("target");
        btn.removeAttribute("rel");
        btn.removeAttribute("data-keep-order");
      } else {
        btn.textContent = "הזמנה ל-" + n + " מחשבים · ₪" + pay;
        btn.className = "btn g order";
        btn.setAttribute("target", "_blank");
        btn.setAttribute("rel", "sponsored nofollow noopener");
      }
      if (vatline && pay && vat) {
        vatline.textContent = "לפני מע״מ ₪" + vat + " (₪" + pay + " ÷ 1.18, מעוגל לאגורות).";
      }
    }
    sel.addEventListener("change", sync);
    sync();
  });

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a.order");
    if (!a) return;
    var box = findAgree(a);
    if (box && !box.checked) {
      e.preventDefault();
      alert("יש לאשר את התקנון ותנאי הרכישה לפני ההזמנה");
      box.focus();
    }
  });
})();
