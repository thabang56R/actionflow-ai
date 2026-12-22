import "dotenv/config";
import { createApp } from "./app.js";
import { createDatabase } from "./database/db.js";

const PORT = Number(process.env.PORT || 4000);

const db = createDatabase();
const app = createApp(db);

const server = app.listen(PORT, () => {
  console.log("====================================");
  console.log("ActionFlow AI Backend");
  console.log(`Server: http://localhost:${PORT}`);
  console.log(`Health: http://localhost:${PORT}/api/health`);
  console.log("Database: Connected");
  console.log("====================================");
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
