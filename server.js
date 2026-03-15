const express = require('express');
const app = express();

app.use(express.json());

const memberRoutes = require('./routes/memberRoutes');
app.use('/members', memberRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'TTCU Member API — v1.0.0' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

module.exports = app;
