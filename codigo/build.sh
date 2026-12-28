#!/bin/sh
cd "$(dirname "$0")"
{ printf '<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>Meu Financeiro</title>\n<style>\n'; cat style.css; printf '</style>\n<script>try{document.documentElement.dataset.theme=localStorage.getItem("mf-tema")==="light"?"light":"dark"}catch(e){}</script>\n</head>\n<body>\n<div id="root"></div><div id="tip"></div><div id="toast" role="status"></div>\n<script>\n'; cat icons.js core.js ui.js views.js; printf '</script>\n</body>\n</html>\n'; } > "Meu Financeiro.html"
