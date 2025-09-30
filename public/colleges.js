(function(){
  const grid = document.getElementById('collegesGrid');
  const locationEl = document.getElementById('location');
  const courseEl = document.getElementById('course');
  const minFeeEl = document.getElementById('minFee');
  const maxFeeEl = document.getElementById('maxFee');
  const searchEl = document.getElementById('search');
  const sortEl = document.getElementById('sort');
  const applyBtn = document.getElementById('applyFilters');
  const clearBtn = document.getElementById('clearFilters');

  function buildQuery(){
    const params = new URLSearchParams();
    const location = locationEl.value;
    const course = courseEl.value;
    const minFee = minFeeEl.value;
    const maxFee = maxFeeEl.value;
    const search = searchEl.value.trim();
    const sort = sortEl.value;
    if (location && location !== 'All') params.set('location', location);
    if (course && course !== 'All') params.set('course', course);
    if (minFee) params.set('feeMin', minFee);
    if (maxFee) params.set('feeMax', maxFee);
    if (search) params.set('search', search);
    if (sort) params.set('sort', sort);
    return params.toString();
  }

  async function fetchAndRender(){
    grid.innerHTML = '<p class="meta">Loading...</p>';
    const q = buildQuery();
    const data = await window.AppAPI.apiGet('/api/colleges' + (q ? ('?' + q) : ''));
    render(data);
  }

  function render(colleges){
    if (!colleges.length) { grid.innerHTML = '<p class="meta">No colleges found.</p>'; return; }
    grid.innerHTML = colleges.map(c => `
      <article class="card">
        <div class="title">${c.name}</div>
        <div class="meta">${c.location} • ${c.course}</div>
        <div class="row-between">
          <div class="fee">₹ ${c.fee.toLocaleString()}</div>
          <button class="btn" data-fav="${c.id}">⭐ Add to Favorites</button>
        </div>
      </article>
    `).join('');
  }

  function clearFilters(){
    locationEl.value = 'All';
    courseEl.value = 'All';
    minFeeEl.value = '';
    maxFeeEl.value = '';
    searchEl.value = '';
    sortEl.value = '';
  }

  grid.addEventListener('click', async (e)=>{
    const btn = e.target.closest('button[data-fav]');
    if (!btn) return;
    const id = btn.getAttribute('data-fav');
    btn.disabled = true;
    try {
      await window.AppAPI.apiPost('/api/favorites', { collegeId: id });
      btn.textContent = 'Added ✓';
    } catch (err) {
      alert('Failed to add to favorites');
    } finally {
      btn.disabled = false;
    }
  });

  applyBtn.addEventListener('click', fetchAndRender);
  clearBtn.addEventListener('click', ()=>{ clearFilters(); fetchAndRender(); });
  searchEl.addEventListener('input', ()=>{ fetchAndRender(); });
  sortEl.addEventListener('change', fetchAndRender);

  fetchAndRender();
})();


