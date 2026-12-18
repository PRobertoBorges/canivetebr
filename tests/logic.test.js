/* Testes da lógica pura. Rode com: node tests/logic.test.js */
"use strict";
const assert = require("node:assert");
const L = require("../assets/js/logic.js");

let passaram = 0;
function teste(nome, funcao) {
  funcao();
  passaram++;
  console.log("ok - " + nome);
}

teste("CRC16 conhecido", () => {
  assert.strictEqual(L.crc16Ccitt("123456789"), "29B1");
});

teste("Pix copia e cola tem estrutura e CRC válidos", () => {
  const codigo = L.gerarPixCopiaECola({
    chave: "paulo@exemplo.com.br", nome: "Paulo Roberto Borges",
    cidade: "São Gonçalo", valor: 25.5, descricao: "Teste",
  });
  assert.ok(codigo.startsWith("000201"));
  assert.ok(codigo.includes("br.gov.bcb.pix"));
  assert.ok(codigo.includes("5303986"));
  assert.ok(codigo.includes("540525.50"));
  assert.ok(codigo.includes("5802BR"));
  const semCrc = codigo.slice(0, -4);
  assert.strictEqual(codigo.slice(-4), L.crc16Ccitt(semCrc));
});

teste("Pix sem valor omite o campo 54", () => {
  const codigo = L.gerarPixCopiaECola({ chave: "123", nome: "Ana", cidade: "Rio" });
  assert.ok(!codigo.includes("540"));
  assert.ok(codigo.includes("62070503***"));
});

teste("sub-rede /24", () => {
  const r = L.calcularSubRede("192.168.10.12", 24);
  assert.strictEqual(r.rede, "192.168.10.0");
  assert.strictEqual(r.broadcast, "192.168.10.255");
  assert.strictEqual(r.mascara, "255.255.255.0");
  assert.strictEqual(r.hostsUtilizaveis, 254);
});

teste("sub-rede /30 e IP inválido", () => {
  assert.strictEqual(L.calcularSubRede("10.0.0.5", 30).hostsUtilizaveis, 2);
  assert.throws(() => L.calcularSubRede("999.0.0.1", 24));
  assert.throws(() => L.calcularSubRede("10.0.0.1", 33));
});

teste("conversões de unidade", () => {
  assert.strictEqual(L.converterUnidade("comprimento", 1, "km", "m"), 1000);
  assert.strictEqual(L.converterUnidade("dados", 1, "GiB", "MiB"), 1024);
  assert.ok(Math.abs(L.converterUnidade("massa", 1, "lb", "kg") - 0.45359237) < 1e-9);
});

teste("temperatura", () => {
  assert.strictEqual(L.converterTemperatura(100, "C", "F"), 212);
  assert.strictEqual(L.converterTemperatura(0, "C", "K"), 273.15);
});

teste("porcentagem", () => {
  assert.strictEqual(L.porcentagem("de", 15, 200), 30);
  assert.strictEqual(L.porcentagem("representa", 30, 200), 15);
  assert.strictEqual(L.porcentagem("variacao", 200, 250), 25);
});

teste("juros compostos sem aporte", () => {
  const r = L.jurosCompostos(1000, 0, 12, 12);
  assert.ok(Math.abs(r.saldo - 1120) < 0.01);
  assert.strictEqual(r.investido, 1000);
});

teste("IMC", () => {
  const r = L.imc(70, 1.75);
  assert.ok(Math.abs(r.valor - 22.857) < 0.01);
  assert.strictEqual(r.faixa, "Peso normal");
});

teste("senha com aleatoriedade injetada", () => {
  const { senha, entropiaBits } = L.gerarSenha(16,
    { minusculas: true, maiusculas: true, numeros: true, simbolos: true },
    (arr) => arr.fill(7));
  assert.strictEqual(senha.length, 16);
  assert.ok(entropiaBits > 90);
  assert.throws(() => L.gerarSenha(16, {}));
});

teste("texto", () => {
  const a = L.analisarTexto("Olá mundo. Tudo bem?");
  assert.strictEqual(a.palavras, 4);
  assert.strictEqual(a.frases, 2);
  assert.strictEqual(L.removerAcentos("São Gonçalo"), "Sao Goncalo");
});

teste("base64 com acentos", () => {
  const codificado = L.base64Codificar("Canivete BR — ação");
  assert.strictEqual(L.base64Decodificar(codificado), "Canivete BR — ação");
});

teste("datas", () => {
  assert.strictEqual(L.diasEntre("2026-12-18", "2026-12-25"), 7);
  assert.strictEqual(L.idadeEm("1988-02-06", "2026-12-18"), 38);
  assert.strictEqual(L.somarDias("2026-12-18", 14).getDate(), 1);
});

teste("fase da lua em 18/12/2026", () => {
  const lua = L.faseDaLua("2026-12-18T16:42:00Z");
  assert.ok(["Quarto crescente", "Crescente gibosa"].includes(lua.nome));
  assert.ok(lua.iluminacaoPercentual > 55 && lua.iluminacaoPercentual < 80);
  assert.ok(lua.proximaCheia > new Date("2026-12-18T16:42:00Z"));
});

teste("fake news: mensagem alarmista acende vários sinais", () => {
  const a = L.analisarSinaisFakeNews("URGENTE!!! COMPARTILHE ANTES QUE APAGUEM! A mídia não mostra a CURA milagrosa proibida!!!");
  assert.strictEqual(a.nivel, "alto");
  assert.ok(a.sinais.length >= 4);
});

teste("fake news: texto jornalístico acende poucos sinais", () => {
  const a = L.analisarSinaisFakeNews("Segundo a prefeitura, a obra será entregue em março, informou a secretaria. Detalhes em https://www.gov.br/exemplo.");
  assert.strictEqual(a.nivel, "baixo");
});

teste("plantas: dezembro tem tomate e alface", () => {
  const dezembro = L.PLANTAS.filter((p) => p.meses.includes(12)).map((p) => p.nome);
  assert.ok(dezembro.includes("Tomate"));
  assert.ok(dezembro.includes("Alface"));
  assert.strictEqual(L.PLANTAS.length, 20);
});

console.log("\n" + passaram + " testes passaram.");
