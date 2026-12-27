/* Mini App harakatlari: Lenis (silliq skroll) + GSAP (animatsiya).
   index.html hamma narsani o'zi to'g'ri holatda chizadi, bu fayl faqat bezaydi. Kutubxonalar yuklanmasa yoki
   telefonda "harakatni kamaytirish" yoqilgan bo'lsa, window.FX yaratilmaydi va oyna animatsiyasiz ishlayveradi. */
(function () {
  if (!window.gsap || !window.ScrollTrigger || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: "power3.out", duration: .55 });
  ScrollTrigger.config({ ignoreMobileResize: true });
  const root = document.documentElement;
  root.classList.add("fx");
  const all = (s, el) => Array.from((el || document).querySelectorAll(s));
  const view = v => document.querySelector(`#app .view[data-v="${v}"]`);
  const shown = el => el.getClientRects().length > 0;

  /* ---------- Lenis ---------- */
  // Barmoq bilan surishda telefonning o'z inersiyasi qoladi (syncTouch o'chiq): eski Android va iOS'da shunisi silliqroq.
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({
      lerp: .11,
      prevent: n => n.tagName === "TEXTAREA" && n.scrollHeight > n.clientHeight + 1,
    });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
  }

  /* ---------- ko'ringanda chiqish ---------- */
  const tidy = { clearProps: "transform,opacity,visibility" };
  const rise = (els, o) => {
    els.forEach(el => el.classList.add("rv"));  // CSS transition GSAP bilan urishmasin
    return gsap.fromTo(els, { y: 26, opacity: 0 }, Object.assign({ y: 0, opacity: 1, stagger: .05, overwrite: "auto",
      onComplete: () => els.forEach(el => el.classList.remove("rv")) }, tidy, o));
  };
  const io = new IntersectionObserver(list => {
    const els = list.filter(e => e.isIntersecting).map(e => e.target);
    if (!els.length) return;
    els.forEach(el => io.unobserve(el));
    rise(els);
    els.forEach(icons);
  }, { rootMargin: "0px 0px -6% 0px" });

  // Ekrandagilar darhol, pastdagilar skroll yetib borganda chiqadi. visibility ishlatilmaydi: maydonlarga
  // klaviaturadagi "keyingi" tugmasi bilan ham o'tib bo'lsin.
  function reveal(els, delay) {
    els = els.filter(shown);
    const near = els.filter(el => el.getBoundingClientRect().top < innerHeight);
    const far = els.filter(el => !near.includes(el));
    if (near.length) { rise(near, { delay: delay || 0 }); near.forEach(el => icons(el, delay)); }
    far.forEach(el => { gsap.set(el, { opacity: 0 }); io.observe(el); });
  }

  // Chiziqli ikonkalar qalam bilan chizilgandek paydo bo'ladi.
  all("symbol path,symbol rect,symbol circle").forEach(p => p.setAttribute("pathLength", "1"));
  function icons(el, delay) {
    const svgs = all(".ico svg,.ri svg,.pi svg", el);
    if (svgs.length) gsap.fromTo(svgs, { strokeDasharray: "1 1", strokeDashoffset: 1 },
      { strokeDashoffset: 0, duration: .9, ease: "power2.inOut", delay: (typeof delay === "number" ? delay : 0) + .1, stagger: .05,
        clearProps: "strokeDasharray,strokeDashoffset" });
  }

  /* ---------- bosh sahifa ---------- */
  let homeCtx = null, first = true;
  function homeScroll() {
    homeCtx && homeCtx.revert();
    homeCtx = gsap.context(() => {
      const st = { start: 0, end: 340, scrub: true };
      gsap.timeline({ scrollTrigger: st, defaults: { ease: "none", duration: 1 } })
        .to(".sheets .s1", { rotation: -16, x: -26, y: 34 }, 0)
        .to(".sheets .s2", { rotation: 10, y: 52 }, 0)
        .to(".sheets .s3", { rotation: 34, x: 18, y: 66 }, 0)
        .to(".hero .htext", { y: 46, opacity: .25 }, 0)
        .to(".hero", { scale: .95 }, 0);
    });
  }
  function heroIntro() {
    const tl = gsap.timeline();
    tl.from(".hero .hello", { y: 14, autoAlpha: 0 }, .05)
      .from(".hero .ln > span", { yPercent: 110, duration: .8, stagger: .09, ease: "power4.out" }, .08)
      .from(".sheets .sh > svg", { y: -150, rotation: 24, duration: .9, stagger: .09, ease: "back.out(1.3)", transformOrigin: "50% 50%" }, .1)
      .from(".sheets .w", { scaleX: 0, transformOrigin: "0 50%", duration: .4, stagger: .06, ease: "power1.inOut" }, .65)
      .from(".sheets .b", { scaleY: 0, transformOrigin: "50% 100%", duration: .5, stagger: .06 }, .9)
      .from(".hero .strip > div", { y: 22, autoAlpha: 0, stagger: .07, clearProps: "transform,opacity,visibility" }, .3);
  }
  addEventListener("scroll", () => root.classList.toggle("stuck", scrollY > 12), { passive: true });

  /* ---------- karta formaga aylanadi ---------- */
  let ghostEnd = null;
  function ghost(from, to, bg, target) {
    if (ghostEnd) ghostEnd();
    const g = document.createElement("div");
    g.className = "ghost";
    g.style.background = bg;
    document.body.appendChild(g);
    const box = r => ({ left: r.left, top: r.top, width: r.width, height: r.height });
    gsap.set(target, { autoAlpha: 0 });
    // Tez-tez bosilganda ham nishon yashirin qolib ketmasin.
    ghostEnd = () => { gsap.killTweensOf(g); g.remove(); gsap.set(target, { clearProps: "opacity,visibility" }); ghostEnd = null; };
    gsap.fromTo(g, box(from), Object.assign(box(to), { duration: .46, ease: "power3.inOut", onComplete: () => {
      gsap.set(target, { clearProps: "opacity,visibility" });
      gsap.to(g, { autoAlpha: 0, duration: .16, onComplete: ghostEnd });
    } }));
  }

  /* ---------- ko'rinish almashishi ---------- */
  const ORDER = ["home", "orders", "prices", "profile"];
  const SUB = ["form", "ehm"];
  let gone = null;

  const FX = {
    top(y) {
      if (!lenis) return false;
      lenis.resize();
      lenis.scrollTo(y, { immediate: true, force: true });
      return true;
    },
    to(el) {
      if (!lenis) return false;
      lenis.scrollTo(el, { offset: -innerHeight * .32, duration: .9 });
      return true;
    },
    // Almashishdan oldin: eski joylashuvni eslab qolamiz.
    leave(prev, src) {
      if (ghostEnd) ghostEnd();
      const head = SUB.includes(prev) && view(prev).querySelector(".fhead");
      gone = { rect: (src || head) ? (src || head).getBoundingClientRect() : null, src };
      if (prev === "home" && homeCtx) { homeCtx.revert(); homeCtx = null; }
    },
    enter(v, prev, tile) {
      const el = view(v), sub = SUB.includes(v);
      if (v === "home") {
        homeScroll();
        if (first) heroIntro();
        const back = SUB.includes(prev) && tile && gone && gone.rect;
        if (back) ghost(gone.rect, tile.getBoundingClientRect(), getComputedStyle(tile).backgroundImage, tile);
        else reveal(all(".newsb,.cap,.tile", el).concat(first ? [] : all(".hero", el)), first ? .35 : 0);
        first = false;
      } else if (sub) {
        const head = el.querySelector(".fhead");
        if (gone && gone.src && gone.rect) {
          ghost(gone.rect, head.getBoundingClientRect(), getComputedStyle(head).backgroundImage, head);
          gsap.from(head.children, { y: 12, autoAlpha: 0, delay: .42, duration: .4, stagger: .05, clearProps: "transform,opacity,visibility" });
        }
        reveal(Array.from(el.children).filter(c => c !== head), .22);
      } else {
        const dir = Math.sign(ORDER.indexOf(v) - ORDER.indexOf(prev)) || 1;
        gsap.fromTo(el, { x: 26 * dir }, { x: 0, duration: .45, clearProps: "transform" });
        reveal(v === "orders" ? all("h1,.lead,.seg,.oc,.emptyst", el) : Array.from(el.children));
        if (v === "profile") FX.stats();
      }
      if (v === "form") gsap.fromTo("#bar", { yPercent: 100 }, { yPercent: 0, delay: .2, clearProps: "transform" });
      if (SUB.includes(prev) && !sub) gsap.fromTo("#nav", { y: 90 }, { y: 0, ease: "back.out(1.4)", clearProps: "transform" });
      const ic = document.querySelector("#nav a.on svg");
      if (ic && !sub) gsap.fromTo(ic, { scale: .7, y: 5 }, { scale: 1, y: 0, duration: .6, ease: "back.out(3)", clearProps: "transform" });
      gone = null;
    },
    // Raqam sanalib boradi. Yakuniy matnni index.html yozib bo'lgan: oxirida aynan shu matn qoladi.
    count(el, from, to, fmt, dur) {
      const end = el.innerHTML, o = { n: from };
      if (el._cnt) el._cnt.kill();
      if (from === to || !isFinite(from) || !isFinite(to)) return;
      el._cnt = gsap.to(o, { n: to, duration: dur || .7, ease: "power2.out",
        onUpdate: () => { el.innerHTML = fmt(Math.round(o.n)); }, onComplete: () => { el.innerHTML = end; el._cnt = null; } });
      el.innerHTML = fmt(from);
    },
    pop(el) { el && gsap.fromTo(el, { scale: .88 }, { scale: 1, duration: .5, ease: "back.out(3)", clearProps: "transform" }); },
    shake(els) {
      gsap.fromTo(els, { x: -7 }, { x: 0, duration: .55, ease: "elastic.out(1.1,.25)", clearProps: "transform" });
    },
    list(els) { if (els.length) reveal(Array.from(els)); },
    stats() {
      all("#pr_stats b[data-n]").forEach(b => { b.innerHTML = b.dataset.n; FX.count(b, 0, +b.dataset.n, n => n, 1.1); });
    },
  };
  window.FX = FX;

  /* ---------- admin panel ---------- */
  function adminPane(p) {
    reveal(all(":scope > section,:scope > .kpis > .kpi,:scope > .note", p));
    const up = all(".bars .stk", p), side = all(".hb .t i", p);
    if (up.length) gsap.from(up, { scaleY: 0, transformOrigin: "50% 100%", duration: .7, stagger: .03, delay: .2, clearProps: "transform" });
    if (side.length) gsap.from(side, { scaleX: 0, transformOrigin: "0 50%", duration: .7, stagger: .03, delay: .2, clearProps: "transform" });
  }
  document.addEventListener("DOMContentLoaded", () => {
    const kpi = document.getElementById("a_kpi"), tabs = document.getElementById("a_tabs");
    const cur = () => document.querySelector("#admin .pane:not(.hidden)");
    tabs.addEventListener("click", e => { if (e.target.closest(".chip")) { lenis && lenis.resize(); adminPane(cur()); } });
    if (!document.getElementById("admin").classList.contains("hidden")) {
      if (kpi.children.length) adminPane(cur());
      else new MutationObserver((_, m) => { m.disconnect(); adminPane(cur()); }).observe(kpi, { childList: true });
    }
  });
})();
