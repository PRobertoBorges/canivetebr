/* CaniveteBR — casca do app: navegação, busca, favoritos e tema. */
(function () {
  "use strict";
  const { FERRAMENTAS, icone } = window.CaniveteTools;

  const grade = document.getElementById("grade");
  const busca = document.getElementById("busca");
  const categoriasEl = document.getElementById("categorias");
  const tituloSecao = document.getElementById("titulo-secao");
  const semResultado = document.getElementById("sem-resultado");
  const inicio = document.getElementById("inicio");
  const ferramentaEl = document.getElementById("ferramenta");
  const avisoEl = document.getElementById("aviso");

  let categoriaAtiva = "Todas";
  let limparAoSair = null;

  function lerFavoritos() {
    try { return new Set(JSON.parse(localStorage.getItem("canivete:favoritos") || "[]")); }
    catch (e) { return new Set(); }
  }
  const favoritos = lerFavoritos();

  function salvarFavoritos() {
    localStorage.setItem("canivete:favoritos", JSON.stringify(Array.from(favoritos)));
  }

  let avisoTimer = 0;
  function aviso(mensagem) {
    avisoEl.textContent = mensagem;
    avisoEl.hidden = false;
    clearTimeout(avisoTimer);
    avisoTimer = setTimeout(() => { avisoEl.hidden = true; }, 2600);
  }

  async function copiar(texto) {
    if (!texto) return aviso("Nada para copiar ainda.");
    try {
      await navigator.clipboard.writeText(texto);
      aviso("Copiado!");
    } catch (e) {
      aviso("Não consegui copiar automaticamente. Selecione e copie manualmente.");
    }
  }

  function normalizar(texto) {
    return texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function categorias() {
    const lista = ["Todas", "Favoritos"];
    FERRAMENTAS.forEach((f) => { if (!lista.includes(f.categoria)) lista.push(f.categoria); });
    return lista;
  }

  function desenharCategorias() {
    categoriasEl.innerHTML = "";
    categorias().forEach((categoria) => {
      const botao = document.createElement("button");
      botao.type = "button";
      if (categoria === categoriaAtiva) botao.className = "ativa";
      const nome = document.createElement("span");
      nome.textContent = categoria;
      const contagem = document.createElement("span");
      contagem.className = "contagem";
      contagem.textContent = categoria === "Todas" ? FERRAMENTAS.length
        : categoria === "Favoritos" ? favoritos.size
        : FERRAMENTAS.filter((f) => f.categoria === categoria).length;
      botao.append(nome, contagem);
      botao.addEventListener("click", () => {
        categoriaAtiva = categoria;
        fecharTemas();
        fecharFerramenta();
        desenharCategorias();
        desenharGrade();
      });
      categoriasEl.appendChild(botao);
    });
  }

  function ferramentasVisiveis() {
    const termo = normalizar(busca.value.trim());
    return FERRAMENTAS.filter((f) => {
      if (categoriaAtiva === "Favoritos" && !favoritos.has(f.id)) return false;
      if (categoriaAtiva !== "Todas" && categoriaAtiva !== "Favoritos" && f.categoria !== categoriaAtiva) return false;
      if (!termo) return true;
      return normalizar(f.nome + " " + f.descricao + " " + f.categoria).includes(termo);
    });
  }

  function desenharGrade() {
    tituloSecao.textContent = busca.value.trim()
      ? "Resultados da busca"
      : categoriaAtiva === "Todas" ? "Todas as ferramentas" : categoriaAtiva;
    const visiveis = ferramentasVisiveis();
    grade.innerHTML = "";
    semResultado.hidden = visiveis.length > 0;
    if (categoriaAtiva === "Favoritos" && !visiveis.length && !busca.value.trim()) {
      semResultado.textContent = "Nenhum favorito ainda. Toque na estrela de uma ferramenta para fixá-la aqui.";
      semResultado.hidden = false;
    }
    visiveis.forEach((ferramenta) => {
      const cartao = document.createElement("article");
      cartao.className = "cartao";
      cartao.tabIndex = 0;
      cartao.setAttribute("role", "button");
      cartao.setAttribute("aria-label", "Abrir " + ferramenta.nome);

      const iconeEl = document.createElement("div");
      iconeEl.className = "icone";
      iconeEl.innerHTML = icone(ferramenta.icone);
      const titulo = document.createElement("strong");
      titulo.textContent = ferramenta.nome;
      const descricao = document.createElement("p");
      descricao.textContent = ferramenta.descricao;

      const linha = document.createElement("div");
      linha.className = "linha";
      const selo = document.createElement("span");
      selo.className = "selo " + ferramenta.tipo;
      selo.textContent = ferramenta.tipo === "local" ? "local" : "online";
      const estrela = document.createElement("button");
      estrela.type = "button";
      estrela.className = "favorito" + (favoritos.has(ferramenta.id) ? " marcado" : "");
      estrela.textContent = favoritos.has(ferramenta.id) ? "★" : "☆";
      estrela.setAttribute("aria-label", "Favoritar " + ferramenta.nome);
      estrela.addEventListener("click", (evento) => {
        evento.stopPropagation();
        if (favoritos.has(ferramenta.id)) favoritos.delete(ferramenta.id);
        else favoritos.add(ferramenta.id);
        salvarFavoritos();
        desenharCategorias();
        desenharGrade();
      });
      linha.append(selo, estrela);

      cartao.append(iconeEl, titulo, descricao, linha);
      cartao.addEventListener("click", () => abrirFerramenta(ferramenta));
      cartao.addEventListener("keydown", (evento) => {
        if (evento.key === "Enter" || evento.key === " ") {
          evento.preventDefault();
          abrirFerramenta(ferramenta);
        }
      });
      grade.appendChild(cartao);
    });
  }

  function abrirFerramenta(ferramenta) {
    if (limparAoSair) { limparAoSair(); limparAoSair = null; }
    inicio.hidden = true;
    ferramentaEl.hidden = false;
    document.getElementById("ferramenta-titulo").textContent = ferramenta.nome;
    document.getElementById("ferramenta-descricao").textContent = ferramenta.descricao;
    const selo = document.getElementById("ferramenta-selo");
    selo.className = "selo " + ferramenta.tipo;
    selo.textContent = ferramenta.tipo === "local" ? "roda no seu aparelho" : "consulta serviço online";
    const corpo = document.getElementById("ferramenta-corpo");
    corpo.innerHTML = "";
    ferramenta.montar(corpo, {
      copiar,
      aviso,
      aoSair: (funcao) => { limparAoSair = funcao; },
    });
    location.hash = ferramenta.id;
    window.scrollTo({ top: 0 });
    const primeiroCampo = corpo.querySelector("input, textarea, select");
    if (primeiroCampo && window.innerWidth > 820) primeiroCampo.focus();
  }

  function fecharFerramenta() {
    if (limparAoSair) { limparAoSair(); limparAoSair = null; }
    ferramentaEl.hidden = true;
    inicio.hidden = false;
    if (location.hash) history.pushState(null, "", location.pathname + location.search);
  }

  document.getElementById("voltar").addEventListener("click", () => {
    fecharFerramenta();
    desenharGrade();
  });
  busca.addEventListener("input", () => {
    if (!temasEl.hidden) fecharTemas();
    if (!ferramentaEl.hidden) fecharFerramenta();
    desenharGrade();
  });

  // No celular o placeholder longo cortava no meio; usa a versão curta.
  const telaEstreita = window.matchMedia("(max-width: 640px)");
  function ajustarPlaceholder() {
    busca.placeholder = telaEstreita.matches
      ? "Buscar ferramenta…"
      : "Buscar ferramenta… (ex.: pix, cep, senha)";
  }
  ajustarPlaceholder();
  telaEstreita.addEventListener("change", ajustarPlaceholder);



  /* ---------- Galeria de temas ---------- */
  const temasEl = document.getElementById("temas");
  const temasGrade = document.getElementById("temas-grade");
  const temasBusca = document.getElementById("temas-busca");
  let temasFiltro = "todos";

  function lerTemasFavoritos() {
    try { return new Set(JSON.parse(localStorage.getItem("canivete:temas-favoritos") || "[]")); }
    catch (e) { return new Set(); }
  }
  const temasFavoritos = lerTemasFavoritos();

  function desenharTemas() {
    const { TEMAS } = window.CaniveteThemes;
    const atualId = document.documentElement.getAttribute("data-tema");
    document.getElementById("temas-subtitulo").textContent =
      TEMAS.length + " temas com prévia · toque num para aplicar na hora, na estrela para favoritar";
    document.getElementById("temas-favoritos").textContent = "★ Favoritos (" + temasFavoritos.size + ")";
    const termo = normalizar(temasBusca.value.trim());
    const visiveis = TEMAS.filter((tema) => {
      if (temasFiltro === "favoritos" && !temasFavoritos.has(tema.id)) return false;
      return !termo || normalizar(tema.nome).includes(termo);
    });
    temasGrade.innerHTML = "";
    document.getElementById("temas-vazio").hidden = visiveis.length > 0;
    visiveis.forEach((tema) => {
      const [fundo, superficie, superficie2, texto, suave, borda, lateral, acento] = tema.cores;
      const cartao = document.createElement("article");
      cartao.className = "tema-cartao" + (tema.id === atualId ? " atual" : "");
      cartao.tabIndex = 0;
      cartao.setAttribute("role", "button");
      cartao.setAttribute("aria-label", "Aplicar tema " + tema.nome);

      const previa = document.createElement("div");
      previa.className = "tema-previa";
      previa.style.background = fundo;
      const topo = document.createElement("div");
      topo.className = "tema-previa-topo";
      topo.style.background = lateral;
      const ponto = document.createElement("span");
      ponto.className = "tema-previa-ponto";
      ponto.style.background = acento;
      const barra = document.createElement("span");
      barra.className = "tema-previa-barra";
      barra.style.background = "#ffffff";
      const estrela = document.createElement("button");
      estrela.type = "button";
      estrela.className = "tema-previa-estrela" + (temasFavoritos.has(tema.id) ? " marcado" : "");
      estrela.textContent = temasFavoritos.has(tema.id) ? "★" : "☆";
      estrela.setAttribute("aria-label", "Favoritar tema " + tema.nome);
      estrela.addEventListener("click", (evento) => {
        evento.stopPropagation();
        if (temasFavoritos.has(tema.id)) temasFavoritos.delete(tema.id);
        else temasFavoritos.add(tema.id);
        localStorage.setItem("canivete:temas-favoritos", JSON.stringify(Array.from(temasFavoritos)));
        desenharTemas();
      });
      topo.append(ponto, barra, estrela);
      const corpo = document.createElement("div");
      corpo.className = "tema-previa-corpo";
      corpo.style.background = superficie;
      const linha1 = document.createElement("span");
      linha1.className = "tema-previa-linha";
      linha1.style.background = texto;
      const linha2 = document.createElement("span");
      linha2.className = "tema-previa-linha curta";
      linha2.style.background = suave;
      const botaoPrevia = document.createElement("span");
      botaoPrevia.className = "tema-previa-botao";
      botaoPrevia.style.background = acento;
      corpo.append(linha1, linha2, botaoPrevia);
      previa.append(topo, corpo);

      const rodape = document.createElement("div");
      rodape.className = "tema-rodape";
      const nome = document.createElement("strong");
      nome.textContent = tema.nome;
      rodape.appendChild(nome);
      if (tema.id === atualId) {
        const selo = document.createElement("span");
        selo.className = "tema-atual-selo";
        selo.textContent = "atual";
        rodape.appendChild(selo);
      }
      cartao.append(previa, rodape);
      const aplicar = () => {
        window.CaniveteThemes.aplicarTema(tema);
        desenharTemas();
        aviso("Tema " + tema.nome + " aplicado.");
      };
      cartao.addEventListener("click", aplicar);
      cartao.addEventListener("keydown", (evento) => {
        if (evento.key === "Enter" || evento.key === " ") { evento.preventDefault(); aplicar(); }
      });
      temasGrade.appendChild(cartao);
    });
  }

  function abrirTemas() {
    fecharFerramenta();
    inicio.hidden = true;
    temasEl.hidden = false;
    desenharTemas();
    window.scrollTo({ top: 0 });
  }
  function fecharTemas() {
    temasEl.hidden = true;
    inicio.hidden = false;
  }
  document.getElementById("abrir-temas").addEventListener("click", abrirTemas);
  document.getElementById("temas-voltar").addEventListener("click", fecharTemas);
  document.getElementById("temas-todos").addEventListener("click", () => {
    temasFiltro = "todos";
    document.getElementById("temas-todos").classList.add("ativo");
    document.getElementById("temas-favoritos").classList.remove("ativo");
    desenharTemas();
  });
  document.getElementById("temas-favoritos").addEventListener("click", () => {
    temasFiltro = "favoritos";
    document.getElementById("temas-favoritos").classList.add("ativo");
    document.getElementById("temas-todos").classList.remove("ativo");
    desenharTemas();
  });
  temasBusca.addEventListener("input", desenharTemas);

  /* ---------- Cabeçalho vivo: relógio, clima e lua ---------- */
  function atualizarRelogio() {
    const agora = new Date();
    document.getElementById("vivo-hora").textContent =
      agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    // No celular a data completa quebrava em 4 linhas; usa a forma curta.
    const opcoesData = telaEstreita.matches
      ? { weekday: "short", day: "numeric", month: "short", year: "numeric" }
      : { weekday: "long", day: "numeric", month: "long", year: "numeric" };
    const dataTexto = agora.toLocaleDateString("pt-BR", opcoesData);
    document.getElementById("vivo-data").textContent =
      dataTexto.charAt(0).toUpperCase() + dataTexto.slice(1);
  }
  atualizarRelogio();
  setInterval(atualizarRelogio, 15000);

  (function mostrarLua() {
    const lua = window.CaniveteLogic.faseDaLua();
    document.getElementById("lua-nome").textContent = lua.nome;
    document.getElementById("lua-iluminacao").textContent = Math.round(lua.iluminacaoPercentual) + "%";
    document.getElementById("lua-detalhe").textContent =
      lua.idadeDias.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " dias de idade · cheia em " +
      lua.proximaCheia.toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "");
    // Desenha a parte iluminada: semicírculo + elipse conforme a fase.
    const fracao = lua.idadeDias / 29.53058867;
    const rx = Math.abs(Math.cos(2 * Math.PI * fracao)) * 17;
    const crescente = fracao < 0.5;
    const varreduraExterna = crescente ? 1 : 0;
    const varreduraInterna = (crescente && fracao > 0.25) || (!crescente && fracao < 0.75) ? 1 : 0;
    document.getElementById("lua-sombra").setAttribute("d",
      "M24 7 A17 17 0 0 " + varreduraExterna + " 24 41 A" + rx.toFixed(1) + " 17 0 0 " + varreduraInterna + " 24 7 Z");
  })();

  const DESCRICOES_CLIMA = { 0: "Céu limpo", 1: "Quase limpo", 2: "Parcialmente nublado", 3: "Nublado", 45: "Neblina", 48: "Neblina", 51: "Garoa leve", 53: "Garoa", 55: "Garoa forte", 61: "Chuva leve", 63: "Chuva", 65: "Chuva forte", 80: "Pancadas leves", 81: "Pancadas de chuva", 82: "Pancadas fortes", 95: "Trovoada" };

  async function atualizarClima() {
    const tempEl = document.getElementById("vivo-temp");
    const descEl = document.getElementById("vivo-clima-desc");
    const localEl = document.getElementById("vivo-clima-local");
    try {
      const cache = JSON.parse(localStorage.getItem("canivete:clima") || "null");
      if (cache && Date.now() - cache.quando < 30 * 60 * 1000) {
        tempEl.textContent = cache.temp;
        descEl.textContent = cache.descricao;
        localEl.textContent = cache.local;
        return;
      }
    } catch (e) { /* segue para a consulta */ }
    descEl.textContent = "Clima";
    localEl.textContent = "consultando…";
    try {
      let latitude, longitude, local;
      const salvo = JSON.parse(localStorage.getItem("canivete:local") || "null");
      if (salvo) {
        ({ latitude, longitude, local } = salvo);
      } else {
        const geo = await (await fetch(
          "https://geocoding-api.open-meteo.com/v1/search?count=1&language=pt&name=" +
          encodeURIComponent("São Gonçalo"))).json();
        const lugar = geo.results[0];
        latitude = lugar.latitude;
        longitude = lugar.longitude;
        local = lugar.name + " · " + (lugar.admin1 || "RJ");
      }
      const dados = await (await fetch(
        "https://api.open-meteo.com/v1/forecast?latitude=" + latitude + "&longitude=" + longitude +
        "&current=temperature_2m,apparent_temperature,weather_code,uv_index&timezone=auto")).json();
      const atual = dados.current;
      const uv = Math.round(atual.uv_index || 0);
      const nivelUv = uv >= 11 ? "extremo" : uv >= 8 ? "muito alto" : uv >= 6 ? "alto" : uv >= 3 ? "moderado" : "baixo";
      const temp = Math.round(atual.temperature_2m) + "°";
      const descricao = DESCRICOES_CLIMA[atual.weather_code] || "Tempo variável";
      const detalhe = local + " · sensação " + Math.round(atual.apparent_temperature) + "° · UV " + uv + " " + nivelUv + " · Open-Meteo";
      tempEl.textContent = temp;
      descEl.textContent = descricao;
      localEl.textContent = detalhe;
      localStorage.setItem("canivete:clima", JSON.stringify({
        temp, descricao, local: detalhe, quando: Date.now(),
      }));
    } catch (e) {
      localEl.textContent = "sem conexão para consultar · toque para tentar de novo";
    }
  }
  document.getElementById("vivo-clima").addEventListener("click", () => {
    localStorage.removeItem("canivete:clima");
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (posicao) => {
          localStorage.setItem("canivete:local", JSON.stringify({
            latitude: posicao.coords.latitude,
            longitude: posicao.coords.longitude,
            local: "Sua localização",
          }));
          atualizarClima();
        },
        () => atualizarClima(),
        { timeout: 6000 }
      );
    } else {
      atualizarClima();
    }
  });
  atualizarClima();

  desenharCategorias();
  desenharGrade();

  const inicial = FERRAMENTAS.find((f) => "#" + f.id === location.hash);
  if (inicial) abrirFerramenta(inicial);

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => { /* PWA é opcional */ });
  }
})();
