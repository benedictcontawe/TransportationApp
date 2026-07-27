import cors from "cors";
import "dotenv/config";
import express from "express";
import { createYoga } from "graphql-yoga";
import { createContext, schema } from "./schema.js";

const app = express();
const port = Number(process.env.PORT ?? 8089);
const allowedOrigin = process.env.CORS_ORIGIN ?? "http://localhost:5173";

app.disable("x-powered-by");
app.use(
  cors({
    origin: allowedOrigin.split(",").map((origin) => origin.trim()),
    credentials: true,
  }),
);

app.get("/health", (_request, response) => {
  response.json({ status: "ok", service: "northstar-tms-api" });
});

const yoga = createYoga({
  schema,
  context: ({ request }) => createContext(request),
  graphqlEndpoint: "/graphql",
  graphiql: process.env.NODE_ENV !== "production",
  maskedErrors: process.env.NODE_ENV === "production",
});

app.use("/graphql", yoga);

app.listen(port, () => {
  console.log(`Northstar TMS API ready at http://localhost:${port}/graphql`);
});
