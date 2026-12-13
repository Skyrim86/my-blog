(() => {
  const root=document.querySelector('.sy-page');
  if(!root)return;
  function jump(){
    const item=document.getElementById(location.hash.slice(1));
    if(!item?.matches('.sy-lesson'))return;
    item.open=true;
    item.scrollIntoView({block:'start'});
  }
  window.addEventListener('hashchange',jump);
  if(location.hash)jump();
  const units=[...root.querySelectorAll('.sy-unit')];
  const links=root.querySelectorAll('.sy-tabs > a');
  let active;
  function highlight(){
    const current=units.filter(unit=>unit.getBoundingClientRect().top<=160).pop() || units[0];
    if(active===current)return;
    active=current;
    links.forEach(link=>{
      if(link.hash==='#'+active.id)link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll',highlight,{passive:true});
  highlight();
})();
