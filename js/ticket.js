/* 리스트밴드형 입장권을 캔버스에 그린다 (1200 x 480). 로고는 js/brand.js의 패스 */
const DISPLAY = 'Unbounded, sans-serif';

function drawLogo(c, key, x, y, h, color) {
  const b = BRAND[key], [vx, vy, vw, vh] = b.viewBox.split(' ').map(Number);
  const k = h / vh;
  c.save(); c.translate(x - vx * k, y - vy * k); c.scale(k, k);
  c.fillStyle = color; b.d.forEach((d) => c.fill(new Path2D(d))); c.restore();
  return vw * k;
}

function drawTicket(canvas, d) {
  const c = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const accent = d.course.color;
  c.clearRect(0, 0, W, H);

  // 바탕
  roundRect(c, 0, 0, W, H, 36); c.fillStyle = '#0A0A0A'; c.fill();

  // 왼쪽 스텁: 약칭형 로고와 입장 번호
  c.save(); roundRect(c, 0, 0, 300, H, 36); c.clip();
  c.fillStyle = '#EBFF50'; c.fillRect(0, 0, 300, H); c.restore();
  drawLogo(c, 'r2r-short', 36, 52, 72, '#0A0A0A');
  c.fillStyle = '#0A0A0A';
  c.font = `800 92px ${DISPLAY}`;
  c.fillText(d.no, 32, 300);
  drawLogo(c, 'r2r-symbol', 36, 352, 84, '#0A0A0A');
  // 절취선
  c.strokeStyle = '#0A0A0A'; c.setLineDash([10, 10]); c.lineWidth = 3;
  c.beginPath(); c.moveTo(300, 20); c.lineTo(300, H - 20); c.stroke();
  c.setLineDash([]);

  // 본문
  c.fillStyle = '#EEEEEE';
  c.font = `800 72px ${DISPLAY}`;
  c.fillText(d.name.toUpperCase(), 350, 140);

  // 기록 (단위도 같은 색으로)
  const stats = [[d.avgKmh.toFixed(1), 'KM/H'], [`${d.acc}`, '%']];
  let x = 350;
  stats.forEach(([v, l]) => {
    c.fillStyle = accent; c.font = `800 92px ${DISPLAY}`;
    c.fillText(v, x, 300);
    x += c.measureText(v).width + 10;
    c.font = `700 26px ${DISPLAY}`;
    c.fillText(l, x, 300);
    x += c.measureText(l).width + 46;
  });

  // 시그니처
  drawLogo(c, 'r2r-sig', 350, 380, 44, '#EEEEEE');

  // 베뉴 도장
  drawStamp(c, d.course.venue, 1040, 230, accent);

}

function drawStamp(c, venue, x, y, color) {
  const id = venue.style, label = venue.id;
  c.save(); c.translate(x, y);
  c.strokeStyle = color; c.lineWidth = 6;
  if (id === 'loop') {
    [24, 48, 72].forEach((r, i) => { c.globalAlpha = 1 - i * 0.3; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke(); });
  } else if (id === 'ripple') {
    for (let k = 0; k < 3; k++) {
      c.globalAlpha = 1 - k * 0.3; c.beginPath();
      for (let i = -80; i <= 80; i += 4) c.lineTo(i, -30 + k * 30 + Math.sin(i / 14) * 10);
      c.stroke();
    }
  } else {
    c.beginPath();
    const pts = [-80, 20, -55, -30, -30, 20, -5, -50, 20, 20, 45, -30, 80, 10];
    for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.stroke();
  }
  c.globalAlpha = 1;
  c.fillStyle = color; c.font = `700 26px ${DISPLAY}`; c.textAlign = 'center';
  c.fillText(label.toUpperCase(), 0, 120);
  c.restore();
}

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
