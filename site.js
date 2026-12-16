/* HMD APPS — site betiği: menü, kaydırma animasyonları, sayaçlar, ana sahne (sipariş akışı) */
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // --- üst menü
  const top = $(".top");
  if (top) {
    const onScroll = () => top.classList.toggle("scrolled", scrollY > 8);
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
    const mb = $(".menu-btn", top);
    if (mb) mb.addEventListener("click", () => {
      const open = top.classList.toggle("open");
      mb.setAttribute("aria-expanded", open);
    });
    $$(".top nav a").forEach((a) => a.addEventListener("click", () => top.classList.remove("open")));
  }

  // --- kaydırınca beliren öğeler
  const revealObs = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); revealObs.unobserve(e.target); }
  }), { rootMargin: "0px 0px -8% 0px" });
  $$(".rv").forEach((el) => revealObs.observe(el));

  // --- sayaçlar: data-count="164"
  const fmt = (n) => n.toLocaleString("tr-TR");
  const countObs = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    countObs.unobserve(e.target);
    const el = e.target, end = +el.dataset.count, t0 = performance.now(), dur = 1400;
    if (calm) { el.textContent = fmt(end); return; }
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - k, 3)));
      el.textContent = fmt(v);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }), { threshold: 0.6 });
  $$("[data-count]").forEach((el) => countObs.observe(el));

  // --- yazı yazma efekti: data-type
  async function typeInto(el, text, speed = 18) {
    el.textContent = "";
    for (const ch of text) { el.textContent += ch; await sleep(speed); }
  }

  // --- ana sahne: kod yazılır -> yayına alınır -> uygulamada çalışır
  const cs = $("#cstage");
  if (cs) {
    const C = (n) => $(`[data-c="${n}"]`, cs);
    const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const hl = (s) => esc(s)
      .replace(/("[^"]*")/g, '<span class="s">$1</span>')
      .replace(/(#[^<]*)$/, '<span class="c">$1</span>')
      .replace(/^(\s*)(@\w+(?:\.\w+)*)/, '$1<span class="d">$2</span>')
      .replace(/\b(async|def|await|return|for|in|if)\b/g, '<span class="k">$1</span>')
      .replace(/(def<\/span> )(\w+)/, "$1<span class=\"f\">$2</span>");
    const CODE = [
      '@app.post("/siparis")',
      'async def siparis_al(s: Siparis):',
      '    # ızgara · meze · salon',
      '    fisler = mutfak.ayir(s.urunler)',
      '    await yazicilar.gonder(fisler)',
      '    await menu.esitle(s.masa)',
      '    return {"durum": "hazır"}',
    ];
    const ORDERS = [["Masa 5", "3 ürün", "Mutfakta"], ["Masa 2", "2 ürün", "Hazır"], ["Bahçe 1", "5 ürün", "Ödendi"], ["Masa 8", "1 ürün", "Mutfakta"]];
    const item = (o, isNew) => `<div class="app-it${isNew ? " new" : ""}"><b>${o[0]}<span class="st">${o[2]}</span></b><span>${o[1]}</span></div>`;
    const finalState = () => {
      C("code").innerHTML = CODE.map((l) => `<li>${hl(l)}</li>`).join("");
      C("deploy").className = "deploy ok"; C("dtext").textContent = "Yayında · 12 sn";
      C("metric").classList.add("on"); C("ms").textContent = "41 ms";
      C("list").innerHTML = ORDERS.map((o) => item(o)).join("");
    };
    const run = async () => {
      while (true) {
        const ol = C("code"); ol.innerHTML = ""; C("list").innerHTML = "";
        C("deploy").className = "deploy"; C("dtext").textContent = "Kod yazılıyor"; C("metric").classList.remove("on"); C("ms").textContent = "— ms";
        await sleep(500);
        for (const line of CODE) {
          const li = document.createElement("li"); li.className = "cur"; ol.appendChild(li);
          for (let i = 1; i <= line.length; i++) { li.textContent = line.slice(0, i); await sleep(line.startsWith("    ") && i < 4 ? 0 : 26); }
          li.className = ""; li.innerHTML = hl(line); await sleep(160);
        }
        await sleep(400);
        C("deploy").className = "deploy run"; C("dtext").textContent = "Testler çalışıyor · derleniyor";
        await sleep(1600);
        C("deploy").className = "deploy ok"; C("dtext").textContent = "Yayında · 12 sn";
        C("metric").classList.add("on");
        const t0 = performance.now();
        await new Promise((res) => { const st = (t) => { const k = Math.min(1, (t - t0) / 1000);
          C("ms").textContent = Math.round(120 - 79 * k) + " ms"; k < 1 ? requestAnimationFrame(st) : res(); }; requestAnimationFrame(st); });
        for (let i = 0; i < ORDERS.length; i++) {
          C("list").insertAdjacentHTML("afterbegin", item(ORDERS[ORDERS.length - 1 - i], i === ORDERS.length - 1));
          await sleep(650);
        }
        await sleep(4200);
      }
    };
    let started = false;
    const go = () => { if (!started) { started = true; calm ? finalState() : run(); } };
    new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && go()), { threshold: 0.2 }).observe(cs);
  }

  // --- terminal: data-term satırlarını sırayla yaz
  $$("[data-term]").forEach((term) => {
    const src = JSON.parse(term.dataset.term);
    const termObs = new IntersectionObserver(async (es) => {
      if (!es[0].isIntersecting) return;
      termObs.disconnect();
      term.innerHTML = "";
      for (const [cls, text] of src) {
        const d = document.createElement("div"); d.className = cls; term.appendChild(d);
        if (calm) { d.textContent = text; continue; }
        await typeInto(d, text, cls === "cmd" ? 22 : 6);
        await sleep(cls === "cmd" ? 260 : 60);
      }
    }, { threshold: 0.4 });
    termObs.observe(term);
  });

  // --- sayfa ilerleme çizgisi
  if (!calm) {
    const bar = document.createElement("div"); bar.className = "progress"; document.body.appendChild(bar);
    const upd = () => { const h = document.documentElement.scrollHeight - innerHeight; bar.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`; };
    addEventListener("scroll", upd, { passive: true }); addEventListener("resize", upd); upd();
  }

  // --- ana başlık: kelime kelime aşağıdan gelir
  const h1 = $(".hero h1");
  if (h1 && !calm) {
    const words = h1.textContent.trim().split(/\s+/);
    h1.innerHTML = words.map((w, i) => `<span class="w"><span style="transition-delay:${0.08 + i * 0.09}s">${w}</span></span>`).join(" ");
  }

  // --- hero: imleci izleyen nokta ızgarası ve hafif eğilen sahne
  const hero = $(".hero"), stage = $("#cstage");
  if (hero && !calm && matchMedia("(pointer: fine)").matches) {
    let raf = 0;
    hero.addEventListener("pointermove", (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = hero.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        hero.style.setProperty("--mx", x + "px"); hero.style.setProperty("--my", y + "px");
        if (stage) {
          const s = stage.getBoundingClientRect(), dx = (e.clientX - (s.left + s.width / 2)) / s.width, dy = (e.clientY - (s.top + s.height / 2)) / s.height;
          stage.style.transform = `perspective(1400px) rotateY(${dx * 5}deg) rotateX(${-dy * 4}deg)`;
        }
      });
    });
    hero.addEventListener("pointerleave", () => { if (stage) stage.style.transform = ""; });
  }

  // --- kartlarda imleci izleyen ışık
  if (!calm && matchMedia("(pointer: fine)").matches) {
    $$(".card, .rows .row").forEach((c) => {
      c.classList.add("glow");
      c.addEventListener("pointermove", (e) => {
        const r = c.getBoundingClientRect();
        c.style.setProperty("--gx", e.clientX - r.left + "px"); c.style.setProperty("--gy", e.clientY - r.top + "px");
      });
      c.addEventListener("pointerleave", () => { c.style.setProperty("--gx", "-400px"); c.style.setProperty("--gy", "-400px"); });
    });
  }

  // --- akış şeması: hareket istemeyenlerde durur, ekranda değilken çalışmaz
  $$("svg.flow").forEach((svg) => {
    if (calm) { svg.pauseAnimations && svg.pauseAnimations(); return; }
    new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? svg.unpauseAnimations() : svg.pauseAnimations()))).observe(svg);
  });

  // --- kasa ekranı: masalar canlı değişir
  const kg = $(".kasa-big .k-grid");
  if (kg && !calm) {
    const tl = '<span class="tl">₺</span>';
    const money = () => (Math.round((300 + Math.random() * 2600) / 10) * 10).toLocaleString("tr-TR") + ",00 " + tl;
    let live = false;
    new IntersectionObserver((es) => (live = es[0].isIntersecting)).observe(kg);
    setInterval(() => {
      if (!live) return;
      const ts = $$(".t", kg).filter((t) => t.offsetParent && !/Paket/.test(t.textContent));
      const t = ts[Math.floor(Math.random() * ts.length)], sm = $("small", t);
      if (t.classList.contains("pay")) { t.className = "t"; sm.textContent = "Boş"; }
      else if (t.classList.contains("call")) { t.classList.remove("call"); sm.innerHTML = money(); }
      else if (t.classList.contains("busy")) {
        if (Math.random() < 0.35) { t.className = "t busy call"; sm.textContent = "Garson çağırıyor"; }
        else { t.className = "t pay"; sm.textContent = "Ödeme alınıyor"; }
      } else { t.className = "t busy"; sm.innerHTML = money(); }
      t.classList.add("flash"); setTimeout(() => t.classList.remove("flash"), 900);
    }, 1900);
  }

  // --- yıl
  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
}
