'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const content = window.SUMMER_CONTENT || {};
const items = Array.isArray(content.items) ? content.items : [];
const categories = {
  all: ['全部', 'All'], image: ['图片', 'Images'], video: ['视频', 'Videos'],
  link: ['链接', 'Links'], note: ['随笔', 'Notes']
};
const available = Object.keys(categories).filter(key => items.some(item => item.category === key));
const labels = $$('[data-en]');
labels.forEach(node => node.dataset.zh = node.textContent);
let english = false;
let selected = 'all';
try { english = localStorage.getItem('summer-lang') === 'en'; } catch {}
const lang = (zh, en) => english ? en : zh;
const kind = key => (categories[key] || categories.note)[Number(english)];
const webLink = url => /^https?:\/\//i.test(url || '');
const make = (tag, text) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
};

function applyLanguage() {
  document.documentElement.lang = lang('zh-CN', 'en');
  document.title = lang('Summer · 个人作品集', 'Summer · Personal Portfolio');
  labels.forEach(node => node.textContent = english ? node.dataset.en : node.dataset.zh);
  $('#lang').setAttribute('aria-label',lang('Switch to English','切换为中文'));
  $('#menu').setAttribute('aria-label',lang('导航菜单','Navigation menu'));
  $('#nav').setAttribute('aria-label',lang('主导航','Main navigation'));
  $('.dismiss').setAttribute('aria-label',lang('关闭','Close'));
  $('#filters').setAttribute('aria-label',lang('作品分类','Filter works'));
  $('.art-open').setAttribute('aria-label',lang('查看封面大图，冰蓝琉璃','View cover art, Glass Leviathan'));
  $('#leopard').alt = lang('一只由透明水流凝成的冰蓝色豹向前扑来','An ice-blue leopard made of water lunges forward.');
  if (content.bio) $('#bio').textContent = content.bio;
  const link = (content.contact || '').trim();
  if (webLink(link) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(link)) {
    const contact = $('#contact');
    contact.href = webLink(link) ? link : 'mailto:' + link;
    contact.hidden = false;
    $('#contact span').textContent = webLink(link) ? lang('联系我', 'Get in touch') : link;
  }
  displayCollection();
}

const topbar = $('.top');
const menu = $('#menu');
function setMenu(expanded) {
  menu.setAttribute('aria-expanded', String(expanded));
  topbar.classList.toggle('open', expanded);
}
menu.onclick = () => setMenu(!topbar.classList.contains('open'));
document.addEventListener('click', e => { if (!menu.contains(e.target)) setMenu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && topbar.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
$('#lang').onclick = () => {
  english = !english;
  try { localStorage.setItem('summer-lang',lang('zh','en')); } catch {}
  applyLanguage();
};
const links = $$('nav a');
function highlightSection() {
  topbar.classList.toggle('solid',window.scrollY > 20);
  const nearEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3;
  const workTop = $('#works').getBoundingClientRect().top;
  const aboutTop = $('#about').getBoundingClientRect().top;
  const active = nearEnd || aboutTop <= window.innerHeight * .27 ? 2 : workTop <= window.innerHeight * .5 ? 1 : 0;
  links.forEach((link, i) => {
    if (i === active) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll',highlightSection,{passive:true});
window.addEventListener('resize', () => { setMenu(false); highlightSection(); });

function createMedia(item, preview) {
  if (!item.media || !/^uploads\/[a-z0-9_.-]+$/i.test(item.media)) return;
  const isVideo = item.category === 'video';
  const media = make(isVideo ? 'video' : 'img');
  if (isVideo) {
    media.preload = 'metadata';
    media.playsInline = true;
    media.controls = preview;
    media.muted = !preview;
    media.tabIndex = preview ? 0 : -1;
    media.setAttribute('aria-label', item.title);
  } else {
    media.alt = preview ? item.title : '';
    media.loading = preview ? 'eager' : 'lazy';
  }
  media.src = item.media;
  media.addEventListener('error', () => media.replaceWith(make('span',lang('素材无法加载','Media unavailable'))),{once:true});
  return media;
}

function displayCollection() {
  const filters = $('#filters');
  filters.hidden = available.length < 2;
  filters.replaceChildren();
  if (!filters.hidden) {
    for (const category of ['all',...available]) {
      const filter = make('button',kind(category));
      filter.setAttribute('aria-pressed',String(selected === category));
      filter.onclick = () => {
        selected = category;
        for (const button of filters.children) button.setAttribute('aria-pressed',String(button === filter));
        displayItems();
      };
      filters.append(filter);
    }
  }
  displayItems();
}
function displayItems() {
  const gallery = $('#collection');
  gallery.replaceChildren();
  gallery.hidden = !items.length;
  $('#empty').hidden = !!items.length;
  for (const item of items) {
    if (selected !== 'all' && item.category !== selected) continue;
    const tile = make('button');
    tile.className = 'tile';
    tile.setAttribute('aria-haspopup','dialog');
    const visual = make('span');
    visual.className = 'visual';
    const media = createMedia(item, false);
    if (media) visual.append(media);
    else {
      const excerpt = make('span', item.description || item.title);
      excerpt.className = 'excerpt';
      visual.append(excerpt);
    }
    const title = make('b',item.title);
    title.append($('.primary .ico').cloneNode(true));
    tile.append(visual, title, make('small',[kind(item.category),item.date].filter(Boolean).join('   /   ')));
    tile.onclick = () => openViewer(item);
    gallery.append(tile);
  }
  highlightSection();
}

const viewer = $('#viewer');
function openViewer(item) {
  const cover = !item;
  viewer.classList.toggle('art-view',cover);
  const preview = $('#preview');
  const visit = $('#visit');
  preview.replaceChildren();
  const media = cover ? $('#leopard').cloneNode(false) : createMedia(item, true);
  if (media) {
    media.removeAttribute('id');
    preview.append(media);
  }
  $('#detail-title').textContent = cover ? lang('冰蓝琉璃','Glass Leviathan') : item.title;
  $('#details').textContent = cover ? '' : [kind(item.category),item.date].filter(Boolean).join('   /   ');
  $('#description').textContent = item?.description || '';
  $('#description').hidden = !item?.description;
  visit.hidden = !webLink(item?.url);
  if (!visit.hidden) visit.href = item.url;
  else visit.removeAttribute('href');
  viewer.showModal();
  viewer.scrollTop = 0;
}
$('.art-open').onclick = () => openViewer();
$('.dismiss').onclick = () => viewer.close();
viewer.addEventListener('click',e => {
  if (e.target === viewer || (viewer.classList.contains('art-view') && e.target.matches('img'))) viewer.close();
});
viewer.addEventListener('close',() => $('#preview').replaceChildren());
$('#year').textContent = new Date().getFullYear();
applyLanguage();

// A few drifting glints match the cover's spray. Suspend drawing out of view.
function waterGlints() {
  const canvas = $('#mist');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const points = Array.from({length:56},()=>({
    x:Math.random(),y:Math.random(),radius:.45 + Math.random()*1.15,
    speed:2 + Math.random()*5,phase:Math.random()*6.28
  }));
  let frame = 0, width, height, last = 0;
  function resize() {
    const scale = Math.min(window.devicePixelRatio || 1, 1.5);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width*scale;
    canvas.height = height*scale;
    ctx.setTransform(scale,0,0,scale,0,0);
  }
  function paint(ms) {
    frame = requestAnimationFrame(paint);
    if (ms-last<40) return;
    last = ms;
    const s = ms*.001;
    ctx.clearRect(0,0,width,height);
    ctx.fillStyle='#c7eaff';
    ctx.shadowColor='#8fceff';
    ctx.shadowBlur=6;
    for (const p of points) {
      const x = p.x*width + 11*Math.sin(p.phase+s*.26);
      const y = height - (p.y*height+s*p.speed)%height;
      ctx.globalAlpha=(.22 + .21*Math.sin(s*.78+p.phase))*Math.min(1,y/100,(height-y)/120);
      ctx.beginPath();
      ctx.arc(x,y,p.radius,0,Math.PI*2);
      ctx.fill();
    }
  }
  let inView = false;
  function update() {
    cancelAnimationFrame(frame);
    if (!reduce.matches && !document.hidden && inView && !viewer.open) frame = requestAnimationFrame(paint);
    else ctx.clearRect(0,0,width,height);
  }
  resize();
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(entries=>{ inView=entries[0].isIntersecting; update(); }).observe(canvas);
  new MutationObserver(update).observe(viewer,{attributeFilter:['open']});
  document.addEventListener('visibilitychange',update);
  reduce.addEventListener('change',update);
}
waterGlints();
