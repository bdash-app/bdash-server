// blitz.config.js
var {sessionMiddleware, simpleRolesIsAuthorized} = require("blitz");
module.exports = {
  async rewrites() {
    return [
      {
        source: "/.well-known/oauth-authorization-server",
        destination: "/api/oauth/.well-known/oauth-authorization-server"
      },
      {
        source: "/.well-known/oauth-protected-resource/api/mcp",
        destination: "/api/well-known/oauth-protected-resource"
      },
      {
        source: "/.well-known/oauth-protected-resource",
        destination: "/api/well-known/oauth-protected-resource"
      }
    ];
  },
  middleware: [
    sessionMiddleware({
      isAuthorized: simpleRolesIsAuthorized
    })
  ],
  serverRuntimeConfig: {
    revision: revision(),
    distDir: `${__dirname}/.next`
  }
};
function revision() {
  const fs = require("fs");
  const path = require("path");
  try {
    return fs.readFileSync(path.join(__dirname, "REVISION")).toString();
  } catch (error) {
    return null;
  }
}
