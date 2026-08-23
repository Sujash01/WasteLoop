(function () {
  const form = document.getElementById('track-form');
  const input = document.getElementById('request-id');
  const message = document.getElementById('track-message');
  const detail = document.getElementById('track-detail');
  const steps = Array.from(document.querySelectorAll('.timeline-list li'));

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function resetSteps() {
    steps.forEach(function (step) {
      step.classList.remove('active', 'completed');
    });
  }

  function updateStep(index) {
    steps.forEach(function (step, stepIndex) {
      step.classList.toggle('completed', stepIndex < index);
      step.classList.toggle('active', stepIndex === index);
    });
  }

  function renderDetail(request) {
    if (!detail) {
      return;
    }
    const { citizenName, city, wasteCategory, weight, pickupDate, status } = request;
    detail.innerHTML = `
      <h3>${citizenName}</h3>
      <p>${city} | ${wasteCategory} | ${Number(weight)} kg</p>
      <p>Preferred date: ${pickupDate}</p>
      <p>Status: <strong>${status}</strong></p>
    `;
  }

  async function simulateTracking(request) {
    const activeIndex = WasteLoopStore.getRequestStatusIndex(request.status);
    WasteLoopValidation.setMessage(message, `Fetching status for Request ID ${request.id}...`, 'success');
    resetSteps();
    for (let i = 0; i <= activeIndex; i += 1) {
      await wait(450);
      updateStep(i);
    }
    if (activeIndex === steps.length - 1) {
      steps[steps.length - 1].classList.add('completed');
    }
    renderDetail(request);
    WasteLoopValidation.setMessage(message, `Request ${request.id} status: ${request.status}.`, 'success');
  }

  if (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      const requestId = input.value.trim().toUpperCase();
      if (!requestId) {
        WasteLoopValidation.setMessage(message, 'Please enter a Request ID.', 'error');
        input.focus();
        return;
      }
      const request = WasteLoopStore.findRequest(requestId);
      if (!request) {
        resetSteps();
        WasteLoopValidation.setMessage(message, 'Request ID not found. Submit a pickup request first or try WL-240801-101.', 'error');
        return;
      }
      simulateTracking(request);
    });
  }
}());
