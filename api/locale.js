/* Vercel supplies the public IP's country; do not expose or store IP addresses. */
module.exports = (req,res) => {
  const country=String(req.headers['x-vercel-ip-country']||'').toUpperCase();
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('Vary','X-Vercel-IP-Country');
  res.status(200).json({language:/^[A-Z]{2}$/.test(country)?(country==='PL'?'pl':'en'):null});
};
