(function(){
  var bar=document.querySelector('.bar'),q=document.getElementById('q'),box=document.getElementById('groups'),none=document.getElementById('none');
  var tiles=[].slice.call(document.querySelectorAll('.tile')),by='decade';
  var months='January February March April May June July August September October November December'.split(' ');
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
  try{var s=sessionStorage.getItem('by');if(s=='rating'||s=='date'){pick(s);draw()}}catch(e){}
  document.querySelector('.seg').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;pick(b.dataset.by);try{sessionStorage.setItem('by',by)}catch(x){}draw();toTop()});
  q.addEventListener('input',function(){draw();toTop()});
  bar.hidden=false;
})();
