(async () => {
  const pool = require('../config/db');
  try {
    const [r] = await pool.query("SHOW TABLES LIKE 'toll_fee_rules'");
    console.log('toll_fee_rules:', r);
    const [ph] = await pool.query("SHOW TABLES LIKE 'pricing_history'");
    console.log('pricing_history:', ph);
  } catch (err) {
    console.error('ERR', err);
  } finally {
    await pool.end();
  }
})();
