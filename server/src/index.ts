import { app } from "./app.js";

const PORT = Number(process.env.PORT || 4000);

app.listen(PORT, () => {
  console.log("====================================");
  console.log("ActionFlow AI Backend");
  console.log(`Server: http://localhost:${PORT}`);
  console.log(`Health: http://localhost:${PORT}/api/health`);
  console.log("====================================");
});
