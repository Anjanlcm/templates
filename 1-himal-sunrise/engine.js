/* Shared scroll engine: Lenis smooth scrolling + eased, layout-free parallax.
   data-p="0.2"           moves an element by 20% of its distance from the screen centre
   PB.scene(el, fn)       fn(progress 0..1, {top,height}) while a tall section is scrolled
   PB.stage(cv, ims, fn)  redraws a <canvas> scene; used for the heavy image reveals
   Positions are measured once and cached, so scrolling never forces a layout.
   On touch screens the browser scrolls natively and the scenes glide after the finger.
   Everything switches off for visitors who ask for reduced motion. */
window.PB=(()=>{
  const root=document.documentElement,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,touch=matchMedia('(hover:none)').matches;
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=t=>t*t*t*(t*(t*6-15)+10);
  const scenes=[],B={calm,touch,clamp,ease,W:root.clientWidth,H:innerHeight};
  let lenis=null,items=[],y=scrollY,shown=-1,last=0,dirty=true,stale=true,bar=null;
  if(!calm&&window.Lenis)lenis=new Lenis({duration:1.25,easing:t=>1-Math.pow(1-t,4),wheelMultiplier:.95,anchors:{offset:-70,duration:1.7,easing:ease}});
  /* offsetTop ignores transforms, so moving elements still measure correctly */
  const topOf=e=>{let t=0;for(;e;e=e.offsetParent)t+=e.offsetTop;return t};
  const inSticky=e=>{for(;e&&e!==document.body;e=e.parentElement)if(getComputedStyle(e).position==='sticky')return true;return false};
  const measure=()=>{stale=false;B.W=root.clientWidth;
    /* a phone's address bar sliding away must not make the scenes jump */
    if(!touch||Math.abs(innerHeight-B.H)>160||B._w!==B.W)B.H=innerHeight;B._w=B.W;
    items=[...document.querySelectorAll('[data-p]')].map(e=>{const h=e.parentElement;return{e,s:+e.dataset.p,h,live:inSticky(h),t:topOf(h),n:h.offsetHeight}});
    for(const s of scenes){s.t=topOf(s.el);s.n=s.el.offsetHeight}dirty=true};
  const paint=()=>{const H=B.H;
    if(!calm){for(const i of items)if(i.live)i.r=i.h.getBoundingClientRect().top;
      for(const i of items){const t=i.live?i.r:i.t-y;if(t+i.n>-H*.5&&t<H*1.5)i.e.style.transform=`translate3d(0,${((t+i.n/2-H/2)*i.s).toFixed(2)}px,0)`}}
    for(const s of scenes){const t=s.t-y;if(t+s.n>-H&&t<H*2)s.fn(clamp(-t/Math.max(1,s.n-H)),{top:t,height:s.n})}
    const b=y>40;if(b!==bar)root.classList.toggle('scrolled',bar=b)};
  const frame=t=>{const dt=Math.min(64,t-last||16);last=t;lenis&&lenis.raf(t);if(stale)measure();
    const to=scrollY,gap=to-y;
    /* same feel at 60, 90 and 120 Hz: the easing is based on time, not on frames */
    y=calm||(lenis&&!touch)||Math.abs(gap)<.15||Math.abs(gap)>B.H*4?to:y+gap*(1-Math.exp(-dt/85));
    if(y!==shown||dirty){dirty=false;shown=y;paint()}
    requestAnimationFrame(frame)};
  B.scene=(el,fn)=>{scenes.push({el,fn,t:0,n:0});stale=true};B.range=(p,a,b)=>clamp((p-a)/(b-a));B.soft=(p,a,b)=>ease(clamp((p-a)/(b-a)));B.refresh=()=>stale=true;
  B.ready=im=>im.complete&&im.naturalWidth?im.decode().catch(()=>{}):new Promise(r=>{im.addEventListener('load',()=>im.decode().then(r,r),{once:true});im.addEventListener('error',r,{once:true})});
  /* canvas scene: one GPU draw per frame instead of re-clipping large images */
  B.stage=(cv,ims,draw)=>{const x=cv.getContext('2d');const go=()=>draw(x,cv);ims.forEach(i=>{i.loading='eager';B.ready(i).then(()=>{go();dirty=true})});return go};
  /* pause page scrolling while a window is open */
  B.hold=o=>{lenis&&(o?lenis.stop():lenis.start());root.style.overflow=o?'clip':''};
  addEventListener('resize',()=>stale=true);addEventListener('load',()=>stale=true);
  document.addEventListener('DOMContentLoaded',()=>{
    new ResizeObserver(()=>stale=true).observe(document.body);document.fonts&&document.fonts.ready.then(()=>stale=true);
    requestAnimationFrame(frame);
    /* the opening picture fades in as one piece once it is fully decoded */
    const show=()=>root.classList.add('ready');Promise.all([...document.querySelectorAll('#top img')].map(B.ready)).then(()=>requestAnimationFrame(show));setTimeout(show,3500);
    /* load and decode later pictures well before they reach the screen */
    const near=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){near.unobserve(e.target);e.target.loading='eager';B.ready(e.target)}}),{rootMargin:'220% 60%'});
    document.querySelectorAll('img[loading=lazy]').forEach(i=>{i.decoding='async';near.observe(i)});
    /* quiet one-time settle for content blocks */
    if(!calm&&'IntersectionObserver'in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);e.target.classList.add('in')}}),{rootMargin:'0px 0px -9% 0px'});
      document.querySelectorAll('[data-in]').forEach(e=>{if(e.getBoundingClientRect().top>innerHeight*.9){e.classList.add('wait');io.observe(e)}})}
    const b=document.getElementById('menu'),n=document.getElementById('nav');
    if(b){const set=o=>{n.classList.toggle('open',o);b.setAttribute('aria-expanded',o);b.textContent=o?'Close':'Menu';lenis&&(o?lenis.stop():lenis.start())};b.onclick=()=>set(!n.classList.contains('open'));n.onclick=e=>e.target.closest('a')&&set(false);addEventListener('keydown',e=>e.key==='Escape'&&set(false))}
    document.querySelectorAll('form[data-demo]').forEach(f=>f.onsubmit=e=>{e.preventDefault();f.querySelector('[role=status]').textContent='Preview only: this form is not connected yet, so nothing was sent.'})});
  return B
})();
