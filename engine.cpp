// पञ्चाङ्ग इन्जिन (C++) — सूर्य सिद्धान्त गणित, engine.js सँग उही सूत्र।
// बनाउने: g++ -O2 -std=c++17 engine.cpp -o patro && ./patro
#include <cmath>
#include <cstdio>
#include <functional>
using namespace std;

static const double PI = 3.14159265358979323846;
static const double D2R = PI / 180.0, R2D = 180.0 / PI, NPT = 5.75;
static const double MAHAYUGA_DAYS = 1577917828.0;
static const double REV_SUN = 4320000.0, REV_MOON = 57753336.0, REV_MOON_APO = 488203.0;
static const double KALI_JD = 588465.5, UJJAIN_LON = 75.7684;
static const double SUN_APOGEE = 77.0 + 17.0 / 60.0, SUN_EPI_EVEN = 14.0, SUN_EPI_ODD = 13.0 + 40.0 / 60.0;
static const double MOON_APO_OFFSET = 88.0 + 17.0 / 60.0, MOON_EPI_EVEN = 32.0, MOON_EPI_ODD = 31.0 + 40.0 / 60.0;
static double epicycle(double even, double odd, double kendra) { return (even - (even - odd) * fabs(sin(kendra * D2R))) / 360.0; }
static const double LAT = 27.7172, LON = 85.1075, SUN_ALT = -0.5952, OBLIQUITY = 23.4655, AYAN_REF = 24.5132;

static double mod(double x, double m) { return fmod(fmod(x, m) + m, m); }
static double meanLong(double rev, double jd) { return mod(rev * (jd + UJJAIN_LON / 360.0 - KALI_JD) / MAHAYUGA_DAYS * 360.0, 360.0); }

double sunSidereal(double jd) {
  double m = meanLong(REV_SUN, jd), k = m - SUN_APOGEE;
  return mod(m - R2D * asin(epicycle(SUN_EPI_EVEN, SUN_EPI_ODD, k) * sin(k * D2R)), 360.0);
}
double moonSidereal(double jd) {
  double m = meanLong(REV_MOON, jd), k = m - (meanLong(REV_MOON_APO, jd) + MOON_APO_OFFSET);
  return mod(m - R2D * asin(epicycle(MOON_EPI_EVEN, MOON_EPI_ODD, k) * sin(k * D2R)), 360.0);
}
double elongation(double jd) { return mod(moonSidereal(jd) - sunSidereal(jd), 360.0); }
double yogaSum(double jd) { return mod(moonSidereal(jd) + sunSidereal(jd), 360.0); }

double solveTime(const function<double(double)>& f, double target, double jd0, double span) {
  double lo = jd0 - span, hi = jd0 + span;
  auto g = [&](double j) { return mod(f(j) - target + 180.0, 360.0) - 180.0; };
  for (int i = 0; i < 60; i++) { double mid = (lo + hi) / 2; if (g(mid) < 0) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
double julianDay(int y, int m, int d, double hUT = 0) {
  if (m <= 2) { y -= 1; m += 12; }
  int A = y / 100, B = 2 - A + A / 4;
  return floor(365.25 * (y + 4716)) + floor(30.6001 * (m + 1)) + d + hUT / 24.0 + B - 1524.5;
}
double nptJD(int y, int m, int d, int h, int mi) { return julianDay(y, m, d, 0) + (h + mi / 60.0 - NPT) / 24.0; }
void nptParts(double j, int& hh, int& mm, int& day) {      // UT JD -> नेपाल समय
  double z0 = j + NPT / 24.0 + 0.5; double fl = floor(z0); double mins = floor((z0 - fl) * 1440.0 + 0.5);
  if (mins >= 1440) { mins -= 1440; fl += 1; }
  hh = (int)(mins / 60); mm = (int)fmod(mins, 60); day = (int)fl;
}
double ayanamsha(double j) { return AYAN_REF + (j - julianDay(2026, 6, 1, 0)) / 365.25 * 50.29 / 3600.0; }
double sunriseMinutes(int y, int m, int d) {
  double j0 = julianDay(y, m, d, 0) + (6 - NPT) / 24.0;
  double lam = (sunSidereal(j0) + ayanamsha(j0)) * D2R;
  double T = (j0 - 2451545.0) / 36525.0, eps = OBLIQUITY * D2R;
  double dec = asin(sin(eps) * sin(lam));
  double ra = mod(atan2(cos(eps) * sin(lam), cos(lam)) * R2D, 360.0);
  double L0 = mod(280.46646 + 36000.76983 * T, 360.0);
  double E = (mod(L0 - ra + 180.0, 360.0) - 180.0) * 4.0;
  double lat = LAT * D2R;
  double c = (sin(SUN_ALT * D2R) - sin(lat) * sin(dec)) / (cos(lat) * cos(dec));
  double H = acos(c) * R2D;
  return 720.0 - 4.0 * LON - E + NPT * 60.0 - 4.0 * H;
}
double sunriseJD(int y, int m, int d) { return julianDay(y, m, d, 0) + (sunriseMinutes(y, m, d) / 60.0 - NPT) / 24.0; }

struct Limb { int no; double end; };
struct Panchanga { Limb tithi, nakshatra, yoga, karana; };
static Limb limb(const function<double(double)>& f, double unit, double j) {
  int idx = (int)floor(f(j) / unit);
  double end = solveTime(f, mod((idx + 1) * unit, 360.0), j + (unit - mod(f(j), unit)) / 13.0, 0.6);
  return {idx + 1, end};
}
Panchanga panchangaAt(double j) {
  Panchanga p;
  p.tithi = limb(elongation, 12.0, j);
  p.nakshatra = limb(moonSidereal, 40.0 / 3.0, j);
  p.yoga = limb(yogaSum, 40.0 / 3.0, j);
  p.karana = limb(elongation, 6.0, j); p.karana.no -= 1;
  return p;
}
double sankranti(int k, double jdGuess) { return solveTime(sunSidereal, 30.0 * k, jdGuess, 20.0); }

static void pr(const char* name, const Limb& l, int d0) {
  int hh, mm, day; nptParts(l.end, hh, mm, day);
  printf(" %s%d@%02d:%02d", name, l.no, hh + 24 * (day != d0 ? 1 : 0), mm);
}
int main() {
  for (int d = 14; d <= 19; d++) {
    double sr = sunriseJD(2026, 4, d); Panchanga p = panchangaAt(sr);
    int hh, mm, dd; nptParts(sr, hh, mm, dd);
    printf("%d sunrise %02d:%02d", d, hh, mm);
    pr("tithi", p.tithi, dd); pr("nak", p.nakshatra, dd); pr("yoga", p.yoga, dd); pr("karan", p.karana, dd);
    printf("\n");
  }
  const char* names[12] = {"Baishakh","Jestha","Asar","Shrawan","Bhadra","Ashwin","Kartik","Mangsir","Poush","Magh","Falgun","Chaitra"};
  for (int k = 0; k < 12; k++) {
    double sj = sankranti(k, julianDay(2026, 4, 14, 0) + 30.44 * k);
    int hh, mm, day; nptParts(sj, hh, mm, day);
    printf("%s sankranti %02d:%02d\n", names[k], hh, mm);
  }
  return 0;
}
