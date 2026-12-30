(function(){
  var bar=document.querySelector('.bar'),q=document.getElementById('q'),box=document.getElementById('groups'),none=document.getElementById('none');
  var tiles=[].slice.call(document.querySelectorAll('.tile')),by='decade';
  var months='January February March April May June July August September October November December'.split(' ');
  var quiet=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
  var ease='linear(0,.0521,.1653,.2976,.4268,.5425,.6409,.7219,.7868,.838,.8778,.9084,.9317,.9493,.9625,.9724,.9797,.9852,.9892,.9921,.9943,.9958,.997,.9978,1)';
  if(!(window.CSS&&CSS.supports&&CSS.supports('animation-timing-function',ease)))ease='cubic-bezier(.2,.75,.2,1)';
  function moving(){return !quiet.matches&&!!Element.prototype.animate}
  function fold(s){return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
  tiles.forEach(function(t,i){t._i=i;t._s=fold(t.dataset.s)});
  function key(t){var d=t.dataset;return by=='decade'?d.decade:by=='rating'?d.rating:d.date.slice(0,6)}
  function heading(k){
    if(by=='decade')return document.createTextNode(k);
    if(by=='date')return document.createTextNode(months[+k.slice(4)-1]+' '+k.slice(0,4));
    var s=document.createElement('span');s.className='stars';s.setAttribute('role','img');
    s.setAttribute('aria-label',k+' out of 5 stars');s.textContent='★★★★★'.slice(0,Math.floor(k))+(k%1?'½':'');return s;
  }
  function draw(){
    var words=fold(q.value).split(/\s+/).filter(Boolean);
    var list=tiles.filter(function(t){return words.every(function(w){return t._s.indexOf(w)>-1})});
    list.sort(function(a,b){return by=='rating'?b.dataset.rating-a.dataset.rating||a._i-b._i:by=='date'?b.dataset.date-a.dataset.date||a._i-b._i:a._i-b._i});
    box.textContent='';var last=null,ul;
    list.forEach(function(t){var k=key(t);if(k!==last){last=k;var s=document.createElement('section');s.className='group';var h=document.createElement('h2');h.appendChild(heading(k));ul=document.createElement('ul');ul.className='grid';s.appendChild(h);s.appendChild(ul);box.appendChild(s)}ul.appendChild(t)});
    none.hidden=list.length>0;
  }
  function pick(v){by=v;[].forEach.call(document.querySelectorAll('.seg button'),function(b){b.setAttribute('aria-pressed',b.dataset.by==v)})}
  function toTop(){var m=document.getElementById('reviews');if(m.getBoundingClientRect().top<0)m.scrollIntoView()}

  // rearrange, letting the posters on screen glide to their new places
  function onscreen(r){return r.width>0&&r.bottom>0&&r.top<innerHeight}
  function stop(t){if(t._a){t._a.cancel();t._a=null}}
  function play(t,frames,time,delay){t._a=t.animate(frames,{duration:time,delay:delay||0,easing:ease,fill:'backwards'});t._a.onfinish=function(){t._a=null}}
  function ghost(t,r){
    var g=t.cloneNode(true);g.removeAttribute('id');g.setAttribute('aria-hidden','true');g.inert=true;
    g.className='tile ghost';g.style.cssText='left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px';
    document.body.appendChild(g);
    var a=g.animate([{opacity:1,transform:'none'},{opacity:0,transform:'scale(.92)'}],{duration:160,easing:'ease-out',fill:'forwards'});
    a.onfinish=a.oncancel=function(){g.remove()};setTimeout(function(){g.remove()},320);
  }
  function rearrange(swift){
    if(!moving()){draw();toTop();return}
    var was=tiles.map(function(t){return t.isConnected?t.getBoundingClientRect():null});
    var olds=[].map.call(box.querySelectorAll('h2'),function(h){return h.textContent}).join('|');
    tiles.forEach(stop);draw();toTop();
    var heads=box.querySelectorAll('h2');
    var changed=[].map.call(heads,function(h){return h.textContent}).join('|')!==olds;
    var now=tiles.map(function(t){return t.isConnected?t.getBoundingClientRect():null}),n=0;
    tiles.forEach(function(t,i){
      var a=was[i]&&onscreen(was[i])?was[i]:null,b=now[i]&&onscreen(now[i])?now[i]:null;
      if(b)t._seen=1;
      if(a&&b){
        var x=a.left-b.left,y=a.top-b.top;
        if(Math.abs(x)>1||Math.abs(y)>1)play(t,[{transform:'translate('+x+'px,'+y+'px)'},{transform:'none'}],swift?300:440);
      }else if(b){play(t,[{opacity:0,transform:'translateY(12px) scale(.96)'},{opacity:1,transform:'none'}],320,swift?0:Math.min(40+n++*12,160))}
      else if(a&&!now[i])ghost(t,a);
    });
    if(changed&&!swift)[].forEach.call(heads,function(h){h._seen=1;if(onscreen(h.getBoundingClientRect()))h.animate([{opacity:0,transform:'translateX(-14px)'},{opacity:1,transform:'none'}],{duration:320,easing:ease})});
    watch();
  }

  // the red line under Decade, Rating and Watched slides to the one pressed
  function line(from,to){
    if(!moving()||!from||from===to)return;
    var a=from.getBoundingClientRect(),b=to.getBoundingClientRect();
    try{to.animate([{transform:'translateX('+(a.left-b.left)+'px) scaleX('+a.width/b.width+')'},{transform:'none'}],{duration:360,easing:ease,pseudoElement:'::after'})}catch(e){}
  }

  // posters and headings settle once as they come up from the bottom edge; anything already past it is left alone
  var io=null,first=true;
  function settle(list){
    var opening=first;first=false;
    list.forEach(function(x){
      var t=x.target;if(!x.isIntersecting||t._seen)return;
      t._seen=1;io.unobserve(t);
      if(opening||!moving()||t._a||t.getBoundingClientRect().top<innerHeight*.6)return;
      if(t.tagName=='H2'){t.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:420,easing:ease,fill:'backwards'});return}
      var col=Math.round(t.offsetLeft/(t.offsetWidth||1))%8;
      play(t,[{opacity:0,transform:'translateY(28px) scale(.96)'},{opacity:1,transform:'none'}],460,col*40);
    });
  }
  function watch(){
    if(!window.IntersectionObserver)return;
    if(!io)io=new IntersectionObserver(settle);
    [].forEach.call(box.querySelectorAll('.tile,h2'),function(t){if(!t._seen)io.observe(t)});
  }

  try{var s=sessionStorage.getItem('by');if(s=='rating'||s=='date'){pick(s);draw()}}catch(e){}
  document.querySelector('.seg').addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b)return;
    var old=document.querySelector('.seg [aria-pressed=true]');if(old===b){toTop();return}
    pick(b.dataset.by);line(old,b);try{sessionStorage.setItem('by',by)}catch(x){}rearrange(false);
  });
  q.addEventListener('input',function(){rearrange(true)});
  q.addEventListener('keydown',function(e){if(e.key=='Enter')q.blur()});
  bar.hidden=false;
  watch();

  // larger screens show the whole wall, so fetch the rest of it straight away
  if(!window.matchMedia||matchMedia('(min-width:481px)').matches)[].forEach.call(document.querySelectorAll('.wall img[loading]'),function(i){i.loading='eager'});

  // rest the moving cover while it is out of sight
  var cover=document.querySelector('.cover');
  if(window.IntersectionObserver)new IntersectionObserver(function(l){cover.classList.toggle('rest',!l[l.length-1].isIntersecting)}).observe(cover);
})();
