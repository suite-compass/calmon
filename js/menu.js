/* menu.js — l'écran d'ouverture : une carte par jeu, avec une image, un nom et
   une phrase. On touche une carte, le jeu s'ouvre. Rien d'autre à choisir ici.
   Le même menu que dans Meet'On, Read'On et Fun'On.

   Chaque jeu déclare lui-même ce qu'il montre, dans Jouets.<clé> :
   nom, phrase et image(ctx, l, h, profil).

   Les images sont peintes par le code, avec la palette de chaque jeu : elles
   suivent donc la teinte et le confort visuel, et rien n'est téléchargé.

   Pas de bouton « Écouter » ici, contrairement aux trois autres menus : tant
   qu'on n'a pas allumé le son, Calm'On ne fait aucun bruit. */
(function (global) {
  'use strict';

  const $ = id => document.getElementById(id);
  const L = 480, H = 340;               /* le repère de toutes les images */
  let cles = [], choisir = () => {}, avant = () => {};
  let couleurs = '';                    /* celles avec lesquelles on a peint */

  function el(nom, classe, texte) {
    const e = document.createElement(nom);
    if (classe) e.className = classe;
    if (texte !== undefined) e.textContent = texte;
    return e;
  }

  function carte(cle) {
    const jouet = Jouets[cle], li = el('li', 'menu-carte');
    const b = el('button', 'menu-ouvrir'), image = el('span', 'menu-image'), textes = el('span', 'menu-textes');
    b.type = 'button';
    b.dataset.cle = cle;
    const toile = el('canvas');
    toile.width = L * 2;                /* deux fois plus fine que le repère, */
    toile.height = H * 2;               /* pour rester nette */
    image.append(toile);
    image.setAttribute('aria-hidden', 'true');
    textes.append(el('strong', 'menu-nom', jouet.nom), ' ', el('span', 'menu-phrase', jouet.phrase));
    b.append(image, textes);
    b.addEventListener('click', () => choisir(cle));
    li.append(b);
    return li;
  }

  /* Repeindre seulement si les couleurs ont changé depuis la dernière fois. */
  function peindre() {
    const cartes = document.querySelectorAll('.menu-ouvrir');
    if (!cartes.length || couleurs === Profil.signatureCouleurs()) return;
    couleurs = Profil.signatureCouleurs();
    cartes.forEach(b => {
      const c = b.querySelector('canvas').getContext('2d');
      c.setTransform(2, 0, 0, 2, 0, 0);
      c.clearRect(0, 0, L, H);
      c.save();
      Jouets[b.dataset.cle].image(c, L, H, Profil.courant());
      c.restore();
    });
  }

  function ouvert() { return !$('menu').hidden; }

  function basculer(oui) {
    $('menu').hidden = !oui;
    $('scene').hidden = oui;
    $('btn-logo').disabled = oui;
    document.body.classList.toggle('au-menu', oui);
  }

  function montrer() {
    basculer(true);
    if (!$('menu-cartes').children.length) $('menu-cartes').append(...cles.map(carte));
    peindre();
    $('menu').scrollTop = 0;
  }

  function revenir() {
    avant();
    montrer();
    $('titre-menu').focus({ preventScroll: true });
  }

  function brancher(liste, faire, quitter) {
    cles = liste;
    choisir = faire;
    avant = quitter;
    $('btn-logo').addEventListener('click', revenir);
  }

  global.Menu = { brancher, montrer, fermer: () => basculer(false), ouvert, peindre };
})(window);
