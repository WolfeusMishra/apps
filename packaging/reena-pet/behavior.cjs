// Positions are device-independent pixels in the current display's work area.
const WIDTH = 220;
const HEIGHT = 170;
const clamp = (v, max) => Math.min(Math.max(0, v), Math.max(0, max));
const duration = { water: 5, food: 7, sleep: 18 };

class Pet {
  constructor(area) {
    this.mode = "walk";
    this.facing = 1;
    this.age = 0;
    this.awake = 0;
    this.place(area);
    this.x = Math.round(this.right / 3);
  }

  place(area) {
    this.area = area;
    this.right = Math.max(0, area.width - WIDTH);
    this.bottom = Math.max(0, area.height - HEIGHT);
    this.x = clamp(this.x ?? 0, this.right);
    this.y = this.bottom;
  }

  change(mode) {
    this.age = 0;
    this.mode = mode;
    if (mode === "sleep") this.awake = 0;
  }

  click() {
    this.change(this.mode === "follow" ? "walk" : "follow");
  }

  tick(dt, cursor) {
    this.age += dt;
    if (this.mode === "follow") {
      const dx = cursor.x - this.area.x - this.x - WIDTH / 2;
      const dy = cursor.y - this.area.y - this.y - HEIGHT / 2;
      const distance = Math.hypot(dx, dy);
      if (distance > 24) this.facing = Math.sign(dx);
      const travel = Math.min(Math.max(0, distance - 32), 275 * dt);
      const factor = travel / (distance || 1);
      this.x = clamp(this.x + dx * factor, this.right);
      this.y = clamp(this.y + dy * factor, this.bottom);
      return travel > 0;
    }
    if (this.mode !== "walk") {
      if (this.age >= duration[this.mode]) {
        if (this.mode === "water") this.facing *= -1;
        this.change("walk");
      }
      return false;
    }
    if (this.y < this.bottom) {
      this.y = Math.min(this.bottom, this.y + 175 * dt);
      return true;
    }
    this.awake += dt;
    if (this.awake >= 55) {
      this.change("sleep");
      return false;
    }
    this.x = clamp(this.x + this.facing * 62 * dt, this.right);
    if (this.right && ((this.facing > 0 && this.x === this.right) ||
        (this.facing < 0 && this.x === 0))) {
      this.change("water");
      return false;
    }
    return true;
  }

  position() {
    return [this.area.x + Math.round(this.x), this.area.y + Math.round(this.y)];
  }
}

module.exports = { Pet, WIDTH, HEIGHT };
