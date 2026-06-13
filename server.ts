import express from "express";
import path from "path";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for parsing JSON request bodies
  app.use(express.json());

  function makeNonce() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let nonce = '';
    for (let i = 0; i < 25; i++) {
      nonce += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return nonce;
  }

  function computeHmacSha256(secretKey: string, message: string): string {
    return crypto.createHmac("sha256", secretKey).update(message).digest("base64");
  }

  // Server-side secure proxy for Onshape requests to completely bypass CORS preflight and signature limits
  app.post("/api/onshape-proxy", async (req, res) => {
    const { targetUrl, method, contentType, creds, headers: clientHeaders, body } = req.body;

    if (!targetUrl) {
      console.warn("[Onshape Proxy] Mismatch Error: Received query request without critical targetUrl.");
      return res.status(400).json({ error: "Missing targetUrl parameter." });
    }

    try {
      console.log(`[Onshape Proxy] Forwarding: ${method || "GET"} --> ${targetUrl}`);
      
      let headers: Record<string, string> = {};

      // If client supplied credentials directly, we can safely sign the request on the server-side
      if (creds && creds.accessKey && creds.secretKey) {
        const urlObj = new URL(targetUrl);
        const pathAndQuery = urlObj.pathname + urlObj.search;
        const dateStr = new Date().toUTCString();
        const nonce = makeNonce();
        
        const typeForSig = contentType || "";
        const searchString = urlObj.search ? urlObj.search.replace(/^\?/, '') : '';
        const stringToSign = `${(method || "GET")}\n${nonce}\n${dateStr}\n${typeForSig}\n${urlObj.pathname}\n${searchString}\n`.toLowerCase();
        
        console.log(`[Onshape Proxy] Creating signature for: ${method || "GET"} ${pathAndQuery}`);
        console.log(`[Onshape Proxy] stringToSign = ${stringToSign}`);
        const signature = computeHmacSha256(creds.secretKey, stringToSign);
        const authHeader = `On ${creds.accessKey}:HmacSHA256:${signature}`;

        headers = {
          'Accept': 'application/json',
          'Date': dateStr,
          'On-Nonce': nonce,
          'Authorization': authHeader
        };

        if (contentType) {
          headers['Content-Type'] = contentType;
        }
      } else if (clientHeaders) {
        // Fallback for custom header structures if any
        headers = clientHeaders;
      }

      const requestOptions: RequestInit = {
        method: method || "GET",
        headers: headers,
      };

      if (body && (method === "POST" || method === "PUT" || method === "PATCH")) {
        requestOptions.body = typeof body === "object" ? JSON.stringify(body) : body;
        console.log(`[Onshape Proxy] Appending request payload JSON text (${JSON.stringify(body).length} chars).`);
      }

      const response = await fetch(targetUrl, requestOptions);
      const contentTypeHeader = response.headers.get("content-type") || "";
      const isJson = contentTypeHeader.includes("application/json");
      
      let responseBody: any;
      if (isJson) {
        responseBody = await response.json();
      } else {
        responseBody = await response.text();
      }

      console.log(`[Onshape Proxy] Status response returned: ${response.status} (${response.statusText})`);
      console.log(`[Onshape Proxy] Response Body:\n`, typeof responseBody === "object" ? JSON.stringify(responseBody, null, 2) : responseBody);
      
      if (isJson) {
        res.status(response.status).json(responseBody);
      } else {
        res.status(response.status).send(responseBody);
      }
    } catch (err: any) {
      console.error("[Onshape Proxy Fail] Connection terminated:", err);
      res.status(500).json({
        error: "Onshape network request routing failed",
        message: err.message || String(err)
      });
    }
  });

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({ status: "healthy", timestamp: new Date().toISOString() });
  });

  // Vite development integration or production static serving
  if (process.env.NODE_ENV !== "production") {
    console.log("[Server Initialization] Starting Vite in developer middlewareMode...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("[Server Initialization] Loading production static frontend bundles...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Onshape Multi-Config Server] Live and listening at: http://localhost:${PORT}`);
  });
}

startServer().catch((e) => {
  console.error("[Onshape Multi-Config Server Fatal Failure]", e);
});
