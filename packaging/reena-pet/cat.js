// Reena's original artwork, adapted for the desktop pet.
function drawCat(ctx, {mode, facing, age, moving}) {
  const t = age;
  const walking = moving;
  const step = walking ? Math.sin(t * 10) : 0;
  const blink = mode === "sleep" || mode === "food" || mode === "water" || t % 4.1 > 3.95;
  const black = "#0b0b11";
  function shape(d, color, line, width = 1) {
    const path = new Path2D(d);
    if (color) { ctx.fillStyle = color; ctx.fill(path); }
    if (line) { ctx.lineWidth = width; ctx.strokeStyle = line; ctx.stroke(path); }
  }
  function oval(x, y, w, h, color) {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  
  ctx.save();
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, 220, 170);
  ctx.lineJoin = ctx.lineCap = "round";
  if (facing < 0) { ctx.translate(220, 0); ctx.scale(-1, 1); }
  const sleeping = mode === "sleep";
  const bowl = mode === "food" || mode === "water";
  const lick = bowl ? Math.max(0, Math.sin(age * 11)) : 0;
  if (bowl) {
    ctx.translate(0, 31);
    ctx.scale(0.79, 0.79);
  } else if (sleeping) {
    ctx.translate(4, 47);
    ctx.scale(0.95, 0.68 + 0.012 * Math.sin(age * 2));
  }
  oval(109, 151, 89, 7, "#05060b70");
  ctx.save();
  ctx.translate(64, 115);
  ctx.rotate(sleeping ? 0.5 : 0.13 * Math.sin(t * 2.3));
  shape("M5 9 C-15 22 -54 15 -50 -21 Q-48 -38 -36 -48 L-42 -45 Q-38 -68 -21 -65 C-5 -63 -11 -49 -16 -41 L-13 -42 C-32 -8 -13 -13 7 -13Z", black, "#3a3946", 1.2);
  shape("M-42 -18 Q-42 -42 -28 -53 M-36 -19 Q-30 -1 -10 0", null, "#302d39", 2);
  ctx.restore();
  for (const x of [70, 126]) {
    const offset = walking ? -step * 6 : 0;
    oval(x + offset, 137, 13, 14, "#06060a");
    oval(x + offset + 3, 146, 15, 6, "#07080b");
  }
  ctx.save();
  ctx.translate(0, 1.6 * step);
  shape("M42 116 Q31 79 63 67 L57 65 L73 61 Q110 48 143 79 L156 122 L140 142 L102 145 L91 141 L85 146 L83 141 L67 145 L54 135 L53 140 L46 128 L42 131 L43 122 L37 125Z", black, "#30303b", 1.3);
  shape("M45 99 Q52 73 80 66 M53 110 Q66 86 84 84 M91 120 L101 109 M89 127 L100 118 M77 133 L85 127", null, "#292937", 2);
  for (const x of [58, 141]) {
    const offset = step * 7;
    const lift = walking ? Math.max(0, step * (x === 58 ? -5 : 5)) : 0;
    oval(x + offset, 134 - lift, 12, 14, "#0c0c12");
    oval(x + 4 + offset, 146 - lift, 15, 7, "#101018");
    shape("M" + (x + offset) + " " + (146 - lift) + " l-1 4 m8 -4 l-1 4", null, "#32323a", 1);
  }
  ctx.restore();
  ctx.save();
  ctx.translate(bowl ? 162 : 144, 79 + step * 2 + (bowl ? 28 + lick * 4 : sleeping ? 22 : 0));
  ctx.rotate(sleeping ? 0.16 : bowl ? -0.35 : Math.sin(t * 1.6) * 0.025);
  shape("M-45 -17 L-51 -28 L-46 -26 L-48 -59 Q-43 -69 -19 -45 Q0 -53 19 -45 Q42 -70 47 -59 L45 -26 L51 -28 L46 -17 Q55 -11 52 1 L57 8 L51 7 L55 17 L48 15 L52 25 L43 23 L46 33 L36 30 L39 39 L29 36 L25 45 L18 41 L11 48 L7 43 L0 50 L-9 43 L-12 47 L-19 41 L-25 45 L-29 36 L-39 39 L-36 30 L-46 33 L-43 23 L-52 25 L-48 15 L-55 17 L-51 7 L-57 8 L-52 1 Q-55 -11 -45 -17Z", black, "#3b3948", 1.2);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    shape("M22 -39 Q37 -57 41 -53 L39 -29 L35 -34 L31 -30 L32 -37Z", "#493844");
    shape("M18 -36 L25 -31 L28 -35 L34 -27 M14 -40 L18 -36 M39 -16 L43 -10 M34 14 L43 18 M33 22 L42 26 M17 32 L24 34 M18 36 L21 39", null, "#2d2b39", 1.7);
    if (blink) {
      shape("M12 1 Q23 10 34 0", null, "#c3df52", 2.3);
    } else {
      oval(23, 0, 12.7, 13.5, "#020407");
      const iris = ctx.createRadialGradient(23, -3, 2, 23, 0, 12);
      iris.addColorStop(0, "#ffff96");
      iris.addColorStop(0.7, "#c7ed57");
      iris.addColorStop(1, "#7b9626");
      oval(23, 0, 11.6, 12.4, iris);
      oval(23 - side * 1.4, 0, 4.7, 10.8, "#080b09");
      oval(21 - side * 3, -5, 2.5, 2.5, "#fff");
    }
    shape("M14 19 Q36 12 64 16 M15 22 Q45 20 70 28 M16 25 Q38 26 60 37", null, "#9393a0", 0.9);
    ctx.restore();
  }
  if (bowl) oval(1, 25 + 6 * lick, 4, 5 + 6 * lick, "#ea92a7");
  shape("M-5 16 Q0 13 5 16 L1 20 Q0 21 -1 20Z", "#b58391");
  shape("M0 20 Q-2 26 -8 23 M0 20 Q2 26 8 23", null, "#77717c", 1.2);
  ctx.restore();

  ctx.restore();
  ctx.save();
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  if (facing < 0) { ctx.translate(220, 0); ctx.scale(-1, 1); }
  if (bowl) {
    shape("M147 140 L155 156 Q181 166 209 156 L215 140Z", "#9184de", "#352c56", 1.5);
    oval(181, 140, 34, 8, "#d4cdff");
    oval(181, 140, 30, 6, mode === "water" ? "#66caff" : "#6c4541");
    if (mode === "water") {
      oval(177, 140, 9 + lick * 9, 2, "#c3eeff");
      oval(186, 140, 4, 1.5, "#449fcf");
    } else {
      for (let i = 0; i < 12 - Math.floor(age * 1.5); i++) {
        oval(160 + i % 6 * 8, 141 - Math.floor(i / 6) * 5, 4, 3, i % 2 ? "#b3774e" : "#db9b68");
      }
    }
  }
  ctx.restore();
  if (mode === "sleep") {
    ctx.save();
    ctx.setTransform(2,0,0,2,0,0);
    ctx.font = "bold 18px system-ui";
    ctx.strokeStyle = "#171622";
    ctx.lineWidth = 3;
    ctx.fillStyle = "#d3f370";
    const x = facing > 0 ? 155 : 38;
    const y = 50 - (age * 10) % 24;
    ctx.strokeText("Z z", x, y);
    ctx.fillText("Z z", x, y);
    ctx.restore();
  }
}
if (typeof module !== "undefined") module.exports = drawCat;
