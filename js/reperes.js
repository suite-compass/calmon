/* reperes.js — les repères communs aux applications de la suite.

   Ce fichier et reperes.css sont les mêmes partout, à l'octet près, comme
   suite.css : on les modifie dans Read'On, puis on les recopie. Trois repères,
   au même endroit et avec les mêmes mots d'une application à l'autre :
     - le haut-parleur, dans l'en-tête, coupe et remet le son ;
     - le cadenas prend la place du bouton Réglages quand tout est verrouillé ;
     - la main montre le geste, une fois, puis s'en va.
   Chaque application garde ses propres réglages : rien n'est partagé. */
(function (global) {
  'use strict';

  const D = document;

  function trace(d, plein) {
    return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      '<path d="' + d + '"/>' + (plein || '') + '</svg>';
  }
  const HP = 'M4 9.5h3.5L12 6v12l-4.5-3.5H4z';
  const SON = trace(HP + 'M15.5 9.5a3.6 3.6 0 0 1 0 5M18.3 6.8a7.4 7.4 0 0 1 0 10.4');
  const MUET = trace(HP + 'M16 9.5l5 5M21 9.5l-5 5');
  const CADENAS = trace('M8 11V7.8a4 4 0 0 1 8 0V11', '<rect x="5" y="11" width="14" height="9.5" rx="2.5" fill="currentColor"/>');

  /* ---- Un mot bref sous l'en-tête, lu aussi par les lecteurs d'écran ---- */
  let bulle = null, finBulle = 0;
  function dire(texte) {
    if (!bulle) {
      bulle = D.createElement('div');
      bulle.className = 'repere-bulle';
      bulle.setAttribute('role', 'status');
      D.body.append(bulle);
    }
    clearTimeout(finBulle);
    bulle.textContent = texte;
    bulle.classList.add('visible');
    finBulle = setTimeout(() => { bulle.classList.remove('visible'); bulle.textContent = ''; }, 4500);
  }

  /* ---- Le son ----
     coupe() dit si le son est coupé ; changer(oui) le coupe ou le remet.
     Le dessin change, et pas seulement sa couleur. */
  function son({ coupe, changer }) {
    const b = D.createElement('button');
    b.type = 'button';
    b.id = 'btn-son';
    b.className = 'repere-bouton';
    const theme = D.querySelector('.suite-nav :is(#btn-theme, #theme)');
    if (theme) theme.before(b);
    else D.querySelector('.suite-nav').append(b);
    function maj() {
      const muet = !!coupe();
      b.innerHTML = muet ? MUET : SON;
      b.setAttribute('aria-label', muet ? 'Remettre le son' : 'Couper le son');
      b.title = muet ? 'Remettre le son' : 'Couper le son';
      b.classList.toggle('muet', muet);
    }
    b.addEventListener('click', () => { changer(!coupe()); maj(); });
    maj();
    return { maj };
  }

  /* ---- Deux notes douces : c'est ça ----
     Fabriquées ici, sans fichier. Le volume est bas et borné. */
  let audio = null;
  function reveiller() {
    const A = global.AudioContext || global.webkitAudioContext;
    if (!A) return null;
    try {
      if (!audio) audio = new A();
      if (audio.state !== 'running') audio.resume();
    } catch (e) { return null; }
    return audio;
  }
  function tinter() {
    const a = reveiller();
    if (!a) return;
    const t0 = a.currentTime + .02;
    [[659.25, 0], [880, .13]].forEach(([f, d]) => {
      const o = a.createOscillator(), g = a.createGain(), t = t0 + d;
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(.1, t + .03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + .5);
      o.connect(g); g.connect(a.destination);
      o.start(t); o.stop(t + .55);
    });
  }

  /* ---- Le verrou ----
     bouton : celui des réglages. cle : où retenir le choix. changer(ferme) :
     facultatif. Dans la page, #btn-verrouiller ferme, et tout ce qui porte
     « a-verrouiller » se cache. Le logo, le son et le thème restent. */
  const DUREE = 1500;
  function verrou({ bouton, cle, changer }) {
    const page = D.documentElement;
    const avant = { html: bouton.innerHTML, nom: bouton.getAttribute('aria-label'), titre: bouton.getAttribute('title') };
    let ferme = false, minuteur = 0;
    try { ferme = localStorage.getItem(cle) === '1'; } catch (e) {}

    function remettre(nom, valeur) {
      if (valeur === null) bouton.removeAttribute(nom);
      else bouton.setAttribute(nom, valeur);
    }
    function maj() {
      if (ferme) page.dataset.verrou = 'oui';
      else delete page.dataset.verrou;
      bouton.classList.toggle('repere-cadenas', ferme);
      if (ferme) {
        bouton.innerHTML = CADENAS;
        bouton.setAttribute('aria-label', 'Verrouillé. Garde appuyé pour déverrouiller');
        bouton.title = 'Garde appuyé pour déverrouiller';
      } else {
        bouton.innerHTML = avant.html;
        remettre('aria-label', avant.nom);
        remettre('title', avant.titre);
      }
    }
    function regler(oui) {
      ferme = oui;
      try {
        if (oui) localStorage.setItem(cle, '1');
        else localStorage.removeItem(cle);
      } catch (e) {}   /* pas enregistré : le verrou tient jusqu'à la fermeture */
      maj();
      dire(oui ? 'C’est verrouillé. Pour déverrouiller, garde le doigt sur le cadenas.' : 'C’est déverrouillé.');
      if (changer) changer(oui);
    }

    function lacher() {
      clearTimeout(minuteur);
      minuteur = 0;
      bouton.classList.remove('appui');
    }
    function appuyer() {
      if (!ferme || minuteur) return;
      bouton.classList.add('appui');
      minuteur = setTimeout(() => { lacher(); avale = Date.now() + 1000; regler(false); }, DUREE);
    }
    let avale = 0;
    bouton.addEventListener('pointerdown', e => { if (e.isPrimary && !e.button) appuyer(); });
    ['pointerup', 'pointercancel', 'pointerleave', 'blur'].forEach(t => bouton.addEventListener(t, lacher));
    bouton.addEventListener('keydown', e => {
      if (!ferme || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      appuyer();
    });
    bouton.addEventListener('keyup', lacher);
    bouton.addEventListener('contextmenu', e => { if (ferme || minuteur) e.preventDefault(); });
    /* Un toucher bref n'ouvre rien : il rappelle comment faire. Le clic qui
       suit un appui long ne doit pas ouvrir les réglages non plus. */
    D.addEventListener('click', e => {
      if (!bouton.contains(e.target)) return;
      if (!ferme && Date.now() > avale) return;
      avale = 0;
      e.stopPropagation();
      e.preventDefault();
      if (ferme) dire('Garde le doigt sur le cadenas pour déverrouiller.');
    }, true);

    const b = D.getElementById('btn-verrouiller');
    if (b) b.addEventListener('click', () => {
      const d = b.closest('dialog');
      if (d && d.open) d.close();
      regler(true);
    });
    maj();
    return { ferme: () => ferme };
  }

  /* ---- La main ----
     de : un ou deux points de départ ; vers : où poser (absent : on touche).
     image : la carte tenue ressemble à ce qu'on prend ; sinon elle est
     blanche, pour ne pas désigner une réponse. immobile : sans mouvement.
     Le premier toucher l'efface : elle ne fait jamais attendre. */
  const MAIN = '<svg viewBox="0 0 48 60" aria-hidden="true" focusable="false"><path d="M17 33V9a5 5 0 0 1 10 0v16l12 3.4a6 6 0 0 1 4.4 6.6l-1.8 13A9 9 0 0 1 32.700 56H22.500a9 9 0 0 1-7.200-3.600L5.300 39a4.600 4.600 0 0 1 7-5.900z" ' +
    'fill="#fff" stroke="#16202B" stroke-width="3" stroke-linejoin="round"/></svg>';
  let enCours = null;

  function arreter() {
    if (!enCours) return;
    enCours.anims.forEach(a => a.cancel());
    clearTimeout(enCours.minuteur);
    enCours.zone.remove();
    enCours = null;
  }

  const milieu = e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, l: r.width, h: r.height }; };

  function geste({ de, vers, image, immobile, attente }) {
    arreter();
    const departs = [].concat(de).filter(Boolean);
    if (!departs.length) return;
    const doux = immobile || global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const zone = D.createElement('div');
    zone.className = 'repere-geste';
    zone.setAttribute('aria-hidden', 'true');
    const g = enCours = { zone, anims: [], minuteur: 0 };
    D.body.append(zone);

    function carte(depart, r) {
      let c;
      if (image) {
        c = depart.cloneNode(true);
        c.removeAttribute('id');
        c.tabIndex = -1;
      } else c = D.createElement('span');
      c.classList.add('repere-carte');
      c.classList.toggle('blanche', !image);
      /* Une grande réponse cacherait tout : la carte tenue reste petite. */
      const k = image ? Math.min(1, 150 / r.l, 110 / r.h) : 1;
      c.style.width = Math.min(150, r.l * k) + 'px';
      c.style.height = Math.min(110, r.h * k) + 'px';
      return c;
    }
    function main() {
      const m = D.createElement('span');
      m.className = 'repere-main';
      m.innerHTML = MAIN;
      return m;
    }
    const en = (p, e) => 'translate(' + p.x + 'px,' + p.y + 'px) translate(-50%,-50%) scale(' + (e || 1) + ')';
    /* Le bout du doigt, et non le milieu de la main, touche la cible. */
    const doigt = (p, e) => 'translate(' + (p.x - 22) + 'px,' + (p.y - 4) + 'px) scale(' + (e || 1) + ')';

    function passer() {
      if (enCours !== g) return;
      const depart = departs[0];
      if (!depart.isConnected || (vers && !vers.isConnected)) { arreter(); return; }
      const a = milieu(depart), b = vers ? milieu(vers) : a;
      if (!a.l || !b.l) { arreter(); return; }
      zone.textContent = '';
      const m = main(), c = vers && carte(depart, a);
      if (c) zone.append(c);
      zone.append(m);

      if (doux) {
        /* Sans mouvement : le trajet en pointillés, et la main à l'arrivée. */
        if (c) {
          c.style.transform = en(b);
          const t = D.createElement('span');
          t.className = 'repere-trajet';
          t.style.cssText = 'left:' + a.x + 'px;top:' + a.y + 'px;width:' + Math.hypot(b.x - a.x, b.y - a.y) +
            'px;transform:rotate(' + Math.atan2(b.y - a.y, b.x - a.x) + 'rad)';
          zone.prepend(t);
        }
        m.style.transform = doigt(b);
        g.minuteur = setTimeout(arreter, 4000);
        return;
      }
      const duree = vers ? 2300 : 1300;
      const joue = (e, etapes) => {
        const x = e.animate(etapes, { duration: duree, easing: 'ease-in-out', fill: 'both' });
        g.anims.push(x);
        return x;
      };
      if (c) joue(c, [
        { transform: en(a), opacity: 0 }, { transform: en(a), opacity: 0, offset: .2 },
        { transform: en(a, 1.05), opacity: 1, offset: .28 }, { transform: en(b, 1.05), opacity: 1, offset: .78 },
        { transform: en(b), opacity: 1, offset: .9 }, { transform: en(b), opacity: 0 }
      ]);
      joue(m, vers ? [
        { transform: doigt(a, 1.12), opacity: 0 }, { transform: doigt(a, 1.12), opacity: 1, offset: .14 },
        { transform: doigt(a, .94), opacity: 1, offset: .26 }, { transform: doigt(b, .94), opacity: 1, offset: .78 },
        { transform: doigt(b, 1.12), opacity: 1, offset: .9 }, { transform: doigt(b, 1.12), opacity: 0 }
      ] : [
        { transform: doigt(a, 1.15), opacity: 0 }, { transform: doigt(a, 1.15), opacity: 1, offset: .25 },
        { transform: doigt(a, .92), opacity: 1, offset: .5 }, { transform: doigt(a, 1.15), opacity: 1, offset: .75 },
        { transform: doigt(a, 1.15), opacity: 0 }
      ]);
      /* Une minuterie, et non la fin de l'animation : dans un onglet caché,
         elle ne viendrait pas. */
      g.minuteur = setTimeout(arreter, duree);
    }
    g.minuteur = setTimeout(passer, attente === undefined ? 900 : attente);
  }

  ['pointerdown', 'click', 'keydown', 'wheel'].forEach(t => D.addEventListener(t, arreter, { capture: true, passive: true }));
  global.addEventListener('resize', arreter);
  D.addEventListener('visibilitychange', () => {
    if (!D.hidden) return;
    arreter();
    if (audio && audio.state === 'running') audio.suspend();
  });

  /* Le menu peut être reconstruit ou réutilisé. Un seul jeu est en pause. */
  function reprise(cle) {
    D.querySelectorAll('#menu-cartes .menu-ouvrir').forEach(b => {
      const t = b.querySelector('.menu-textes');
      t.querySelector('.repere-reprise')?.remove();
      if (cle && b.dataset.cle === cle) {
        const indication = D.createElement('span');
        indication.className = 'repere-reprise';
        indication.textContent = 'Reprendre';
        t.append(indication);
      }
    });
  }

  global.Reperes = { reprise, son, verrou, geste, arreterGeste: arreter, tinter, amorcer: reveiller, dire, icones: { son: SON, muet: MUET, cadenas: CADENAS } };
})(window);
