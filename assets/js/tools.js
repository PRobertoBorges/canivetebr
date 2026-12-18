/* CaniveteBR — registro das ferramentas. Cada ferramenta é um objeto
   { id, nome, categoria, tipo: "local"|"online", descricao, icone, montar(el, ctx) }.
   Para adicionar uma ferramenta nova, basta acrescentar um objeto à lista. */
(function (global) {
  "use strict";
  const L = global.CaniveteLogic;

  const ICONES = {
    cep: '<path d="M12 21s-7-5.6-7-11a7 7 0 1 1 14 0c0 5.4-7 11-7 11z"/><circle cx="12" cy="10" r="2.6"/>',
    pix: '<rect x="5" y="5" width="14" height="14" rx="3" transform="rotate(45 12 12)"/><circle cx="12" cy="12" r="2"/>',
    moeda: '<circle cx="12" cy="12" r="9"/><path d="M12 6v12M15.5 8.5c-.7-1-2-1.5-3.5-1.5-2 0-3.4 1.1-3.4 2.6 0 3.6 7 1.9 7 4.8 0 1.5-1.5 2.6-3.6 2.6-1.6 0-3-.6-3.7-1.7"/>',
    clima: '<path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 8.6 4.5 4.5 0 0 0 7 18z"/><path d="M8 21h.01M12 21h.01M16 21h.01"/>',
    senha: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 1 1 8 0v3"/><circle cx="12" cy="15.5" r="1.4"/>',
    conversor: '<path d="M7 4v13M7 17l-3-3M7 17l3-3M17 20V7M17 7l-3 3M17 7l3 3"/>',
    porcentagem: '<path d="M19 5 5 19"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>',
    juros: '<path d="M4 20V10M10 20V4M16 20v-8M21 20H3"/>',
    imc: '<path d="M12 20s-7-4.3-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.7-9 9-9 9z"/>',
    relogio: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
    nota: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h6M9 16h6"/>',
    lista: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3.5 6 1.2 1.2L7 4.9M3.5 12l1.2 1.2L7 10.9M3.5 18l1.2 1.2L7 16.9"/>',
    texto: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
    codigo: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4"/>',
    rede: '<rect x="9" y="3" width="6" height="6" rx="1.5"/><rect x="3" y="15" width="6" height="6" rx="1.5"/><rect x="15" y="15" width="6" height="6" rx="1.5"/><path d="M12 9v3M6 15v-2a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v2"/>',
    data: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
    sorteio: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.3"/><circle cx="15" cy="15" r="1.3"/><circle cx="15" cy="9" r="1.3"/><circle cx="9" cy="15" r="1.3"/>',
    whatsapp: '<path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z"/><path d="M9 9.5c.5 2.5 3 5 5.5 5.5l1-1.5 2.5 1c-.3 1.6-1.4 2.5-3 2.3C10.6 16.2 7.8 13.4 7.2 9 7 7.4 7.9 6.3 9.5 6L10.5 8.5z"/>',
  };

  function icone(nome) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (ICONES[nome] || ICONES.codigo) + "</svg>";
  }

  function campo(id, rotulo, tipo, atributos, ajuda) {
    return '<div class="campo"><label for="' + id + '">' + rotulo +
      (ajuda ? ' <span class="ajuda">' + ajuda + "</span>" : "") +
      '</label><input id="' + id + '" type="' + tipo + '" ' + (atributos || "") + "></div>";
  }

  function mostrarErro(el, mensagem) {
    el.innerHTML = "";
    const p = document.createElement("p");
    p.className = "erro";
    p.textContent = mensagem;
    el.appendChild(p);
  }

  function botaoCopiar(ctx, obterTexto, rotulo) {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "botao secundario";
    botao.textContent = rotulo || "Copiar resultado";
    botao.addEventListener("click", () => ctx.copiar(obterTexto()));
    return botao;
  }

  const FERRAMENTAS = [
    {
      id: "cep", nome: "Buscar CEP", categoria: "Brasil", tipo: "online", icone: "cep",
      descricao: "Endereço completo a partir do CEP, consultando o ViaCEP.",
      montar(el, ctx) {
        el.innerHTML =
          campo("cep-valor", "CEP", "text", 'inputmode="numeric" placeholder="Ex.: 24000-000" maxlength="9"') +
          '<div class="botoes"><button class="botao" id="cep-buscar" type="button">Buscar endereço</button></div>' +
          '<div class="resultado" id="cep-resultado"></div>' +
          '<p class="fonte">Fonte: viacep.com.br. Só o CEP digitado é enviado na consulta.</p>';
        const resultado = el.querySelector("#cep-resultado");
        async function buscar() {
          const cep = el.querySelector("#cep-valor").value.replace(/\D/g, "");
          if (cep.length !== 8) return mostrarErro(resultado, "Digite um CEP com 8 números.");
          resultado.textContent = "Consultando…";
          try {
            const resposta = await fetch("https://viacep.com.br/ws/" + cep + "/json/");
            const dados = await resposta.json();
            if (dados.erro) return mostrarErro(resultado, "CEP não encontrado.");
            resultado.innerHTML = "";
            const dl = document.createElement("dl");
            [["Logradouro", dados.logradouro], ["Bairro", dados.bairro],
             ["Cidade/UF", dados.localidade + "/" + dados.uf], ["CEP", dados.cep],
             ["DDD", dados.ddd]].forEach(([rotulo, valor]) => {
              if (!valor) return;
              const dt = document.createElement("dt"); dt.textContent = rotulo;
              const dd = document.createElement("dd"); dd.textContent = valor;
              dl.append(dt, dd);
            });
            resultado.appendChild(dl);
          } catch (e) {
            mostrarErro(resultado, "Não consegui consultar agora. Verifique sua conexão e tente de novo.");
          }
        }
        el.querySelector("#cep-buscar").addEventListener("click", buscar);
        el.querySelector("#cep-valor").addEventListener("keydown", (e) => { if (e.key === "Enter") buscar(); });
      },
    },
    {
      id: "pix", nome: "Pix copia e cola", categoria: "Brasil", tipo: "local", icone: "pix",
      descricao: "Gera o código Pix para receber, sem sair do aparelho. Sua chave não é enviada a ninguém.",
      montar(el, ctx) {
        el.innerHTML =
          campo("pix-chave", "Chave Pix", "text", 'placeholder="CPF, e-mail, telefone ou chave aleatória"') +
          '<div class="linha-campos">' +
          campo("pix-nome", "Seu nome", "text", 'placeholder="Como aparece no banco"') +
          campo("pix-cidade", "Cidade", "text", 'placeholder="Ex.: São Gonçalo"') +
          "</div>" +
          '<div class="linha-campos">' +
          campo("pix-valor", "Valor (R$)", "number", 'min="0" step="0.01" placeholder="Opcional"') +
          campo("pix-descricao", "Descrição", "text", 'placeholder="Opcional" maxlength="40"') +
          "</div>" +
          '<div class="botoes"><button class="botao" id="pix-gerar" type="button">Gerar código Pix</button></div>' +
          '<div class="resultado" id="pix-resultado"></div>';
        const resultado = el.querySelector("#pix-resultado");
        el.querySelector("#pix-gerar").addEventListener("click", () => {
          try {
            const codigo = L.gerarPixCopiaECola({
              chave: el.querySelector("#pix-chave").value,
              nome: el.querySelector("#pix-nome").value,
              cidade: el.querySelector("#pix-cidade").value,
              valor: el.querySelector("#pix-valor").value,
              descricao: el.querySelector("#pix-descricao").value,
            });
            resultado.innerHTML = "";
            const p = document.createElement("p");
            p.className = "mono";
            p.textContent = codigo;
            const botoes = document.createElement("div");
            botoes.className = "botoes";
            botoes.appendChild(botaoCopiar(ctx, () => codigo, "Copiar código Pix"));
            resultado.append(p, botoes);
          } catch (e) { mostrarErro(resultado, e.message); }
        });
      },
    },
    {
      id: "cotacao", nome: "Cotação e câmbio", categoria: "Brasil", tipo: "online", icone: "moeda",
      descricao: "Dólar, euro e bitcoin em reais, com conversor rápido.",
      montar(el, ctx) {
        el.innerHTML =
          '<div class="resultado" id="cotacao-resultado">Consultando cotações…</div>' +
          '<div class="linha-campos" style="margin-top:16px">' +
          campo("cotacao-valor", "Valor", "number", 'min="0" step="any" value="100"') +
          '<div class="campo"><label for="cotacao-moeda">Moeda</label><select id="cotacao-moeda">' +
          '<option value="USD">Dólar (USD)</option><option value="EUR">Euro (EUR)</option><option value="BTC">Bitcoin (BTC)</option>' +
          "</select></div></div>" +
          '<div class="resultado" id="cotacao-conversao"></div>' +
          '<p class="fonte">Fonte: economia.awesomeapi.com.br (AwesomeAPI). Cotação comercial, sem taxas do seu banco.</p>';
        const resultado = el.querySelector("#cotacao-resultado");
        const conversao = el.querySelector("#cotacao-conversao");
        const taxas = {};
        function converter() {
          const moeda = el.querySelector("#cotacao-moeda").value;
          const valor = Number(el.querySelector("#cotacao-valor").value);
          if (!taxas[moeda] || !Number.isFinite(valor)) { conversao.textContent = ""; return; }
          conversao.innerHTML = "";
          const p = document.createElement("p");
          p.innerHTML = "<strong></strong> equivalem a <span class='grande'></span>";
          p.querySelector("strong").textContent = valor.toLocaleString("pt-BR") + " " + moeda;
          p.querySelector(".grande").textContent = L.formatarMoeda(valor * taxas[moeda]);
          conversao.appendChild(p);
        }
        fetch("https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL,BTC-BRL")
          .then((r) => r.json())
          .then((dados) => {
            const nomes = { USD: "Dólar", EUR: "Euro", BTC: "Bitcoin" };
            resultado.innerHTML = "";
            const dl = document.createElement("dl");
            Object.keys(nomes).forEach((moeda) => {
              const item = dados[moeda + "BRL"];
              if (!item) return;
              taxas[moeda] = Number(item.bid);
              const dt = document.createElement("dt"); dt.textContent = nomes[moeda] + " (" + moeda + ")";
              const dd = document.createElement("dd");
              dd.textContent = L.formatarMoeda(taxas[moeda]) +
                "  (" + (Number(item.pctChange) >= 0 ? "+" : "") + Number(item.pctChange).toLocaleString("pt-BR") + "% hoje)";
              dl.append(dt, dd);
            });
            resultado.appendChild(dl);
            converter();
          })
          .catch(() => mostrarErro(resultado, "Não consegui consultar as cotações agora. Verifique sua conexão."));
        el.querySelector("#cotacao-valor").addEventListener("input", converter);
        el.querySelector("#cotacao-moeda").addEventListener("change", converter);
      },
    },
    {
      id: "clima", nome: "Clima da cidade", categoria: "Brasil", tipo: "online", icone: "clima",
      descricao: "Temperatura atual e previsão de 5 dias pelo Open-Meteo.",
      montar(el, ctx) {
        el.innerHTML =
          campo("clima-cidade", "Cidade", "text", 'placeholder="Ex.: Cataguases"') +
          '<div class="botoes"><button class="botao" id="clima-buscar" type="button">Ver clima</button></div>' +
          '<div class="resultado" id="clima-resultado"></div>' +
          '<p class="fonte">Fonte: open-meteo.com. Só o nome da cidade é enviado na consulta.</p>';
        const resultado = el.querySelector("#clima-resultado");
        const descricoes = { 0: "Céu limpo", 1: "Quase limpo", 2: "Parcialmente nublado", 3: "Nublado", 45: "Neblina", 48: "Neblina", 51: "Garoa leve", 53: "Garoa", 55: "Garoa forte", 61: "Chuva leve", 63: "Chuva", 65: "Chuva forte", 80: "Pancadas leves", 81: "Pancadas de chuva", 82: "Pancadas fortes", 95: "Trovoada" };
        async function buscar() {
          const cidade = el.querySelector("#clima-cidade").value.trim();
          if (!cidade) return mostrarErro(resultado, "Digite o nome da cidade.");
          resultado.textContent = "Consultando…";
          try {
            const geo = await (await fetch("https://geocoding-api.open-meteo.com/v1/search?count=1&language=pt&name=" + encodeURIComponent(cidade))).json();
            if (!geo.results || !geo.results.length) return mostrarErro(resultado, "Cidade não encontrada.");
            const lugar = geo.results[0];
            const url = "https://api.open-meteo.com/v1/forecast?latitude=" + lugar.latitude +
              "&longitude=" + lugar.longitude +
              "&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m" +
              "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
              "&timezone=auto&forecast_days=5";
            const dados = await (await fetch(url)).json();
            resultado.innerHTML = "";
            const titulo = document.createElement("p");
            titulo.innerHTML = "<strong></strong> — <span class='grande'></span>";
            titulo.querySelector("strong").textContent = lugar.name + (lugar.admin1 ? "/" + lugar.admin1 : "");
            titulo.querySelector(".grande").textContent = Math.round(dados.current.temperature_2m) + "°C";
            const detalhe = document.createElement("p");
            detalhe.textContent = (descricoes[dados.current.weather_code] || "Tempo variável") +
              " · umidade " + dados.current.relative_humidity_2m + "% · vento " +
              Math.round(dados.current.wind_speed_10m) + " km/h";
            const dl = document.createElement("dl");
            dados.daily.time.forEach((dia, i) => {
              const dt = document.createElement("dt");
              dt.textContent = new Date(dia + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });
              const dd = document.createElement("dd");
              dd.textContent = Math.round(dados.daily.temperature_2m_min[i]) + "° a " +
                Math.round(dados.daily.temperature_2m_max[i]) + "°C · " +
                (descricoes[dados.daily.weather_code[i]] || "") +
                " · chuva " + (dados.daily.precipitation_probability_max[i] ?? 0) + "%";
              dl.append(dt, dd);
            });
            resultado.append(titulo, detalhe, dl);
          } catch (e) {
            mostrarErro(resultado, "Não consegui consultar o clima agora. Verifique sua conexão.");
          }
        }
        el.querySelector("#clima-buscar").addEventListener("click", buscar);
        el.querySelector("#clima-cidade").addEventListener("keydown", (e) => { if (e.key === "Enter") buscar(); });
      },
    },
    {
      id: "whatsapp", nome: "Link de WhatsApp", categoria: "Brasil", tipo: "local", icone: "whatsapp",
      descricao: "Gera link wa.me com mensagem pronta, para compartilhar sem salvar contato.",
      montar(el, ctx) {
        el.innerHTML =
          campo("wa-numero", "Número com DDD", "tel", 'placeholder="Ex.: 21 98267-7752"') +
          campo("wa-mensagem", "Mensagem (opcional)", "text", 'placeholder="Ex.: Olá! Vim pelo seu anúncio."') +
          '<div class="botoes"><button class="botao" id="wa-gerar" type="button">Gerar link</button></div>' +
          '<div class="resultado" id="wa-resultado"></div>';
        const resultado = el.querySelector("#wa-resultado");
        el.querySelector("#wa-gerar").addEventListener("click", () => {
          let numero = el.querySelector("#wa-numero").value.replace(/\D/g, "");
          if (numero.length === 10 || numero.length === 11) numero = "55" + numero;
          if (numero.length < 12 || numero.length > 13) {
            return mostrarErro(resultado, "Confira o número: DDD + número, com ou sem o 55 do Brasil.");
          }
          const mensagem = el.querySelector("#wa-mensagem").value.trim();
          const link = "https://wa.me/" + numero + (mensagem ? "?text=" + encodeURIComponent(mensagem) : "");
          resultado.innerHTML = "";
          const p = document.createElement("p");
          p.className = "mono";
          p.textContent = link;
          const botoes = document.createElement("div");
          botoes.className = "botoes";
          botoes.appendChild(botaoCopiar(ctx, () => link, "Copiar link"));
          const abrir = document.createElement("a");
          abrir.className = "botao secundario";
          abrir.style.textDecoration = "none";
          abrir.href = link; abrir.target = "_blank"; abrir.rel = "noopener";
          abrir.textContent = "Abrir conversa";
          botoes.appendChild(abrir);
          resultado.append(p, botoes);
        });
      },
    },
    {
      id: "senha", nome: "Gerador de senha", categoria: "Dia a dia", tipo: "local", icone: "senha",
      descricao: "Senha forte gerada com a criptografia do próprio aparelho. Nada sai daqui.",
      montar(el, ctx) {
        el.innerHTML =
          '<div class="campo"><label for="senha-tamanho">Tamanho: <span id="senha-tamanho-valor">16</span> caracteres</label>' +
          '<input id="senha-tamanho" type="range" min="8" max="40" value="16"></div>' +
          '<div class="opcoes">' +
          '<label><input type="checkbox" id="senha-min" checked> minúsculas</label>' +
          '<label><input type="checkbox" id="senha-mai" checked> MAIÚSCULAS</label>' +
          '<label><input type="checkbox" id="senha-num" checked> números</label>' +
          '<label><input type="checkbox" id="senha-sim" checked> símbolos</label></div>' +
          '<div class="botoes"><button class="botao" id="senha-gerar" type="button">Gerar senha</button></div>' +
          '<div class="resultado" id="senha-resultado"></div>';
        const resultado = el.querySelector("#senha-resultado");
        const tamanho = el.querySelector("#senha-tamanho");
        tamanho.addEventListener("input", () => {
          el.querySelector("#senha-tamanho-valor").textContent = tamanho.value;
        });
        function gerar() {
          try {
            const { senha, entropiaBits } = L.gerarSenha(tamanho.value, {
              minusculas: el.querySelector("#senha-min").checked,
              maiusculas: el.querySelector("#senha-mai").checked,
              numeros: el.querySelector("#senha-num").checked,
              simbolos: el.querySelector("#senha-sim").checked,
            });
            const forca = entropiaBits >= 90 ? "excelente" : entropiaBits >= 65 ? "forte" : entropiaBits >= 45 ? "razoável" : "fraca";
            resultado.innerHTML = "";
            const p = document.createElement("p");
            p.className = "mono grande";
            p.style.fontSize = "1.25rem";
            p.textContent = senha;
            const info = document.createElement("p");
            info.textContent = "Força estimada: " + forca + " (" + entropiaBits + " bits de entropia). Guarde num gerenciador de senhas.";
            const botoes = document.createElement("div");
            botoes.className = "botoes";
            botoes.appendChild(botaoCopiar(ctx, () => senha, "Copiar senha"));
            resultado.append(p, info, botoes);
          } catch (e) { mostrarErro(resultado, e.message); }
        }
        el.querySelector("#senha-gerar").addEventListener("click", gerar);
        gerar();
      },
    },
    {
      id: "conversor", nome: "Conversor de unidades", categoria: "Dia a dia", tipo: "local", icone: "conversor",
      descricao: "Comprimento, massa, dados de TI, tempo, área, volume e temperatura.",
      montar(el, ctx) {
        const categorias = Object.keys(L.UNIDADES)
          .map((chave) => '<option value="' + chave + '">' + L.UNIDADES[chave].rotulo + "</option>").join("");
        el.innerHTML =
          '<div class="linha-campos">' +
          '<div class="campo"><label for="conv-categoria">Categoria</label><select id="conv-categoria">' +
          categorias + '<option value="temperatura">Temperatura</option></select></div>' +
          campo("conv-valor", "Valor", "number", 'step="any" value="1"') +
          "</div>" +
          '<div class="linha-campos">' +
          '<div class="campo"><label for="conv-de">De</label><select id="conv-de"></select></div>' +
          '<div class="campo"><label for="conv-para">Para</label><select id="conv-para"></select></div>' +
          "</div>" +
          '<div class="resultado" id="conv-resultado"></div>';
        const categoria = el.querySelector("#conv-categoria");
        const de = el.querySelector("#conv-de");
        const para = el.querySelector("#conv-para");
        const resultado = el.querySelector("#conv-resultado");
        function preencher() {
          const unidades = categoria.value === "temperatura"
            ? ["C", "F", "K"] : Object.keys(L.UNIDADES[categoria.value].fatores);
          [de, para].forEach((select) => {
            select.innerHTML = unidades.map((u) => '<option value="' + u + '">' + u + "</option>").join("");
          });
          para.selectedIndex = Math.min(1, unidades.length - 1);
          converter();
        }
        function converter() {
          try {
            const valor = el.querySelector("#conv-valor").value;
            const convertido = categoria.value === "temperatura"
              ? L.converterTemperatura(valor, de.value, para.value)
              : L.converterUnidade(categoria.value, valor, de.value, para.value);
            resultado.innerHTML = "";
            const p = document.createElement("p");
            p.innerHTML = "<span class='grande'></span>";
            p.querySelector(".grande").textContent =
              L.formatarNumero(Number(valor)) + " " + de.value + " = " + L.formatarNumero(convertido) + " " + para.value;
            resultado.appendChild(p);
          } catch (e) { mostrarErro(resultado, e.message); }
        }
        categoria.addEventListener("change", preencher);
        [de, para].forEach((s) => s.addEventListener("change", converter));
        el.querySelector("#conv-valor").addEventListener("input", converter);
        preencher();
      },
    },
    {
      id: "porcentagem", nome: "Porcentagem", categoria: "Dinheiro", tipo: "local", icone: "porcentagem",
      descricao: "Quanto é X% de um valor, quanto um valor representa e variação percentual.",
      montar(el, ctx) {
        el.innerHTML =
          '<div class="campo"><label for="pct-modo">O que você quer calcular?</label><select id="pct-modo">' +
          '<option value="de">Quanto é X% de um valor</option>' +
          '<option value="representa">Um valor representa quantos % de outro</option>' +
          '<option value="variacao">Variação percentual entre dois valores</option></select></div>' +
          '<div class="linha-campos">' +
          campo("pct-a", "Primeiro valor", "number", 'step="any" placeholder="Ex.: 15"') +
          campo("pct-b", "Segundo valor", "number", 'step="any" placeholder="Ex.: 200"') +
          "</div>" +
          '<div class="resultado" id="pct-resultado"></div>';
        const resultado = el.querySelector("#pct-resultado");
        function calcular() {
          const modo = el.querySelector("#pct-modo").value;
          const a = el.querySelector("#pct-a").value;
          const b = el.querySelector("#pct-b").value;
          if (a === "" || b === "") { resultado.textContent = ""; return; }
          try {
            const valor = L.porcentagem(modo, a, b);
            const texto = modo === "de"
              ? a + "% de " + L.formatarNumero(Number(b)) + " = " + L.formatarNumero(valor, 2)
              : modo === "representa"
                ? L.formatarNumero(Number(a)) + " é " + L.formatarNumero(valor, 2) + "% de " + L.formatarNumero(Number(b))
                : "De " + L.formatarNumero(Number(a)) + " para " + L.formatarNumero(Number(b)) + ": " +
                  (valor >= 0 ? "+" : "") + L.formatarNumero(valor, 2) + "%";
            resultado.innerHTML = "";
            const p = document.createElement("p");
            p.innerHTML = "<span class='grande'></span>";
            p.querySelector(".grande").textContent = texto;
            resultado.appendChild(p);
          } catch (e) { mostrarErro(resultado, e.message); }
        }
        ["#pct-modo", "#pct-a", "#pct-b"].forEach((seletor) =>
          el.querySelector(seletor).addEventListener("input", calcular));
      },
    },
    {
      id: "juros", nome: "Juros compostos", categoria: "Dinheiro", tipo: "local", icone: "juros",
      descricao: "Simule investimentos com aporte mensal e taxa anual.",
      montar(el, ctx) {
        el.innerHTML =
          '<div class="linha-campos">' +
          campo("juros-inicial", "Valor inicial (R$)", "number", 'min="0" step="any" value="1000"') +
          campo("juros-aporte", "Aporte mensal (R$)", "number", 'min="0" step="any" value="300"') +
          "</div>" +
          '<div class="linha-campos">' +
          campo("juros-taxa", "Taxa ao ano (%)", "number", 'step="any" value="10.5"') +
          campo("juros-anos", "Período (anos)", "number", 'min="0" step="any" value="5"') +
          "</div>" +
          '<div class="resultado" id="juros-resultado"></div>' +
          '<p class="fonte">Simulação simples, sem impostos nem taxas. Não é recomendação de investimento.</p>';
        const resultado = el.querySelector("#juros-resultado");
        function calcular() {
          try {
            const r = L.jurosCompostos(
              el.querySelector("#juros-inicial").value,
              el.querySelector("#juros-aporte").value,
              el.querySelector("#juros-taxa").value,
              Number(el.querySelector("#juros-anos").value) * 12
            );
            resultado.innerHTML = "";
            const dl = document.createElement("dl");
            [["Total acumulado", L.formatarMoeda(r.saldo)],
             ["Total investido do bolso", L.formatarMoeda(r.investido)],
             ["Juros ganhos", L.formatarMoeda(r.juros)],
             ["Taxa mensal equivalente", L.formatarNumero(r.taxaMensalPercentual, 3) + "%"]]
              .forEach(([rotulo, valor]) => {
                const dt = document.createElement("dt"); dt.textContent = rotulo;
                const dd = document.createElement("dd"); dd.textContent = valor;
                dl.append(dt, dd);
              });
            resultado.appendChild(dl);
          } catch (e) { mostrarErro(resultado, e.message); }
        }
        el.querySelectorAll("input").forEach((input) => input.addEventListener("input", calcular));
        calcular();
      },
    },
    {
      id: "imc", nome: "IMC", categoria: "Saúde e tempo", tipo: "local", icone: "imc",
      descricao: "Índice de massa corporal e faixa correspondente.",
      montar(el, ctx) {
        el.innerHTML =
          '<div class="linha-campos">' +
          campo("imc-peso", "Peso (kg)", "number", 'min="0" step="any" placeholder="Ex.: 80"') +
          campo("imc-altura", "Altura (m)", "number", 'min="0" step="any" placeholder="Ex.: 1,75"') +
          "</div>" +
          '<div class="resultado" id="imc-resultado"></div>' +
          '<p class="fonte">O IMC é uma referência geral e não substitui avaliação médica.</p>';
        const resultado = el.querySelector("#imc-resultado");
        function calcular() {
          const peso = el.querySelector("#imc-peso").value;
          const altura = el.querySelector("#imc-altura").value.replace(",", ".");
          if (!peso || !altura) { resultado.textContent = ""; return; }
          try {
            const r = L.imc(peso, altura);
            resultado.innerHTML = "";
            const p = document.createElement("p");
            p.innerHTML = "Seu IMC é <span class='grande'></span> — <strong></strong>";
            p.querySelector(".grande").textContent = L.formatarNumero(r.valor, 1);
            p.querySelector("strong").textContent = r.faixa;
            resultado.appendChild(p);
          } catch (e) { mostrarErro(resultado, e.message); }
        }
        el.querySelectorAll("input").forEach((input) => input.addEventListener("input", calcular));
      },
    },
    {
      id: "cronometro", nome: "Cronômetro e timer", categoria: "Saúde e tempo", tipo: "local", icone: "relogio",
      descricao: "Cronômetro com voltas e temporizador com aviso sonoro.",
      montar(el, ctx) {
        el.innerHTML =
          '<p class="relogio" id="crono-display">00:00,0</p>' +
          '<div class="botoes">' +
          '<button class="botao" id="crono-alternar" type="button">Iniciar</button>' +
          '<button class="botao secundario" id="crono-volta" type="button">Volta</button>' +
          '<button class="botao secundario" id="crono-zerar" type="button">Zerar</button></div>' +
          '<ul class="lista-itens" id="crono-voltas"></ul>' +
          '<hr style="border:0;border-top:1px solid var(--borda);margin:26px 0">' +
          '<div class="linha-campos">' +
          campo("timer-minutos", "Timer (minutos)", "number", 'min="0" step="any" value="5"') +
          "</div>" +
          '<div class="botoes"><button class="botao" id="timer-iniciar" type="button">Iniciar timer</button>' +
          '<button class="botao secundario" id="timer-parar" type="button">Parar</button></div>' +
          '<div class="resultado" id="timer-resultado"></div>';
        const display = el.querySelector("#crono-display");
        const botao = el.querySelector("#crono-alternar");
        let inicio = 0, acumulado = 0, rodando = false, quadro = 0, numeroVolta = 0;
        function formatar(ms) {
          const total = Math.floor(ms / 100);
          const decimos = total % 10;
          const segundos = Math.floor(total / 10) % 60;
          const minutos = Math.floor(total / 600);
          return String(minutos).padStart(2, "0") + ":" + String(segundos).padStart(2, "0") + "," + decimos;
        }
        function atualizar() {
          display.textContent = formatar(acumulado + (rodando ? performance.now() - inicio : 0));
          if (rodando) quadro = requestAnimationFrame(atualizar);
        }
        botao.addEventListener("click", () => {
          if (rodando) {
            acumulado += performance.now() - inicio;
            rodando = false;
            cancelAnimationFrame(quadro);
            botao.textContent = "Continuar";
          } else {
            inicio = performance.now();
            rodando = true;
            botao.textContent = "Pausar";
            atualizar();
          }
          atualizar();
        });
        el.querySelector("#crono-volta").addEventListener("click", () => {
          numeroVolta++;
          const li = document.createElement("li");
          const span = document.createElement("span");
          span.textContent = "Volta " + numeroVolta + " — " + display.textContent;
          li.appendChild(span);
          el.querySelector("#crono-voltas").prepend(li);
        });
        el.querySelector("#crono-zerar").addEventListener("click", () => {
          rodando = false; acumulado = 0; numeroVolta = 0;
          cancelAnimationFrame(quadro);
          botao.textContent = "Iniciar";
          el.querySelector("#crono-voltas").innerHTML = "";
          atualizar();
        });
        let timerId = 0;
        const timerResultado = el.querySelector("#timer-resultado");
        el.querySelector("#timer-iniciar").addEventListener("click", () => {
          const minutos = Number(el.querySelector("#timer-minutos").value);
          if (!(minutos > 0)) return mostrarErro(timerResultado, "Informe os minutos do timer.");
          clearInterval(timerId);
          let restante = Math.round(minutos * 60);
          timerResultado.textContent = "Timer rodando: " + restante + "s restantes.";
          timerId = setInterval(() => {
            restante--;
            if (restante <= 0) {
              clearInterval(timerId);
              timerResultado.innerHTML = "<p class='grande'>Tempo esgotado!</p>";
              try {
                const audio = new (window.AudioContext || window.webkitAudioContext)();
                [0, 0.35, 0.7].forEach((atraso) => {
                  const oscilador = audio.createOscillator();
                  oscilador.frequency.value = 880;
                  oscilador.connect(audio.destination);
                  oscilador.start(audio.currentTime + atraso);
                  oscilador.stop(audio.currentTime + atraso + 0.25);
                });
              } catch (e) { /* sem áudio, o aviso visual já apareceu */ }
            } else {
              timerResultado.textContent = "Timer rodando: " + restante + "s restantes.";
            }
          }, 1000);
        });
        el.querySelector("#timer-parar").addEventListener("click", () => {
          clearInterval(timerId);
          timerResultado.textContent = "Timer parado.";
        });
        ctx.aoSair(() => { cancelAnimationFrame(quadro); clearInterval(timerId); });
      },
    },
    {
      id: "notas", nome: "Bloco de notas", categoria: "Dia a dia", tipo: "local", icone: "nota",
      descricao: "Anotações salvas automaticamente neste aparelho.",
      montar(el, ctx) {
        el.innerHTML =
          '<div class="campo"><label for="notas-texto">Suas notas <span class="ajuda">(salva sozinho, só neste aparelho)</span></label>' +
          '<textarea id="notas-texto" placeholder="Escreva aqui…"></textarea></div>' +
          '<div class="botoes"><button class="botao secundario" id="notas-copiar" type="button">Copiar tudo</button>' +
          '<button class="botao secundario" id="notas-apagar" type="button">Apagar notas</button></div>' +
          '<p class="fonte" id="notas-status"></p>';
        const area = el.querySelector("#notas-texto");
        const status = el.querySelector("#notas-status");
        area.value = localStorage.getItem("canivete:notas") || "";
        let espera = 0;
        area.addEventListener("input", () => {
          status.textContent = "Salvando…";
          clearTimeout(espera);
          espera = setTimeout(() => {
            localStorage.setItem("canivete:notas", area.value);
            status.textContent = "Salvo neste aparelho às " + new Date().toLocaleTimeString("pt-BR") + ".";
          }, 400);
        });
        el.querySelector("#notas-copiar").addEventListener("click", () => ctx.copiar(area.value));
        el.querySelector("#notas-apagar").addEventListener("click", () => {
          area.value = "";
          localStorage.removeItem("canivete:notas");
          status.textContent = "Notas apagadas.";
        });
      },
    },
    {
      id: "lista", nome: "Lista de compras e tarefas", categoria: "Dia a dia", tipo: "local", icone: "lista",
      descricao: "Lista simples com itens marcáveis, salva neste aparelho.",
      montar(el, ctx) {
        el.innerHTML =
          '<div class="linha-campos">' +
          campo("lista-novo", "Novo item", "text", 'placeholder="Ex.: café, leite, ligar pro banco…"') +
          "</div>" +
          '<div class="botoes"><button class="botao" id="lista-adicionar" type="button">Adicionar</button>' +
          '<button class="botao secundario" id="lista-limpar" type="button">Remover concluídos</button></div>' +
          '<ul class="lista-itens" id="lista-itens"></ul>';
        const entrada = el.querySelector("#lista-novo");
        const lista = el.querySelector("#lista-itens");
        let itens = [];
        try { itens = JSON.parse(localStorage.getItem("canivete:lista") || "[]"); } catch (e) { itens = []; }
        function salvar() { localStorage.setItem("canivete:lista", JSON.stringify(itens)); }
        function desenhar() {
          lista.innerHTML = "";
          itens.forEach((item, indice) => {
            const li = document.createElement("li");
            if (item.feito) li.className = "feito";
            const caixa = document.createElement("input");
            caixa.type = "checkbox";
            caixa.checked = item.feito;
            caixa.setAttribute("aria-label", "Marcar como feito");
            caixa.addEventListener("change", () => { item.feito = caixa.checked; salvar(); desenhar(); });
            const span = document.createElement("span");
            span.textContent = item.texto;
            const remover = document.createElement("button");
            remover.type = "button";
            remover.className = "remover";
            remover.textContent = "remover";
            remover.addEventListener("click", () => { itens.splice(indice, 1); salvar(); desenhar(); });
            li.append(caixa, span, remover);
            lista.appendChild(li);
          });
        }
        function adicionar() {
          const texto = entrada.value.trim();
          if (!texto) return;
          itens.push({ texto, feito: false });
          entrada.value = "";
          salvar(); desenhar();
          entrada.focus();
        }
        el.querySelector("#lista-adicionar").addEventListener("click", adicionar);
        entrada.addEventListener("keydown", (e) => { if (e.key === "Enter") adicionar(); });
        el.querySelector("#lista-limpar").addEventListener("click", () => {
          itens = itens.filter((item) => !item.feito);
          salvar(); desenhar();
        });
        desenhar();
      },
    },
    {
      id: "texto", nome: "Ferramentas de texto", categoria: "Texto e TI", tipo: "local", icone: "texto",
      descricao: "Contar palavras, mudar caixa, remover acentos e limpar espaços.",
      montar(el, ctx) {
        el.innerHTML =
          '<div class="campo"><label for="texto-entrada">Texto</label>' +
          '<textarea id="texto-entrada" placeholder="Cole ou digite o texto aqui…"></textarea></div>' +
          '<div class="botoes">' +
          '<button class="botao secundario" data-acao="maiusculas" type="button">MAIÚSCULAS</button>' +
          '<button class="botao secundario" data-acao="minusculas" type="button">minúsculas</button>' +
          '<button class="botao secundario" data-acao="titulo" type="button">Primeira Letra Maiúscula</button>' +
          '<button class="botao secundario" data-acao="acentos" type="button">Remover acentos</button>' +
          '<button class="botao secundario" data-acao="espacos" type="button">Limpar espaços</button>' +
          '<button class="botao secundario" id="texto-copiar" type="button">Copiar</button></div>' +
          '<div class="resultado" id="texto-resultado"></div>';
        const area = el.querySelector("#texto-entrada");
        const resultado = el.querySelector("#texto-resultado");
        function analisar() {
          const a = L.analisarTexto(area.value);
          resultado.innerHTML = "";
          const dl = document.createElement("dl");
          [["Palavras", a.palavras], ["Caracteres", a.caracteres],
           ["Caracteres sem espaços", a.caracteresSemEspacos], ["Frases", a.frases],
           ["Linhas", a.linhas],
           ["Tempo de leitura", a.tempoLeituraMin < 1 ? "menos de 1 min" : Math.ceil(a.tempoLeituraMin) + " min"]]
            .forEach(([rotulo, valor]) => {
              const dt = document.createElement("dt"); dt.textContent = rotulo;
              const dd = document.createElement("dd"); dd.textContent = valor;
              dl.append(dt, dd);
            });
          resultado.appendChild(dl);
        }
        area.addEventListener("input", analisar);
        el.querySelectorAll("[data-acao]").forEach((botao) => {
          botao.addEventListener("click", () => {
            const acao = botao.getAttribute("data-acao");
            if (acao === "maiusculas") area.value = area.value.toUpperCase();
            if (acao === "minusculas") area.value = area.value.toLowerCase();
            if (acao === "titulo") area.value = area.value.toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase());
            if (acao === "acentos") area.value = L.removerAcentos(area.value);
            if (acao === "espacos") area.value = area.value.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
            analisar();
          });
        });
        el.querySelector("#texto-copiar").addEventListener("click", () => ctx.copiar(area.value));
        analisar();
      },
    },
    {
      id: "codigo", nome: "Base64, URL, UUID e hash", categoria: "Texto e TI", tipo: "local", icone: "codigo",
      descricao: "Codificar e decodificar texto, gerar UUID e hash SHA-256, tudo local.",
      montar(el, ctx) {
        el.innerHTML =
          '<div class="campo"><label for="codigo-entrada">Texto</label>' +
          '<textarea id="codigo-entrada" placeholder="Texto para codificar, decodificar ou gerar hash…"></textarea></div>' +
          '<div class="botoes">' +
          '<button class="botao secundario" data-acao="b64e" type="button">Texto → Base64</button>' +
          '<button class="botao secundario" data-acao="b64d" type="button">Base64 → texto</button>' +
          '<button class="botao secundario" data-acao="urle" type="button">Codificar URL</button>' +
          '<button class="botao secundario" data-acao="urld" type="button">Decodificar URL</button>' +
          '<button class="botao secundario" data-acao="sha" type="button">Hash SHA-256</button>' +
          '<button class="botao secundario" data-acao="uuid" type="button">Gerar UUID</button></div>' +
          '<div class="resultado" id="codigo-resultado"></div>';
        const area = el.querySelector("#codigo-entrada");
        const resultado = el.querySelector("#codigo-resultado");
        function mostrar(texto) {
          resultado.innerHTML = "";
          const p = document.createElement("p");
          p.className = "mono";
          p.textContent = texto;
          const botoes = document.createElement("div");
          botoes.className = "botoes";
          botoes.appendChild(botaoCopiar(ctx, () => texto));
          resultado.append(p, botoes);
        }
        el.querySelectorAll("[data-acao]").forEach((botao) => {
          botao.addEventListener("click", async () => {
            const acao = botao.getAttribute("data-acao");
            try {
              if (acao === "b64e") mostrar(L.base64Codificar(area.value));
              if (acao === "b64d") mostrar(L.base64Decodificar(area.value));
              if (acao === "urle") mostrar(encodeURIComponent(area.value));
              if (acao === "urld") mostrar(decodeURIComponent(area.value.trim()));
              if (acao === "uuid") mostrar(crypto.randomUUID());
              if (acao === "sha") {
                const resumo = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(area.value));
                mostrar(Array.from(new Uint8Array(resumo)).map((b) => b.toString(16).padStart(2, "0")).join(""));
              }
            } catch (e) {
              mostrarErro(resultado, "Não consegui converter: confira se o texto está no formato esperado.");
            }
          });
        });
      },
    },
    {
      id: "subrede", nome: "Calculadora de sub-rede", categoria: "Texto e TI", tipo: "local", icone: "rede",
      descricao: "Rede, broadcast, máscara e hosts a partir de IP e prefixo CIDR.",
      montar(el, ctx) {
        el.innerHTML =
          '<div class="linha-campos">' +
          campo("rede-ip", "Endereço IP", "text", 'placeholder="Ex.: 192.168.10.12"') +
          campo("rede-prefixo", "Prefixo (CIDR)", "number", 'min="0" max="32" value="24"') +
          "</div>" +
          '<div class="resultado" id="rede-resultado"></div>';
        const resultado = el.querySelector("#rede-resultado");
        function calcular() {
          const ip = el.querySelector("#rede-ip").value.trim();
          if (!ip) { resultado.textContent = ""; return; }
          try {
            const r = L.calcularSubRede(ip, el.querySelector("#rede-prefixo").value);
            resultado.innerHTML = "";
            const dl = document.createElement("dl");
            [["Endereço de rede", r.rede], ["Broadcast", r.broadcast],
             ["Máscara", r.mascara], ["Primeiro host", r.primeiroHost],
             ["Último host", r.ultimoHost],
             ["Hosts utilizáveis", L.formatarNumero(r.hostsUtilizaveis, 0)],
             ["Total de endereços", L.formatarNumero(r.totalEnderecos, 0)]]
              .forEach(([rotulo, valor]) => {
                const dt = document.createElement("dt"); dt.textContent = rotulo;
                const dd = document.createElement("dd"); dd.textContent = valor;
                dl.append(dt, dd);
              });
            resultado.appendChild(dl);
          } catch (e) { mostrarErro(resultado, e.message); }
        }
        el.querySelectorAll("input").forEach((input) => input.addEventListener("input", calcular));
      },
    },
    {
      id: "datas", nome: "Calculadora de datas e idade", categoria: "Saúde e tempo", tipo: "local", icone: "data",
      descricao: "Idade exata, dias entre datas e somar ou subtrair dias.",
      montar(el, ctx) {
        el.innerHTML =
          '<div class="linha-campos">' +
          campo("data-inicial", "Data inicial / nascimento", "date", "") +
          campo("data-final", "Data final (opcional)", "date", "") +
          "</div>" +
          campo("data-somar", "Somar dias à data inicial (pode ser negativo)", "number", 'step="1" placeholder="Ex.: 30"') +
          '<div class="resultado" id="data-resultado"></div>';
        const resultado = el.querySelector("#data-resultado");
        function calcular() {
          const inicial = el.querySelector("#data-inicial").value;
          if (!inicial) { resultado.textContent = ""; return; }
          try {
            const linhas = [["Idade hoje", L.idadeEm(inicial) + " anos"]];
            const final = el.querySelector("#data-final").value;
            if (final) linhas.push(["Dias entre as datas", L.formatarNumero(Math.abs(L.diasEntre(inicial, final)), 0) + " dias"]);
            const somar = el.querySelector("#data-somar").value;
            if (somar !== "") {
              linhas.push(["Data inicial " + (Number(somar) >= 0 ? "+" : "") + somar + " dias",
                L.somarDias(inicial, somar).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" })]);
            }
            resultado.innerHTML = "";
            const dl = document.createElement("dl");
            linhas.forEach(([rotulo, valor]) => {
              const dt = document.createElement("dt"); dt.textContent = rotulo;
              const dd = document.createElement("dd"); dd.textContent = valor;
              dl.append(dt, dd);
            });
            resultado.appendChild(dl);
          } catch (e) { mostrarErro(resultado, e.message); }
        }
        el.querySelectorAll("input").forEach((input) => input.addEventListener("input", calcular));
      },
    },
    {
      id: "sorteio", nome: "Sorteador", categoria: "Dia a dia", tipo: "local", icone: "sorteio",
      descricao: "Sortear um nome de uma lista ou um número num intervalo.",
      montar(el, ctx) {
        el.innerHTML =
          '<div class="campo"><label for="sorteio-nomes">Nomes ou itens <span class="ajuda">(um por linha)</span></label>' +
          '<textarea id="sorteio-nomes" placeholder="Helena&#10;Heitor&#10;Aline&#10;Paulo"></textarea></div>' +
          '<div class="botoes"><button class="botao" id="sorteio-nome" type="button">Sortear nome</button></div>' +
          '<hr style="border:0;border-top:1px solid var(--borda);margin:26px 0">' +
          '<div class="linha-campos">' +
          campo("sorteio-min", "Número mínimo", "number", 'step="1" value="1"') +
          campo("sorteio-max", "Número máximo", "number", 'step="1" value="100"') +
          "</div>" +
          '<div class="botoes"><button class="botao" id="sorteio-numero" type="button">Sortear número</button></div>' +
          '<div class="resultado" id="sorteio-resultado"></div>';
        const resultado = el.querySelector("#sorteio-resultado");
        function indiceSeguro(total) {
          const bytes = new Uint32Array(1);
          crypto.getRandomValues(bytes);
          return bytes[0] % total;
        }
        function mostrar(texto) {
          resultado.innerHTML = "";
          const p = document.createElement("p");
          p.innerHTML = "Sorteado: <span class='grande'></span>";
          p.querySelector(".grande").textContent = texto;
          resultado.appendChild(p);
        }
        el.querySelector("#sorteio-nome").addEventListener("click", () => {
          const nomes = el.querySelector("#sorteio-nomes").value.split("\n").map((n) => n.trim()).filter(Boolean);
          if (!nomes.length) return mostrarErro(resultado, "Escreva pelo menos um nome, um por linha.");
          mostrar(nomes[indiceSeguro(nomes.length)]);
        });
        el.querySelector("#sorteio-numero").addEventListener("click", () => {
          const min = Math.ceil(Number(el.querySelector("#sorteio-min").value));
          const max = Math.floor(Number(el.querySelector("#sorteio-max").value));
          if (!Number.isFinite(min) || !Number.isFinite(max) || max < min) {
            return mostrarErro(resultado, "Confira o intervalo: o máximo precisa ser maior ou igual ao mínimo.");
          }
          mostrar(String(min + indiceSeguro(max - min + 1)));
        });
      },
    },
  ];

  global.CaniveteTools = { FERRAMENTAS, icone };
})(window);
