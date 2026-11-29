const asset=path=>new URL('../../assets/'+path,import.meta.url).href;
export function mountGardenDoor(button,onExit){
 button.innerHTML='<span class="garden-door-placement"><span class="garden-door-leaf"><img class="garden-door-closed" alt=""><img class="garden-door-open" alt=""><span class="garden-door-sign"><img alt=""><span>חזרה לבית</span></span></span></span>';
 button.querySelector('.garden-door-closed').src=asset('scenes/garden/props/home-door/images/closed.png');
 button.querySelector('.garden-door-open').src=asset('scenes/garden/props/home-door/images/half-open.png');
 button.querySelector('.garden-door-sign img').src=asset('scenes/shops/props/17-storefronts/images/sign.png');
 button.setAttribute('aria-label','חזרה לבית דרך הדלת');button.removeAttribute('title');
 let timer=0,leaving=false;
 button.onclick=()=>{if(leaving)return;leaving=true;button.dataset.leaving='true';button.setAttribute('aria-busy','true');timer=setTimeout(()=>{onExit();reset();},matchMedia('(prefers-reduced-motion:reduce)').matches?0:320);};
 function reset(){clearTimeout(timer);timer=0;leaving=false;button.dataset.leaving='false';button.removeAttribute('aria-busy');}
 return {reset,destroy(){reset();button.onclick=null;}};
}
