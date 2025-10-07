const API_BASE = 'https://openapi.programming-hero.com/api';

let allPlants = [];      
let categories = [];     
let cart = [];           

const DEFAULT_CATEGORIES = [
  { id: 'fruit', name: 'Fruit Trees' },
  { id: 'flowering', name: 'Flowering Trees' },
  { id: 'shade', name: 'Shade Trees' },
  { id: 'medicinal', name: 'Medicinal Trees' },
  { id: 'timber', name: 'Timber Trees' },
  { id: 'evergreen', name: 'Evergreen Trees' },
  { id: 'ornamental', name: 'Ornamental Plants' },
  { id: 'bamboo', name: 'Bamboo' },
  { id: 'climbers', name: 'Climbers' },
  { id: 'aquatic', name: 'Aquatic Plants' }
];

function qs(id){ return document.getElementById(id); }
function showLoading(on){
  const loader = qs('loading');
  if(!loader) return;
  loader.style.display = on ? 'flex' : 'none';
}
function formatPrice(n){ return '৳' + (Number(n) || 0); }


function extractList(resp){
  if(!resp) return [];
  if(Array.isArray(resp)) return resp;
  if(Array.isArray(resp.data)) return resp.data;
  if(Array.isArray(resp.plants)) return resp.plants;
  if(Array.isArray(resp.data?.plants)) return resp.data.plants;
  return [];
}

async function fetchJson(url){
  try{
    const r = await fetch(url);
    if(!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } catch(e) {
    console.error('fetch error', url, e);
    return null;
  }
}
function fetchAllPlants(){ return fetchJson(`${API_BASE}/plants`); }
function fetchAllCategories(){ return fetchJson(`${API_BASE}/categories`); }
function fetchCategoryById(id){ return fetchJson(`${API_BASE}/category/${id}`); }
function fetchPlantById(id){ return fetchJson(`${API_BASE}/plant/${id}`); }


function updateCartUI(){
  const list = qs('cart-list');
  const totalEl = qs('cart-total');
  if(!list || !totalEl) return;

  list.innerHTML = '';
  if(cart.length === 0){
    list.innerHTML = '<div class="text-gray-500">Cart empty</div>';
    totalEl.textContent = formatPrice(0);
    return;
  }

  let total = 0;
  cart.forEach(item => {
    total += item.price * item.qty;
    const div = document.createElement('div');
    div.className = 'flex items-center justify-between bg-gray-50 p-2 rounded';
    div.innerHTML = `
      <div class="text-sm">
        <div class="font-medium">${escapeHtml(item.name)}</div>
        <div class="text-xs text-gray-600">x${item.qty} • ${formatPrice(item.price)}</div>
      </div>
      <div><button class="remove-item text-red-500" data-id="${escapeAttr(item.id)}">✕</button></div>
    `;
    list.appendChild(div);
  });

  totalEl.textContent = formatPrice(total);

  Array.from(list.querySelectorAll('.remove-item')).forEach(btn =>
    btn.addEventListener('click', function(){
      const id = this.dataset.id;
      removeFromCart(id);
    })
  );
}

function addToCart({id, name, price}){
  id = String(id);
  const p = Number(price) || 0;
  const existing = cart.find(i => String(i.id) === id);
  if(existing) existing.qty += 1;
  else cart.push({ id, name: name || 'Plant', price: p, qty: 1 });
  updateCartUI();
}

function removeFromCart(id){
  const idx = cart.findIndex(i => String(i.id) === String(id));
  if(idx >= 0) cart.splice(idx,1);
  updateCartUI();
}


function escapeHtml(s){
  if(s === null || s === undefined) return '';
  return String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}
function escapeAttr(s){ return escapeHtml(s); }


function clearActive(){
  const btns = document.querySelectorAll('#nav-categories button');
  btns.forEach(b => b.classList.remove('bg-green-700','text-white'));
}

function renderCategories(list){
  
  if(!list || list.length === 0) list = DEFAULT_CATEGORIES;

  const ul = qs('nav-categories');
  if(!ul) return;
  ul.innerHTML = '';


  const liAll = document.createElement('li');
  liAll.innerHTML = `<button data-id="all" class="w-full text-left px-4 py-2 rounded bg-green-700 text-white">All Trees</button>`;
  ul.appendChild(liAll);

  (list || []).forEach(cat => {
    const id = cat.id || cat.category_id || cat._id || '';
    const name = cat.name || cat.category_name || cat.category || String(cat);
    const li = document.createElement('li');
    li.innerHTML = `<button data-id="${escapeAttr(id)}" data-name="${escapeAttr(name)}" class="w-full text-left px-4 py-2 rounded hover:bg-green-50">${escapeHtml(name)}</button>`;
    ul.appendChild(li);
  });

  Array.from(ul.querySelectorAll('button')).forEach(btn => {
    btn.addEventListener('click', async function(e){
      e.preventDefault();
      clearActive();
      this.classList.add('bg-green-700','text-white');

      const id = this.getAttribute('data-id');
      const name = this.getAttribute('data-name') || '';

      showLoading(true);
      try {
        if(id === 'all'){
          renderPlants(allPlants);
          return;
        }
        
        if(/^\d+$/.test(String(id))){
          const resp = await fetchCategoryById(id);
          const plants = extractList(resp);
          renderPlants(plants);
          return;
        }
    
        const filtered = (allPlants || []).filter(p => {
          const c = (p.category || p.category_name || '').toString().toLowerCase();
          return c.includes(String(name).toLowerCase()) || c.includes(String(id).toLowerCase());
        });
        renderPlants(filtered);
      } catch(err){
        console.error('category load error', err);
      } finally {
        showLoading(false);
      }
    });
  });

  
  const first = ul.querySelector('button[data-id="all"]');
  if(first) first.classList.add('bg-green-700','text-white');
}


function renderPlants(list){
  const grid = qs('plants-grid');
  if(!grid) return;
  grid.innerHTML = '';

  if(!list || list.length === 0){
    grid.innerHTML = '<div class="col-span-full text-center text-gray-600">No plants found.</div>';
    return;
  }

  list.forEach(item => {
    const id = item.id || item._id || item.plant_id || item.plantId || '';
    const name = item.common_name || item.name || item.plant_name || 'Plant';
    const desc = (item.description || item.short_description || '').slice(0,160);
    const img = item.image || item.image_url || (item.images && item.images[0]) || 'https://via.placeholder.com/640x420?text=Plant';
    const price = item.price || (((Number(id) || 0) % 10) * 50 + 200);

    const card = document.createElement('div');
    
    card.className = 'bg-white rounded-lg shadow-lg p-6 flex flex-col h-full';

    card.innerHTML = `
      <div class="rounded-md overflow-hidden mb-4">
        <img src="${escapeAttr(img)}" alt="${escapeAttr(name)}" class="w-full h-56 object-cover rounded" />
      </div>

      <div class="flex-1 flex flex-col">
        <h3 class="text-lg font-semibold mb-2 card-name" data-id="${escapeAttr(id)}" style="cursor:pointer">${escapeHtml(name)}</h3>
        <p class="text-sm text-gray-600 mb-4 flex-1">${escapeHtml(desc)}</p>

        <div class="flex items-center justify-between mb-3">
          <span class="inline-block bg-green-50 text-green-700 text-xs px-2 py-1 rounded">${escapeHtml(item.category || item.category_name || '')}</span>
          <span class="font-semibold text-lg">${formatPrice(price)}</span>
        </div>

        <div><button class="add-btn w-full bg-green-700 hover:bg-green-800 text-white py-2 rounded-md" data-id="${escapeAttr(id)}" data-name="${escapeAttr(name)}" data-price="${escapeAttr(price)}">Add to Cart</button></div>
      </div>
    `;
    grid.appendChild(card);
  });

  
  Array.from(document.querySelectorAll('.add-btn')).forEach(b => {
    b.addEventListener('click', function(e){
      e.preventDefault();
      const id = this.getAttribute('data-id');
      const name = this.getAttribute('data-name');
      const price = Number(this.getAttribute('data-price')) || 0;
      addToCart({ id, name, price });
    });
  });

  
  Array.from(document.querySelectorAll('.card-name')).forEach(el => {
    el.addEventListener('click', async function(){
      const id = this.dataset.id;
      const modal = qs('detail-modal');
      const title = qs('modal-title');
      const body = qs('modal-body');
      if(!modal || !title || !body) return;
      title.textContent = 'Loading...';
      body.innerHTML = '';
      modal.classList.remove('hidden');

      try {
        const resp = await fetchPlantById(id);
        const data = (resp && resp.data) ? resp.data : resp;
        if(!data) { title.textContent = 'Not found'; body.textContent = 'No details.'; return; }
        title.textContent = data.common_name || data.name || 'Plant';
        body.innerHTML = `<img src="${escapeAttr(data.image||data.image_url||'https://via.placeholder.com/800x420')}" class="w-full rounded mb-3" alt="${escapeAttr(title.textContent)}" />
                          <p class="text-sm text-gray-700">${escapeHtml(data.description||data.short_description||'')}</p>
                          <p class="mt-2"><strong>Price:</strong> ${formatPrice(data.price || 0)}</p>`;
      } catch(err){
        console.error('modal error', err);
        title.textContent = 'Error';
        body.textContent = 'Failed to load details.';
      }
    });
  });
}


document.addEventListener('DOMContentLoaded', async function(){
  showLoading(true);
  try {
    const [catResp, plantResp] = await Promise.all([fetchAllCategories(), fetchAllPlants()]);
    categories = extractList(catResp);
   
    if(!categories || categories.length === 0) categories = DEFAULT_CATEGORIES.slice();

    allPlants = extractList(plantResp);

    renderCategories(categories);
    renderPlants(allPlants);
    updateCartUI();

    const modalClose = qs('modal-close');
    const modal = qs('detail-modal');
    if(modalClose) modalClose.addEventListener('click', () => modal.classList.add('hidden'));
    if(modal) modal.addEventListener('click', (e) => { if(e.target === modal) modal.classList.add('hidden'); });

  } catch(err){
    console.error('init error', err);
  } finally {
    showLoading(false);
  }
});