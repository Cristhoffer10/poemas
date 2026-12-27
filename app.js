(() => {
  const A = window.AUTOR || {};
  const CLAVE = "poemas";
  const $ = (s, r = document) => r.querySelector(s);
  const main = $("#principal");

  // ---------- Datos ----------
  const slug = t => "p-" + String(t || "poema").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  // Une los poemas del archivo poemas.js con lo guardado en este navegador.
  // Un poema del archivo se actualiza siempre desde el archivo, salvo que lo hayas editado aquí.
  function cargar() {
    let lista;
    try { lista = JSON.parse(localStorage.getItem(CLAVE)); } catch { lista = null; }
    if (!Array.isArray(lista)) lista = [];
    lista = lista.filter(p => !p.ejemplo);
    const borrados = new Set(JSON.parse(localStorage.getItem("borrados") || "[]"));
    const ahora = Date.now();
    (window.POEMAS || []).forEach((p, i) => {
      const id = p.id || slug(p.titulo);
      if (borrados.has(id)) return;
      const creado = p.fecha ? new Date(p.fecha + "T12:00:00").getTime() : ahora - i * 60000;
      const delArchivo = {
        id, titulo: p.titulo || "", cuerpo: String(p.cuerpo || "").replace(/^\n+|\s+$/g, ""),
        portada: p.portada || "", dedicatoria: p.dedicatoria || "", firma: String(p.firma || "").trim(),
        etiquetas: (p.etiquetas || []).map(t => t.toLowerCase()), publicado: p.publicado !== false,
        creado, editado: creado, archivo: true,
      };
      const k = lista.findIndex(x => x.id === id);
      if (k < 0) lista.push(delArchivo);
      else if (!lista[k].modificado) lista[k] = delArchivo;
    });
    guardar(lista);
    return lista;
  }
  function guardar(lista) { localStorage.setItem(CLAVE, JSON.stringify(lista)); }
  function crearId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  let poemas = cargar();
  const publicados = () => poemas.filter(p => p.publicado).sort((a, b) => b.creado - a.creado);
  const porId = id => poemas.find(p => p.id === id);

  // ---------- Utilidades ----------
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fecha = t => new Date(t).toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" });
  const primerVerso = p => (p.cuerpo.split("\n").find(l => l.trim()) || "").trim();
  const estrofas = p => p.cuerpo.split(/\n\s*\n/).map(s => s.replace(/^\n+|\s+$/g, "")).filter(s => s.trim());
  const restoEstrofa = p => (estrofas(p)[0] || "").split("\n").filter(l => l.trim()).slice(1).join("\n");
  const urlInsta = u => `https://instagram.com/${encodeURIComponent(u)}`;
  const ICONO_INSTA = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none"/></svg>`;
  const usuarioInsta = () => String(A.instagram || "").trim().replace(/\/+$/, "").split("/").pop().replace(/^@/, "");
  const minutos = p => Math.max(1, Math.round(p.cuerpo.split(/\s+/).filter(Boolean).length / 120));

  let avisoT;
  function avisar(txt) {
    const el = $("#aviso");
    el.textContent = txt;
    el.classList.add("visible");
    clearTimeout(avisoT);
    avisoT = setTimeout(() => el.classList.remove("visible"), 2400);
  }

  // ---------- Vistas ----------
  let filtroEtiqueta = null;

  // Nombre del sitio: la última palabra va en rojo, como en las carátulas
  const SITIO = A.sitio || A.nombre || "Poemas";
  function tituloSitio() {
    const p = SITIO.trim().split(/\s+/);
    if (p.length < 2) return `<span class="rojo">${esc(SITIO)}</span>`;
    const ultima = p.pop();
    return `<span class="plata">${esc(p.join(" "))}</span> <span class="rojo">${esc(ultima)}</span>`;
  }

  // Carátula de respaldo para poemas sin imagen
  const caratulaVacia = p => `<span class="caratula-vacia"><span>${esc(p.titulo || "Sin título")}</span></span>`;

  function vistaInicio() {
    const lista = publicados();
    const todas = [...new Set(lista.flatMap(p => p.etiquetas))].sort();
    main.innerHTML = `
      <section class="cabecera">
        <h1 class="sitio-grande">${tituloSitio()}</h1>
        ${A.sitio && A.nombre ? `<p class="cabecera-autor">por <a href="#/sobre-mi">${esc(A.nombre)}</a></p>` : ""}
        <span class="ornamento" aria-hidden="true"><span></span><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><path d="M12 3.5c3.3 0 5.5 2.3 5.5 5.3S15 14 12 14s-5.5-2.2-5.5-5.2c0-1.6.7-3 1.8-3.9"/><path d="M12 6.3c1.9 0 3.1 1.2 3.1 2.6S13.8 11.6 12 11.6s-3-1.2-3-2.7c0-.8.4-1.5 1-2"/><path d="M12 8.6c.6 0 1 .4 1 .8"/><path d="M12 14v7"/><path d="M12 17.5c-1.6-.2-2.9-1.1-3.6-2.4 1.5-.2 2.8.3 3.6 1.4"/><path d="M12 19c1.6-.2 2.9-1.1 3.6-2.4-1.5-.2-2.8.3-3.6 1.4"/></svg><span></span></span>
        ${A.frase ? `<p class="cabecera-frase">«${esc(A.frase)}»${A.fraseOrigen ? `<span>${esc(A.fraseOrigen)}</span>` : ""}</p>` : ""}
      </section>
      <section aria-label="Catálogo de poemas">
        ${todas.length > 1 ? `<div class="etiquetas" role="group" aria-label="Filtrar por tema">
          <button class="etiqueta" data-t="" aria-pressed="${!filtroEtiqueta}">todos</button>
          ${todas.map(t => `<button class="etiqueta" data-t="${esc(t)}" aria-pressed="${filtroEtiqueta === t}">${esc(t)}</button>`).join("")}
        </div>` : ""}
        <ul class="catalogo" id="catalogo"></ul>
      </section>`;
    pintarCatalogo(true);
    main.querySelectorAll(".etiqueta").forEach(b => b.onclick = () => {
      filtroEtiqueta = b.dataset.t || null;
      main.querySelectorAll(".etiqueta").forEach(x => x.setAttribute("aria-pressed", (x.dataset.t || null) === filtroEtiqueta));
      pintarCatalogo(false);
    });
  }

  function pintarCatalogo(entrada) {
    const ul = $("#catalogo");
    if (!publicados().length) {
      ul.outerHTML = `<div class="vacio"><p>Todavía no hay poemas publicados.</p><a class="btn btn-tinta" href="#/escribir">Escribir el primero</a></div>`;
      return;
    }
    const lista = publicados().filter(p => !filtroEtiqueta || p.etiquetas.includes(filtroEtiqueta));
    ul.classList.toggle("entrada", entrada);
    ul.innerHTML = lista.map((p, i) => `
      <li style="--i:${i}">
        <a class="libro" href="#/poema/${p.id}" aria-label="Leer ${esc(p.titulo)}">
          <span class="tapa">
            ${p.portada ? `<img src="${esc(p.portada)}" alt="" loading="${i < 6 ? "eager" : "lazy"}" decoding="async">` : caratulaVacia(p)}
            <span class="leer" aria-hidden="true">Leer poema</span>
          </span>
          <span class="libro-titulo">${esc(p.titulo)}</span>
          <span class="libro-meta">${minutos(p)} min · ${esc(p.etiquetas.slice(0, 2).join(", "))}</span>
        </a>
      </li>`).join("");
  }

  function vistaPoema(id) {
    const p = porId(id);
    if (!p) { main.innerHTML = `<div class="vacio"><p>Este poema no existe o fue borrado.</p><a class="btn" href="#/">Volver a los poemas</a></div>`; return; }
    const lista = publicados();
    const i = lista.findIndex(x => x.id === id);
    const ant = i >= 0 ? lista[i + 1] : null, sig = i > 0 ? lista[i - 1] : null;
    document.title = `${p.titulo} — ${SITIO}`;
    main.innerHTML = `
      <article class="poema ${p.portada ? "con-tapa" : ""}">
        <a class="volver" href="#/">← Todos los poemas</a>
        ${p.portada ? `<figure class="poema-tapa"><img src="${esc(p.portada)}" alt="Carátula de ${esc(p.titulo)}"></figure>` : ""}
        <div class="poema-texto">
        <h1>${esc(p.titulo)}</h1>
        ${p.dedicatoria ? `<p class="dedicatoria">${esc(p.dedicatoria)}</p>` : ""}
        <div class="meta">${fecha(p.creado)} · ${minutos(p)} min de lectura${!p.publicado ? " · borrador" : ""}
          ${p.etiquetas.map(t => `<span class="etiqueta">${esc(t)}</span>`).join("")}</div>
        <div class="cuerpo">${estrofas(p).map((e, i) =>
          `<p class="estrofa" style="--i:${i}">${e.split("\n").map(l => `<span class="linea">${esc(l) || "&nbsp;"}</span>`).join("")}</p>`).join("")}
          ${p.firma ? `<p class="firma estrofa" style="--i:${estrofas(p).length}">${esc(p.firma)}</p>` : ""}</div>
        <div class="acciones">
          <button class="btn btn-tinta" id="leer">Modo lectura</button>
          <button class="btn" id="imagen">Crear imagen</button>
          <button class="btn" id="copiar">Copiar poema</button>
          ${navigator.share ? `<button class="btn" id="compartir">Compartir</button>` : ""}
          <a class="btn btn-suave" href="#/escribir/${p.id}">Editar</a>
        </div>
        <nav class="vecinos" aria-label="Otros poemas">
          ${ant ? `<a href="#/poema/${ant.id}">${ant.portada ? `<img src="${esc(ant.portada)}" alt="">` : ""}<span><small>Anterior</small><span>${esc(ant.titulo)}</span></span></a>` : ""}
          ${sig ? `<a class="sig" href="#/poema/${sig.id}"><span><small>Siguiente</small><span>${esc(sig.titulo)}</span></span>${sig.portada ? `<img src="${esc(sig.portada)}" alt="">` : ""}</a>` : ""}
        </nav>
        </div>
      </article>`;
    const texto = [p.titulo, p.dedicatoria, p.cuerpo, p.firma || `— ${A.nombre || ""}`].filter(Boolean).join("\n\n");
    $("#copiar").onclick = () => navigator.clipboard.writeText(texto).then(() => avisar("Poema copiado"));
    const c = $("#compartir");
    if (c) c.onclick = () => navigator.share({ title: p.titulo, text: texto }).catch(() => {});
    $("#leer").onclick = () => modoLectura(true);
    $("#imagen").onclick = () => abrirImagen(p);
  }

  // ---------- Modo lectura ----------
  function modoLectura(activo) {
    document.body.classList.toggle("lectura", activo);
    let salir = $("#salir-lectura");
    if (activo && !salir) {
      salir = Object.assign(document.createElement("button"), { id: "salir-lectura", className: "btn btn-suave salir-lectura", textContent: "Salir del modo lectura" });
      salir.onclick = () => modoLectura(false);
      document.body.append(salir);
      window.scrollTo({ top: 0 });
      salir.focus();
    } else if (!activo && salir) salir.remove();
  }
  document.addEventListener("keydown", e => { if (e.key === "Escape" && document.body.classList.contains("lectura")) modoLectura(false); });

  // ---------- Imagen para compartir ----------
  const PALETAS = {
    noche:  { fondo: "#0F0A0C", texto: "#ECE4E1", acento: "#E34B55", tenue: "#A3969A" },
    sangre: { fondo: "#3E0A12", texto: "#F4E6E4", acento: "#FF6B74", tenue: "#D2A7AB" },
    hueso:  { fondo: "#F3EEEC", texto: "#1A1013", acento: "#A3172B", tenue: "#6A5A5F" },
  };
  let imgEstado = { estrofa: 0, paleta: "noche" };

  async function abrirImagen(p) {
    let dlg = $("#dlg-imagen");
    if (!dlg) {
      dlg = document.createElement("dialog");
      dlg.id = "dlg-imagen";
      dlg.className = "dialogo";
      document.body.append(dlg);
    }
    const es = estrofas(p);
    imgEstado.estrofa = 0;
    dlg.innerHTML = `
      <div class="dialogo-cuerpo">
        <div class="dialogo-vista"><canvas id="lienzo" width="1080" height="1350" aria-label="Vista previa de la imagen"></canvas></div>
        <div class="dialogo-opciones">
          <h2>Crear imagen</h2>
          <p>Elige un fragmento y un estilo. La imagen sale lista para Instagram.</p>
          <h3>Fragmento</h3>
          <div class="elegir-estrofa">${es.map((e, i) =>
            `<button class="opcion" data-i="${i}" aria-pressed="${i === 0}">${esc(e.split("\n")[0])}…</button>`).join("")}</div>
          <h3>Estilo</h3>
          <div class="elegir-paleta">${Object.entries(PALETAS).map(([k, v]) =>
            `<button class="muestra" data-p="${k}" aria-pressed="${k === imgEstado.paleta}" aria-label="Estilo ${k}" style="--f:${v.fondo};--a:${v.acento}"></button>`).join("")}</div>
          <div class="dialogo-pie">
            <button class="btn btn-suave" id="cerrar-img">Cerrar</button>
            <button class="btn btn-tinta" id="bajar-img">Descargar imagen</button>
          </div>
        </div>
      </div>`;
    const redibujar = () => dibujarImagen(p, es[imgEstado.estrofa]);
    dlg.querySelectorAll(".opcion").forEach(b => b.onclick = () => {
      imgEstado.estrofa = +b.dataset.i;
      dlg.querySelectorAll(".opcion").forEach(x => x.setAttribute("aria-pressed", x === b));
      redibujar();
    });
    dlg.querySelectorAll(".muestra").forEach(b => b.onclick = () => {
      imgEstado.paleta = b.dataset.p;
      dlg.querySelectorAll(".muestra").forEach(x => x.setAttribute("aria-pressed", x === b));
      redibujar();
    });
    $("#cerrar-img").onclick = () => dlg.close();
    dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
    $("#bajar-img").onclick = () => {
      const a = document.createElement("a");
      a.download = `${p.titulo || "poema"}.png`.replace(/[\\/:*?"<>|]/g, "");
      a.href = $("#lienzo").toDataURL("image/png");
      a.click();
      avisar("Imagen descargada");
    };
    dlg.showModal();
    await Promise.all(["italic 60px Newsreader", "40px Gloock", "30px 'Instrument Sans'"].map(f => document.fonts.load(f).catch(() => {})));
    redibujar();
  }

  function dibujarImagen(p, estrofa) {
    const cv = $("#lienzo"); if (!cv) return;
    const x = cv.getContext("2d"), W = cv.width, H = cv.height, M = 120;
    const c = PALETAS[imgEstado.paleta];
    x.fillStyle = c.fondo; x.fillRect(0, 0, W, H);

    // Textura de papel
    for (let i = 0; i < 9000; i++) {
      x.fillStyle = Math.random() > .5 ? "rgba(255,255,255,.035)" : "rgba(0,0,0,.035)";
      x.fillRect(Math.random() * W, Math.random() * H, 2, 2);
    }
    // Comilla grande decorativa
    x.fillStyle = c.acento; x.globalAlpha = .9;
    x.font = "260px Gloock"; x.textBaseline = "alphabetic";
    x.fillText("“", M - 14, 330);
    x.globalAlpha = 1;

    // Ajusta el tamaño de letra para que el fragmento quepa
    const ancho = W - M * 2, altoMax = H - 380 - 300;
    let tam = 68, lineas;
    const partir = tamano => {
      x.font = `italic ${tamano}px Newsreader`;
      return estrofa.split("\n").flatMap(l => {
        const palabras = l.split(" "), res = []; let act = "";
        palabras.forEach(w => {
          const prueba = act ? act + " " + w : w;
          if (x.measureText(prueba).width > ancho && act) { res.push(act); act = w; } else act = prueba;
        });
        res.push(act);
        return res;
      });
    };
    do { lineas = partir(tam); tam -= 3; } while (lineas.length * tam * 1.5 > altoMax && tam > 30);
    tam += 3;
    const alto = tam * 1.5;
    let y = 380 + Math.max(0, (altoMax - lineas.length * alto) / 2) + tam;
    x.fillStyle = c.texto; x.font = `italic ${tam}px Newsreader`;
    lineas.forEach(l => { x.fillText(l, M, y); y += alto; });

    // Pie: línea, título y autor
    x.fillStyle = c.acento; x.fillRect(M, H - 250, 90, 5);
    x.fillStyle = c.texto; x.font = "44px Gloock";
    x.fillText(p.titulo || "Sin título", M, H - 175, ancho);
    x.fillStyle = c.tenue; x.font = "30px 'Instrument Sans'";
    const u = usuarioInsta();
    x.fillText([A.nombre, u && "@" + u].filter(Boolean).join("   ·   "), M, H - 125, ancho);
  }

  function vistaEditor(id) {
    const p = id ? porId(id) : null;
    if (id && !p) { location.hash = "#/escribir"; return; }
    const lista = [...poemas].sort((a, b) => b.editado - a.editado);
    main.innerHTML = `
      <section class="editor">
        <div class="editor-cabeza">
          <p>${p ? (p.publicado ? "Editando un poema publicado" : "Editando un borrador") : "Poema nuevo"}</p>
          ${p ? `<a class="btn btn-suave" href="#/escribir">Empezar otro</a>` : ""}
        </div>
        <input class="campo-titulo" id="titulo" placeholder="Título" aria-label="Título" value="${esc(p?.titulo)}">
        <textarea class="campo-cuerpo" id="cuerpo" placeholder="Escribe aquí. Cada salto de línea se respeta tal cual." aria-label="Poema">${esc(p?.cuerpo)}</textarea>
        <input class="campo-etiquetas" id="etiquetas" placeholder="Temas, separados por comas (amor, ciudad, madre…)" aria-label="Temas" value="${esc(p?.etiquetas.join(", "))}">
        <div class="editor-pie">
          <span class="contador" id="contador"></span>
          <span class="espacio"></span>
          ${p ? `<button class="btn btn-peligro" id="borrar">Borrar</button>` : ""}
          <button class="btn" id="borrador">Guardar borrador</button>
          <button class="btn btn-tinta" id="publicar">${p?.publicado ? "Guardar cambios" : "Publicar"}</button>
        </div>

        <section class="mis-textos" aria-labelledby="t-mis">
          <h2 id="t-mis">Todo lo que has escrito</h2>
          <ul>${lista.map(x => `<li><a href="#/escribir/${x.id}">${esc(x.titulo || "Sin título")}</a>
            <span class="estado ${x.publicado ? "" : "borrador"}">${x.publicado ? "Publicado" : "Borrador"}</span></li>`).join("") || `<li class="estado">Aún no hay nada.</li>`}</ul>
          <div class="respaldo">
            <p>Tus poemas se guardan en este navegador. Descarga una copia de vez en cuando para no perderlos.</p>
            <button class="btn btn-suave" id="exportar">Descargar copia</button>
            <label class="btn btn-suave">Restaurar copia<input type="file" id="importar" accept="application/json" hidden></label>
          </div>
        </section>
      </section>`;

    const cuerpo = $("#cuerpo"), cont = $("#contador");
    const contar = () => {
      const v = cuerpo.value.split("\n").filter(l => l.trim()).length;
      cont.textContent = v ? `${v} ${v === 1 ? "verso" : "versos"}` : "";
    };
    cuerpo.oninput = contar; contar();
    (p ? cuerpo : $("#titulo")).focus();

    const guardarPoema = publicar => {
      const titulo = $("#titulo").value.trim(), texto = cuerpo.value.replace(/\s+$/, "");
      if (!texto.trim()) { avisar("Escribe el poema antes de guardarlo"); cuerpo.focus(); return; }
      if (publicar && !titulo) { avisar("Ponle un título para publicarlo"); $("#titulo").focus(); return; }
      const etiquetas = [...new Set($("#etiquetas").value.split(",").map(t => t.trim().toLowerCase()).filter(Boolean))];
      const ahora = Date.now();
      const yaPublicado = !!p?.publicado;
      if (p) {
        Object.assign(p, { titulo, cuerpo: texto, etiquetas, publicado: publicar, editado: ahora, modificado: true });
      } else {
        poemas.push({ id: crearId(), titulo, cuerpo: texto, etiquetas, publicado: publicar, creado: ahora, editado: ahora });
      }
      guardar(poemas);
      const id = p ? p.id : poemas[poemas.length - 1].id;
      if (publicar) { avisar(yaPublicado ? "Cambios guardados" : "Poema publicado"); location.hash = `#/poema/${id}`; }
      else { avisar("Borrador guardado"); location.hash = `#/escribir/${id}`; }
    };
    $("#publicar").onclick = () => guardarPoema(true);
    $("#borrador").onclick = () => guardarPoema(false);
    const b = $("#borrar");
    if (b) b.onclick = () => {
      if (!confirm(`¿Borrar "${p.titulo || "Sin título"}"? No se puede deshacer.`)) return;
      poemas = poemas.filter(x => x.id !== p.id);
      guardar(poemas);
      if (p.archivo) {
        const b = new Set(JSON.parse(localStorage.getItem("borrados") || "[]"));
        b.add(p.id);
        localStorage.setItem("borrados", JSON.stringify([...b]));
      }
      avisar("Poema borrado");
      location.hash = "#/escribir";
    };

    $("#exportar").onclick = () => {
      const blob = new Blob([JSON.stringify(poemas, null, 2)], { type: "application/json" });
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `mis-poemas-${new Date().toISOString().slice(0, 10)}.json` });
      a.click(); URL.revokeObjectURL(a.href);
    };
    $("#importar").onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const datos = JSON.parse(await f.text());
        if (!Array.isArray(datos)) throw 0;
        const ids = new Set(poemas.map(x => x.id));
        const nuevos = datos.filter(x => x && x.id && typeof x.cuerpo === "string" && !ids.has(x.id))
          .map(x => ({ etiquetas: [], titulo: "", publicado: false, creado: Date.now(), editado: Date.now(), ...x }));
        poemas.push(...nuevos); guardar(poemas);
        avisar(`${nuevos.length} ${nuevos.length === 1 ? "poema restaurado" : "poemas restaurados"}`);
        vistaEditor(id);
      } catch { avisar("Ese archivo no es una copia válida de tus poemas"); }
    };
  }

  function vistaSobreMi() {
    const bio = Array.isArray(A.bio) ? A.bio : [A.bio].filter(Boolean);
    const n = publicados().length;
    const insta = usuarioInsta();
    main.innerHTML = `
      <section class="sobre">
        <h1>${insta ? `<a class="nombre-enlace" href="${urlInsta(insta)}" target="_blank" rel="noopener" title="Ver mi Instagram">${esc(A.nombre)}</a>` : esc(A.nombre)}</h1>
        ${A.lugar ? `<p class="sobre-lugar">${esc(A.lugar)}</p>` : ""}
        ${A.frase ? `<figure class="sobre-cita">
          <blockquote>${esc(A.frase)}</blockquote>
          ${A.fraseOrigen ? `<figcaption>De <cite>${esc(A.fraseOrigen)}</cite></figcaption>` : ""}
        </figure>` : ""}
        <div class="bio">${bio.map((b, i) => `<p style="--i:${i}">${esc(b)}</p>`).join("")}</div>
        ${(A.detalles || []).length ? `<dl class="sobre-detalles">${A.detalles.map(([k, v]) =>
          `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}
          <div><dt>Poemas publicados</dt><dd>${n}</dd></div></dl>` : ""}
        ${n ? `<a class="btn btn-tinta" href="#/">Leer mis poemas</a>` : ""}
        <div class="enlaces">
          ${insta ? `<a class="icono-insta" href="${urlInsta(insta)}" target="_blank" rel="noopener" aria-label="Instagram de ${esc(A.nombre)}" title="@${esc(insta)}">${ICONO_INSTA}</a>` : ""}
          ${A.correo ? `<a href="mailto:${esc(A.correo)}">Escríbeme</a>` : ""}
        </div>
      </section>`;
  }

  // ---------- Rutas ----------
  function ruta() {
    const partes = location.hash.replace(/^#\/?/, "").split("/");
    document.title = SITIO;
    const [r, id] = partes;
    modoLectura(false);
    main.dataset.vista = r || "inicio";
    $("#dlg-imagen")?.close();
    if (r === "poema") vistaPoema(id);
    else if (r === "escribir") vistaEditor(id);
    else if (r === "sobre-mi") vistaSobreMi();
    else vistaInicio();
    document.querySelectorAll(".barra nav a").forEach(a => {
      const activo = a.getAttribute("href") === "#/" + (r || "") || (r === "poema" && a.getAttribute("href") === "#/");
      a.toggleAttribute("aria-current", activo);
      if (activo) a.setAttribute("aria-current", "page");
    });
    window.scrollTo(0, 0);
  }

  // ---------- Inicio ----------
  $("#marca").innerHTML = tituloSitio();
  $("#marca").setAttribute("aria-label", `${SITIO}, ir al inicio`);
  const pieInsta = usuarioInsta();
  $("#pie-texto").innerHTML = `© ${new Date().getFullYear()} ${esc(A.nombre || "")} · ${esc(SITIO)}. Todos los poemas son del autor.` +
    (pieInsta ? ` <a href="https://instagram.com/${encodeURIComponent(pieInsta)}" target="_blank" rel="noopener">@${esc(pieInsta)}</a>` : "");
  $("#tema").onclick = () => {
    const actual = document.documentElement.dataset.tema || "oscuro";
    const nuevo = actual === "oscuro" ? "claro" : "oscuro";
    document.documentElement.dataset.tema = nuevo;
    localStorage.setItem("tema", nuevo);
  };
  window.addEventListener("hashchange", ruta);
  ruta();
})();
