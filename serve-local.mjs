// local preview on port 8787
import http from "node:http";
import worker from "./worker.js";

http
  .createServer(async (req, res) => {
    const reply = await worker.fetch(new Request("http://localhost:8787" + req.url));
    res.writeHead(reply.status, Object.fromEntries(reply.headers));
    res.end(Buffer.from(await reply.arrayBuffer()));
  })
  .listen(8787, "127.0.0.1", () => console.log("http://localhost:8787"));
