const express = require("express");
const memberRoutes = require("./routes/memberRoutes");

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    service: "TTCU Member API",
    version: "1.0.0",
    endpoints: {
      "GET    /members":           "List all members (filter: ?status=&type=)",
      "GET    /members/:id":       "Get member by ID",
      "POST   /members":           "Create new member",
      "PATCH  /members/:id":       "Update member fields",
      "DELETE /members/:id":       "Delete member",
    },
  });
});

app.use("/members", memberRoutes);

app.use((req, res) => res.status(404).json({ error: "Not found" }));

if (require.main === module) {
  app.listen(PORT, () => console.log(`TTCU Member API running on port ${PORT}`));
}

module.exports = app;
