(async () => {
  const base = 'http://localhost:5000';
  try {
    const loginRes = await fetch(base + '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@tollplaza.com', password: 'admin123' })
    });
    const loginJson = await loginRes.json();
    console.log('LOGIN_STATUS', loginRes.status);
    console.log(loginJson);
    if (!loginJson.token) {
      console.error('No token received, aborting.');
      process.exit(1);
    }
    const token = loginJson.token;
    const updates = [
      { vehicle_type: 'car', base_fee: 95 },
      { vehicle_type: 'truck', base_fee: 185 }
    ];
    const batchRes = await fetch(base + '/api/pricing/batch-update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
      body: JSON.stringify({ updates })
    });
    console.log('BATCH_STATUS', batchRes.status);
    console.log(await batchRes.json());
    process.exit(0);
  } catch (err) {
    console.error('ERROR', err);
    process.exit(2);
  }
})();
