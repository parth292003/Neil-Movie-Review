/* Movement shared by every page. Nothing is ever hidden from here: without this file the site simply stands still. */
(function(){
  var root=document.documentElement,store={get:function(k){try{return sessionStorage.getItem(k)}catch(e){return null}},set:function(k,v){try{sessionStorage.setItem(k,v)}catch(e){}}};
  var film=/\/film\/[^\/]+\/(index\.html)?$/.test(location.pathname),here=film?location.pathname.replace(/index\.html$/,''):'home';
  var quiet=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
  function path(a){return a?new URL(a.href,location.href).pathname:''}
  function plain(e){return !e.defaultPrevented&&!e.button&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey}
  function unname(){[].forEach.call(document.querySelectorAll('.tile img'),function(i){i.style.viewTransitionName=''})}
  function seen(el){var r=el.getBoundingClientRect();return r.bottom>70&&r.top<innerHeight&&r.width>0}

  // a touch always wins: it cuts short any page change still playing
  var playing=null;
  document.addEventListener('pointerdown',function(){if(playing){playing.skipTransition();playing=null}},true);

  // arriving
  addEventListener('pagereveal',function(e){
    clearDrag();
    var from=store.get('at'),go=store.get('go'),vt=e.viewTransition;
    store.set('at',here);store.set('go','');
    if(vt){playing=vt;vt.finished.then(function(){playing=null},function(){playing=null})}
    if(film){
      var way='';
      if(go&&go.slice(5)===here)way=go.slice(0,4);
      else if(from&&from!=='home'){
        if(from===path(document.querySelector('a[rel=prev]')))way='next';
        else if(from===path(document.querySelector('a[rel=next]')))way='prev';
      }
      var poster=document.querySelector('.poster');
      if(poster)poster.style.viewTransitionName='';
      if(vt)root.dataset.vt=quiet.matches?'open':way||'open';
    }else{
      unname();
      if(!vt)return;
      root.dataset.vt='home';
      if(from&&from!=='home'&&!quiet.matches){
        var slug=from.split('/').slice(-2)[0],img=document.querySelector('.tile a[href="film/'+slug+'/"] img');
        if(img&&seen(img)){img.style.viewTransitionName='poster';vt.finished.then(unname,unname)}
      }
    }
  });

  // leaving
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href]');
    if(!a||!plain(e))return;
    if(a.rel==='prev'||a.rel==='next'){
      store.set('go',a.rel+' '+path(a));
      var p=document.querySelector('.poster');if(p)p.style.viewTransitionName='none';
    }else if(a.parentNode.className==='tile'){
      unname();a.querySelector('img').style.viewTransitionName='poster';
    }else if(film&&a.parentNode.className==='top'){
      // back to the same spot in the list, when that is where the reader came from
      var ref='';try{var u=new URL(document.referrer);if(u.origin===location.origin)ref=u.pathname}catch(x){}
      if(ref.replace(/index\.html$/,'')===path(a)&&history.length>1){
        e.preventDefault();
        var t=setTimeout(function(){location.href=a.href},700);
        addEventListener('pagehide',function(){clearTimeout(t)},{once:true});
        history.back();
      }
    }
  });
  addEventListener('pageshow',function(e){
    clearDrag();
    if(e.persisted){var p=document.querySelector('.poster');if(p)p.style.viewTransitionName=''}
  });

  // get the large poster on its way as the finger lands; the listener also lets iPhones show the pressed state
  document.addEventListener('touchstart',early,{passive:true});
  document.addEventListener('mouseover',early,{passive:true});
  function early(e){
    var a=e.target.closest&&e.target.closest('.tile a, .pn a');
    if(!a||a._early)return;a._early=1;
    var slug=path(a).split('/').slice(-2)[0];
    new Image().src=(film?'../../':'')+'posters/'+slug+'.jpg';
    fetchPage(a);
  }
  function fetchPage(a){if(a&&window.fetch)fetch(a.href).catch(function(){})}

  // on a phone, a sideways swipe on a review moves to the next or previous one, following the finger;
  // the screen edges are left to Safari's own back swipe
  var main=null,d=null;
  function clearDrag(){if(main)main.style.transform=''}
  if(film&&'ontouchstart' in window)addEventListener('DOMContentLoaded',function(){
    main=document.querySelector('main');
    var prev=document.querySelector('a[rel=prev]'),next=document.querySelector('a[rel=next]');
    setTimeout(function(){fetchPage(prev);fetchPage(next)},900);
    main.addEventListener('touchstart',function(e){
      var t=e.touches[0];d=null;
      if(e.touches.length>1||t.clientX<34||t.clientX>innerWidth-34||(window.visualViewport&&visualViewport.scale>1.02))return;
      d={x:t.clientX,y:t.clientY,at:e.timeStamp,dx:0,on:false};
    },{passive:true});
    main.addEventListener('touchmove',function(e){
      if(!d)return;
      var t=e.touches[0],x=t.clientX-d.x,y=t.clientY-d.y;
      if(e.touches.length>1){d=null;settle();return}
      if(!d.on){
        if(Math.abs(y)>10&&Math.abs(y)>=Math.abs(x)*.8){d=null;return}
        if(Math.abs(x)<12)return;
        if(String(getSelection&&getSelection())){d=null;return}
        d.on=true;d.x+=x>0?12:-12;x=t.clientX-d.x;
      }
      d.dx=x;
      if(!quiet.matches)main.style.transform='translateX('+(x>0&&!prev||x<0&&!next?x*.25:x*.85)+'px)';
    },{passive:true});
    function end(e){
      if(!d)return;var g=d;d=null;if(!g.on)return;
      var fast=Math.abs(g.dx)/(e.timeStamp-g.at||1)>.45&&Math.abs(g.dx)>36,a=g.dx<0?next:prev;
      if(e.type==='touchend'&&a&&(fast||Math.abs(g.dx)>innerWidth*.3)){early({target:a});a.click()}else settle();
    }
    main.addEventListener('touchend',end,{passive:true});main.addEventListener('touchcancel',end,{passive:true});
    function settle(){
      var now=main.style.transform;main.style.transform='';
      if(now&&!quiet.matches&&main.animate)main.animate([{transform:now},{transform:'none'}],{duration:320,easing:'cubic-bezier(.2,.8,.2,1)'});
    }
  });
})();
