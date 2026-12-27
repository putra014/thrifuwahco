require('dotenv').config();
const app = require('./api');
const port = Number(process.env.API_PORT || process.env.PORT || 3001);
app.listen(port, () => console.log(`Uwah&Co Express API running at http://localhost:${port}`));
