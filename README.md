# CaniveteBR — Tem tudo aqui!

Ferramentas úteis em português, num lugar só — sem cadastro, sem anúncios e sem rastreamento.

Projeto pessoal de Paulo Roberto Borges, criado do zero. Inspirado apenas no conceito de reunir ferramentas do dia a dia; nenhum código, texto ou tema de outro projeto foi copiado.

**Site:** https://probertoborges.github.io/canivetebr/ (instalável como aplicativo no celular)

## Ferramentas (26)

**Brasil:** buscar CEP (ViaCEP), Pix copia e cola (local), cotação e câmbio (AwesomeAPI), clima da cidade (Open-Meteo), link de WhatsApp, gerador e leitor de QR Code, rádios do RJ e de rock (sem sertanejo, pagode e funk), rastrear encomendas.

**Dia a dia:** gerador de senha, conversor de unidades, bloco de notas, lista de compras e tarefas, sorteador, remover fundo de imagem, receitas, detector de sinais de fake news, plantas e plantio.

**Brasil:** buscar CEP (ViaCEP), Pix copia e cola (local), cotação e câmbio (AwesomeAPI), clima da cidade (Open-Meteo), link de WhatsApp.

**Dia a dia:** gerador de senha, conversor de unidades, bloco de notas, lista de compras e tarefas, sorteador.

**Dinheiro:** porcentagem, juros compostos.

**Saúde e tempo:** IMC, cronômetro e timer, calculadora de datas e idade.

**Texto e TI:** ferramentas de texto, Base64/URL/UUID/SHA-256, calculadora de sub-rede.

Ferramentas marcadas como **local** rodam 100% no aparelho. As **online** dizem qual serviço consultam e enviam só o necessário (o CEP, o nome da cidade).

## Como rodar

É um site estático, sem build e sem dependências:

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```

Ou gere a prévia de arquivo único com `node tools/build-standalone.js` e abra `dist/canivete-br.html` direto no navegador.

## Estrutura

```
index.html                  casca da página
assets/css/app.css          estilos (tema claro e escuro)
assets/js/logic.js          lógica pura, sem DOM, testável
assets/js/tools.js          registro das ferramentas (uma função por ferramenta)
assets/js/themes.js         24 temas próprios (galeria com prévia e favoritos)
assets/js/app.js            navegação, busca, favoritos, temas e cabeçalho vivo
manifest.webmanifest        PWA instalável
sw.js                       offline só da casca; APIs nunca vão para o cache
tests/logic.test.js         testes: node tests/logic.test.js
```

Para adicionar uma ferramenta: crie um objeto em `assets/js/tools.js` e, se houver cálculo, a função pura em `logic.js` com teste.

## Licença

MIT — veja [LICENSE](LICENSE).
