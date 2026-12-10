'use strict';
const search = document.querySelector('#resource-search');
const resources = [...document.querySelectorAll('[data-resource]')];
search.addEventListener('input', () => {
  const term = search.value.trim().toLowerCase();
  for (const resource of resources) resource.hidden = !resource.textContent.toLowerCase().includes(term);
  document.querySelector('#no-results').hidden = resources.some(resource => !resource.hidden);
});
document.querySelector('#demo').addEventListener('submit', event => {
  event.preventDefault();
  const selected = new FormData(event.currentTarget);
  document.querySelector('#form-result').textContent = `${selected.get('interest')} · ${selected.get('type')}. In the live site this would open the relevant registration or booking step. Nothing was sent or saved.`;
});
