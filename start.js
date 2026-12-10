/* Startseite: Einblenden, Sticky-Drift, Wisch-Fortschritt.
   Fallback: ohne JS ist alles sichtbar (Klasse .js fehlt), nach 1,2 s wird alles Sichtbare gezeigt,
   beim schnellen Scrollen wird alles Vorbeigescrollte gezeigt, reduzierte Bewegung zeigt sofort alles. */
(function(){
  window.blStart=true;
  var els=[].slice.call(document.querySelectorAll('.fly,.hoch'));
  var h1=document.getElementById('h1');
  function zeig(e){e.classList.add('da')}
  function alles(){els.forEach(zeig);if(h1)zeig(h1)}
  if(!('IntersectionObserver' in window)){alles();return}
  /* Bewegung reduzieren (meldet u. a. der Instagram-Browser): nur weich einblenden, nichts fliegt oder wandert */
  var sanft=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){zeig(e.target);io.unobserve(e.target)}})},{rootMargin:'0px 0px -20% 0px'});
  els.forEach(function(e){io.observe(e)});
  requestAnimationFrame(function(){if(h1)zeig(h1)});
  setTimeout(function(){
    els.forEach(function(e){var r=e.getBoundingClientRect();if(r.top<innerHeight&&r.bottom>0)zeig(e)});
    if(h1)zeig(h1);
  },1200);

  var vh=innerHeight,vw=innerWidth;
  addEventListener('resize',function(){if(innerWidth!==vw){vw=innerWidth;vh=innerHeight}});
  var st=document.getElementById('stick'),dr=document.getElementById('drift'),tick=false;
  function lauf(){
    tick=false;
    els.forEach(function(e){if(!e.classList.contains('da')&&e.getBoundingClientRect().top<vh*.8)zeig(e)});
    if(st&&dr&&!sanft){
      var r=st.getBoundingClientRect(),h=r.height-vh;
      if(r.top<vh&&r.bottom>0){
        var p=Math.min(1,Math.max(0,-r.top/(h>0?h:1)));
        dr.style.transform='translate3d('+(-p*Math.max(0,dr.scrollWidth-innerWidth+40))+'px,0,0)';
      }
    }
  }
  addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(lauf)}},{passive:true});
  lauf();

  var w=document.getElementById('wisch'),f=document.getElementById('fort');
  if(w&&f)w.addEventListener('scroll',function(){var m=w.scrollWidth-w.clientWidth;f.style.transform='scaleX('+(.2+.8*(m?w.scrollLeft/m:0))+')'},{passive:true});
})();
