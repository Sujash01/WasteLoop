(function () {
  const list = document.getElementById('center-list');
  const search = document.getElementById('center-search');
  const category = document.getElementById('center-category');
  const message = document.getElementById('center-message');
  let centers = [];

  const createCenterCard = ({ name, city, accepts, rating, helpline }) => {
    const card = document.createElement('article');
    card.className = 'service-card center-card';
    card.innerHTML = `
      <h3>${name}</h3>
      <p><strong>${city}</strong></p>
      <p>${accepts.join(', ')}</p>
      <p>Rating: ${Number(rating).toFixed(1)} | Helpline: ${helpline}</p>
    `;
    return card;
  };

  const setMessage = (text, type = 'success') => {
    if (!message) {
      return;
    }
    message.className = `status-message ${type}`;
    message.textContent = text;
  };

  const renderCenters = (data = centers) => {
    if (!list) {
      return;
    }
    list.innerHTML = '';
    if (!data.length) {
      const empty = document.createElement('p');
      empty.className = 'empty-state';
      empty.textContent = 'No recycling centers match this search.';
      list.appendChild(empty);
      return;
    }
    data.forEach((center) => list.appendChild(createCenterCard(center)));
  };

  const filterCenters = () => {
    const query = (search ? search.value : '').trim().toLowerCase();
    const selectedCategory = category ? category.value : '';
    const filtered = centers
      .filter(({ name, city }) => `${name} ${city}`.toLowerCase().includes(query))
      .filter(({ accepts }) => !selectedCategory || accepts.includes(selectedCategory))
      .sort((a, b) => b.rating - a.rating);

    renderCenters(filtered);
  };

  const loadCenters = async () => {
    try {
      const response = await fetch('../data/recycling-centers.json');
      if (!response.ok) {
        throw new Error('Unable to load recycling center data.');
      }
      centers = await response.json();
      const categories = [...new Set(centers.flatMap(({ accepts }) => accepts))].sort();

      if (category) {
        categories.forEach((item) => {
          const option = document.createElement('option');
          option.value = item;
          option.textContent = item;
          category.appendChild(option);
        });
      }

      setMessage(`Loaded ${centers.length} recycling centers from JSON API data.`);
      renderCenters(centers.sort((a, b) => b.rating - a.rating));
    } catch (error) {
      setMessage('Could not load recycling centers. Run this project through a local server to enable Fetch API.', 'error');
    }
  };

  if (search) {
    search.addEventListener('input', filterCenters);
  }
  if (category) {
    category.addEventListener('change', filterCenters);
  }

  loadCenters();
})();
