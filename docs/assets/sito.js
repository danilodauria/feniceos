/* FeniceOS — sito di download: dati della ISO, «Che cosa cambia» e pulsante «Copia». © 2026 Danilo D'Auria — codice MIT.
   I dati della versione stanno in dati/iso.json, le voci «Che cosa cambia» in dati/novita.json
   (si aggiornano con strumenti/aggiorna-iso.py o modificando i file su GitHub).
   La pagina contiene già gli stessi valori: se i file non si leggono (per esempio aprendo la pagina dal disco), resta tutto corretto. */
(function () {
  "use strict";
  var MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
  function gb(byte) { return (byte / 1e9).toFixed(2).replace(".", ",") + " GB"; }
  function dataLunga(iso) { var p = String(iso || "").split("-"); return p.length === 3 ? (+p[2]) + " " + MESI[+p[1] - 1] + " " + p[0] : iso; }
  function applica(d) {
    var v = { versione: d.versione, nome: d.nome, base: d.base, architettura: d.architettura, sha256: d.sha256,
              dimensione: d.byte ? gb(d.byte) : null, data_lunga: dataLunga(d.data) };
    Array.prototype.forEach.call(document.querySelectorAll("[data-iso]"), function (el) {
      var k = el.getAttribute("data-iso"); if (v[k]) el.textContent = v[k];
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-iso-href]"), function (el) {
      var k = el.getAttribute("data-iso-href"); if (d[k] && /^https:\/\//.test(d[k])) el.href = d[k];
    });
    caricaNovita(d.versione);
  }

  /* «Che cosa cambia»: disegna l'elenco dei rilasci e segna quello che corrisponde
     alla versione in download (quella di dati/iso.json). */
  function disegnaNovita(elenco, versioneCorrente) {
    var contenitore = document.getElementById("rilasci");
    if (!contenitore || !elenco || !elenco.length) return;
    while (contenitore.firstChild) contenitore.removeChild(contenitore.firstChild);
    elenco.forEach(function (rilascio) {
      var attuale = rilascio.versione === versioneCorrente;
      var voce = document.createElement("li");
      voce.className = "rilascio" + (attuale ? " attuale" : "");
      if (rilascio.versione) voce.setAttribute("data-versione", rilascio.versione);
      var testa = document.createElement("div"); testa.className = "intestazione";
      var titolo = document.createElement("h3"); titolo.textContent = "FeniceOS " + (rilascio.versione || "");
      testa.appendChild(titolo);
      if (rilascio.data) {
        var quando = document.createElement("span"); quando.className = "quando"; quando.textContent = dataLunga(rilascio.data);
        testa.appendChild(quando);
      }
      if (attuale) {
        var etichetta = document.createElement("span"); etichetta.className = "etichetta"; etichetta.textContent = "In download";
        testa.appendChild(etichetta);
      }
      voce.appendChild(testa);
      if (rilascio.titolo) {
        var sommario = document.createElement("p"); sommario.className = "titolo-rilascio"; sommario.textContent = rilascio.titolo;
        voce.appendChild(sommario);
      }
      var punti = document.createElement("ul");
      (rilascio.voci || []).forEach(function (testo) {
        var punto = document.createElement("li"); punto.textContent = testo; punti.appendChild(punto);
      });
      voce.appendChild(punti);
      contenitore.appendChild(voce);
    });
  }
  function caricaNovita(versioneCorrente) {
    if (!window.fetch || location.protocol === "file:") return;
    fetch("dati/novita.json", { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && d.versioni) disegnaNovita(d.versioni, versioneCorrente); })
      .catch(function () { /* restano le voci già scritte nella pagina */ });
  }
  try {
    if (window.fetch && location.protocol !== "file:") {
      fetch("dati/iso.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { if (d) applica(d); }).catch(function () {});
    }
  } catch (e) { /* restano i valori scritti nella pagina */ }

  var avviso = document.getElementById("avviso"), timer;
  function mostra(t) { avviso.textContent = t; avviso.classList.add("si"); clearTimeout(timer); timer = setTimeout(function () { avviso.classList.remove("si"); }, 2400); }
  Array.prototype.forEach.call(document.querySelectorAll("[data-copia]"), function (b) {
    b.addEventListener("click", function () {
      var testo = document.querySelector(b.getAttribute("data-copia")).textContent.trim();
      function vecchio() {
        var t = document.createElement("textarea"); t.value = testo; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
        document.body.appendChild(t); t.select();
        try { document.execCommand("copy"); mostra("Impronta copiata"); } catch (e) { mostra("Selezionala e copiala con Ctrl + C"); }
        document.body.removeChild(t);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(testo).then(function () { mostra("Impronta copiata"); }, vecchio);
      else vecchio();
    });
  });
})();
