// Hot loops of the cloth solver, compiled to WebAssembly SIMD by build.mjs.
// The physics is described in cloth.js; this file only holds the arithmetic.
#define MAXN 26000
#define MAXR 230000
#define EXPORT __attribute__((visibility("default")))
#define VEC _Pragma("clang loop vectorize(assume_safety)")
typedef float F;
static inline F fsqrt(F a) { return __builtin_sqrtf(a); }
static inline F fmin(F a, F b) { return a < b ? a : b; }

F X[MAXN], Y[MAXN], Z[MAXN], PX[MAXN], PY[MAXN], PZ[MAXN], VX[MAXN], VY[MAXN], VZ[MAXN];
F W[MAXN], GYY[MAXN], AX[MAXN], AY[MAXN], AZ[MAXN], LX[MAXN], LY[MAXN], LZ[MAXN];
F NX[MAXN], NY[MAXN], NZ[MAXN], FX[MAXN], FY[MAXN], FZ[MAXN], TX[MAXN], TY[MAXN], TZ[MAXN];
F TL[2][MAXN]; int TT[2][MAXN];
int PIN[4000]; int NPIN;
#define HB 16
static int head[1 << HB], nxt[MAXN]; static int PAIR[MAXN * 10]; int NPAIR;
int GRAB[400]; F GOFF[1200]; int NGRAB; F GTO[3], GK;
F OUTP[MAXR * 3], OUTN[MAXR * 3], OUTC[MAXR];
static F BX[MAXR], BY[MAXR], BZ[MAXR], BC[MAXR], CC[MAXN];

typedef struct {
  int nx, ny, air, touch;
  F h, du, dv, au, av, as, bu, bv, cn, ct, rx, ry, rz, gap, fric; int passes;
} P;
P PRM;

EXPORT void *ptr(int k) {
  void *t[] = { X, Y, Z, PX, PY, PZ, VX, VY, VZ, W, GYY, AX, AY, AZ, FX, FY, FZ, TX, TY, TZ, TL[0], TL[1], TT[0], TT[1], PIN, &NPIN, GRAB, GOFF, &NGRAB, GTO, &GK, OUTP, OUTN, OUTC, &PRM, &NPAIR };
  return t[k];
}

// Distance links between a row segment and its partner, all pairs independent of each other.
// (q - r2) / (q + r2) on squared lengths stands in for (l - r) / l: same slope at rest, no square root.
#define LINK(a, b) { \
  F wa = W[a], wb = W[b], dx = X[b] - X[a], dy = Y[b] - Y[a], dz = Z[b] - Z[a]; \
  F q = dx * dx + dy * dy + dz * dz, r2 = rest * rest; \
  F s = (q - r2) / ((q + r2) * (wa + wb + (q > lock * lock ? 0.f : alpha) + 1e-9f)); \
  F ka = s * wa, kb = s * wb; \
  X[a] += dx * ka; Y[a] += dy * ka; Z[a] += dz * ka; X[b] -= dx * kb; Y[b] -= dy * kb; Z[b] -= dz * kb; }

static void rows(int off, int c0, int n, F rest, F alpha, F lock) {
  F *restrict xa = X + c0, *restrict ya = Y + c0, *restrict za = Z + c0;
  F *restrict xb = X + c0 + off, *restrict yb = Y + c0 + off, *restrict zb = Z + c0 + off;
  const F *restrict w0 = W + c0, *restrict w1 = W + c0 + off;
  F r2 = rest * rest, lk = lock * lock;
  VEC for (int i = 0; i < n; i++) {
    F wa = w0[i], wb = w1[i], dx = xb[i] - xa[i], dy = yb[i] - ya[i], dz = zb[i] - za[i];
    F q = dx * dx + dy * dy + dz * dz;
    F s = (q - r2) / ((q + r2) * (wa + wb + (q > lk ? 0.f : alpha) + 1e-9f));
    F ka = s * wa, kb = s * wb;
    xa[i] += dx * ka; ya[i] += dy * ka; za[i] += dz * ka; xb[i] -= dx * kb; yb[i] -= dy * kb; zb[i] -= dz * kb;
  }
}
// Same, for rows that hold fixings: they do not move, so the push they refuse is the load they carry.
static void linkLoad(int a, int b, F rest, F alpha, F lock) {
  F wa = W[a], wb = W[b]; if (wa + wb == 0) return;
  F dx = X[b] - X[a], dy = Y[b] - Y[a], dz = Z[b] - Z[a], l = fsqrt(dx * dx + dy * dy + dz * dz + 1e-12f);
  F q = l * l, s = (q - rest * rest) / ((q + rest * rest) * (wa + wb + (l > lock ? 0.f : alpha)));
  dx *= s; dy *= s; dz *= s;
  if (wa == 0) { FX[a] += dx; FY[a] += dy; FZ[a] += dz; } if (wb == 0) { FX[b] -= dx; FY[b] -= dy; FZ[b] -= dz; }
  X[a] += dx * wa; Y[a] += dy * wa; Z[a] += dz * wa; X[b] -= dx * wb; Y[b] -= dy * wb; Z[b] -= dz * wb;
}
static void rowsAt(int j, int ny, int off, int c0, int n, F rest, F alpha, F lock) {
  if (j > 0 && j < ny - 3) rows(off, c0, n, rest, alpha, lock);
  else for (int i = 0; i < n; i++) linkLoad(c0 + i, c0 + i + off, rest, alpha, lock);
}
static void along(int c0, int n, F rest, F alpha, F lock) {  // neighbours in one row, two colours
  for (int col = 0; col < 2; col++) { int m = (n - 1 - col + 1) / 2;
    VEC for (int k = 0; k < m; k++) { int a = c0 + col + 2 * k; LINK(a, a + 1) } }
}
#define BEND(a, b, d) { \
  F w0 = W[a], w1 = W[b], w2 = W[d], s = 1.f / (w0 + 4.f * w1 + w2 + alpha); \
  F lx = (X[a] - 2 * X[b] + X[d]) * s, ly = (Y[a] - 2 * Y[b] + Y[d]) * s, lz = (Z[a] - 2 * Z[b] + Z[d]) * s; \
  X[a] -= lx * w0; Y[a] -= ly * w0; Z[a] -= lz * w0; X[b] += 2 * lx * w1; Y[b] += 2 * ly * w1; Z[b] += 2 * lz * w1; \
  X[d] -= lx * w2; Y[d] -= ly * w2; Z[d] -= lz * w2; }

static void normals(void) {
  int nx = PRM.nx, ny = PRM.ny;
  for (int j = 0; j < ny; j++) {
    int u = (j > 0 ? j - 1 : j) * nx, d = (j < ny - 1 ? j + 1 : j) * nx, r = j * nx;
    VEC for (int i = 0; i < nx; i++) {
      int l = i > 0 ? i - 1 : i, q = i < nx - 1 ? i + 1 : i;
      F ux = X[r + q] - X[r + l], uy = Y[r + q] - Y[r + l], uz = Z[r + q] - Z[r + l];
      F tx = X[d + i] - X[u + i], ty = Y[d + i] - Y[u + i], tz = Z[d + i] - Z[u + i];
      NX[r + i] = uy * tz - uz * ty; NY[r + i] = uz * tx - ux * tz; NZ[r + i] = ux * ty - uy * tx;
    }
  }
}

// Air pressure on every patch: along the normal, plus light skin drag. Implicit in speed, so never unstable.
static void aero(F h) {
  int n = PRM.nx * PRM.ny; F cn = PRM.cn, ct = PRM.ct;
  VEC for (int c = 0; c < n; c++) {
    F mx = NX[c], my = NY[c], mz = NZ[c], len = fsqrt(mx * mx + my * my + mz * mz) + 1e-12f, area = len * .25f, il = 1.f / len;
    mx *= il; my *= il; mz *= il;
    F rx = AX[c] - VX[c], ry = AY[c] - VY[c], rz = AZ[c] - VZ[c];
    F s = fsqrt(rx * rx + ry * ry + rz * rz), vn = rx * mx + ry * my + rz * mz, b = s * area * W[c] * h;
    F kn = cn * b / (1 + cn * b) * vn, kt = ct * b / (1 + ct * b);
    VX[c] += kn * mx + kt * (rx - vn * mx); VY[c] += kn * my + kt * (ry - vn * my); VZ[c] += kn * mz + kt * (rz - vn * mz);
  }
}

static void friction(F h) {  // energy lost inside the folds: neighbours share speed
  int nx = PRM.nx, ny = PRM.ny, n = nx * ny;
  F ku = fmin(.2f, PRM.fric * h / (PRM.du * PRM.du)), kv = fmin(.2f, PRM.fric * h / (PRM.dv * PRM.dv));
  F *V[3] = { VX, VY, VZ }; F *L = LX;
  for (int e = 0; e < 3; e++) { F *v = V[e];
    for (int i = 0; i < n; i++) L[i] = 0;
    for (int j = 0; j < ny; j++) { int r = j * nx;
      VEC for (int i = 1; i < nx - 1; i++) L[r + i] += ku * (v[r + i - 1] + v[r + i + 1] - 2 * v[r + i]);
      if (j > 0 && j < ny - 1) VEC for (int i = 0; i < nx; i++) L[r + i] += kv * (v[r + i - nx] + v[r + i + nx] - 2 * v[r + i]);
    }
    VEC for (int i = 0; i < n; i++) v[i] += W[i] > 0 ? L[i] : 0;
  }
}

static inline void rub(F *a, F *b, F pa, F pb, F max) {
  F dx = *a - pa, dy = *b - pb, l = fsqrt(dx * dx + dy * dy); if (l < 1e-9f) return;
  F f = l <= max ? 1.f : max / l; *a -= dx * f; *b -= dy * f;
}
static void walls(void) {
  const F r = .012f, mu = .35f; F ex = PRM.rx - r, ey = PRM.ry - r, ez = PRM.rz - r; int n = PRM.nx * PRM.ny, t = 0;
  for (int i = 0; i < n; i++) {
    F x = X[i], y = Y[i], z = Z[i];
    if ((y > r) & (y < ey) & (x > -ex) & (x < ex) & (z > -ez) & (z < ez)) continue;
    if (W[i] == 0) continue;
    if (y < r) { Y[i] = r; rub(X + i, Z + i, PX[i], PZ[i], mu * (r - y)); t |= 1; } else if (y > ey) Y[i] = ey;
    if (x < -ex) { X[i] = -ex; rub(Y + i, Z + i, PY[i], PZ[i], mu * (-ex - x)); t |= 2; } else if (x > ex) { X[i] = ex; rub(Y + i, Z + i, PY[i], PZ[i], mu * (x - ex)); t |= 2; }
    if (z < -ez) { Z[i] = -ez; rub(X + i, Y + i, PX[i], PY[i], mu * (-ez - z)); t |= 2; } else if (z > ez) { Z[i] = ez; rub(X + i, Y + i, PX[i], PY[i], mu * (z - ez)); t |= 2; }
  }
  PRM.touch |= t;
}

static inline unsigned hash(int a, int b, int c) { return ((unsigned)a * 73856093u ^ (unsigned)b * 19349663u ^ (unsigned)c * 83492791u) & ((1 << HB) - 1); }
static inline int ifloor(F a) { int i = (int)a; return i - (a < i); }
static void findPairs(F dt) {
  int nx = PRM.nx, n = nx * PRM.ny, m = 0, cap = MAXN * 10 - 2; F vm = 0, r = PRM.gap;
  for (int i = 0; i < n; i++) { F s = VX[i] * VX[i] + VY[i] * VY[i] + VZ[i] * VZ[i]; if (s > vm) vm = s; }
  F R = r + fmin(r * .8f, .6f * fsqrt(vm) * dt), R2 = R * R, ic = 1.f / R;
  for (int i = 0; i < (1 << HB); i++) head[i] = -1;
  for (int i = 0; i < n; i++) {
    int a = ifloor(X[i] * ic), b = ifloor(Y[i] * ic), c = ifloor(Z[i] * ic);
    for (int p = -1; p <= 1; p++) for (int q = -1; q <= 1; q++) for (int s = -1; s <= 1; s++)
      for (int e = head[hash(a + p, b + q, c + s)]; e >= 0; e = nxt[e]) {
        F dx = X[i] - X[e], dy = Y[i] - Y[e], dz = Z[i] - Z[e];
        if (dx * dx + dy * dy + dz * dz > R2 || m >= cap) continue;
        int di = i % nx - e % nx, dj = i / nx - e / nx; if (di >= -1 && di <= 1 && dj >= -1 && dj <= 1) continue;
        PAIR[m++] = i; PAIR[m++] = e;
      }
    unsigned k = hash(a, b, c); nxt[i] = head[k]; head[k] = i;
  }
  NPAIR = m;
}
static void solvePairs(void) {
  F gap = PRM.gap, g2 = gap * gap;
  for (int m = 0; m < NPAIR; m += 2) {
    int a = PAIR[m], b = PAIR[m + 1]; F w = W[a] + W[b]; if (w == 0) continue;
    F dx = X[a] - X[b], dy = Y[a] - Y[b], dz = Z[a] - Z[b], l2 = dx * dx + dy * dy + dz * dz;
    if (l2 >= g2 || l2 < 1e-12f) continue;
    F l = fsqrt(l2), s = fmin(gap - l, gap * .1f) / (l * w), ka = s * W[a], kb = s * W[b];
    X[a] += dx * ka; Y[a] += dy * ka; Z[a] += dz * ka; X[b] -= dx * kb; Y[b] -= dy * kb; Z[b] -= dz * kb;
    F f = .12f / w, sx = (X[a] - PX[a]) - (X[b] - PX[b]), sy = (Y[a] - PY[a]) - (Y[b] - PY[b]), sz = (Z[a] - PZ[a]) - (Z[b] - PZ[b]);
    X[a] -= sx * f * W[a]; Y[a] -= sy * f * W[a]; Z[a] -= sz * f * W[a]; X[b] += sx * f * W[b]; Y[b] += sy * f * W[b]; Z[b] += sz * f * W[b];
  }
}

// Woven cloth hardly bounces along its threads: where it hangs taut, damp speed towards and away from the fixing.
static void bounce(F h) {
  int n = PRM.nx * PRM.ny; F k = 5.f * h;
  for (int i = 0; i < n; i++) { int b = TT[0][i]; if (b < 0) continue;
    F dx = X[i] - X[b], dy = Y[i] - Y[b], dz = Z[i] - Z[b], l2 = dx * dx + dy * dy + dz * dz, L = TL[0][i] * .975f; if (l2 < L * L) continue;
    F f = (VX[i] * dx + VY[i] * dy + VZ[i] * dz) / l2 * k; VX[i] -= dx * f; VY[i] -= dy * f; VZ[i] -= dz * f; }
}

EXPORT void batch(int k, int count, int collide) {
  int nx = PRM.nx, ny = PRM.ny, n = nx * ny; F h = PRM.h, ih = 1.f / h, big = 1e9f;
  F diag = fsqrt(PRM.du * PRM.du + PRM.dv * PRM.dv);
  PRM.touch = 0; NPAIR = 0; if (collide) findPairs(k * h);
  for (int s = 0; s < k; s++, count++) {
    int rev = count & 1;
    if (PRM.air) { if (!(s & 1)) normals(); aero(h); }
    VEC for (int i = 0; i < n; i++) {
      F m = W[i] > 0 ? h : 0.f; PX[i] = X[i]; PY[i] = Y[i]; PZ[i] = Z[i];
      VY[i] += GYY[i] * m; X[i] += VX[i] * m; Y[i] += VY[i] * m; Z[i] += VZ[i] * m;
    }
    F mv = 1.6f * h;
    for (int p = 0; p < NPIN; p++) { int a = PIN[p]; F dx = TX[a] - X[a], dy = TY[a] - Y[a], dz = TZ[a] - Z[a], l = fsqrt(dx * dx + dy * dy + dz * dz), f = l > mv ? mv / l : 1.f;
      X[a] += dx * f; Y[a] += dy * f; Z[a] += dz * f; }
    { F alpha = PRM.bu; for (int j = 0; j < ny; j++) for (int c = 0; c < 3; c++) { int r = j * nx + (rev ? 2 - c : c), m = (nx - 2 - (rev ? 2 - c : c) + 2) / 3;
      VEC for (int q = 0; q < m; q++) { int a = r + 3 * q; BEND(a, a + 1, a + 2) } } }
    { F alpha = PRM.bv; for (int jj = 1; jj < ny - 1; jj++) { int r = (rev ? ny - 1 - jj : jj) * nx; VEC for (int i = 0; i < nx; i++) BEND(r + i - nx, r + i, r + i + nx) } }
    for (int jj = 0; jj < ny - 1; jj++) { int j = rev ? ny - 2 - jj : jj, r = j * nx; rowsAt(j, ny, nx + 1, r, nx - 1, diag, PRM.as, big); rowsAt(j, ny, nx - 1, r + 1, nx - 1, diag, PRM.as, big); }
    for (int pass = 0; pass < PRM.passes; pass++) {
    for (int j = 0; j < ny; j++) { if (j > 0 && j < ny - 2) along(j * nx, nx, PRM.du, PRM.au, PRM.du * 1.05f); else for (int i = 0; i < nx - 1; i++) linkLoad(j * nx + i, j * nx + i + 1, PRM.du, PRM.au, PRM.du * 1.05f); }
    for (int jj = 0; jj < ny - 1; jj++) { int j = rev ? ny - 2 - jj : jj; rowsAt(j, ny, nx, j * nx, nx, PRM.dv, PRM.av, PRM.dv * 1.05f); }
    }
    if (!(s & 1)) for (int t = 0; t < 2; t++) for (int i = 0; i < n; i++) { int b = TT[t][i]; if (b < 0) continue;
      F L = TL[t][i], dx = X[i] - X[b], dy = Y[i] - Y[b], dz = Z[i] - Z[b], l2 = dx * dx + dy * dy + dz * dz; if (l2 <= L * L) continue;
      F l = fsqrt(l2), q = (l - L) / l; dx *= q; dy *= q; dz *= q; X[i] -= dx; Y[i] -= dy; Z[i] -= dz;
      if (W[i] > 0) { q = 1.f / W[i]; FX[b] += dx * q; FY[b] += dy * q; FZ[b] += dz * q; } }
    if (NGRAB) { F al = 1.f / (h * h * GK); for (int g = 0; g < NGRAB; g++) { int c = GRAB[g]; F f = W[c] / (W[c] + al);
      X[c] += (GTO[0] + GOFF[g * 3] - X[c]) * f; Y[c] += (GTO[1] + GOFF[g * 3 + 1] - Y[c]) * f; Z[c] += (GTO[2] + GOFF[g * 3 + 2] - Z[c]) * f; } }
    if (NPAIR) solvePairs();
    walls();
    VEC for (int i = 0; i < n; i++) {
      F vx = (X[i] - PX[i]) * ih, vy = (Y[i] - PY[i]) * ih, vz = (Z[i] - PZ[i]) * ih, q = vx * vx + vy * vy + vz * vz;
      F f = q > 625.f ? 25.f / fsqrt(q) : 1.f; VX[i] = vx * f; VY[i] = vy * f; VZ[i] = vz * f;
    }
    if ((count & 3) == 3) { friction(4 * h); bounce(4 * h); }
  }
}

// Smooth surface for drawing: Catmull-Rom refinement s times, normals, and how deep in a fold each point sits.
static inline void cr(F t, F *w) { F a = t * t, b = a * t; w[0] = -.5f * b + a - .5f * t; w[1] = 1.5f * b - 2.5f * a + 1; w[2] = -1.5f * b + 2 * a + .5f * t; w[3] = .5f * b - .5f * a; }
static inline F edge(const F *v, int i, int n, int st) { return i < 0 ? 2 * v[0] - v[st] : i >= n ? 2 * v[(n - 1) * st] - v[(n - 2) * st] : v[i * st]; }
EXPORT void surface(int s) {
  int nx = PRM.nx, ny = PRM.ny, mx = (nx - 1) * s + 1, my = (ny - 1) * s + 1;
  normals();
  int R[2] = { (int)(.09f / PRM.du + .5f), (int)(.22f / PRM.du + .5f) }, Q[2] = { (int)(.09f / PRM.dv + .5f), (int)(.22f / PRM.dv + .5f) };
  for (int j = 0; j < ny; j++) for (int i = 0; i < nx; i++) { int c = j * nx + i; F o = 0, il = 1.f / (fsqrt(NX[c] * NX[c] + NY[c] * NY[c] + NZ[c] * NZ[c]) + 1e-12f);
    for (int k = 0; k < 2; k++) { int a = R[k] < 1 ? 1 : R[k], b = Q[k] < 1 ? 1 : Q[k];
      if (i >= a && i < nx - a) o += ((X[c - a] + X[c + a] - 2 * X[c]) * NX[c] + (Y[c - a] + Y[c + a] - 2 * Y[c]) * NY[c] + (Z[c - a] + Z[c + a] - 2 * Z[c]) * NZ[c]) * il / (a * PRM.du);
      if (j >= b && j < ny - b) { int p = b * nx; o += ((X[c - p] + X[c + p] - 2 * X[c]) * NX[c] + (Y[c - p] + Y[c + p] - 2 * Y[c]) * NY[c] + (Z[c - p] + Z[c + p] - 2 * Z[c]) * NZ[c]) * il / (b * PRM.dv); } }
    CC[c] = o * .5f; }
  F *src[4] = { X, Y, Z, CC }, *dst[4] = { BX, BY, BZ, BC };
  F w[8][4]; for (int k = 0; k < s; k++) cr((F)k / s, w[k]);
  for (int e = 0; e < 4; e++) { F *a = src[e], *b = dst[e];
    // columns first into sparse rows of dst, then along rows
    for (int j = 0; j < my; j++) { int j0 = j / s, k = j % s; F *o = b + j * mx;
      for (int i = 0; i < nx; i++) o[i * s] = k == 0 ? a[j0 * nx + i] : w[k][0] * edge(a + i, j0 - 1, ny, nx) + w[k][1] * a[j0 * nx + i] + w[k][2] * edge(a + i, j0 + 1, ny, nx) + w[k][3] * edge(a + i, j0 + 2, ny, nx);
      if (s > 1) for (int i = 0; i < nx - 1; i++) for (int q = 1; q < s; q++) o[i * s + q] = w[q][0] * edge(o, i - 1, nx, s) + w[q][1] * o[i * s] + w[q][2] * o[(i + 1) * s] + w[q][3] * edge(o, i + 2, nx, s); }
  }
  for (int j = 0; j < my; j++) { int u = (j > 0 ? j - 1 : j) * mx, d = (j < my - 1 ? j + 1 : j) * mx, r = j * mx;
    for (int i = 0; i < mx; i++) { int l = i > 0 ? i - 1 : i, q = i < mx - 1 ? i + 1 : i, c = r + i;
      F ux = BX[r + q] - BX[r + l], uy = BY[r + q] - BY[r + l], uz = BZ[r + q] - BZ[r + l], tx = BX[u + i] - BX[d + i], ty = BY[u + i] - BY[d + i], tz = BZ[u + i] - BZ[d + i];
      F ax = uy * tz - uz * ty, ay = uz * tx - ux * tz, az = ux * ty - uy * tx, il = 1.f / (fsqrt(ax * ax + ay * ay + az * az) + 1e-12f);
      OUTP[c * 3] = BX[c]; OUTP[c * 3 + 1] = BY[c]; OUTP[c * 3 + 2] = BZ[c]; OUTN[c * 3] = ax * il; OUTN[c * 3 + 1] = ay * il; OUTN[c * 3 + 2] = az * il; OUTC[c] = -BC[c]; } }
}
