// Frontend JS: handle image upload, send to /api/analyze, and render four structured cards

const form = document.getElementById('uploadForm');
const fileInput = document.getElementById('imageInput');
const results = document.getElementById('results');
const filedrop = document.getElementById('filedrop');

// Improve UX: allow drag & drop
filedrop.addEventListener('dragover', (e) => { e.preventDefault(); filedrop.classList.add('dragover'); });
filedrop.addEventListener('dragleave', () => filedrop.classList.remove('dragover'));
filedrop.addEventListener('drop', (e) => {
  e.preventDefault(); filedrop.classList.remove('dragover');
  const f = e.dataTransfer.files && e.dataTransfer.files[0];
  if (f) {
    fileInput.files = e.dataTransfer.files;
    // show filename
    filedrop.textContent = `Selected: ${f.name}`;
  }
});

// when a file is chosen via the file picker, show its name
fileInput.addEventListener('change', (e) => {
  const f = fileInput.files && fileInput.files[0];
  if (f) {
    filedrop.textContent = `Selected: ${f.name}`;
  } else {
    filedrop.textContent = 'Drop or choose an image';
  }
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!fileInput.files || fileInput.files.length === 0) return alert('Please select an image');

  const file = fileInput.files[0];
  const formData = new FormData();
  formData.append('image', file);

  results.innerHTML = '<div class="loading">Analyzing…</div>';

  try {
    const resp = await fetch('/api/analyze', { method: 'POST', body: formData });
    const json = await resp.json();
    if (!json.ok) throw new Error(json.error || 'Analysis failed');
    renderGemma(json.gemma);
  } catch (err) {
    results.innerHTML = `<div class="error">Error: ${err.message}</div>`;
  }
});

function renderCard(title, content, small) {
  const card = document.createElement('article');
  card.className = 'card';
  card.innerHTML = `<h2>${escapeHtml(title)}</h2><div class="card-body">${content}</div>${small ? `<div class="card-foot">${escapeHtml(small)}</div>` : ''}`;
  return card;
}

function escapeHtml(s){ if (s==null) return ''; return String(s).replace(/[&<>"]/g, c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c])); }

function renderGemma(g) {
  results.innerHTML = '';
  // Card 1: What this letter means
  results.appendChild(renderCard('What this letter means', `<p>${escapeHtml(g.what_this_means)}</p>`));

  // Card 2: What you need to do
  results.appendChild(renderCard('What you need to do', `<p>${escapeHtml(g.what_you_need_to_do)}</p>`));

  // Card 3: Deadline
  const dl = g.deadline ? `<strong>${escapeHtml(g.deadline)}</strong>` : '<em>No clear deadline found</em>';
  results.appendChild(renderCard('Deadline', dl));

  // Card 4: What happens if you do nothing
  results.appendChild(renderCard('What happens if you do nothing', `<p>${escapeHtml(g.consequences)}</p>`, g.phone_number ? `Phone: ${escapeHtml(g.phone_number)}` : null));

  // Optional resources block beneath cards
  if (g.suggested_resources && g.suggested_resources.length) {
    const resBlock = document.createElement('div');
    resBlock.className = 'resources';
    resBlock.innerHTML = '<h3>Nearby resources</h3>' + g.suggested_resources.map(r=>`<div class="resource"><strong>${escapeHtml(r.name)}</strong><div>${escapeHtml(r.address||'')}</div><div>${escapeHtml(r.phone||'')}</div></div>`).join('');
    results.appendChild(resBlock);
  }
}
