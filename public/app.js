(function(){
  const header = document.getElementById('app-header');
  if (!header) return;
  header.innerHTML = `
    <nav class="nav">
      <div class="wrap">
        <a class="brand" href="/index.html">
          <span class="logo"></span>
          <span>College Dashboard</span>
        </a>
        <ul>
          <li><a href="/index.html">Home</a></li>
          <li><a href="/colleges.html">Colleges</a></li>
          <li><a href="/reviews.html">Reviews</a></li>
          <li><a href="/favorites.html">Favorites</a></li>
          <li><a href="/logout.html">Logout</a></li>
        </ul>
      </div>
    </nav>
  `;
})();

async function apiGet(path){
  const res = await fetch(path);
  if (!res.ok) throw new Error('Request failed');
  return await res.json();
}
async function apiPost(path, body){
  const res = await fetch(path, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) });
  if (!res.ok) throw new Error('Request failed');
  return await res.json();
}
async function apiDelete(path){
  const res = await fetch(path, { method:'DELETE' });
  if (!res.ok) throw new Error('Request failed');
  return await res.json();
}

window.AppAPI = { apiGet, apiPost, apiDelete };


