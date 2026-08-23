(function () {
  const form = document.getElementById('pickup-form');
  const message = document.getElementById('pickup-message');

  if (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      const rules = [
        { name: 'citizenName', label: 'Citizen name' },
        { name: 'mobile', label: 'Mobile number', type: 'mobile' },
        { name: 'email', label: 'Email', type: 'email' },
        { name: 'address', label: 'Address', minLength: 8 },
        { name: 'city', label: 'City' },
        { name: 'pincode', label: 'Pincode', type: 'pincode' },
        { name: 'wasteCategory', label: 'Waste category' },
        { name: 'weight', label: 'Estimated weight', minNumber: 1 },
        { name: 'pickupDate', label: 'Preferred pickup date' }
      ];

      if (!WasteLoopValidation.validateRequired(form, rules)) {
        WasteLoopValidation.setMessage(message, 'Please correct the highlighted fields before submitting.', 'error');
        return;
      }

      const request = WasteLoopStore.addRequest({
        citizenName: form.elements.citizenName.value.trim(),
        mobile: form.elements.mobile.value.trim(),
        email: form.elements.email.value.trim(),
        address: form.elements.address.value.trim(),
        city: form.elements.city.value.trim(),
        pincode: form.elements.pincode.value.trim(),
        wasteCategory: form.elements.wasteCategory.value,
        weight: form.elements.weight.value,
        pickupDate: form.elements.pickupDate.value,
        remarks: form.elements.remarks.value.trim()
      });
      const points = WasteLoopStore.calculatePoints(request);
      WasteLoopValidation.setMessage(message, `Pickup request submitted successfully. Your Request ID is ${request.id}. Estimated green points: ${points}.`, 'success');
      form.reset();
      WasteLoopValidation.clearFormErrors(form);
    });
  }
}());
