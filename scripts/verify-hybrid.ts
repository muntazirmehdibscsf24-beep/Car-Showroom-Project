import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import manifest from "../src/lib/showroom/presentation.json";
import profile from "../src/lib/showroom/render-profile.json";
import { modelUrl, vehicleAssets } from "../src/lib/showroom/assets";
import { matchingMedia, type RenderMedia } from "../src/lib/showroom/presentation";

function jpegSize(data: Buffer) {
  assert.equal(data.readUInt16BE(0), 0xffd8, "Expected JPEG signature");
  for (let offset = 2; offset < data.length;) {
    assert.equal(data[offset++], 0xff);
    let marker = data[offset++];
    while (marker === 0xff) marker = data[offset++];
    if (marker === 0xd9 || marker === 0xda) break;
    const length = data.readUInt16BE(offset);
    if ([0xc0, 0xc1, 0xc2].includes(marker)) return {height: data.readUInt16BE(offset + 3), width: data.readUInt16BE(offset + 5)};
    offset += length;
  }
  throw new Error("JPEG dimensions were not found");
}

function mp4Size(data: Buffer, start = 0, end = data.length): {width: number; height: number} | null {
  for (let offset = start; offset + 8 <= end;) {
    const size = data.readUInt32BE(offset);
    if (size < 8 || offset + size > end) break;
    const kind = data.toString("ascii", offset + 4, offset + 8);
    if (kind === "tkhd") {
      const width = data.readUInt32BE(offset + size - 8) / 65536;
      const height = data.readUInt32BE(offset + size - 4) / 65536;
      if (width && height) return {width, height};
    }
    if (kind === "moov" || kind === "trak") {
      const dimensions = mp4Size(data, offset + 8, offset + size);
      if (dimensions) return dimensions;
    }
    offset += size;
  }
  return null;
}

async function verify() {
  const items = manifest.items as RenderMedia[];
  assert(items.length > 0, "Publish actual offline renders before claiming a rendered gallery");
  const ids = new Set<string>();
  for (const item of items) {
    assert(!ids.has(item.id), "Media IDs must be unique");
    ids.add(item.id);
    const asset = Object.values(vehicleAssets).find(value => value.id === item.assetId);
    assert(asset && asset.mode === "native", "Rendered media must have an authorized native source");
    const source = await readFile(`public${asset.url}`);
    assert.equal(createHash("sha256").update(source).digest("hex"), item.sourceSha256);
    assert(modelUrl(asset).includes(item.sourceSha256.slice(0, 12)), "Model cache key must track source revisions");
    assert.equal(item.lookVersion, profile.version);
    assert.match(item.src, /^\/renders\/(?:[a-z0-9-]+\/)+[a-z0-9.-]+$/);
    const data = await readFile(`public${item.src}`);
    assert(data.length > 1000, "Published media must contain actual output");
    if (item.kind === "video") {
      assert.equal(data.toString("ascii", 4, 8), "ftyp", "Expected MP4 container");
      assert.deepEqual(mp4Size(data), {width: item.width, height: item.height}, "Film resolution must match its real video track");
    } else {
      assert.deepEqual(jpegSize(data), {width: item.width, height: item.height}, "Never claim 4K through metadata alone");
      const preview = jpegSize(await readFile(`public${item.preview}`));
      assert(preview.width <= 1600 && preview.width <= item.width);
      if (item.kind === "panorama") assert.equal(item.width, item.height * 2, "Equirectangular panorama must be 2:1");
    }
    assert(matchingMedia(asset, item.finish, item.environment).some(value => value.id === item.id));
    assert.equal(matchingMedia({...asset, sha256: "stale"}, item.finish, item.environment).length, 0, "Stale geometry cannot reuse renders");
    assert.equal(matchingMedia(asset, "#000001", item.environment).length, 0, "Paint changes cannot show a stale finish");
  }
  const bake = profile.bakedStage as {aoMap: string; excludesVehicle: boolean} | null;
  assert(bake?.excludesVehicle, "Static floor bake must exclude dynamic vehicle shadows");
  const ao = await readFile(`public${bake.aoMap}`);
  assert.equal(ao.readUInt32BE(16), 1024);
  assert.equal(ao.readUInt32BE(20), 1024);
  console.log(`PASS hybrid: ${items.length} real media files, dimensions, geometry checksums, finish matching and static-only AO`);
}
verify().catch(error => {console.error(error); process.exitCode = 1;});
