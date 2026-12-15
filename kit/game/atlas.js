/* Game camera. Public points are in CSS pixels or world texels, never in device pixels. */
class PixelMap {
  constructor(canvas, image, runs) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.image = image;
    this.width = image.naturalWidth;
    this.height = image.naturalHeight;
    this.outsideColor = "#1b1d21";
    this.land = new Uint8Array(this.width * this.height);
    const bytes = atob(runs);
    let pos = 0, fill = 0, gap = 0, shift = 0;
    for (let i = 0; i < bytes.length; i++) {
      const c = bytes.charCodeAt(i);
      gap += (c & 127) << shift;
      if (c & 128) { shift += 7; continue; }
      if (fill) this.land.fill(1, pos, pos + gap);
      pos += gap; fill ^= 1; gap = shift = 0;
    }
    if (fill) this.land.fill(1, pos);
    this.cx = this.width / 2;
    this.cy = this.height / 2;
    this.max = 32;
    this.resize();
  }
  resize() {
    const wasFit = this.scale === undefined || this.scale <= this.fit + 1e-6;
    this.vw = this.canvas.clientWidth;
    this.vh = this.canvas.clientHeight;
    this.ratio = Math.min(devicePixelRatio || 1, 3);
    this.canvas.width = Math.max(1, Math.round(this.vw * this.ratio));
    this.canvas.height = Math.max(1, Math.round(this.vh * this.ratio));
    this.fit = Math.min(this.vw / this.width, this.vh / this.height);
    this.set(this.cx, this.cy, wasFit ? this.fit : this.scale);
  }
  set(x, y, scale) {
    this.scale = Math.min(this.max, Math.max(this.fit, scale));
    const clamp = (p, size, vp) => {
      // Permit narrow gray margins so the fixed HUD cannot hide edge tiles.
      const pad = this.scale <= this.fit + .001 ? Math.min(size/2,vp/(2*this.scale)) :
        Math.min(size/2, Math.max(0,vp/2-Math.min(135,vp*.34))/this.scale);
      return Math.max(pad, Math.min(size - pad, p));
    };
    this.cx = clamp(x, this.width, this.vw);
    this.cy = clamp(y, this.height, this.vh);
    this.left = Math.round((this.vw / 2 - this.cx * this.scale) * this.ratio) / this.ratio;
    this.top = Math.round((this.vh / 2 - this.cy * this.scale) * this.ratio) / this.ratio;
  }
  home() { this.set(this.width / 2, this.height / 2, this.fit); }
  pan(dx, dy) { this.set(this.cx - dx / this.scale, this.cy - dy / this.scale, this.scale); }
  zoomAt(x, y, scale, anchor = this.screenToWorld(x, y)) {
    const next = Math.min(this.max, Math.max(this.fit, scale));
    this.set(anchor.x - (x - this.vw / 2) / next, anchor.y - (y - this.vh / 2) / next, next);
  }
  screenToWorld(x, y) {
    return { x: (x - this.left) / this.scale, y: (y - this.top) / this.scale };
  }
  worldToScreen(x, y) { return { x: this.left + x * this.scale, y: this.top + y * this.scale }; }
  contains(x, y) { return x >= 0 && y >= 0 && x < this.width && y < this.height; }
  isLand(x, y) {
    return this.contains(x, y) && this.land[Math.floor(y) * this.width + Math.floor(x)] === 1;
  }
  draw() {
    const { ctx, canvas, ratio, scale, left, top } = this;
    ctx.setTransform(1,0,0,1,0,0);
    // Only the unused area around the world keeps this color.
    ctx.fillStyle = this.outsideColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    // Render only the in-view part of the texture. Integer texel boundaries remain stable as we drag.
    const x = Math.max(0, Math.floor(-left / scale));
    const y = Math.max(0, Math.floor(-top / scale));
    const w = Math.min(this.width, Math.ceil((this.vw - left) / scale)) - x;
    const h = Math.min(this.height, Math.ceil((this.vh - top) / scale)) - y;
    ctx.setTransform(ratio * scale, 0, 0, ratio * scale, Math.round(left * ratio), Math.round(top * ratio));
    if (w > 0 && h > 0) ctx.drawImage(this.image, x, y, w, h, x, y, w, h);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    // Any game overlays drawn here can use worldToScreen() in CSS pixels.
  }
}
