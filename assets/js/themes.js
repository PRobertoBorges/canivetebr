/* CaniveteBR — temas próprios. Cada tema é só um conjunto de cores;
   aplicar um tema troca as variáveis CSS da página inteira na hora. */
(function (global) {
  "use strict";

  // fundo, superficie, superficie2, texto, suave, borda, lateral, acento, destaque
  const TEMAS = [
    { id: "verde-bandeira", nome: "Verde Bandeira", cores: ["#edf2ec", "#ffffff", "#e0eadf", "#1c2420", "#55635c", "#cbd8cb", "#0b3d2e", "#0e7a55", "#f2c230"] },
    { id: "oceano-profundo", nome: "Oceano Profundo", cores: ["#e8f1f5", "#ffffff", "#d7e7ef", "#14242e", "#4d6575", "#bfd6e2", "#0a3550", "#0e7fa8", "#ffb703"] },
    { id: "por-do-sol", nome: "Pôr do Sol", cores: ["#fdf0e6", "#fffaf3", "#fbe3cf", "#33241a", "#7a5c4a", "#f0d3b8", "#7c2d12", "#ea580c", "#facc15"] },
    { id: "cafe", nome: "Café", cores: ["#f3ece3", "#fffaf2", "#e7dbc9", "#2d2118", "#6f5b49", "#d9c8ae", "#3b2416", "#92400e", "#f59e0b"] },
    { id: "lavanda", nome: "Lavanda", cores: ["#f0edfa", "#ffffff", "#e2dbf5", "#262040", "#655d85", "#cdc2ec", "#3b2d6b", "#7c3aed", "#f472b6"] },
    { id: "grafite", nome: "Grafite", cores: ["#17181c", "#212228", "#2a2c33", "#f2f2f4", "#a8abb5", "#363943", "#0d0e11", "#e8794a", "#f2c230"] },
    { id: "areia", nome: "Areia", cores: ["#f7f1e3", "#fffdf6", "#eee2c8", "#33302a", "#6e675a", "#ddd0b2", "#57503f", "#a16207", "#dc2626"] },
    { id: "vinho", nome: "Vinho", cores: ["#f7ecec", "#fffafa", "#efdbdb", "#33191d", "#75555a", "#e2c4c6", "#4c0519", "#be123c", "#fbbf24"] },
    { id: "menta", nome: "Menta", cores: ["#e6f5ef", "#ffffff", "#cdeadd", "#14332a", "#4d7264", "#a9d8c4", "#064e3b", "#059669", "#facc15"] },
    { id: "coral", nome: "Coral", cores: ["#fdf0ec", "#ffffff", "#fbdcd2", "#38221c", "#7c5a50", "#f3c4b4", "#7f1d1d", "#f0512e", "#fbbf24"] },
    { id: "meia-noite", nome: "Meia-Noite", cores: ["#0b1026", "#141b3d", "#1d2752", "#e8ecff", "#9aa7d4", "#2a3670", "#05081a", "#6366f1", "#22d3ee"] },
    { id: "papel-jornal", nome: "Papel Jornal", cores: ["#fbfaf7", "#ffffff", "#efede6", "#1a1a1a", "#5c5c58", "#d8d5cc", "#262626", "#262626", "#b91c1c"] },
    { id: "lima", nome: "Lima", cores: ["#f4f9e2", "#fdfff4", "#e6f2bd", "#26300f", "#5f6d3a", "#cfdf9a", "#365314", "#65a30d", "#f97316"] },
    { id: "ameixa", nome: "Ameixa", cores: ["#16101f", "#211733", "#2c2044", "#f0e9ff", "#b3a4d4", "#3d2d5c", "#0d0817", "#a855f7", "#f472b6"] },
    { id: "terracota", nome: "Terracota", cores: ["#f7ede3", "#fffaf4", "#eeddc9", "#35251c", "#755c4c", "#dfc6ab", "#662e1a", "#c2410c", "#eab308"] },
    { id: "gelo", nome: "Gelo", cores: ["#eef6fa", "#ffffff", "#dceef7", "#17303d", "#52707f", "#bcd9e8", "#164e63", "#0891b2", "#38bdf8"] },
    { id: "mostarda", nome: "Mostarda", cores: ["#fbf6df", "#fffef6", "#f3e8b8", "#33300f", "#6d663a", "#e3d48d", "#713f12", "#ca8a04", "#dc2626"] },
    { id: "rosa-cha", nome: "Rosa Chá", cores: ["#fdf1f4", "#ffffff", "#fbdce4", "#38222a", "#7c5561", "#f2c2cf", "#831843", "#db2777", "#f59e0b"] },
    { id: "floresta", nome: "Floresta", cores: ["#101b13", "#18261c", "#213527", "#e9f4ea", "#a3bfa9", "#2f4a38", "#08120b", "#22c55e", "#a3e635"] },
    { id: "carmim", nome: "Carmim", cores: ["#1c0a0e", "#2a1116", "#3a181f", "#ffe9ec", "#d4a3ab", "#4d222b", "#120509", "#e11d48", "#fbbf24"] },
    { id: "azul-ceu", nome: "Azul Céu", cores: ["#eaf4fe", "#ffffff", "#d6e9fc", "#16283d", "#4f6a85", "#b6d4f2", "#1e3a5f", "#0284c7", "#facc15"] },
    { id: "chocolate", nome: "Chocolate", cores: ["#1d130c", "#2a1c12", "#38261a", "#f7ead9", "#c2a586", "#4a3423", "#120b06", "#d97706", "#fde68a"] },
    { id: "neon-noturno", nome: "Neon Noturno", cores: ["#070b14", "#0d1526", "#14203a", "#e6f6ff", "#8fb3cc", "#1e3357", "#04070f", "#06b6d4", "#e879f9"] },
    { id: "minimalista", nome: "Minimalista", cores: ["#ffffff", "#ffffff", "#f2f2f2", "#111111", "#666666", "#e2e2e2", "#111111", "#111111", "#2563eb"] },
  ];

  const VARIAVEIS = [
    "--fundo", "--superficie", "--superficie-2", "--texto", "--texto-suave",
    "--borda", "--lateral", "--verde-vivo", "--amarelo",
  ];

  function aplicarTema(tema) {
    const raiz = document.documentElement;
    tema.cores.forEach((cor, indice) => raiz.style.setProperty(VARIAVEIS[indice], cor));
    raiz.style.setProperty("--verde", tema.cores[6]);
    raiz.setAttribute("data-tema", tema.id);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", tema.cores[6]);
    try { localStorage.setItem("canivete:tema", tema.id); } catch (e) { /* sem persistência */ }
  }

  function temaSalvo() {
    try {
      const id = localStorage.getItem("canivete:tema");
      return TEMAS.find((tema) => tema.id === id) || TEMAS[0];
    } catch (e) {
      return TEMAS[0];
    }
  }

  global.CaniveteThemes = { TEMAS, aplicarTema, temaSalvo };
})(window);
