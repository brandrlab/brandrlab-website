/* Sichtbarkeits-Check (Marketing und Anfragen, Bonus Personal). Keine Drittanbieter-Skripte, keine Cookies.
   Das Funnelspot-Formular lädt erst nach Klick, mit Score und Antworten vorbelegt. Volltexte der Prompts stehen nicht in dieser Seite. */
(function(){
  // Kontakt-ID aus dem Instagram-Link einmal merken und sofort aus der Adresszeile nehmen,
  // damit ein kopierter oder weitergeleiteter Link den Kontakt nicht ueberschreibt.
  var KID = null;
  try {
    var u = new URL(location.href), k = u.searchParams.get('contact_id');
    if(k && /^[A-Za-z0-9]{10,40}$/.test(k)) KID = k;
    if(u.searchParams.has('contact_id')){ u.searchParams.delete('contact_id'); history.replaceState(null,'',u.pathname+u.search+u.hash); }
  } catch(e){}
  var FORMULAR = "https://api.leadconnectorhq.com/widget/form/QqKO1wQacrjuziFgzUfe"; // Funnelspot-Formular, startet den Double-Opt-in
  var DATEN = JSON.parse(document.getElementById('sc-daten').textContent);
  // Score zaehlt nur Frage 1 bis 10 (Marketing und Anfragen, Pflicht). Frage 11 und 12 (Personal) sind freiwillige Bonusfragen.
  var GESAMT = DATEN.length, SCOREMAX = 10;
  var PFLICHT = DATEN.filter(function(f){return f.nr<=SCOREMAX}).length;
  var GRUPPEN = {1:"Sichtbarkeit, Anfragen und Ablauf",11:"Bonus · nur falls ihr gerade Leute sucht, sonst einfach überspringen"};
  var BAENDER = [
    {min:8, titel:"Sichtbar: kaum Lücken", text:"Euer Betrieb ist online gut sichtbar und Anfragen landen sauber bei euch. Der nächste Hebel ist Regelmäßigkeit: ein fester Plan für Beiträge und ein Blick auf die Zahlen, damit es so bleibt."},
    {min:5, titel:"Lücken: sichtbar, aber nicht planbar", text:"Ihr seid online da, aber Anfragen kommen nicht verlässlich. Die größten Hebel sind meistens: ein klares Profil, regelmäßige Beiträge mit echten Einblicken und ein Anfrageweg, bei dem nach der Anfrage nichts liegen bleibt. Fang mit den Nein-Antworten an, eine pro Woche."},
    {min:0, titel:"Zu leise: Anfragen kommen eher zufällig", text:"Anfragen kommen bei euch eher durch Empfehlungen und Zufall als über einen Weg, den ihr steuert. Das ist normal bei Betrieben, die gute Arbeit machen und keine Zeit für Marketing haben. Genau dafür ist Brandr Lab gebaut: Social Media und Online-Marketing, die euch sichtbar machen, und ein sauberer Ablauf, der aus Sichtbarkeit Anfragen macht."}
  ];
  var antworten = {}; // nr -> true (Ja) / false (Nein)
  var $ = function(id){return document.getElementById(id)};
  var el = function(tag, attrs, text){var e=document.createElement(tag);for(var k in attrs||{})e.setAttribute(k,attrs[k]);if(text!=null)e.textContent=text;return e};

  var liste = $('sc-fragen');
  DATEN.forEach(function(f){
    if(GRUPPEN[f.nr]){var g=el('li',{'class':'sc-gruppe'});g.appendChild(el('div',{'class':'mono'},GRUPPEN[f.nr]));liste.appendChild(g);}
    var li = el('li',{id:'frage-'+f.nr});
    li.appendChild(el('div',{'class':'mono'},'Frage '+f.nr+' · '+f.titel));
    li.appendChild(el('h3',{id:'fr-'+f.nr+'-t'},f.frage));
    var wahl = el('div',{'class':'sc-wahl',role:'group','aria-labelledby':'fr-'+f.nr+'-t'});
    [['Ja',true,'ja'],['Nein',false,'nein']].forEach(function(o){
      var b = el('button',{type:'button','class':o[2],'aria-pressed':'false'},o[0]);
      b.addEventListener('click',function(){antworten[f.nr]=o[1];zeichnen();});
      wahl.appendChild(b);
    });
    li.appendChild(wahl); liste.appendChild(li);
  });

  function band(score){for(var i=0;i<BAENDER.length;i++)if(score>=BAENDER[i].min)return BAENDER[i];}
  function stand(){
    var ja=0,beantwortet=0;
    var pj=0;
    var pb=0;
    DATEN.forEach(function(f){if(f.nr in antworten){if(f.nr<=SCOREMAX)beantwortet++;else pb++;if(antworten[f.nr]){if(f.nr<=SCOREMAX)ja++;else pj++;}}});
    return {ja:ja,beantwortet:beantwortet,personalJa:pj,personalBeantwortet:pb};
  }
  function zeichnen(){
    var s = stand();
    DATEN.forEach(function(f){
      var bs = document.querySelectorAll('#frage-'+f.nr+' button');
      bs[0].setAttribute('aria-pressed', antworten[f.nr]===true);
      bs[1].setAttribute('aria-pressed', antworten[f.nr]===false);
    });
    $('sc-ja').textContent = s.ja; $('sc-offen').textContent = PFLICHT - s.beantwortet;
    $('sc-fort').style.width = (s.beantwortet*100/PFLICHT)+'%';
    var erg = $('sc-ergebnis'); erg.hidden = s.beantwortet === 0 && s.personalBeantwortet === 0;
    var b = band(s.ja);
    $('sc-band-punkte').textContent = s.ja+' von 10 Punkten'+(s.beantwortet===PFLICHT?(s.personalBeantwortet?' · Bonus Personal: '+s.personalJa+' von '+s.personalBeantwortet:''):' · noch '+(PFLICHT-s.beantwortet)+' Fragen offen');
    $('sc-band-titel').textContent = b.titel; $('sc-band-text').textContent = b.text;
    var karten = $('sc-karten'); karten.textContent = '';
    var neins = DATEN.filter(function(f){return antworten[f.nr]===false});
    if(s.beantwortet===PFLICHT && neins.length===0){karten.appendChild(el('p',{},'Keine offenen Baustellen. Halte den Rhythmus mit einem festen Plan für eure Beiträge.'));return;}
    if(neins.length===0){karten.appendChild(el('p',{},'Zu jedem Nein erscheint hier, was du tun kannst.'));return;}
    neins.forEach(function(f){
      var k = el('div',{'class':'sc-karte'});
      k.appendChild(el('div',{'class':'mono'},'Lücke '+f.nr+' · '+f.titel));
      k.appendChild(el('h4',{},f.todo));
      k.appendChild(el('strong',{},'So löst du es'));
      var ol = el('ol'); f.fix.forEach(function(x){ol.appendChild(el('li',{},x))}); k.appendChild(ol);
      k.appendChild(el('strong',{},'Dein KI-Prompt (Vorschau)'));
      k.appendChild(el('div',{'class':'sc-prompt','aria-label':'Vorschau des KI-Prompts'},f.vorschau));
      var h = el('p',{'class':'sc-hinweis'},'Du willst den kompletten KI-Prompt? ');
      var a = el('a',{href:'#sc-form'},'Lass dir deine Auswertung per E-Mail schicken.'); h.appendChild(a); k.appendChild(h);
      karten.appendChild(k);
    });
  }
  zeichnen();

  var meldung = $('sc-meldung');
  function melden(t){meldung.textContent=t;meldung.hidden=false;}
  $('sc-oeffnen').addEventListener('click',function(){
    var s = stand();
    if(s.beantwortet<PFLICHT){melden('Beantworte bitte zuerst die Fragen 1 bis 10, dann passt dein Plan. Die Bonusfragen zum Personal sind freiwillig.');document.getElementById('selbstcheck').scrollIntoView();return;}
    meldung.hidden = true;
    var neins = DATEN.filter(function(f){return antworten[f.nr]===false}).map(function(f){return f.nr});
    var q = new URLSearchParams();
    q.set('selbstcheck_score', s.ja);
    q.set('selbstcheck_band', band(s.ja).titel);
    q.set('selbstcheck_neins', neins.length ? '|'+neins.join('|')+'|' : '');
    q.set('selbstcheck_antworten', DATEN.map(function(f){return f.nr+':'+(f.nr in antworten?(antworten[f.nr]?'ja':'nein'):'übersprungen')}).join(', '));
    new URLSearchParams(location.search).forEach(function(v,k){if(/^utm_/.test(k))q.set(k,v)});
    // Kommt der Besuch aus der Instagram-Automation, haengt die Funnelspot-Kontakt-ID am Link: dann aktualisiert das Formular diesen Kontakt statt einen doppelten anzulegen.
    if(KID) q.set('contact_id', KID);
    var r = $('sc-rahmen'); r.textContent = '';
    r.appendChild(el('iframe',{src:FORMULAR+'?'+q.toString(),title:'Lösungsplan anfordern','class':'sc-iframe',loading:'eager'}));
    this.hidden = true;
    document.dispatchEvent(new CustomEvent('selbstcheck_lead',{detail:{score:s.ja}}));
  });
})();
