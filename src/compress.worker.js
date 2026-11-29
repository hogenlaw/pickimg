const LIMIT = 1000000;
function animated(bytes, type) {
  const view = new DataView(bytes.buffer);
  if (type === "image/png") {
    for (let p = 8; p + 12 <= bytes.length; ) {
      const len = view.getUint32(p);
      const tag = String.fromCharCode(...bytes.subarray(p + 4, p + 8));
      if (tag === "acTL") return true;
      p += 12 + len;
    }
  }
  if (type === "image/webp") {
    for (let p = 12; p + 8 <= bytes.length; ) {
      const tag = String.fromCharCode(...bytes.subarray(p, p + 4));
      if (tag === "ANIM" || tag === "ANMF") return true;
      const len = view.getUint32(p + 4, true);
      p += 8 + len + (len % 2);
    }
  }
  return false;
}
self.onmessage = async ({ data: { id, file } }) => {
  let bitmap;
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type =
      bytes[0] === 255 && bytes[1] === 216
        ? "image/jpeg"
        : bytes[0] === 137 &&
            String.fromCharCode(...bytes.slice(1, 4)) === "PNG"
          ? "image/png"
          : String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
              String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
            ? "image/webp"
            : null;
    if (!type) throw Error("仅支持静态 JPG、PNG、WebP");
    if (animated(bytes, type)) throw Error("暂不支持动态图片");
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const originalWidth = bitmap.width,
      originalHeight = bitmap.height;
    if (file.size <= LIMIT) {
      self.postMessage({
        id,
        blob: file,
        skipped: true,
        width: originalWidth,
        height: originalHeight,
        originalWidth,
        originalHeight,
      });
      return;
    }
    let width = originalWidth,
      height = originalHeight;
    const canvas = new OffscreenCanvas(width, height),
      ctx = canvas.getContext("2d");
    let result;
    for (let step = 0; step < 60; step++) {
      canvas.width = width;
      canvas.height = height;
      ctx.drawImage(bitmap, 0, 0, width, height);
      const encode = (q) => canvas.convertToBlob({ type, quality: q });
      result = await encode(0.92);
      if (result.type !== type) throw Error("此浏览器不支持该格式编码");
      if (result.size <= LIMIT) break;
      if (type !== "image/png") {
        let low = 0.35,
          high = 0.92;
        const minimum = await encode(low);
        if (minimum.size <= LIMIT) {
          result = minimum;
          for (let k = 0; k < 7; k++) {
            const mid = (low + high) / 2,
              candidate = await encode(mid);
            if (candidate.size <= LIMIT) {
              low = mid;
              result = candidate;
            } else high = mid;
          }
          break;
        }
        result = minimum;
      }
      if (width === 1 && height === 1) throw Error("无法达到目标大小");
      const factor = Math.min(0.85, Math.sqrt(LIMIT / result.size) * 0.92);
      width = Math.max(1, Math.floor(width * factor));
      height = Math.max(
        1,
        Math.floor((originalHeight * width) / originalWidth),
      );
      self.postMessage({ id, progress: Math.min(90, 20 + step * 8) });
    }
    if (result.size > LIMIT) throw Error("无法达到 1 MB，请换一张图片");
    self.postMessage({
      id,
      blob: result,
      skipped: false,
      width,
      height,
      originalWidth,
      originalHeight,
    });
  } catch (e) {
    self.postMessage({ id, error: e.message || "图片处理失败" });
  } finally {
    bitmap?.close();
  }
};
