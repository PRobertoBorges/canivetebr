/* Gera dist/canivete-br.html: um único arquivo para abrir no navegador
   sem servidor (prévia). O projeto de verdade continua modular. */
"use strict";
const fs = require("node:fs");
const path = require("node:path");

const raiz = path.join(__dirname, "..");
const ler = (relativo) => fs.readFileSync(path.join(raiz, relativo), "utf8");

let html = ler("index.html");
html = html.replace(
  '<link rel="stylesheet" href="assets/css/app.css">',
  "<style>\n" + ler("assets/css/app.css") + "\n</style>"
);
html = html.replace('<link rel="manifest" href="manifest.webmanifest">', "");
html = html.replace('<link rel="icon" href="assets/icon-192.png">', "");
for (const arquivo of ["assets/js/themes.js", "assets/js/logic.js", "assets/js/tools.js", "assets/js/tools-extra.js", "assets/js/app.js"]) {
  html = html.replace(
    '<script src="' + arquivo + '"></script>',
    "<script>\n" + ler(arquivo) + "\n</script>"
  );
}
// Bibliotecas vendorizadas (carregadas sob demanda no projeto modular)
// entram embutidas na prévia de arquivo único.
for (const arquivo of ["assets/vendor/qrcode.js", "assets/vendor/jsQR.js"]) {
  html = html.replace("</body>", "<script>\n" + ler(arquivo) + "\n</script>\n</body>");
}
fs.mkdirSync(path.join(raiz, "dist"), { recursive: true });
const destino = path.join(raiz, "dist", "canivete-br.html");
fs.writeFileSync(destino, html);
console.log("Gerado:", destino, "(" + Math.round(html.length / 1024) + " KB)");
