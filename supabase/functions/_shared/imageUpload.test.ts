import { assertEquals } from "jsr:@std/assert@1";
import { checkImageUpload, sniffRaster, svgIsSafe } from "./imageUpload.ts";

const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
// 1x1 PNG, 1x1 GIF och minimal JPEG.
const PNG = b64("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==");
const GIF = b64("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7");
const JPG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xd9]);
const text = (s: string) => new TextEncoder().encode(s);
const opts = { allow: ["png", "jpg", "webp"] as ("png" | "jpg" | "webp")[], maxBytes: 1024 * 1024 };

Deno.test("godkända bilder känns igen på innehållet", () => {
  assertEquals(sniffRaster(PNG), "png");
  assertEquals(sniffRaster(JPG), "jpg");
  assertEquals(sniffRaster(GIF), "gif");
  assertEquals(checkImageUpload(PNG, "image/png", opts), { ok: true, kind: "png", contentType: "image/png" });
  assertEquals(checkImageUpload(JPG, "image/jpeg", opts).ok, true);
});

Deno.test("en fil som inte är en bild avvisas även när den uppges vara en bild", () => {
  assertEquals(checkImageUpload(text("<html><script>alert(1)</script></html>"), "image/png", opts).ok, false);
  assertEquals(checkImageUpload(text("%PDF-1.7 ..."), "image/jpeg", opts).ok, false);
  assertEquals(checkImageUpload(text("MZ\u0090\u0000 program"), "image/webp", opts).ok, false);
});

Deno.test("felaktigt uppgiven filtyp avvisas", () => {
  assertEquals(checkImageUpload(PNG, "image/jpeg", opts).ok, false);
  assertEquals(checkImageUpload(JPG, "image/png", opts).ok, false);
});

Deno.test("otillåten filtyp, tom fil och för stor fil avvisas", () => {
  assertEquals(checkImageUpload(GIF, "image/gif", opts).ok, false);
  assertEquals(checkImageUpload(PNG, "text/html", opts).ok, false);
  assertEquals(checkImageUpload(new Uint8Array(0), "image/png", opts).ok, false);
  assertEquals(checkImageUpload(PNG, "image/png", { allow: ["png"], maxBytes: 10 }).ok, false);
});

Deno.test("skadade bilder avvisas", () => {
  assertEquals(checkImageUpload(PNG.slice(0, 40), "image/png", opts).ok, false);
  assertEquals(checkImageUpload(JPG.slice(0, 12), "image/jpeg", opts).ok, false);
  assertEquals(checkImageUpload(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...text("<script>alert(1)</script>".repeat(4))]), "image/png", opts).ok, false);
});

Deno.test("SVG godtas bara som ren vektorbild och bara där det är tillåtet", () => {
  const clean = '<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><defs><linearGradient id="g"/></defs><rect width="10" height="10" fill="url(#g)"/></svg>';
  const svgOpts = { allow: ["png", "svg"] as ("png" | "svg")[], maxBytes: 1024 * 1024 };
  assertEquals(svgIsSafe(clean), true);
  assertEquals(checkImageUpload(text(clean), "image/svg+xml", svgOpts).ok, true);
  assertEquals(checkImageUpload(text(clean), "image/svg+xml", opts).ok, false);
  for (const bad of [
    '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"></svg>',
    '<svg xmlns="http://www.w3.org/2000/svg"><a href="javascript:alert(1)"><rect/></a></svg>',
    '<svg xmlns="http://www.w3.org/2000/svg"><foreignObject><body/></foreignObject></svg>',
    '<svg xmlns="http://www.w3.org/2000/svg"><image href="https://example.com/x.png"/></svg>',
    '<svg xmlns="http://www.w3.org/2000/svg"><use xlink:href="https://example.com/a.svg#x"/></svg>',
    '<svg xmlns="http://www.w3.org/2000/svg"><style>@import url(https://example.com/a.css);</style></svg>',
    '<!DOCTYPE svg [<!ENTITY x "y">]><svg xmlns="http://www.w3.org/2000/svg">&x;</svg>',
    '<html><body>inte en bild</body></html>',
  ]) assertEquals(svgIsSafe(bad), false, bad);
  // En rasterbild som uppges vara SVG avvisas.
  assertEquals(checkImageUpload(PNG, "image/svg+xml", svgOpts).ok, false);
});
