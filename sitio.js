/* Cinta Rota Films: menú, cotizador, visor de fotos y videos */

const WHATSAPP = "524921964376"; // Número al que llegan todas las cotizaciones

const pesos = n => "$" + n.toLocaleString("es-MX");

function crear(etiqueta, clase, texto) {
  const el = document.createElement(etiqueta);
  if (clase) el.className = clase;
  if (texto) el.textContent = texto;
  return el;
}

/* Cerrar cualquier ventana con la X o haciendo clic afuera */
document.querySelectorAll("dialog").forEach(ventana => {
  ventana.addEventListener("click", e => {
    if (e.target === ventana || e.target.closest("[data-cerrar]")) ventana.close();
  });
});

/* ---------- Menú en celular ---------- */
const botonMenu = document.querySelector(".menu-boton");
const menu = document.querySelector(".nav-links");

function abrirMenu(abierto) {
  menu.classList.toggle("abierto", abierto);
  botonMenu.setAttribute("aria-expanded", abierto);
}
botonMenu.addEventListener("click", () => abrirMenu(!menu.classList.contains("abierto")));
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && menu.classList.contains("abierto")) {
    abrirMenu(false);
    botonMenu.focus();
  }
});
document.addEventListener("click", e => {
  if (!e.target.closest(".navbar")) abrirMenu(false);
});

/* ---------- Cotizador ----------
   Los precios y extras se editan en el HTML de cada paquete:
   data-base="800" es el precio, y cada extra es un <li data-precio="500">.
   Con data-cantidad el cliente puede elegir cuántas piezas quiere. */
const cotizador = document.querySelector("#cotizador");

if (cotizador) {
  const form = cotizador.querySelector("form");
  const lista = cotizador.querySelector(".extras");
  const total = cotizador.querySelector(".total-precio");
  let paquete = null;

  const extrasElegidos = () =>
    [...lista.querySelectorAll("input")].map(input => {
      const esCantidad = input.type === "number";
      const maximo = Number(input.max) || 1;
      const cantidad = esCantidad
        ? Math.min(maximo, Math.max(0, Math.floor(Number(input.value) || 0)))
        : Number(input.checked);
      return { nombre: input.dataset.nombre, precio: Number(input.dataset.precio), cantidad, esCantidad };
    }).filter(extra => extra.cantidad > 0);

  const calcularTotal = () =>
    extrasElegidos().reduce((suma, x) => suma + x.precio * x.cantidad, Number(paquete.dataset.base));

  const actualizar = () => { total.textContent = pesos(calcularTotal()); };

  function filaExtra(li, i) {
    const nombre = li.textContent.trim();
    const conCantidad = "cantidad" in li.dataset;
    const fila = crear("div", "extra");
    const input = crear("input");
    input.id = "extra-" + i;
    input.dataset.nombre = nombre;
    input.dataset.precio = li.dataset.precio;

    const etiqueta = crear("label", "", nombre);
    etiqueta.htmlFor = input.id;
    const precio = crear("span", "extra-precio", "+" + pesos(Number(li.dataset.precio)) + (conCantidad ? " c/u" : ""));

    if (!conCantidad) {
      input.type = "checkbox";
      fila.append(input, etiqueta, precio);
      return fila;
    }

    Object.assign(input, { type: "number", min: 0, max: 99, value: 0, inputMode: "numeric" });
    const contador = crear("div", "contador");
    const boton = (signo, paso, accion) => {
      const b = crear("button", "", signo);
      b.type = "button";
      b.setAttribute("aria-label", accion + " " + nombre);
      b.addEventListener("click", () => {
        input.value = Math.min(99, Math.max(0, (Number(input.value) || 0) + paso));
        actualizar();
      });
      return b;
    };
    contador.append(boton("−", -1, "Quitar"), input, boton("+", 1, "Agregar"));
    fila.append(etiqueta, precio, contador);
    return fila;
  }

  document.querySelectorAll(".paquete-boton").forEach(boton => {
    boton.addEventListener("click", () => {
      const nuevo = boton.closest(".paquete");
      if (nuevo !== paquete) {
        paquete = nuevo;
        cotizador.querySelector("h2").textContent = paquete.dataset.nombre;
        lista.replaceChildren(...[...paquete.querySelectorAll(".lista-extras li")].map(filaExtra));
      }
      const hoy = new Date();
      hoy.setMinutes(hoy.getMinutes() - hoy.getTimezoneOffset());
      form.elements.fecha.min = hoy.toISOString().slice(0, 10);
      actualizar();
      cotizador.showModal();
      cotizador.querySelector(".cotizador-cuerpo").scrollTop = 0;
    });
  });

  lista.addEventListener("input", actualizar);

  form.addEventListener("submit", e => {
    e.preventDefault();
    const { fecha, tipo, invitados } = form.elements;
    const extras = extrasElegidos().map(x =>
      `• ${x.esCantidad ? x.cantidad + " × " : ""}${x.nombre} (+${pesos(x.precio * x.cantidad)})`);
    const fechaTexto = fecha.value
      ? new Date(fecha.value + "T12:00").toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
      : "Por definir";

    const mensaje = [
      `¡Hola! Me interesa el paquete *${paquete.dataset.nombre}* (${pesos(Number(paquete.dataset.base))}).`,
      "",
      `📅 *Fecha:* ${fechaTexto}`,
      `🎬 *${form.dataset.tipo}:* ${tipo.value.trim() || "Por definir"}`,
      ...(invitados?.value ? [`👥 *Invitados:* ${invitados.value}`] : []),
      "",
      "📦 *Extras:*",
      ...(extras.length ? extras : ["Ninguno"]),
      "",
      `💰 *Total estimado:* ${pesos(calcularTotal())}`,
      "",
      "¿Me confirman disponibilidad?"
    ].join("\n");

    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensaje)}`, "_blank", "noopener");
  });
}

/* ---------- Visor de fotos ---------- */
const visor = document.querySelector("#visor");

if (visor) {
  const fotos = [...document.querySelectorAll(".galeria-grid a")];
  const imagen = visor.querySelector("img");
  let actual = 0;

  function mostrar(i) {
    actual = (i + fotos.length) % fotos.length;
    const miniatura = fotos[actual].querySelector("img");
    imagen.src = fotos[actual].href;
    imagen.alt = miniatura.alt;
    visor.querySelector(".visor-texto").textContent = miniatura.alt;
    visor.querySelector(".visor-cuenta").textContent = `${actual + 1} / ${fotos.length}`;
  }

  fotos.forEach((foto, i) => foto.addEventListener("click", e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    mostrar(i);
    visor.showModal();
  }));
  visor.querySelector(".anterior").addEventListener("click", () => mostrar(actual - 1));
  visor.querySelector(".siguiente").addEventListener("click", () => mostrar(actual + 1));
  visor.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") mostrar(actual - 1);
    if (e.key === "ArrowRight") mostrar(actual + 1);
  });

  // Deslizar con el dedo
  let inicio = null;
  visor.addEventListener("touchstart", e => {
    inicio = e.touches.length === 1 ? e.touches[0].clientX : null;
  }, { passive: true });
  visor.addEventListener("touchend", e => {
    if (inicio === null) return;
    const distancia = e.changedTouches[0].clientX - inicio;
    if (Math.abs(distancia) > 50) mostrar(actual + (distancia < 0 ? 1 : -1));
    inicio = null;
  });
}

/* ---------- Videos: YouTube se carga hasta que le dan play ---------- */
document.querySelectorAll(".video-play").forEach(enlace => {
  enlace.addEventListener("click", e => {
    // Abriendo el archivo directo desde la computadora, YouTube no permite el reproductor
    if (location.protocol === "file:" || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const iframe = crear("iframe");
    iframe.src = `https://www.youtube-nocookie.com/embed/${enlace.dataset.video}?autoplay=1&rel=0`;
    iframe.title = enlace.dataset.titulo;
    iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.allowFullscreen = true;
    enlace.replaceWith(iframe);
    iframe.focus();
  });
  // Si la miniatura no carga, queda el fondo morado con el botón de play
  const miniatura = enlace.querySelector("img");
  const quitar = () => miniatura.remove();
  if (miniatura.complete && !miniatura.naturalWidth) quitar();
  else miniatura.addEventListener("error", quitar);
});

/* ---------- Video de detrás de cámaras: solo corre cuando se ve ---------- */
const detras = document.querySelector(".detras-video");
if (detras && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  new IntersectionObserver(([entrada]) => {
    if (entrada.isIntersecting) detras.play().catch(() => {});
    else detras.pause();
  }).observe(detras);
}
