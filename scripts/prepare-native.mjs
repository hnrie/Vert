import { mkdir, writeFile } from 'node:fs/promises';
import config from '../capacitor.config.js';

const target = config.server?.url;
const escaped = target?.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
const redirect = target ? `\n<meta http-equiv="refresh" content="0; url=${escaped}">` : '';
const body = target
  ? `<p>Đang mở Vert...</p>\n<p><a href="${escaped}">Tiếp tục</a></p>`
  : '<h1>Vert</h1>\n<p>Bản đóng gói này cần biến VERT_APP_URL trỏ tới máy chủ Vert đang chạy.</p>';

await mkdir(config.webDir, { recursive: true });
await writeFile(`${config.webDir}/index.html`, `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Vert</title>${redirect}
</head>
<body>
${body}
</body>
</html>
`);
