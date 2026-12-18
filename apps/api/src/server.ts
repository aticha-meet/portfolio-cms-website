import app from "./index";
app.listen(3002, process.env.CONTAINER ? "0.0.0.0" : "127.0.0.1", () =>
  console.log("API on port 3002"),
);
