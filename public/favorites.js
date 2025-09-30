(function(){
  const grid = document.getElementById('favoritesGrid');

  async function load(){
    grid.innerHTML = '<p class="meta">Loading...</p>';
    const data = await window.AppAPI.apiGet('/api/favorites');
    render(data);
  }

  function render(items){
    if (!items.length) { grid.innerHTML = '<p class="meta">No favorites yet.</p>'; return; }
    grid.innerHTML = items.map(c => `
      <article class="card">
        <div class="title">${c.name}</div>
        <div class="meta">${c.location} • ${c.course}</div>
        <div class="row-between">
          <div class="fee">₹ ${c.fee.toLocaleString()}</div>
          <button class="btn" data-remove="${c.id}">Remove</button>
        </div>
      </article>
    `).join('');
  }

  grid.addEventListener('click', async (e)=>{
    const btn = e.target.closest('button[data-remove]');
    if (!btn) return;
    const id = btn.getAttribute('data-remove');
    btn.disabled = true;
    try {
      await window.AppAPI.apiDelete('/api/favorites/' + encodeURIComponent(id));
      await load();
    } catch (err) {
      alert('Failed to remove');
    } finally {
      btn.disabled = false;
    }
  });

  load();
})();


