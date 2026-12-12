const MAX_BYTES = 20 * 1024 * 1024;
const TTL_MS = 30 * 60 * 1000;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]);

const HTML = String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#090d18"><title>TEMPPIX — temporary image links</title>
<style>
:root{color-scheme:dark;font-family:Inter,ui-sans-serif,system-ui,-apple-system,Segoe UI,sans-serif}*{box-sizing:border-box}
body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 50% -15%,#20365b 0,transparent 48%),#090d18;color:#f5f7ff;display:grid;place-items:center;padding:24px}
main{width:min(100%,680px)}.brand{display:flex;align-items:center;gap:12px;margin-bottom:34px}.logo{width:42px;height:42px;border-radius:14px;background:linear-gradient(135deg,#8b9cff,#65e3ce);display:grid;place-items:center;color:#08101b;font-weight:900;font-size:22px}.brand b{font-size:19px;letter-spacing:.12em}.brand small{display:block;color:#8492aa;font-size:11px;letter-spacing:.16em;margin-top:3px}
h1{font-size:clamp(34px,7vw,54px);line-height:1.03;letter-spacing:-.055em;margin:0 0 14px}.sub{color:#a7b3c9;line-height:1.65;margin:0 0 28px}
.panel{border:1px solid #28364c;background:#101827ef;border-radius:24px;padding:24px;box-shadow:0 25px 80px #0008}
.drop{min-height:230px;border:1.5px dashed #40516d;border-radius:18px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;cursor:pointer;transition:.2s;background:#0b1321}.drop.drag{border-color:#79e3d0;background:#11252c}
.symbol{width:58px;height:58px;border-radius:18px;background:#1d2b43;display:grid;place-items:center;font-size:27px;margin-bottom:14px}.drop strong{font-size:17px}.drop span{color:#91a0b8;font-size:13px;margin-top:8px}
.choose{margin-top:17px;background:#e8f4ff;color:#101827;border:0;border-radius:12px;padding:12px 19px;font-weight:750;font-size:14px;cursor:pointer}
input{display:none}.hint{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;color:#8290a8;font-size:12px;margin:15px 2px 0}
.status{display:none;margin-top:18px;padding:15px;border-radius:14px;background:#0a1220;border:1px solid #293a51}.status.show{display:block}.bar{height:5px;background:#27354a;border-radius:9px;overflow:hidden;margin-top:10px}.bar i{display:block;height:100%;width:0;background:#73e3cf;transition:width .2s}
.result{display:none;margin-top:18px;padding:16px;border-radius:14px;background:#0d211f;border:1px solid #28574e}.result.show{display:block}.result label{display:block;font-size:12px;color:#9cbcaf;margin-bottom:9px}
.linkrow{display:flex;gap:8px}.linkrow input{display:block;min-width:0;flex:1;background:#091512;border:1px solid #34564d;border-radius:10px;padding:12px;color:#b8f6e8;font-size:13px}
.linkrow button{border:0;border-radius:10px;padding:0 15px;background:#a2f0dd;color:#0b211c;font-weight:800;cursor:pointer}.download{display:flex;align-items:center;justify-content:center;margin-top:12px;padding:13px 16px;border:1px solid #456b62;border-radius:11px;color:#b8f6e8;text-decoration:none;font-weight:750;font-size:14px;background:#102522}.download:active{transform:translateY(1px)}.expire{font-size:12px;color:#a1c7ba;margin-top:10px}.error{color:#ff9caa}.foot{text-align:center;color:#63718a;font-size:12px;margin:20px 0}
@media(max-width:520px){body{padding:18px}.panel{padding:15px}.drop{min-height:205px}.linkrow{flex-direction:column}.linkrow button{padding:12px}}
</style></head>
<body><main>
<div class="brand"><div class="logo">T</div><div><b>TEMPPIX</b><small>EPHEMERAL IMAGE SHARING</small></div></div>
<h1>Images that<br>don't stick around.</h1>
<p class="sub">Upload an image, get a shareable link, and let it disappear automatically after 30 minutes.</p>
<section class="panel">
<label class="drop" id="drop" for="file"><div class="symbol">↥</div><strong>Drop your image here</strong><span>or choose a file from your device</span><button class="choose" type="button" id="choose">Choose image</button></label>
<input id="file" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif">
<div class="hint"><span>JPG · PNG · WEBP · GIF · AVIF</span><span>Maximum file size: 20 MB</span></div>
<div class="status" id="status"><div id="statusText">Uploading…</div><div class="bar"><i id="bar"></i></div></div>
<div class="result" id="result"><label>Direct image URL · best link for external image readers</label><div class="linkrow"><input id="url" readonly><button id="copy">Copy image URL</button></div><a class="download" id="openImage" href="#" target="_blank" rel="noopener">↗ Open original image</a><a class="download" id="openPage" href="#" target="_blank" rel="noopener">↗ Open preview page</a><a class="download" id="openJson" href="#" target="_blank" rel="noopener">↗ Open AI-readable description (JSON)</a><a class="download" id="download" href="#" download>↓ Download original image</a><div class="expire">Share the direct image URL first. If an external reader cannot inspect image pixels, share the JSON description link too. Both expire after 30 minutes.</div></div>
</section><p class="foot">TEMPPIX · Temporary links, automatically cleaned up.</p>
</main>
<script>
const file=document.getElementById('file'),drop=document.getElementById('drop'),choose=document.getElementById('choose'),statusBox=document.getElementById('status'),statusText=document.getElementById('statusText'),bar=document.getElementById('bar'),result=document.getElementById('result'),url=document.getElementById('url'),download=document.getElementById('download'),openImage=document.getElementById('openImage'),openPage=document.getElementById('openPage'),openJson=document.getElementById('openJson');
choose.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();file.click()});
file.addEventListener('change',()=>{if(file.files&&file.files[0])upload(file.files[0])});
['dragenter','dragover'].forEach(n=>drop.addEventListener(n,e=>{e.preventDefault();e.stopPropagation();drop.classList.add('drag')}));
['dragleave','drop'].forEach(n=>drop.addEventListener(n,e=>{e.preventDefault();e.stopPropagation();drop.classList.remove('drag')}));
drop.addEventListener('drop',e=>{const f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];if(f)upload(f);else showError('No file was detected. Try Choose image.')});
window.addEventListener('dragover',e=>e.preventDefault());
window.addEventListener('drop',e=>e.preventDefault());
function showError(message){statusBox.classList.add('show');statusText.textContent=message;statusText.className='error';bar.style.width='0%'}
function upload(original){result.classList.remove('show');statusBox.classList.add('show');bar.style.width='0%';statusText.className='';statusText.textContent='Preparing '+original.name+'…';
if(original.size<1||original.size>20*1024*1024){showError('Image must be smaller than 20 MB.');return}
const ext=(original.name.split('.').pop()||'').toLowerCase(),types={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',avif:'image/avif'};
const mime=original.type||types[ext]||'';
if(!mime.startsWith('image/')){showError('Unsupported file. Choose JPG, PNG, WEBP, GIF or AVIF.');return}
const f=original.type?original:new File([original],original.name,{type:mime});
const data=new FormData();data.append('file',f,f.name);const xhr=new XMLHttpRequest();xhr.open('POST','/api/upload');
xhr.upload.onprogress=e=>{if(e.lengthComputable)bar.style.width=Math.round(e.loaded/e.total*100)+'%'};
xhr.onload=()=>{let d={};try{d=JSON.parse(xhr.responseText)}catch{}if(xhr.status>=200&&xhr.status<300&&d.id){const image=d.url||('/i/'+d.id),page=d.pageUrl||('/page/'+d.id),analysis=d.jsonUrl||('/json/'+d.id);bar.style.width='100%';statusText.textContent='Image uploaded — direct image link ready';statusText.className='';url.value=image.startsWith('http')?image:(location.origin+image);openImage.href=url.value;openPage.href=page.startsWith('http')?page:(location.origin+page);openJson.href=analysis.startsWith('http')?analysis:(location.origin+analysis);download.href='/download/'+d.id;result.classList.add('show')}else{showError(d.error||('Upload failed (HTTP '+xhr.status+'). Please try again.'))}};
xhr.onerror=()=>showError('Network error. Check your connection and try again.');
xhr.send(data)}
document.getElementById('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(url.value);document.getElementById('copy').textContent='Copied!'}catch{url.select();document.execCommand('copy');document.getElementById('copy').textContent='Copied!'}});
</script></body></html>`;

function bytesToBase64(bytes) {
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + 0x8000, bytes.length)));
  }
  return btoa(binary);
}

function makeImagePage({ id, mime, base64, imageUrl, expiresAt }) {
  const dataUrl = "data:" + mime + ";base64," + base64;
  const expiry = new Date(expiresAt).toISOString();
  const safeMime = mime.replace(/[^a-z0-9/+.-]/gi, "");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<meta name="description" content="Temporary image hosted by TEMPPIX.">
<meta property="og:type" content="website">
<meta property="og:title" content="TEMPPIX image ${id}">
<meta property="og:description" content="Temporary image. Expires at ${expiry}.">
<meta property="og:image" content="${imageUrl}">
<meta name="twitter:card" content="summary_large_image">
<title>TEMPPIX image ${id}</title>
<style>
*{box-sizing:border-box}body{margin:0;padding:24px;min-height:100vh;background:#090d18;color:#eef3ff;font:16px system-ui,sans-serif;display:grid;place-items:center}
main{width:min(100%,1000px)}header{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:20px;color:#aebbd0}
h1{font-size:18px;margin:0;color:#fff;letter-spacing:.08em}small{font-size:12px}
figure{margin:0;padding:12px;background:#111a2a;border:1px solid #29384f;border-radius:18px;text-align:center}
img{display:block;max-width:100%;height:auto;max-height:78vh;object-fit:contain;margin:auto;border-radius:8px}
footer{display:flex;flex-wrap:wrap;gap:14px;justify-content:space-between;align-items:center;margin-top:14px;color:#aebbd0;font-size:13px}
a{color:#9be8d8}code{overflow-wrap:anywhere}
</style>
</head>
<body>
<main>
<header><h1>TEMPPIX</h1><small>Temporary image · ${safeMime}</small></header>
<figure><img src="${dataUrl}" alt="Image uploaded to TEMPPIX" /></figure>
<footer><span>Image ID: <code>${id}</code></span><span>Expires: <time datetime="${expiry}">${expiry}</time></span><a href="${imageUrl}">Open original image</a></footer>
</main>
</body>
</html>`;
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
}

function matchesMagic(type, bytes) {
  if (type === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === "image/png") return bytes.slice(0, 8).join(",") === "137,80,78,71,13,10,26,10";
  if (type === "image/gif") return String.fromCharCode(...bytes.slice(0, 6)).startsWith("GIF8");
  if (type === "image/webp") return String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  if (type === "image/avif") return String.fromCharCode(...bytes.slice(4, 12)).includes("ftypavif");
  return false;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/") {
      return new Response(HTML, { headers: {
        "content-type": "text/html; charset=utf-8", "cache-control": "no-store",
        "content-security-policy": "default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'",
        "x-content-type-options": "nosniff", "referrer-policy": "no-referrer"
      }});
    }

    if (request.method === "POST" && url.pathname === "/api/upload") {
      const contentLength = Number(request.headers.get("content-length") || 0);
      if (contentLength > MAX_BYTES + 1024 * 1024) return json({ error: "Maximum upload size is 20 MB." }, 413);
      let form;
      try { form = await request.formData(); } catch { return json({ error: "Invalid upload form." }, 400); }
      const file = form.get("file");
      if (!(file instanceof File)) return json({ error: "Choose an image first." }, 400);
      if (file.size < 1 || file.size > MAX_BYTES) return json({ error: "Image must be between 1 byte and 20 MB." }, 413);
      if (!ALLOWED_TYPES.has(file.type)) return json({ error: "Supported formats: JPG, PNG, WEBP, GIF and AVIF." }, 415);
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (!matchesMagic(file.type, bytes.slice(0, 16))) return json({ error: "The file contents do not match a supported image format." }, 415);

      const id = crypto.randomUUID().replaceAll("-", "");
      const expiresAt = Date.now() + TTL_MS;
      await env.IMAGES.put(id, bytes, {
        httpMetadata: { contentType: file.type, cacheControl: "no-store" },
        customMetadata: { expiresAt: String(expiresAt) }
      });
      return json({ id, url: url.origin + "/i/" + id, pageUrl: url.origin + "/page/" + id, jsonUrl: url.origin + "/json/" + id, expiresAt, expiresInSeconds: 1800 });
    }

    // Hosted HTML page: embeds the original image as a Base64 data URL,
    // while retaining a link to the untouched original R2 object.
    if (request.method === "GET" && url.pathname.startsWith("/page/")) {
      const id = url.pathname.slice("/page/".length);
      if (!/^[a-f0-9]{32}$/.test(id)) return new Response("Not found", { status: 404 });
      const object = await env.IMAGES.get(id);
      if (!object) return new Response("This image has expired or does not exist.", { status: 404 });
      const expiresAt = Number(object.customMetadata?.expiresAt || 0);
      if (!expiresAt || Date.now() >= expiresAt) {
        await env.IMAGES.delete(id);
        return new Response("This image has expired.", { status: 410 });
      }
      const mime = object.httpMetadata?.contentType || "application/octet-stream";
      if (!mime.startsWith("image/")) return new Response("Invalid image object.", { status: 415 });
      if (object.size > MAX_BYTES) return new Response("Image is too large to render as a self-contained HTML page.", { status: 413 });
      const bytes = new Uint8Array(await object.arrayBuffer());
      const base64 = bytesToBase64(bytes);
      const imageUrl = url.origin + "/i/" + id;
      const html = makeImagePage({ id, mime, base64, imageUrl, expiresAt });
      return new Response(html, { headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store, max-age=0",
        "content-security-policy": "default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
        "x-content-type-options": "nosniff",
        "referrer-policy": "no-referrer"
      }});
    }

    // Download endpoint: sends the untouched original image as a browser attachment.
    if (request.method === "GET" && url.pathname.startsWith("/download/")) {
      const id = url.pathname.slice("/download/".length);
      if (!/^[a-f0-9]{32}$/.test(id)) return new Response("Not found", { status: 404 });
      const object = await env.IMAGES.get(id);
      if (!object) return new Response("This image has expired or does not exist.", { status: 404 });
      const expiresAt = Number(object.customMetadata?.expiresAt || 0);
      if (!expiresAt || Date.now() >= expiresAt) {
        await env.IMAGES.delete(id);
        return new Response("This image has expired.", { status: 410 });
      }
      const mime = object.httpMetadata?.contentType || "application/octet-stream";
      const extension = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif" })[mime] || "img";
      const headers = new Headers({
        "content-type": mime,
        "content-disposition": "attachment; filename=\"temppix-" + id + "." + extension + "\"",
        "cache-control": "no-store, max-age=0",
        "x-content-type-options": "nosniff",
        "referrer-policy": "no-referrer"
      });
      if (object.size !== undefined) headers.set("content-length", String(object.size));
      return new Response(object.body, { status: 200, headers });
    }

    // Vision bridge: returns a cached, text-readable description and OCR for an uploaded image.
    // Uses the Workers AI binding configured in wrangler.toml.
    // This is a fallback for clients that cannot directly ingest image bytes from a URL.
    if (request.method === "GET" && (url.pathname.startsWith("/describe/") || url.pathname.startsWith("/json/"))) {
      const routePrefix = url.pathname.startsWith("/json/") ? "/json/" : "/describe/";
      const id = url.pathname.slice(routePrefix.length);
      if (!/^[a-f0-9]{32}$/.test(id)) return json({ error: "Not found" }, 404);

      const cached = await env.IMAGES.get("analysis-" + id);
      if (cached) {
        const cacheExpiry = Number(cached.customMetadata?.expiresAt || 0);
        if (cacheExpiry && Date.now() < cacheExpiry) {
          return new Response(cached.body, { headers: {
            "content-type": "application/json; charset=utf-8",
            "cache-control": "no-store",
            "access-control-allow-origin": "*",
            "x-content-type-options": "nosniff"
          }});
        }
        await env.IMAGES.delete("analysis-" + id);
      }

      const object = await env.IMAGES.get(id);
      if (!object) return json({ error: "This image has expired or does not exist." }, 404);
      const expiresAt = Number(object.customMetadata?.expiresAt || 0);
      if (!expiresAt || Date.now() >= expiresAt) {
        await env.IMAGES.delete(id);
        return json({ error: "This image has expired." }, 410);
      }
      if (object.size > 10 * 1024 * 1024) {
        return json({ error: "This image is larger than the 10 MB vision-analysis limit. Upload a smaller copy for analysis." }, 413);
      }

      try {
        const bytes = new Uint8Array(await object.arrayBuffer());
        let binary = "";
        for (let offset = 0; offset < bytes.length; offset += 0x8000) {
          binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + 0x8000, bytes.length)));
        }
        const imageDataUrl = "data:" + (object.httpMetadata?.contentType || "image/jpeg") + ";base64," + btoa(binary);
        const vision = await env.AI.run("@cf/google/gemma-4-26b-a4b-it", {
          messages: [{
            role: "user",
            content: [
              { type: "text", text: "Inspect this image carefully. Describe the visible scene, objects, people or interface elements without guessing identities. Transcribe all clearly readable text exactly, preserve numbers and labels, and mention anything uncertain. Reply in clear plain text with sections VISUAL DESCRIPTION and READABLE TEXT. If no text is visible, say None." },
              { type: "image_url", image_url: { url: imageDataUrl } }
            ]
          }],
          max_completion_tokens: 700,
          temperature: 0.1,
          chat_template_kwargs: { enable_thinking: false }
        });
        // Prefer the documented chat-completion output. An empty legacy response field
        // must not mask the generated text in choices[0].message.content.
        const choiceContent = vision?.choices?.[0]?.message?.content;
        const description = typeof choiceContent === "string"
          ? choiceContent
          : Array.isArray(choiceContent)
            ? choiceContent.filter(part => part?.type === "text").map(part => part.text || "").join("\\n").trim()
            : (typeof vision?.response === "string" && vision.response.trim())
              ? vision.response.trim()
              : (typeof vision?.description === "string" && vision.description.trim())
                ? vision.description.trim()
                : "";
        if (!description) {
          console.error("TEMPPIX vision returned no text", JSON.stringify({
            keys: vision && typeof vision === "object" ? Object.keys(vision) : [],
            choiceKeys: vision?.choices?.[0]?.message ? Object.keys(vision.choices[0].message) : [],
            finishReason: vision?.choices?.[0]?.finish_reason || null,
            usage: vision?.usage || null
          }));
          return json({ error: "Workers AI returned no readable text. Please retry; if it repeats, check the Worker logs for the model response diagnostic." }, 502);
        }
        const payload = {
          id,
          model: "@cf/google/gemma-4-26b-a4b-it",
          description,
          expiresAt,
          note: "AI-generated image interpretation; verify important details against the original."
        };
        const body = JSON.stringify(payload);
        await env.IMAGES.put("analysis-" + id, body, {
          httpMetadata: { contentType: "application/json; charset=utf-8", cacheControl: "no-store" },
          customMetadata: { expiresAt: String(expiresAt) }
        });
        return json(payload);
      } catch (error) {
        console.error("TEMPPIX vision analysis failed", error);
        return json({ error: "Image analysis failed. Check Workers AI availability and usage limits." }, 502);
      }
    }

    // Direct image delivery: /i/{id} and /raw/{id} both return the original image bytes.
    // CORS and HEAD support improve compatibility with external previewers and fetch clients.
    const imagePrefix = url.pathname.startsWith("/i/") ? "/i/" : url.pathname.startsWith("/raw/") ? "/raw/" : null;
    if (imagePrefix && (request.method === "GET" || request.method === "HEAD" || request.method === "OPTIONS")) {
      const corsHeaders = {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "GET, HEAD, OPTIONS",
        "access-control-allow-headers": "Range, If-None-Match",
        "access-control-expose-headers": "Content-Type, Content-Length, ETag, Cache-Control",
        "cross-origin-resource-policy": "cross-origin",
        "cache-control": "no-store, max-age=0",
        "x-content-type-options": "nosniff",
        "referrer-policy": "no-referrer"
      };
      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: { ...corsHeaders, "access-control-max-age": "86400" } });
      }

      const id = url.pathname.slice(imagePrefix.length);
      if (!/^[a-f0-9]{32}$/.test(id)) return new Response("Not found", { status: 404, headers: corsHeaders });
      const object = await env.IMAGES.get(id);
      if (!object) return new Response("This image has expired or does not exist.", { status: 404, headers: corsHeaders });
      const expiresAt = Number(object.customMetadata?.expiresAt || 0);
      if (!expiresAt || Date.now() >= expiresAt) {
        await env.IMAGES.delete(id);
        return new Response("This image has expired.", { status: 410, headers: corsHeaders });
      }

      const headers = new Headers(corsHeaders);
      object.writeHttpMetadata(headers);
      headers.set("cache-control", "no-store, max-age=0");
      headers.set("content-disposition", "inline");
      headers.set("cross-origin-resource-policy", "cross-origin");
      if (object.httpEtag) headers.set("etag", object.httpEtag);
      if (object.size !== undefined) headers.set("content-length", String(object.size));
      return new Response(request.method === "HEAD" ? null : object.body, { status: 200, headers });
    }

    return new Response("Not found", { status: 404 });
  },

  async scheduled(controller, env) {
    let cursor;
    let deleted = 0;
    do {
      const page = await env.IMAGES.list({ limit: 1000, cursor, include: ["customMetadata"] });
      const expiredKeys = page.objects.filter(object => {
        const expiry = Number(object.customMetadata?.expiresAt || 0);
        return !expiry || Date.now() >= expiry;
      }).map(object => object.key);
      if (expiredKeys.length) {
        await env.IMAGES.delete(expiredKeys);
        deleted += expiredKeys.length;
      }
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
    console.log("TEMPPIX cleanup deleted", deleted, "expired objects");
  }
};