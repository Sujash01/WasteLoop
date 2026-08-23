const WasteLoopStore = (() => {
  const requestKey = 'wasteloopRequests';
  const sessionKey = 'wasteloopLastRequest';
  const defaultRequests = [
    {
      id: 'WL-240801-101',
      citizenName: 'Aarav Sharma',
      mobile: '9876543210',
      email: 'aarav@example.com',
      city: 'Jaipur',
      address: 'Civil Lines, Jaipur',
      pincode: '302006',
      wasteCategory: 'Plastic Waste',
      weight: 12,
      pickupDate: '2026-08-24',
      remarks: 'Bottles and packaging material',
      status: 'Collector Assigned',
      createdAt: '2026-08-20T10:30:00.000Z'
    },
    {
      id: 'WL-240802-102',
      citizenName: 'Meera Iyer',
      mobile: '9876543211',
      email: 'meera@example.com',
      city: 'Bengaluru',
      address: 'Indiranagar, Bengaluru',
      pincode: '560038',
      wasteCategory: 'E-Waste',
      weight: 8,
      pickupDate: '2026-08-25',
      remarks: 'Old keyboard and cables',
      status: 'Completed',
      createdAt: '2026-08-19T08:45:00.000Z'
    }
  ];

  const statusFlow = ['Pending', 'Collector Assigned', 'In Progress', 'Completed'];
  const categoryPoints = {
    'Dry Waste': 10,
    'Wet Waste': 6,
    'Plastic Waste': 14,
    'Paper Waste': 9,
    'Metal Waste': 16,
    'E-Waste': 22,
    'Hazardous Waste': 24
  };

  const readJson = (key, fallback = []) => {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      return fallback;
    }
  };

  const writeJson = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  };

  const cloneRequests = (requests = defaultRequests) => requests.map((request) => ({ ...request }));

  const getRequests = () => {
    const saved = readJson(requestKey, null);
    if (Array.isArray(saved) && saved.length) {
      return saved;
    }
    writeJson(requestKey, defaultRequests);
    return cloneRequests();
  };

  const saveRequests = (requests) => writeJson(requestKey, requests);

  const generateRequestId = () => {
    const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
    const randomPart = Math.floor(100 + Math.random() * 900);
    return `WL-${datePart}-${randomPart}`;
  };

  const calculatePoints = ({ wasteCategory, weight }) => {
    const numericWeight = Number(weight) || 0;
    const multiplier = categoryPoints[wasteCategory] || 8;
    return numericWeight * multiplier;
  };

  const addRequest = (request) => {
    const requests = getRequests();
    const newRequest = {
      ...request,
      id: generateRequestId(),
      weight: Number(request.weight),
      status: 'Pending',
      createdAt: new Date().toISOString()
    };
    saveRequests([newRequest, ...requests]);
    try {
      sessionStorage.setItem(sessionKey, newRequest.id);
    } catch (error) {
      return newRequest;
    }
    return newRequest;
  };

  const findRequest = (requestId) => {
    const normalizedId = String(requestId).trim().toUpperCase();
    return getRequests().find(({ id }) => id === normalizedId) || null;
  };

  const getRequestStatusIndex = (status = 'Pending') => Math.max(0, statusFlow.indexOf(status));

  const getDashboardSummary = () => {
    const requests = getRequests();
    const completed = requests.filter(({ status }) => status === 'Completed');
    const pending = requests.filter(({ status }) => status !== 'Completed');
    const totalWeight = requests.reduce((sum, { weight }) => sum + Number(weight || 0), 0);
    const greenPoints = requests.reduce((sum, request) => sum + calculatePoints(request), 0);
    const categories = [...new Set(requests.map(({ wasteCategory }) => wasteCategory))].filter(Boolean);
    let lastRequestId = null;

    try {
      lastRequestId = sessionStorage.getItem(sessionKey);
    } catch (error) {
      lastRequestId = null;
    }

    return { requests, completed, pending, totalWeight, greenPoints, categories, lastRequestId };
  };

  return {
    addRequest,
    calculatePoints,
    findRequest,
    getDashboardSummary,
    getRequestStatusIndex,
    getRequests,
    statusFlow
  };
})();
