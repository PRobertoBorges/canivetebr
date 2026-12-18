/* CaniveteBR — lógica pura (sem DOM), testável em Node e no navegador. */
(function (global) {
  "use strict";

  function crc16Ccitt(texto) {
    let crc = 0xffff;
    for (let i = 0; i < texto.length; i++) {
      crc ^= texto.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j++) {
        crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
      }
    }
    return crc.toString(16).toUpperCase().padStart(4, "0");
  }

  function campoPix(id, valor) {
    return id + String(valor.length).padStart(2, "0") + valor;
  }

  function normalizarPix(texto, maximo) {
    return String(texto || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z0-9 ]/g, "")
      .trim()
      .toUpperCase()
      .slice(0, maximo);
  }

  /* Gera o "Pix copia e cola" estático (BR Code / EMV) localmente. */
  function gerarPixCopiaECola(opcoes) {
    const chave = String(opcoes.chave || "").trim();
    const nome = normalizarPix(opcoes.nome, 25);
    const cidade = normalizarPix(opcoes.cidade, 15);
    if (!chave) throw new Error("Informe a chave Pix.");
    if (!nome) throw new Error("Informe o nome do recebedor.");
    if (!cidade) throw new Error("Informe a cidade do recebedor.");

    let conta = campoPix("00", "br.gov.bcb.pix") + campoPix("01", chave);
    const descricao = String(opcoes.descricao || "").trim().slice(0, 40);
    if (descricao) conta += campoPix("02", descricao);

    let payload =
      campoPix("00", "01") +
      campoPix("26", conta) +
      campoPix("52", "0000") +
      campoPix("53", "986");

    const valor = Number(opcoes.valor);
    if (Number.isFinite(valor) && valor > 0) {
      payload += campoPix("54", valor.toFixed(2));
    }

    const txidBruto = String(opcoes.txid || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 25);
    payload +=
      campoPix("58", "BR") +
      campoPix("59", nome) +
      campoPix("60", cidade) +
      campoPix("62", campoPix("05", txidBruto || "***")) +
      "6304";
    return payload + crc16Ccitt(payload);
  }

  function ipv4ParaNumero(ip) {
    const partes = String(ip || "").trim().split(".");
    if (partes.length !== 4) throw new Error("IP inválido: use o formato 192.168.0.1.");
    let numero = 0;
    for (const parte of partes) {
      if (!/^\d{1,3}$/.test(parte)) throw new Error("IP inválido: cada parte deve ser um número de 0 a 255.");
      const valor = Number(parte);
      if (valor > 255) throw new Error("IP inválido: cada parte deve ser um número de 0 a 255.");
      numero = numero * 256 + valor;
    }
    return numero >>> 0;
  }

  function numeroParaIpv4(numero) {
    return [24, 16, 8, 0].map((deslocamento) => (numero >>> deslocamento) & 255).join(".");
  }

  function calcularSubRede(ip, prefixo) {
    const bits = Number(prefixo);
    if (!Number.isInteger(bits) || bits < 0 || bits > 32) {
      throw new Error("Prefixo inválido: use um número de 0 a 32.");
    }
    const endereco = ipv4ParaNumero(ip);
    const mascara = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
    const rede = (endereco & mascara) >>> 0;
    const broadcast = (rede | (~mascara >>> 0)) >>> 0;
    const total = Math.pow(2, 32 - bits);
    const utilizaveis = bits >= 31 ? total : total - 2;
    return {
      rede: numeroParaIpv4(rede),
      broadcast: numeroParaIpv4(broadcast),
      mascara: numeroParaIpv4(mascara),
      primeiroHost: numeroParaIpv4(bits >= 31 ? rede : rede + 1),
      ultimoHost: numeroParaIpv4(bits >= 31 ? broadcast : broadcast - 1),
      totalEnderecos: total,
      hostsUtilizaveis: utilizaveis,
    };
  }

  const UNIDADES = {
    comprimento: { rotulo: "Comprimento", base: "m", fatores: { mm: 0.001, cm: 0.01, m: 1, km: 1000, pol: 0.0254, pe: 0.3048, milha: 1609.344 } },
    massa: { rotulo: "Massa", base: "kg", fatores: { g: 0.001, kg: 1, t: 1000, lb: 0.45359237, oz: 0.028349523125 } },
    dados: { rotulo: "Dados (TI)", base: "B", fatores: { B: 1, KB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12, KiB: 1024, MiB: 1024 ** 2, GiB: 1024 ** 3, TiB: 1024 ** 4, bit: 0.125, Mbit: 125000 } },
    tempo: { rotulo: "Tempo", base: "s", fatores: { ms: 0.001, s: 1, min: 60, h: 3600, dia: 86400, semana: 604800 } },
    area: { rotulo: "Área", base: "m²", fatores: { "m²": 1, "km²": 1e6, ha: 10000, "cm²": 0.0001 } },
    volume: { rotulo: "Volume", base: "L", fatores: { mL: 0.001, L: 1, "m³": 1000, galao: 3.785411784 } },
  };

  function converterUnidade(categoria, valor, de, para) {
    const grupo = UNIDADES[categoria];
    if (!grupo) throw new Error("Categoria desconhecida.");
    if (!(de in grupo.fatores) || !(para in grupo.fatores)) throw new Error("Unidade desconhecida.");
    const numero = Number(valor);
    if (!Number.isFinite(numero)) throw new Error("Informe um número válido.");
    return (numero * grupo.fatores[de]) / grupo.fatores[para];
  }

  function converterTemperatura(valor, de, para) {
    const numero = Number(valor);
    if (!Number.isFinite(numero)) throw new Error("Informe um número válido.");
    let celsius;
    if (de === "C") celsius = numero;
    else if (de === "F") celsius = ((numero - 32) * 5) / 9;
    else if (de === "K") celsius = numero - 273.15;
    else throw new Error("Unidade desconhecida.");
    if (para === "C") return celsius;
    if (para === "F") return (celsius * 9) / 5 + 32;
    if (para === "K") return celsius + 273.15;
    throw new Error("Unidade desconhecida.");
  }

  function porcentagem(modo, a, b) {
    const x = Number(a);
    const y = Number(b);
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error("Informe números válidos.");
    if (modo === "de") return (x / 100) * y; // x% de y
    if (modo === "representa") {
      if (y === 0) throw new Error("O total não pode ser zero.");
      return (x / y) * 100; // x representa quantos % de y
    }
    if (modo === "variacao") {
      if (x === 0) throw new Error("O valor inicial não pode ser zero.");
      return ((y - x) / Math.abs(x)) * 100; // variação de x para y
    }
    throw new Error("Modo desconhecido.");
  }

  function jurosCompostos(inicial, aporteMensal, taxaAnualPercentual, meses) {
    const principal = Number(inicial) || 0;
    const aporte = Number(aporteMensal) || 0;
    const taxaAnual = Number(taxaAnualPercentual);
    const periodo = Math.round(Number(meses));
    if (!Number.isFinite(taxaAnual) || !Number.isInteger(periodo) || periodo < 0) {
      throw new Error("Informe taxa e período válidos.");
    }
    const taxaMensal = Math.pow(1 + taxaAnual / 100, 1 / 12) - 1;
    let saldo = principal;
    for (let i = 0; i < periodo; i++) saldo = saldo * (1 + taxaMensal) + aporte;
    const investido = principal + aporte * periodo;
    return { saldo, investido, juros: saldo - investido, taxaMensalPercentual: taxaMensal * 100 };
  }

  function imc(pesoKg, alturaM) {
    const peso = Number(pesoKg);
    const altura = Number(alturaM);
    if (!(peso > 0) || !(altura > 0)) throw new Error("Informe peso e altura válidos.");
    const valor = peso / (altura * altura);
    let faixa;
    if (valor < 18.5) faixa = "Abaixo do peso";
    else if (valor < 25) faixa = "Peso normal";
    else if (valor < 30) faixa = "Sobrepeso";
    else if (valor < 35) faixa = "Obesidade grau I";
    else if (valor < 40) faixa = "Obesidade grau II";
    else faixa = "Obesidade grau III";
    return { valor, faixa };
  }

  function gerarSenha(comprimento, opcoes, aleatorioSeguro) {
    const tamanho = Math.min(128, Math.max(4, Math.round(Number(comprimento) || 16)));
    let alfabeto = "";
    if (opcoes.minusculas) alfabeto += "abcdefghijkmnpqrstuvwxyz";
    if (opcoes.maiusculas) alfabeto += "ABCDEFGHJKLMNPQRSTUVWXYZ";
    if (opcoes.numeros) alfabeto += "23456789";
    if (opcoes.simbolos) alfabeto += "!@#$%&*()-_=+[]{};:,.?";
    if (!alfabeto) throw new Error("Escolha pelo menos um tipo de caractere.");
    const bytes = new Uint32Array(tamanho);
    (aleatorioSeguro || ((arr) => global.crypto.getRandomValues(arr)))(bytes);
    let senha = "";
    for (let i = 0; i < tamanho; i++) senha += alfabeto[bytes[i] % alfabeto.length];
    const entropia = Math.round(tamanho * Math.log2(alfabeto.length));
    return { senha, entropiaBits: entropia };
  }

  function analisarTexto(texto) {
    const conteudo = String(texto || "");
    const palavras = conteudo.trim() ? conteudo.trim().split(/\s+/).length : 0;
    const frases = conteudo.split(/[.!?…]+/).filter((trecho) => trecho.trim()).length;
    return {
      caracteres: conteudo.length,
      caracteresSemEspacos: conteudo.replace(/\s/g, "").length,
      palavras,
      frases,
      linhas: conteudo ? conteudo.split("\n").length : 0,
      tempoLeituraMin: palavras / 200,
    };
  }

  function removerAcentos(texto) {
    return String(texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function base64Codificar(texto) {
    const bytes = new TextEncoder().encode(String(texto || ""));
    let binario = "";
    bytes.forEach((byte) => { binario += String.fromCharCode(byte); });
    return btoa(binario);
  }

  function base64Decodificar(texto) {
    const binario = atob(String(texto || "").trim());
    const bytes = Uint8Array.from(binario, (caractere) => caractere.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  function diasEntre(dataA, dataB) {
    const a = new Date(dataA + "T12:00:00");
    const b = new Date(dataB + "T12:00:00");
    if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) throw new Error("Informe datas válidas.");
    return Math.round((b - a) / 86400000);
  }

  function idadeEm(nascimento, referencia) {
    const nasc = new Date(nascimento + "T12:00:00");
    const ref = referencia ? new Date(referencia + "T12:00:00") : new Date();
    if (Number.isNaN(nasc.getTime())) throw new Error("Informe uma data de nascimento válida.");
    let anos = ref.getFullYear() - nasc.getFullYear();
    const aniversario = new Date(ref.getFullYear(), nasc.getMonth(), nasc.getDate());
    if (ref < aniversario) anos--;
    return anos;
  }

  function somarDias(data, dias) {
    const base = new Date(data + "T12:00:00");
    if (Number.isNaN(base.getTime())) throw new Error("Informe uma data válida.");
    base.setDate(base.getDate() + Math.round(Number(dias) || 0));
    return base;
  }

  function formatarNumero(valor, casas) {
    if (!Number.isFinite(valor)) return "—";
    return valor.toLocaleString("pt-BR", {
      minimumFractionDigits: 0,
      maximumFractionDigits: casas == null ? 6 : casas,
    });
  }

  function formatarMoeda(valor) {
    return Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }


  /* Fase da lua calculada localmente (ciclo sinódico médio). */
  function faseDaLua(data) {
    const agora = data ? new Date(data) : new Date();
    const luaNovaConhecida = Date.UTC(2000, 0, 6, 18, 14);
    const ciclo = 29.53058867;
    const idade = (((agora.getTime() - luaNovaConhecida) / 86400000) % ciclo + ciclo) % ciclo;
    const iluminacao = (1 - Math.cos((2 * Math.PI * idade) / ciclo)) / 2;
    let nome;
    if (idade < 1.85) nome = "Lua nova";
    else if (idade < 5.53) nome = "Crescente côncava";
    else if (idade < 9.22) nome = "Quarto crescente";
    else if (idade < 12.91) nome = "Crescente gibosa";
    else if (idade < 16.61) nome = "Lua cheia";
    else if (idade < 20.30) nome = "Minguante gibosa";
    else if (idade < 23.99) nome = "Quarto minguante";
    else if (idade < 27.68) nome = "Minguante côncava";
    else nome = "Lua nova";
    const diasParaCheia = idade < ciclo / 2 ? ciclo / 2 - idade : ciclo * 1.5 - idade;
    const proximaCheia = new Date(agora.getTime() + diasParaCheia * 86400000);
    return { nome, idadeDias: idade, iluminacaoPercentual: iluminacao * 100, proximaCheia };
  }


  /* Sinais de alerta de fake news: heurística educativa, não é veredito. */
  function analisarSinaisFakeNews(texto) {
    const conteudo = String(texto || "");
    const sinais = [];
    const letras = conteudo.replace(/[^A-Za-zÀ-ÿ]/g, "");
    const maiusculas = conteudo.replace(/[^A-ZÀ-Þ]/g, "").length;
    if (letras.length > 30 && maiusculas / letras.length > 0.35) {
      sinais.push("Muito texto em CAIXA ALTA, recurso comum para gritar e assustar.");
    }
    const exclamacoes = (conteudo.match(/!/g) || []).length;
    if (exclamacoes >= 3) sinais.push("Excesso de pontos de exclamação (" + exclamacoes + "), sinal de sensacionalismo.");
    const urgencias = ["urgente", "compartilhe antes", "vão apagar", "a mídia não mostra",
      "ninguém está falando", "acorda", "repasse", "antes que apaguem", "censurado"];
    const minusculo = conteudo.toLowerCase();
    const achadas = urgencias.filter((termo) => minusculo.includes(termo));
    if (achadas.length) sinais.push("Linguagem de urgência/pressão para compartilhar: " + achadas.join(", ") + ".");
    const links = conteudo.match(/https?:\/\/[^\s]+/g) || [];
    if (!links.length) sinais.push("Nenhum link de fonte citado. Notícia de verdade aponta a origem.");
    const dominiosSuspeitos = links.filter((link) =>
      /\.(xyz|top|click|buzz|info\.br\.com|com\.br\.com)\b/i.test(link) ||
      /(globo|uol|folha|estadao|g1)[a-z0-9-]*\.(?!com\.br|globo\.com)/i.test(link));
    if (dominiosSuspeitos.length) sinais.push("Link com domínio estranho ou imitando veículo conhecido: confira o endereço letra por letra.");
    if (/\b(cura|milagre|segredo|proibido|chocante|bomba)\b/i.test(conteudo)) {
      sinais.push("Promessa milagrosa ou palavra de choque no texto.");
    }
    if (!/\b(segundo|de acordo|afirmou|disse|informou|dados d[aeo])\b/i.test(conteudo)) {
      sinais.push("Nenhuma fonte atribuída (ninguém 'disse' ou 'informou' nada no texto).");
    }
    const nivel = sinais.length >= 4 ? "alto" : sinais.length >= 2 ? "médio" : "baixo";
    return { sinais, nivel };
  }

  /* Guia rápido de plantio no Brasil (hemisfério sul). Meses de 1 a 12. */
  const PLANTAS = [
    { nome: "Alface", tipo: "Horta", meses: [1,2,3,4,5,6,7,8,9,10,11,12], sol: "Sol da manhã / meia-sombra", rega: "Diária, solo sempre úmido", colheitaDias: "45–60 dias", dica: "No calor forte, prefira variedades de verão e sombra à tarde." },
    { nome: "Tomate", tipo: "Horta", meses: [1,2,3,8,9,10,11,12], sol: "Sol pleno (6h+)", rega: "Regular, sem molhar as folhas", colheitaDias: "80–110 dias", dica: "Precisa de tutor/estaca e poda dos brotos laterais." },
    { nome: "Cenoura", tipo: "Horta", meses: [3,4,5,6,7,8], sol: "Sol pleno", rega: "Frequente na germinação", colheitaDias: "80–100 dias", dica: "Solo fofo e profundo, sem pedras, para não entortar." },
    { nome: "Couve", tipo: "Horta", meses: [2,3,4,5,6,7,8,9], sol: "Sol pleno a meia-sombra", rega: "Regular", colheitaDias: "60–90 dias, colhe por meses", dica: "Colha as folhas de baixo e ela continua produzindo." },
    { nome: "Pimentão", tipo: "Horta", meses: [8,9,10,11,12,1,2], sol: "Sol pleno", rega: "Regular, sem encharcar", colheitaDias: "90–120 dias", dica: "Não gosta de frio; proteja de ventos fortes." },
    { nome: "Abóbora", tipo: "Horta", meses: [9,10,11,12,1], sol: "Sol pleno", rega: "Generosa, longe do caule", colheitaDias: "90–140 dias", dica: "Ocupa muito espaço: deixe a rama correr ou use treliça." },
    { nome: "Feijão-vagem", tipo: "Horta", meses: [9,10,11,12,1,2,3], sol: "Sol pleno", rega: "Regular", colheitaDias: "55–70 dias", dica: "Colha jovem e com frequência para estimular a planta." },
    { nome: "Milho", tipo: "Horta", meses: [9,10,11,12,1], sol: "Sol pleno", rega: "Regular, crítica na floração", colheitaDias: "90–120 dias", dica: "Plante em bloco (várias fileiras) para polinizar bem." },
    { nome: "Cebolinha", tipo: "Tempero", meses: [1,2,3,4,5,6,7,8,9,10,11,12], sol: "Sol pleno a meia-sombra", rega: "Regular", colheitaDias: "60–90 dias", dica: "Corte as folhas e ela rebrota; ótima para vaso." },
    { nome: "Salsa", tipo: "Tempero", meses: [3,4,5,6,7,8,9], sol: "Meia-sombra a sol pleno", rega: "Solo úmido", colheitaDias: "70–90 dias", dica: "Germina devagar (até 3 semanas); tenha paciência." },
    { nome: "Manjericão", tipo: "Tempero", meses: [9,10,11,12,1,2,3], sol: "Sol pleno", rega: "Regular", colheitaDias: "60–90 dias", dica: "Belisque as pontas para não florescer e durar mais." },
    { nome: "Hortelã", tipo: "Tempero", meses: [1,2,3,4,5,6,7,8,9,10,11,12], sol: "Meia-sombra", rega: "Frequente", colheitaDias: "60 dias, contínua", dica: "Plante em vaso separado: ela invade o canteiro todo." },
    { nome: "Morango", tipo: "Fruta", meses: [4,5,6,7], sol: "Sol pleno", rega: "Regular, sem molhar frutos", colheitaDias: "60–90 dias", dica: "Cubra o solo com palha para o fruto não encostar na terra." },
    { nome: "Mamão", tipo: "Fruta", meses: [9,10,11,12,1,2], sol: "Sol pleno", rega: "Regular no primeiro ano", colheitaDias: "9–12 meses", dica: "Precisa de espaço e solo bem drenado; não tolera geada." },
    { nome: "Banana", tipo: "Fruta", meses: [9,10,11,12,1,2], sol: "Sol pleno", rega: "Abundante", colheitaDias: "12–18 meses", dica: "Plante mudas filhote e desbaste para 3 plantas por touceira." },
    { nome: "Limão", tipo: "Fruta", meses: [9,10,11,12,1,2,3], sol: "Sol pleno", rega: "Regular, sem encharcar", colheitaDias: "2–3 anos (muda enxertada)", dica: "Poda leve anual e adubação com matéria orgânica." },
    { nome: "Jiboia", tipo: "Casa", meses: [1,2,3,4,5,6,7,8,9,10,11,12], sol: "Luz indireta", rega: "Quando o solo secar", colheitaDias: "—", dica: "Quase indestrutível; mudas enraízam na água." },
    { nome: "Espada-de-são-jorge", tipo: "Casa", meses: [1,2,3,4,5,6,7,8,9,10,11,12], sol: "Meia-sombra a sol pleno", rega: "Pouca, a cada 2–3 semanas", colheitaDias: "—", dica: "Excesso de água é o maior risco; vaso com drenagem." },
    { nome: "Suculentas", tipo: "Casa", meses: [1,2,3,4,5,6,7,8,9,10,11,12], sol: "Sol pleno", rega: "Rara, só com solo seco", colheitaDias: "—", dica: "Substrato arenoso e muita luz para não esticar." },
    { nome: "Orquídea phalaenopsis", tipo: "Casa", meses: [1,2,3,4,5,6,7,8,9,10,11,12], sol: "Luz indireta forte", rega: "Semanal, sem molhar o miolo", colheitaDias: "Floresce 1–2x ao ano", dica: "Vaso transparente ajuda a ver a saúde das raízes." },
  ];

  const api = {
    crc16Ccitt,
    gerarPixCopiaECola,
    calcularSubRede,
    UNIDADES,
    converterUnidade,
    converterTemperatura,
    porcentagem,
    jurosCompostos,
    imc,
    gerarSenha,
    analisarTexto,
    removerAcentos,
    base64Codificar,
    base64Decodificar,
    diasEntre,
    idadeEm,
    somarDias,
    formatarNumero,
    formatarMoeda,
    faseDaLua,
    analisarSinaisFakeNews,
    PLANTAS,
  };

  global.CaniveteLogic = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
