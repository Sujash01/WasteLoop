(function () {
  const citizen = {
    name: 'Aarav Sharma',
    certificatesEarned: 4,
    certificates: [
      'Plastic Recovery Champion',
      'Household Segregation Certificate',
      'E-Waste Responsible Disposal',
      'Community Recycling Volunteer'
    ]
  };

  const dashboard = document.getElementById('dashboard-cards');
  const certificateList = document.getElementById('certificate-list');
  const recentBody = document.getElementById('recent-requests-body');
  const summary = WasteLoopStore.getDashboardSummary();

  function renderCard(label, value) {
    const card = document.createElement('article');
    card.className = 'dashboard-card';
    card.innerHTML = '<span>' + label + '</span><strong>' + value + '</strong>';
    return card;
  }

  if (dashboard) {
    [
      { label: 'Citizen Name', value: citizen.name },
      { label: 'Green Points', value: summary.greenPoints },
      { label: 'Completed Pickups', value: summary.completed.length },
      { label: 'Pending Pickups', value: summary.pending.length },
      { label: 'Total Waste (kg)', value: summary.totalWeight },
      { label: 'Categories', value: summary.categories.length || 0 }
    ].forEach(function (item) {
      dashboard.appendChild(renderCard(item.label, item.value));
    });
  }

  if (certificateList) {
    citizen.certificates.forEach(function (certificate) {
      const item = document.createElement('li');
      item.textContent = certificate;
      certificateList.appendChild(item);
    });
  }

  if (recentBody) {
    summary.requests.slice(0, 6).forEach(({ id, city, wasteCategory, weight, status }) => {
      const row = document.createElement('tr');
      row.innerHTML = `<td>${id}</td><td>${city}</td><td>${wasteCategory}</td><td>${Number(weight)} kg</td><td>${status}</td>`;
      recentBody.appendChild(row);
    });
  }
}());
