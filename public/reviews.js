(function(){
  const form = document.getElementById('reviewForm');
  const select = document.getElementById('collegeSelect');
  const ratingEl = document.getElementById('rating');
  const commentEl = document.getElementById('comment');
  const list = document.getElementById('reviewsList');

  async function loadColleges(){
    const colleges = await window.AppAPI.apiGet('/api/colleges');
    select.innerHTML = colleges.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
  }

  async function loadReviews(){
    const reviews = await window.AppAPI.apiGet('/api/reviews');
    render(reviews);
  }

  function render(items){
    if (!items.length) { list.innerHTML = '<p class="meta">No reviews yet.</p>'; return; }
    list.innerHTML = items.map(r => `
      <div class="review">
        <div class="row-between">
          <strong>${r.collegeName}</strong>
          <span class="stars">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</span>
        </div>
        <div class="meta">${new Date(r.createdAt).toLocaleString()}</div>
        <div>${escapeHtml(r.comment)}</div>
      </div>
    `).join('');
  }

  function escapeHtml(s){
    return String(s)
      .replace(/&/g,'&amp;')
      .replace(/</g,'&lt;')
      .replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;')
      .replace(/'/g,'&#039;');
  }

  form.addEventListener('submit', async (e)=>{
    e.preventDefault();
    const collegeId = select.value;
    const rating = Number(ratingEl.value);
    const comment = commentEl.value.trim();
    if (!collegeId || !rating || !comment) return;
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      await window.AppAPI.apiPost('/api/reviews', { collegeId, rating, comment });
      commentEl.value = '';
      ratingEl.value = '';
      await loadReviews();
    } catch (err) {
      alert('Failed to submit review');
    } finally {
      btn.disabled = false;
    }
  });

  Promise.all([loadColleges(), loadReviews()]);
})();


