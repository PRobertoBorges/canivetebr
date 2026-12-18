/* CaniveteBR — ferramentas adicionais (v0.3.0), registradas no mesmo catálogo. */
(function (global) {
  "use strict";
  const L = global.CaniveteLogic;
  const FERRAMENTAS = global.CaniveteTools.FERRAMENTAS;

  const scriptsCarregados = {};
  function carregarScript(caminho, globalEsperado) {
    if (global[globalEsperado]) return Promise.resolve();
    if (!scriptsCarregados[caminho]) {
      scriptsCarregados[caminho] = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = caminho;
        script.onload = resolve;
        script.onerror = () => reject(new Error("Não consegui carregar o componente."));
        document.head.appendChild(script);
      });
    }
    return scriptsCarregados[caminho];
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

  function mostrarTextoCopiavel(el, ctx, texto, rotuloBotao) {
    el.innerHTML = "";
    const p = document.createElement("p");
    p.className = "mono";
    p.textContent = texto;
    const botoes = document.createElement("div");
    botoes.className = "botoes";
    botoes.appendChild(botaoCopiar(ctx, () => texto, rotuloBotao));
    if (/^https?:\/\//i.test(texto)) {
      const abrir = document.createElement("a");
      abrir.className = "botao secundario";
      abrir.style.textDecoration = "none";
      abrir.href = texto;
      abrir.target = "_blank";
      abrir.rel = "noopener noreferrer";
      abrir.textContent = "Abrir link";
      botoes.appendChild(abrir);
    }
    el.append(p, botoes);
  }

  FERRAMENTAS.push(
    {
      id: "qr-gerador", nome: "Gerador de QR Code", categoria: "Brasil", tipo: "local", icone: "codigo",
      descricao: "QR Code de texto, link, Wi-Fi ou Pix, gerado no aparelho e baixável em PNG.",
      montar(el, ctx) {
        el.innerHTML =
          '<div class="campo"><label for="qr-tipo">Tipo</label><select id="qr-tipo">' +
          '<option value="texto">Texto ou link</option>' +
          '<option value="wifi">Wi-Fi</option>' +
          '<option value="whatsapp">WhatsApp</option></select></div>' +
          '<div id="qr-campos-texto">' +
          '<div class="campo"><label for="qr-texto">Conteúdo</label>' +
          '<textarea id="qr-texto" placeholder="Ex.: https://2hborges.uk ou qualquer texto"></textarea></div></div>' +
          '<div id="qr-campos-wifi" hidden>' +
          campo("qr-wifi-nome", "Nome da rede (SSID)", "text", 'placeholder="Ex.: Casa Borges"') +
          campo("qr-wifi-senha", "Senha da rede", "text", 'placeholder="Senha do Wi-Fi"') +
          '<div class="opcoes"><label><input type="checkbox" id="qr-wifi-aberta"> rede sem senha</label></div></div>' +
          '<div id="qr-campos-whatsapp" hidden>' +
          campo("qr-wa-numero", "Número com DDD", "tel", 'placeholder="Ex.: 21 98267-7752"') +
          campo("qr-wa-mensagem", "Mensagem (opcional)", "text", "") + "</div>" +
          '<div class="botoes"><button class="botao" id="qr-gerar" type="button">Gerar QR Code</button></div>' +
          '<div class="resultado" id="qr-resultado"></div>';
        const tipo = el.querySelector("#qr-tipo");
        const resultado = el.querySelector("#qr-resultado");
        tipo.addEventListener("change", () => {
          el.querySelector("#qr-campos-texto").hidden = tipo.value !== "texto";
          el.querySelector("#qr-campos-wifi").hidden = tipo.value !== "wifi";
          el.querySelector("#qr-campos-whatsapp").hidden = tipo.value !== "whatsapp";
        });
        function conteudo() {
          if (tipo.value === "wifi") {
            const nome = el.querySelector("#qr-wifi-nome").value.trim();
            const senha = el.querySelector("#qr-wifi-senha").value;
            const aberta = el.querySelector("#qr-wifi-aberta").checked;
            if (!nome) throw new Error("Informe o nome da rede.");
            const escapar = (t) => t.replace(/([\\;,":])/g, "\\$1");
            return "WIFI:T:" + (aberta ? "nopass" : "WPA") + ";S:" + escapar(nome) +
              (aberta ? "" : ";P:" + escapar(senha)) + ";;";
          }
          if (tipo.value === "whatsapp") {
            let numero = el.querySelector("#qr-wa-numero").value.replace(/\D/g, "");
            if (numero.length === 10 || numero.length === 11) numero = "55" + numero;
            if (numero.length < 12) throw new Error("Confira o número com DDD.");
            const mensagem = el.querySelector("#qr-wa-mensagem").value.trim();
            return "https://wa.me/" + numero + (mensagem ? "?text=" + encodeURIComponent(mensagem) : "");
          }
          const texto = el.querySelector("#qr-texto").value.trim();
          if (!texto) throw new Error("Escreva o conteúdo do QR Code.");
          return texto;
        }
        el.querySelector("#qr-gerar").addEventListener("click", async () => {
          try {
            const texto = conteudo();
            await carregarScript("assets/vendor/qrcode.js", "qrcode");
            const qr = global.qrcode(0, "M");
            qr.addData(texto);
            qr.make();
            const modulos = qr.getModuleCount();
            const escala = Math.max(4, Math.floor(512 / modulos));
            const margem = escala * 4;
            const tamanho = modulos * escala + margem * 2;
            const canvas = document.createElement("canvas");
            canvas.width = tamanho;
            canvas.height = tamanho;
            const desenho = canvas.getContext("2d");
            desenho.fillStyle = "#ffffff";
            desenho.fillRect(0, 0, tamanho, tamanho);
            desenho.fillStyle = "#000000";
            for (let linha = 0; linha < modulos; linha++) {
              for (let coluna = 0; coluna < modulos; coluna++) {
                if (qr.isDark(linha, coluna)) {
                  desenho.fillRect(margem + coluna * escala, margem + linha * escala, escala, escala);
                }
              }
            }
            canvas.style.maxWidth = "320px";
            canvas.style.width = "100%";
            canvas.style.borderRadius = "12px";
            resultado.innerHTML = "";
            const botoes = document.createElement("div");
            botoes.className = "botoes";
            const baixar = document.createElement("a");
            baixar.className = "botao secundario";
            baixar.style.textDecoration = "none";
            baixar.href = canvas.toDataURL("image/png");
            baixar.download = "qr-code.png";
            baixar.textContent = "Baixar PNG";
            botoes.append(baixar, botaoCopiar(ctx, () => texto, "Copiar conteúdo"));
            resultado.append(canvas, botoes);
          } catch (e) {
            mostrarErro(resultado, e.message || "Não consegui gerar o QR Code. Texto longo demais?");
          }
        });
      },
    },
    {
      id: "qr-leitor", nome: "Leitor de QR Code", categoria: "Brasil", tipo: "local", icone: "cep",
      descricao: "Leia QR Code pela câmera ou de uma imagem, sem enviar nada para a internet.",
      montar(el, ctx) {
        el.innerHTML =
          '<div class="botoes">' +
          '<button class="botao" id="qr-camera" type="button">Abrir câmera</button>' +
          '<label class="botao secundario" style="cursor:pointer">Ler de imagem' +
          '<input id="qr-arquivo" type="file" accept="image/*" hidden></label>' +
          '<button class="botao secundario" id="qr-parar" type="button" hidden>Parar câmera</button></div>' +
          '<video id="qr-video" playsinline muted hidden style="width:100%;max-width:480px;border-radius:14px;margin-top:16px"></video>' +
          '<div class="resultado" id="qr-leitura"></div>' +
          '<p class="fonte">A câmera só liga quando você toca em "Abrir câmera" e a leitura acontece no aparelho.</p>';
        const resultado = el.querySelector("#qr-leitura");
        const video = el.querySelector("#qr-video");
        const botaoParar = el.querySelector("#qr-parar");
        let stream = null;
        let animacao = 0;

        async function decodificarCanvas(canvas) {
          if ("BarcodeDetector" in global) {
            try {
              const detector = new global.BarcodeDetector({ formats: ["qr_code"] });
              const achados = await detector.detect(canvas);
              if (achados.length) return achados[0].rawValue;
              return null;
            } catch (e) { /* cai para o jsQR */ }
          }
          await carregarScript("assets/vendor/jsQR.js", "jsQR");
          const contexto = canvas.getContext("2d", { willReadFrequently: true });
          const imagem = contexto.getImageData(0, 0, canvas.width, canvas.height);
          const achado = global.jsQR(imagem.data, canvas.width, canvas.height);
          return achado ? achado.data : null;
        }

        function pararCamera() {
          cancelAnimationFrame(animacao);
          if (stream) stream.getTracks().forEach((trilha) => trilha.stop());
          stream = null;
          video.hidden = true;
          botaoParar.hidden = true;
        }
        ctx.aoSair(pararCamera);
        botaoParar.addEventListener("click", pararCamera);

        el.querySelector("#qr-camera").addEventListener("click", async () => {
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: "environment" }, audio: false,
            });
            video.srcObject = stream;
            video.hidden = false;
            botaoParar.hidden = false;
            await video.play();
            resultado.textContent = "Aponte a câmera para o QR Code…";
            const canvas = document.createElement("canvas");
            const procurar = async () => {
              if (!stream) return;
              if (video.videoWidth) {
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                canvas.getContext("2d").drawImage(video, 0, 0);
                const texto = await decodificarCanvas(canvas);
                if (texto) {
                  pararCamera();
                  mostrarTextoCopiavel(resultado, ctx, texto, "Copiar conteúdo");
                  return;
                }
              }
              animacao = requestAnimationFrame(procurar);
            };
            procurar();
          } catch (e) {
            mostrarErro(resultado, "Não consegui abrir a câmera. Verifique a permissão do navegador ou use \"Ler de imagem\".");
          }
        });

        el.querySelector("#qr-arquivo").addEventListener("change", async (evento) => {
          const arquivo = evento.target.files[0];
          if (!arquivo) return;
          resultado.textContent = "Lendo imagem…";
          try {
            const bitmap = await createImageBitmap(arquivo);
            const canvas = document.createElement("canvas");
            canvas.width = bitmap.width;
            canvas.height = bitmap.height;
            canvas.getContext("2d").drawImage(bitmap, 0, 0);
            const texto = await decodificarCanvas(canvas);
            if (texto) mostrarTextoCopiavel(resultado, ctx, texto, "Copiar conteúdo");
            else mostrarErro(resultado, "Nenhum QR Code encontrado nessa imagem.");
          } catch (e) {
            mostrarErro(resultado, "Não consegui ler essa imagem.");
          }
        });
      },
    },
    {
      id: "radios", nome: "Rádios do RJ e Rock", categoria: "Brasil", tipo: "online", icone: "clima",
      descricao: "Rádios do Rio de Janeiro e rádios de rock do Brasil, sem sertanejo, pagode e funk.",
      montar(el, ctx) {
        el.innerHTML =
          '<div class="temas-filtros" role="group" aria-label="Filtrar rádios">' +
          '<button type="button" class="filtro ativo" data-filtro="rj">Rádios do RJ</button>' +
          '<button type="button" class="filtro" data-filtro="rock">Rock</button>' +
          '<button type="button" class="filtro" data-filtro="favoritas">★ Favoritas</button></div>' +
          '<div class="resultado" id="radio-agora"></div>' +
          '<ul class="lista-itens" id="radio-lista"></ul>' +
          '<p class="fonte">Catálogo: radio-browser.info (comunitário). O áudio vem direto da emissora; ' +
          'sertanejo, pagode e funk são filtrados fora. Algumas emissoras podem sair do ar sem aviso.</p>';
        const lista = el.querySelector("#radio-lista");
        const agora = el.querySelector("#radio-agora");
        const audio = new Audio();
        audio.preload = "none";
        let tocando = null;
        let filtro = "rj";
        const cache = {};

        function lerFavoritas() {
          try { return JSON.parse(localStorage.getItem("canivete:radios-favoritas") || "[]"); }
          catch (e) { return []; }
        }
        function salvarFavoritas(favoritas) {
          localStorage.setItem("canivete:radios-favoritas", JSON.stringify(favoritas));
        }

        const EXCLUIDOS = /sertanejo|pagode|funk/i;
        function aceita(estacao) {
          const texto = (estacao.name + " " + (estacao.tags || "")).toLowerCase();
          if (EXCLUIDOS.test(texto)) return false;
          return /^https:\/\//i.test(estacao.url_resolved || "");
        }

        async function buscar(tipo) {
          if (cache[tipo]) return cache[tipo];
          const consulta = tipo === "rj"
            ? "country=Brazil&state=" + encodeURIComponent("Rio de Janeiro")
            : "country=Brazil&tag=rock";
          const url = "https://de1.api.radio-browser.info/json/stations/search?" + consulta +
            "&hidebroken=true&order=clickcount&reverse=true&limit=60";
          const resposta = await fetch(url);
          const dados = await resposta.json();
          const filtradas = dados.filter(aceita).slice(0, 30);
          cache[tipo] = filtradas;
          return filtradas;
        }

        function desenhar(estacoes) {
          const favoritas = lerFavoritas();
          lista.innerHTML = "";
          if (!estacoes.length) {
            lista.innerHTML = "<li><span>Nenhuma rádio aqui ainda. Favorite com a estrela.</span></li>";
            return;
          }
          estacoes.forEach((estacao) => {
            const li = document.createElement("li");
            const tocar = document.createElement("button");
            tocar.type = "button";
            tocar.className = "botao secundario";
            tocar.textContent = tocando === estacao.stationuuid ? "⏸ Pausar" : "▶ Ouvir";
            tocar.addEventListener("click", () => {
              if (tocando === estacao.stationuuid) {
                audio.pause();
                tocando = null;
                agora.textContent = "Pausado.";
              } else {
                audio.src = estacao.url_resolved;
                audio.play().catch(() => {
                  agora.innerHTML = "";
                  const p = document.createElement("p");
                  p.className = "erro";
                  p.textContent = "Essa emissora não respondeu agora. Tente outra.";
                  agora.appendChild(p);
                });
                tocando = estacao.stationuuid;
                agora.innerHTML = "";
                const p = document.createElement("p");
                p.innerHTML = "Tocando: <strong></strong>";
                p.querySelector("strong").textContent = estacao.name.trim();
                agora.appendChild(p);
              }
              desenhar(estacoes);
            });
            const span = document.createElement("span");
            const nome = document.createElement("strong");
            nome.textContent = estacao.name.trim();
            const detalhe = document.createElement("small");
            detalhe.style.display = "block";
            detalhe.style.color = "var(--texto-suave)";
            detalhe.textContent = [estacao.state, estacao.tags].filter(Boolean).join(" · ").slice(0, 90);
            span.append(nome, detalhe);
            const estrela = document.createElement("button");
            estrela.type = "button";
            estrela.className = "favorito" + (favoritas.some((f) => f.stationuuid === estacao.stationuuid) ? " marcado" : "");
            estrela.textContent = favoritas.some((f) => f.stationuuid === estacao.stationuuid) ? "★" : "☆";
            estrela.setAttribute("aria-label", "Favoritar " + estacao.name);
            estrela.addEventListener("click", () => {
              let atuais = lerFavoritas();
              if (atuais.some((f) => f.stationuuid === estacao.stationuuid)) {
                atuais = atuais.filter((f) => f.stationuuid !== estacao.stationuuid);
              } else {
                atuais.push({
                  stationuuid: estacao.stationuuid, name: estacao.name,
                  state: estacao.state, tags: estacao.tags, url_resolved: estacao.url_resolved,
                });
              }
              salvarFavoritas(atuais);
              if (filtro === "favoritas") desenhar(atuais);
              else desenhar(estacoes);
            });
            li.append(tocar, span, estrela);
            lista.appendChild(li);
          });
        }

        async function carregar() {
          lista.innerHTML = "<li><span>Buscando rádios…</span></li>";
          try {
            if (filtro === "favoritas") desenhar(lerFavoritas());
            else desenhar(await buscar(filtro));
          } catch (e) {
            lista.innerHTML = "";
            const li = document.createElement("li");
            const span = document.createElement("span");
            span.className = "erro";
            span.textContent = "Não consegui buscar as rádios agora. Verifique sua conexão.";
            li.appendChild(span);
            lista.appendChild(li);
          }
        }
        el.querySelectorAll("[data-filtro]").forEach((botao) => {
          botao.addEventListener("click", () => {
            filtro = botao.getAttribute("data-filtro");
            el.querySelectorAll("[data-filtro]").forEach((b) => b.classList.toggle("ativo", b === botao));
            carregar();
          });
        });
        ctx.aoSair(() => { audio.pause(); audio.src = ""; });
        carregar();
      },
    },
    {
      id: "remover-fundo", nome: "Remover fundo de imagem", categoria: "Dia a dia", tipo: "local", icone: "nota",
      descricao: "Tira o fundo sólido de logos e produtos e baixa em PNG transparente, tudo no aparelho.",
      montar(el, ctx) {
        el.innerHTML =
          '<div class="campo"><label for="fundo-arquivo">Imagem <span class="ajuda">(funciona melhor com fundo de uma cor só)</span></label>' +
          '<input id="fundo-arquivo" type="file" accept="image/*"></div>' +
          '<div class="campo"><label for="fundo-tolerancia">Tolerância: <span id="fundo-tolerancia-valor">32</span></label>' +
          '<input id="fundo-tolerancia" type="range" min="5" max="90" value="32"></div>' +
          '<div class="botoes"><button class="botao" id="fundo-remover" type="button">Remover fundo</button></div>' +
          '<div class="resultado" id="fundo-resultado"></div>' +
          '<p class="fonte">A imagem não sai do seu aparelho. Para fotos com fundo complexo, o resultado é parcial — ajuste a tolerância.</p>';
        const resultado = el.querySelector("#fundo-resultado");
        const tolerancia = el.querySelector("#fundo-tolerancia");
        tolerancia.addEventListener("input", () => {
          el.querySelector("#fundo-tolerancia-valor").textContent = tolerancia.value;
        });
        el.querySelector("#fundo-remover").addEventListener("click", async () => {
          const arquivo = el.querySelector("#fundo-arquivo").files[0];
          if (!arquivo) return mostrarErro(resultado, "Escolha uma imagem primeiro.");
          resultado.textContent = "Processando…";
          try {
            const bitmap = await createImageBitmap(arquivo);
            const escala = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
            const largura = Math.round(bitmap.width * escala);
            const altura = Math.round(bitmap.height * escala);
            const canvas = document.createElement("canvas");
            canvas.width = largura;
            canvas.height = altura;
            const contexto = canvas.getContext("2d", { willReadFrequently: true });
            contexto.drawImage(bitmap, 0, 0, largura, altura);
            const imagem = contexto.getImageData(0, 0, largura, altura);
            const dados = imagem.data;
            // Cor do fundo: média dos quatro cantos.
            const cantos = [0, (largura - 1) * 4, (altura - 1) * largura * 4,
              ((altura - 1) * largura + largura - 1) * 4];
            const fundo = [0, 1, 2].map((canal) =>
              cantos.reduce((soma, indice) => soma + dados[indice + canal], 0) / 4);
            const limite = Number(tolerancia.value);
            // Preenchimento a partir das bordas: só remove fundo conectado à borda,
            // preservando áreas da mesma cor dentro do objeto.
            const visitado = new Uint8Array(largura * altura);
            const fila = [];
            const empurrar = (x, y) => {
              const posicao = y * largura + x;
              if (visitado[posicao]) return;
              const i = posicao * 4;
              const distancia = Math.sqrt(
                (dados[i] - fundo[0]) ** 2 + (dados[i + 1] - fundo[1]) ** 2 + (dados[i + 2] - fundo[2]) ** 2);
              if (distancia <= limite) {
                visitado[posicao] = 1;
                fila.push(posicao);
              }
            };
            for (let x = 0; x < largura; x++) { empurrar(x, 0); empurrar(x, altura - 1); }
            for (let y = 0; y < altura; y++) { empurrar(0, y); empurrar(largura - 1, y); }
            while (fila.length) {
              const posicao = fila.pop();
              const x = posicao % largura;
              const y = Math.floor(posicao / largura);
              dados[posicao * 4 + 3] = 0;
              if (x > 0) empurrar(x - 1, y);
              if (x < largura - 1) empurrar(x + 1, y);
              if (y > 0) empurrar(x, y - 1);
              if (y < altura - 1) empurrar(x, y + 1);
            }
            contexto.putImageData(imagem, 0, 0);
            canvas.style.maxWidth = "100%";
            canvas.style.borderRadius = "12px";
            canvas.style.background =
              "repeating-conic-gradient(#d8d8d8 0% 25%, #ffffff 0% 50%) 0 0/24px 24px";
            resultado.innerHTML = "";
            const botoes = document.createElement("div");
            botoes.className = "botoes";
            const baixar = document.createElement("a");
            baixar.className = "botao secundario";
            baixar.style.textDecoration = "none";
            baixar.href = canvas.toDataURL("image/png");
            baixar.download = "sem-fundo.png";
            baixar.textContent = "Baixar PNG transparente";
            botoes.appendChild(baixar);
            resultado.append(canvas, botoes);
          } catch (e) {
            mostrarErro(resultado, "Não consegui processar essa imagem.");
          }
        });
      },
    }
  );

  FERRAMENTAS.push(
    {
      id: "receitas", nome: "Receitas", categoria: "Dia a dia", tipo: "online", icone: "lista",
      descricao: "Busque receitas por nome ou ingrediente, com foto, ingredientes e preparo.",
      montar(el, ctx) {
        el.innerHTML =
          '<div class="grade-campos">' +
          campo("receita-busca", "Buscar receita", "search", 'placeholder="Ex.: chicken, pasta, cake"') +
          '<div class="campo"><label for="receita-ingrediente">Ou por ingrediente</label>' +
          '<input id="receita-ingrediente" type="search" placeholder="Ex.: egg, cheese, potato"></div></div>' +
          '<div class="botoes"><button class="botao" id="receita-procurar" type="button">Procurar</button>' +
          '<button class="botao secundario" id="receita-aleatoria" type="button">Surpreenda-me</button></div>' +
          '<div class="resultado" id="receita-resultado"></div>' +
          '<p class="fonte">Fonte: TheMealDB (receitas em inglês; os botões traduzem a busca no Google Tradutor se quiser).</p>';
        const resultado = el.querySelector("#receita-resultado");

        function mostrarReceita(receita) {
          resultado.innerHTML = "";
          const titulo = document.createElement("h2");
          titulo.textContent = receita.strMeal;
          const meta = document.createElement("p");
          meta.className = "fonte";
          meta.textContent = [receita.strCategory, receita.strArea].filter(Boolean).join(" · ");
          const foto = document.createElement("img");
          foto.src = receita.strMealThumb;
          foto.alt = receita.strMeal;
          foto.style.cssText = "width:100%;max-width:420px;border-radius:14px;display:block";
          const ingredientesTitulo = document.createElement("h3");
          ingredientesTitulo.textContent = "Ingredientes";
          const lista = document.createElement("ul");
          for (let i = 1; i <= 20; i++) {
            const ingrediente = receita["strIngredient" + i];
            if (!ingrediente || !ingrediente.trim()) continue;
            const medida = (receita["strMeasure" + i] || "").trim();
            const item = document.createElement("li");
            item.textContent = (medida ? medida + " — " : "") + ingrediente.trim();
            lista.appendChild(item);
          }
          const preparoTitulo = document.createElement("h3");
          preparoTitulo.textContent = "Preparo";
          const preparo = document.createElement("p");
          preparo.style.whiteSpace = "pre-wrap";
          preparo.textContent = receita.strInstructions;
          resultado.append(titulo, meta, foto, ingredientesTitulo, lista, preparoTitulo, preparo);
          if (receita.strYoutube) {
            const botoes = document.createElement("div");
            botoes.className = "botoes";
            const video = document.createElement("a");
            video.className = "botao secundario";
            video.style.textDecoration = "none";
            video.href = receita.strYoutube;
            video.target = "_blank";
            video.rel = "noopener noreferrer";
            video.textContent = "Ver vídeo no YouTube";
            botoes.appendChild(video);
            resultado.appendChild(botoes);
          }
        }

        function mostrarLista(receitas) {
          resultado.innerHTML = "";
          if (!receitas || !receitas.length) {
            mostrarErro(resultado, "Nenhuma receita encontrada. Tente em inglês (ex.: chicken).");
            return;
          }
          const lista = document.createElement("ul");
          lista.className = "lista-itens";
          receitas.slice(0, 15).forEach((receita) => {
            const li = document.createElement("li");
            const foto = document.createElement("img");
            foto.src = receita.strMealThumb + "/preview";
            foto.alt = "";
            foto.style.cssText = "width:56px;height:56px;object-fit:cover;border-radius:10px";
            const span = document.createElement("span");
            span.textContent = receita.strMeal;
            const abrir = document.createElement("button");
            abrir.type = "button";
            abrir.className = "botao secundario";
            abrir.textContent = "Abrir";
            abrir.addEventListener("click", async () => {
              resultado.textContent = "Carregando receita…";
              try {
                const dados = await (await fetch(
                  "https://www.themealdb.com/api/json/v1/1/lookup.php?i=" + receita.idMeal)).json();
                mostrarReceita(dados.meals[0]);
              } catch (e) {
                mostrarErro(resultado, "Não consegui carregar a receita agora.");
              }
            });
            li.append(foto, span, abrir);
            lista.appendChild(li);
          });
          resultado.appendChild(lista);
        }

        el.querySelector("#receita-procurar").addEventListener("click", async () => {
          const nome = el.querySelector("#receita-busca").value.trim();
          const ingrediente = el.querySelector("#receita-ingrediente").value.trim();
          if (!nome && !ingrediente) return mostrarErro(resultado, "Digite uma receita ou um ingrediente.");
          resultado.textContent = "Procurando…";
          try {
            const url = nome
              ? "https://www.themealdb.com/api/json/v1/1/search.php?s=" + encodeURIComponent(nome)
              : "https://www.themealdb.com/api/json/v1/1/filter.php?i=" + encodeURIComponent(ingrediente);
            const dados = await (await fetch(url)).json();
            mostrarLista(dados.meals);
          } catch (e) {
            mostrarErro(resultado, "Não consegui consultar as receitas agora.");
          }
        });
        el.querySelector("#receita-aleatoria").addEventListener("click", async () => {
          resultado.textContent = "Sorteando receita…";
          try {
            const dados = await (await fetch("https://www.themealdb.com/api/json/v1/1/random.php")).json();
            mostrarReceita(dados.meals[0]);
          } catch (e) {
            mostrarErro(resultado, "Não consegui sortear uma receita agora.");
          }
        });
      },
    },
    {
      id: "rastreio", nome: "Rastrear encomendas", categoria: "Brasil", tipo: "online", icone: "cep",
      descricao: "Guarde códigos e abra o rastreio oficial dos Correios e transportadoras.",
      montar(el, ctx) {
        el.innerHTML =
          campo("rastreio-codigo", "Código de rastreio", "text", 'placeholder="Ex.: AA123456789BR"') +
          '<div class="campo"><label for="rastreio-transportadora">Transportadora</label>' +
          '<select id="rastreio-transportadora">' +
          '<option value="correios">Correios</option>' +
          '<option value="jadlog">Jadlog</option>' +
          '<option value="loggi">Loggi</option>' +
          '<option value="azul">Azul Cargo</option>' +
          '<option value="total">Total Express</option>' +
          '<option value="shopee">Shopee</option>' +
          '<option value="mercadolivre">Mercado Livre</option></select></div>' +
          '<div class="botoes"><button class="botao" id="rastreio-abrir" type="button">Rastrear no site oficial</button>' +
          '<button class="botao secundario" id="rastreio-salvar" type="button">Salvar código</button></div>' +
          '<div class="resultado" id="rastreio-resultado"></div>' +
          '<h3>Códigos salvos</h3><ul class="lista-itens" id="rastreio-lista"></ul>' +
          '<p class="fonte">O rastreio abre no site oficial da transportadora (sem intermediários que pedem cadastro).</p>';
        const resultado = el.querySelector("#rastreio-resultado");
        const lista = el.querySelector("#rastreio-lista");

        function urlRastreio(transportadora, codigo) {
          const c = encodeURIComponent(codigo);
          const urls = {
            correios: "https://rastreamento.correios.com.br/app/index.php?objetos=" + c,
            jadlog: "https://www.jadlog.com.br/jadlog/tracking?cte=" + c,
            loggi: "https://www.loggi.com/rastreador/" + c,
            azul: "https://www.azulcargoexpress.com.br/Rastreio/RastreioAWB?awb=" + c,
            total: "https://totalexpress.com.br/rastrear-pedido/?codigo=" + c,
            shopee: "https://shopee.com.br/user/purchase/",
            mercadolivre: "https://myaccount.mercadolivre.com.br/my_purchases/list",
          };
          return urls[transportadora];
        }
        function lerSalvos() {
          try { return JSON.parse(localStorage.getItem("canivete:rastreios") || "[]"); }
          catch (e) { return []; }
        }
        function desenharSalvos() {
          const salvos = lerSalvos();
          lista.innerHTML = "";
          if (!salvos.length) {
            lista.innerHTML = "<li><span>Nenhum código salvo ainda.</span></li>";
            return;
          }
          salvos.forEach((item, indice) => {
            const li = document.createElement("li");
            const span = document.createElement("span");
            span.innerHTML = "<strong></strong> <small></small>";
            span.querySelector("strong").textContent = item.codigo;
            span.querySelector("small").textContent = "(" + item.transportadora + ")";
            const abrir = document.createElement("a");
            abrir.className = "botao secundario";
            abrir.style.textDecoration = "none";
            abrir.href = urlRastreio(item.transportadora, item.codigo);
            abrir.target = "_blank";
            abrir.rel = "noopener noreferrer";
            abrir.textContent = "Rastrear";
            const remover = document.createElement("button");
            remover.type = "button";
            remover.className = "remover";
            remover.textContent = "×";
            remover.setAttribute("aria-label", "Remover " + item.codigo);
            remover.addEventListener("click", () => {
              const atuais = lerSalvos();
              atuais.splice(indice, 1);
              localStorage.setItem("canivete:rastreios", JSON.stringify(atuais));
              desenharSalvos();
            });
            li.append(span, abrir, remover);
            lista.appendChild(li);
          });
        }
        function lerCampos() {
          const codigo = el.querySelector("#rastreio-codigo").value.trim().toUpperCase();
          const transportadora = el.querySelector("#rastreio-transportadora").value;
          if (!codigo) throw new Error("Digite o código de rastreio.");
          return { codigo, transportadora };
        }
        el.querySelector("#rastreio-abrir").addEventListener("click", () => {
          try {
            const { codigo, transportadora } = lerCampos();
            global.open(urlRastreio(transportadora, codigo), "_blank", "noopener");
          } catch (e) { mostrarErro(resultado, e.message); }
        });
        el.querySelector("#rastreio-salvar").addEventListener("click", () => {
          try {
            const item = lerCampos();
            const salvos = lerSalvos();
            if (!salvos.some((s) => s.codigo === item.codigo)) salvos.unshift(item);
            localStorage.setItem("canivete:rastreios", JSON.stringify(salvos.slice(0, 30)));
            desenharSalvos();
            ctx.aviso("Código salvo.");
          } catch (e) { mostrarErro(resultado, e.message); }
        });
        desenharSalvos();
      },
    },
    {
      id: "fake-news", nome: "Detector de fake news", categoria: "Dia a dia", tipo: "local", icone: "texto",
      descricao: "Cole a mensagem suspeita e veja os sinais de alerta + onde checar nos verificadores.",
      montar(el, ctx) {
        el.innerHTML =
          '<div class="campo"><label for="fake-texto">Mensagem, manchete ou link suspeito</label>' +
          '<textarea id="fake-texto" placeholder="Cole aqui o texto que você recebeu…"></textarea></div>' +
          '<div class="botoes"><button class="botao" id="fake-analisar" type="button">Analisar sinais</button></div>' +
          '<div class="resultado" id="fake-resultado"></div>' +
          '<p class="fonte">Isto não é um veredito: são sinais clássicos de desinformação para você ' +
          'desconfiar e checar. A análise roda no aparelho; só sai daqui o que você pesquisar nos links.</p>';
        const resultado = el.querySelector("#fake-resultado");
        el.querySelector("#fake-analisar").addEventListener("click", () => {
          const texto = el.querySelector("#fake-texto").value.trim();
          if (!texto) return mostrarErro(resultado, "Cole a mensagem primeiro.");
          const analise = L.analisarSinaisFakeNews(texto);
          resultado.innerHTML = "";
          const titulo = document.createElement("p");
          titulo.innerHTML = "Nível de alerta: <strong></strong>";
          titulo.querySelector("strong").textContent =
            analise.nivel.toUpperCase() + " (" + analise.sinais.length + " sinais)";
          resultado.appendChild(titulo);
          const lista = document.createElement("ul");
          analise.sinais.forEach((sinal) => {
            const item = document.createElement("li");
            item.textContent = sinal;
            lista.appendChild(item);
          });
          if (!analise.sinais.length) {
            const item = document.createElement("li");
            item.textContent = "Nenhum sinal clássico encontrado — mas isso não garante que é verdade. Confira a fonte.";
            lista.appendChild(item);
          }
          resultado.appendChild(lista);
          const checar = document.createElement("h3");
          checar.textContent = "Cheque nos verificadores";
          resultado.appendChild(checar);
          const botoes = document.createElement("div");
          botoes.className = "botoes";
          const busca = encodeURIComponent(texto.slice(0, 120));
          [
            ["Google Fact Check", "https://toolbox.google.com/factcheck/explorer/search/" + busca],
            ["Aos Fatos", "https://www.aosfatos.org/busca/?q=" + busca],
            ["Boatos.org", "https://www.boatos.org/?s=" + busca],
            ["Lupa", "https://lupa.uol.com.br/busca?query=" + busca],
          ].forEach(([rotulo, url]) => {
            const link = document.createElement("a");
            link.className = "botao secundario";
            link.style.textDecoration = "none";
            link.href = url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = rotulo;
            botoes.appendChild(link);
          });
          resultado.appendChild(botoes);
        });
      },
    },
    {
      id: "plantas", nome: "Plantas e plantio", categoria: "Dia a dia", tipo: "local", icone: "clima",
      descricao: "O que plantar em cada mês, sol, rega e tempo de colheita de 20 plantas.",
      montar(el, ctx) {
        const meses = ["janeiro", "fevereiro", "março", "abril", "maio", "junho",
          "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
        const mesAtual = new Date().getMonth() + 1;
        el.innerHTML =
          '<div class="grade-campos">' +
          '<div class="campo"><label for="planta-mes">Mês de plantio</label><select id="planta-mes">' +
          meses.map((mes, i) => '<option value="' + (i + 1) + '"' +
            (i + 1 === mesAtual ? " selected" : "") + ">" + mes + "</option>").join("") +
          "</select></div>" +
          campo("planta-busca", "Buscar planta", "search", 'placeholder="Ex.: tomate, hortelã"') + "</div>" +
          '<div class="resultado" id="planta-resultado"></div>' +
          '<p class="fonte">Guia rápido para o Sudeste/Sul do Brasil; ajuste conforme sua região e o clima do ano.</p>';
        const resultado = el.querySelector("#planta-resultado");
        function desenhar() {
          const mes = Number(el.querySelector("#planta-mes").value);
          const termo = el.querySelector("#planta-busca").value.trim().toLowerCase()
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
          const plantas = L.PLANTAS.filter((planta) => {
            const nome = planta.nome.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            if (termo) return nome.includes(termo);
            return planta.meses.includes(mes);
          });
          resultado.innerHTML = "";
          const titulo = document.createElement("p");
          titulo.innerHTML = termo
            ? "Resultado da busca:"
            : "Para plantar em <strong>" + meses[mes - 1] + "</strong>: " + plantas.length + " plantas";
          resultado.appendChild(titulo);
          const lista = document.createElement("ul");
          lista.className = "lista-itens";
          plantas.forEach((planta) => {
            const li = document.createElement("li");
            li.style.alignItems = "flex-start";
            const span = document.createElement("span");
            const nome = document.createElement("strong");
            nome.textContent = planta.nome + " ";
            const tipo = document.createElement("small");
            tipo.textContent = "(" + planta.tipo + ")";
            const detalhes = document.createElement("small");
            detalhes.style.display = "block";
            detalhes.style.color = "var(--texto-suave)";
            detalhes.textContent = "Sol: " + planta.sol + " · Rega: " + planta.rega +
              " · Colheita: " + planta.colheitaDias;
            const dica = document.createElement("small");
            dica.style.display = "block";
            dica.textContent = planta.dica;
            span.append(nome, tipo, detalhes, dica);
            li.appendChild(span);
            lista.appendChild(li);
          });
          if (!plantas.length) {
            lista.innerHTML = "<li><span>Nenhuma planta encontrada.</span></li>";
          }
          resultado.appendChild(lista);
        }
        el.querySelector("#planta-mes").addEventListener("change", desenhar);
        el.querySelector("#planta-busca").addEventListener("input", desenhar);
        desenhar();
      },
    }
  );
})(window);
