const http = require("http");
const fs = require("fs");

const server = http.createServer((req, res) => {
  // --------------------------
  // SERVE HTML FORM
  // --------------------------
  if (req.url === "/" && req.method === "GET") {
    fs.readFile("protectaccess.html", "utf8", (err, data) => {
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(data || "Error loading form");
    });
  }

  // --------------------------
  // HANDLE FORM SUBMISSION
  // --------------------------
  else if (req.url === "/protectaccess" && req.method === "POST") {
    let body = "";

    req.on("data", (chunk) => {
      body += chunk;
    });

    req.on("end", () => {
      // --------------------------
      // MANUAL FORM PARSING
      // --------------------------
      const formData = {};
      body.split("&").forEach((item) => {
        const [key, value] = item.split("=");
        formData[decodeURIComponent(key)] = decodeURIComponent(
          (value || "").replace(/\+/g, " "),
        );
      });

      const name = formData.name || "";
      const password = formData.pw || "";
      const id = formData.IDnumber || "";

      // --------------------------
      // VALIDATION (REGEX)
      // --------------------------

      // Name
      const namePattern = /^(?!\d+$).+/;
      const validName = namePattern.test(name.trim());

      // Password
      const passwordPattern = /^(?=.*[A-Za-z])(?=.*\d).{10,}$/;
      const validPassword = passwordPattern.test(password);

      // ID
      const idPattern = /^\d{3}-?\d{3}-?\d{3}-?\d{3}$/;
      const validID = idPattern.test(id);

      const allValid = validName && validPassword && validID;

      // --------------------------
      // PROCESS OUTPUT
      // --------------------------

      // Mask password
      const maskedPass = "*".repeat(password.length);

      // Clean ID (remove dashes and dots)
      const cleanID = id.replace(/[-.]/g, "");

      const outputDetails = `${name}, ${maskedPass}, ${cleanID}`;

      // --------------------------
      // SAVE TO FILE
      // --------------------------
      const resultText = `
Date & Time: ${new Date().toString()}
Status: ${allValid ? "Successful" : "Access Denied Invalid Data"}
Details: ${outputDetails}
----------------------------------------
`;

      fs.appendFile("accessresults.txt", resultText, () => {});

      // --------------------------
      // BUILD RESPONSE PAGE
      // --------------------------
      let responsePage = `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <title>Result</title>
                <style>
                    body { font-family: Arial; max-width: 600px; margin: 30px auto; }
                    .success { color: green; }
                    .error { color: red; }
                    .info { margin-top: 20px; font-size: 16px; }
                    .log { background: #f4f4f4; padding: 15px; margin-top: 30px; }
                </style>
            </head>
            <body>
            `;

      // Status message
      if (allValid) {
        responsePage += `<h1 class="success">Successful</h1>`;
      } else {
        responsePage += `<h1 class="error">Access Denied Invalid Data</h1>`;
      }

      // Show user input
      responsePage += `<p class="info">${outputDetails}</p>`;

      // --------------------------
      // READ LOG FILE
      // --------------------------
      fs.readFile("accessresults.txt", "utf8", (err, logData) => {
        if (!err && logData) {
          responsePage += `
                    <div class="log">
                        <h3>Recorded Submissions:</h3>
                        <pre>${logData}</pre>
                    </div>
                    `;
        }

        responsePage += `</body></html>`;

        res.writeHead(200, { "Content-Type": "text/html" });
        res.end(responsePage);
      });
    });
  }

  // --------------------------
  // 404
  // --------------------------
  else {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Page Not Found");
  }
});

// --------------------------
// START SERVER
// --------------------------
const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
