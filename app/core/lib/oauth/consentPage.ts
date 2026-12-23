const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)

const loopbackHosts = ["localhost", "127.0.0.1", "[::1]"]

type ConsentPage = {
  clientName: string
  clientId: string
  redirectUri: string
  userEmail: string
  userId: number
  signature: string
}

export const renderConsentPage = (page: ConsentPage) => {
  const redirect = new URL(page.redirectUri)
  const loopbackWarning = loopbackHosts.includes(redirect.hostname)
    ? `<p class="warning">This application runs on your computer, so its name cannot be verified. Allow it only if you just started signing in from it.</p>`
    : ""

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Authorize access | Bdash Server</title>
<style>
body { font-family: sans-serif; color: #4a5568; background: #edf2f7; }
main { max-width: 32rem; margin: 3rem auto; padding: 2rem; background: #fff; border-radius: 8px; }
dt { font-weight: bold; } dd { margin: 0 0 0.75rem; word-break: break-all; }
.warning { background: #feebc8; padding: 0.75rem; border-radius: 6px; }
button { font-size: 1rem; padding: 0.5rem 1.5rem; margin-right: 0.5rem; border-radius: 6px; border: 1px solid #319795; background: #fff; }
button[value="allow"] { background: #319795; color: #fff; }
</style>
</head>
<body>
<main>
<h1>Allow ${escapeHtml(page.clientName)} to search queries?</h1>
<p>It will be able to read the queries on Bdash Server.</p>
<dl>
<dt>Application published by</dt><dd>${escapeHtml(new URL(page.clientId).host)}</dd>
<dt>Redirects to</dt><dd>${escapeHtml(redirect.host)}</dd>
<dt>Signed in as</dt><dd>${escapeHtml(page.userEmail)}</dd>
</dl>
${loopbackWarning}
<form method="post">
<input type="hidden" name="userId" value="${page.userId}">
<input type="hidden" name="signature" value="${escapeHtml(page.signature)}">
<button name="decision" value="allow">Allow</button>
<button name="decision" value="deny">Deny</button>
</form>
</main>
</body>
</html>`
}
