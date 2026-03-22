const fetch = require('node-fetch');
async function run() {
  const res = await fetch("http://localhost:3000/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages: [{ role: "user", content: "hello test" }] })
  });
  console.log("Status:", res.status);
  const text = await res.text();
  console.log("Response text:", text);
}
run();
