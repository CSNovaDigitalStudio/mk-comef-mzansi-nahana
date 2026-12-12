'use strict';
const nav=document.querySelector('#nav'), toggle=document.querySelector('#nav-toggle');
const setMenu=open=>{nav.classList.toggle('open',open);toggle.setAttribute('aria-expanded',String(open));toggle.textContent=open?'Close':'Menu';};
toggle.addEventListener('click',()=>setMenu(toggle.getAttribute('aria-expanded')!=='true'));
nav.addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){setMenu(false);toggle.focus();}});
const search=document.querySelector('#resource-search'), resources=[...document.querySelectorAll('[data-resource]')];
search.addEventListener('input',()=>{const term=search.value.trim().toLowerCase();for(const r of resources)r.hidden=!r.textContent.toLowerCase().includes(term);document.querySelector('#no-results').hidden=resources.some(r=>!r.hidden);});
document.querySelector('#demo').addEventListener('submit',e=>{e.preventDefault();const values=new FormData(e.currentTarget);document.querySelector('#form-result').textContent=values.get('role')+' · '+values.get('province')+' · '+values.get('arena')+'. Nothing was sent or saved.';});
