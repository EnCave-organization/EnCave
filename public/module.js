/*
 * EnCave — module de réservation pour le site d'une cave (E5.1, E5.2).
 * Une ligne à coller : <script src="https://<EnCave>/module.js" data-cave="<adresse de la cave>" async></script>
 * - data-forme="calendrier" : le calendrier dans la page, à la place du script ; sinon un bouton « Réserver » qui ouvre une fenêtre.
 * - data-langue="de" : la langue du module ; sinon celle de la page, sinon celle du navigateur.
 * - data-offre="<id>" : ouvrir directement une offre.
 * Sans dépendance ; le formulaire ne se charge qu'à l'ouverture, le site de la cave reste rapide.
 */
(function () {
  var script = document.currentScript;
  if (!script || !script.dataset.cave) return;
  var origine = new URL(script.src).origin;
  var cave = encodeURIComponent(script.dataset.cave);
  var langue = (script.dataset.langue || document.documentElement.lang || navigator.language || "").slice(0, 2).toLowerCase();
  var page = origine + "/r/" + cave + "?cadre=1" + (langue ? "&lang=" + langue : "") + (script.dataset.offre ? "&offre=" + encodeURIComponent(script.dataset.offre) : "");
  var cadres = [];

  function cadre(titre) {
    var f = document.createElement("iframe");
    f.src = page;
    f.title = titre;
    f.setAttribute("allow", "clipboard-write");
    f.style.cssText = "display:block;width:100%;border:0;background:transparent;color-scheme:normal";
    cadres.push(f);
    return f;
  }

  // Le module dit sa hauteur : le cadre dans la page grandit avec lui, sans seconde barre de défilement.
  window.addEventListener("message", function (e) {
    if (e.origin !== origine || !e.data || e.data.encave !== "hauteur") return;
    for (var i = 0; i < cadres.length; i++) {
      if (cadres[i].contentWindow === e.source && cadres[i].dataset.encaveFixe !== "1") cadres[i].style.height = e.data.hauteur + "px";
    }
  });

  if (script.dataset.forme === "calendrier") {
    var f = cadre(script.dataset.cave);
    f.style.minHeight = "480px";
    f.loading = "lazy";
    script.parentNode.insertBefore(f, script.nextSibling);
    return;
  }

  fetch(origine + "/r/" + cave + "/module.json" + (langue ? "?lang=" + langue : ""))
    .then(function (r) {
      return r.ok ? r.json() : null;
    })
    .then(function (c) {
      if (!c) return;
      var bouton = document.createElement("button");
      bouton.type = "button";
      bouton.textContent = c.reserver;
      bouton.className = "encave-reserver";
      bouton.style.cssText =
        "display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 24px;border:0;border-radius:999px;cursor:pointer;font:600 16px/20px system-ui,-apple-system,'Segoe UI',sans-serif;background:" +
        c.couleur +
        ";color:" +
        c.encre;
      var fenetre = null;
      bouton.addEventListener("click", function () {
        if (!fenetre) {
          fenetre = document.createElement("dialog");
          fenetre.setAttribute("aria-label", c.reserver + " · " + c.nom);
          fenetre.style.cssText = "width:min(760px,100vw);height:min(860px,100dvh);max-width:100vw;max-height:100dvh;padding:0;border:0;border-radius:16px;overflow:hidden;background:#fff";
          var fermer = document.createElement("button");
          fermer.type = "button";
          fermer.textContent = "×";
          fermer.setAttribute("aria-label", c.fermer);
          fermer.style.cssText = "position:absolute;top:8px;right:8px;width:44px;height:44px;border:0;border-radius:50%;background:rgba(255,255,255,.9);font:400 28px/1 system-ui,sans-serif;cursor:pointer;z-index:1";
          fermer.addEventListener("click", function () {
            fenetre.close();
          });
          var f = cadre(c.reserver);
          f.dataset.encaveFixe = "1";
          f.style.height = "100%";
          fenetre.appendChild(fermer);
          fenetre.appendChild(f);
          fenetre.addEventListener("click", function (e) {
            if (e.target === fenetre) fenetre.close();
          });
          document.body.appendChild(fenetre);
        }
        fenetre.showModal();
      });
      // Un bloc autour du bouton : les thèmes WordPress placent les blocs dans la colonne du texte, et poussent un bouton seul au bord de l'écran.
      var bloc = document.createElement("div");
      bloc.appendChild(bouton);
      script.parentNode.insertBefore(bloc, script.nextSibling);
    })
    .catch(function () {});
})();
