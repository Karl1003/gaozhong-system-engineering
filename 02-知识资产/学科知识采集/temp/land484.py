# -*- coding: utf-8 -*-
"""第234轮落盘：KJ-20261207-484 电极过电位三层判据分层。数值内联实算后写卡。"""
import os, math

ROOT = r"D:\学科知识采集"
STEM = "KJ-20261207-484_化学_电极过电位三层判据分层_活化极化层浓差极化层与欧姆降层的互不替代"

AIGC = """---
AIGC:
    Label: "1"
    ContentProducer: 001191440300708461136T1XGW3
    ProduceID: 0c5d7e7ee5d240a794f09b43f5b18572_13508097f16e11f1837252540072b1e8
    ReservedCode1: 6TbuLeIhMVLBwBireyV6B1lSmHxCBr5Y8rdr2oOXL/VltZH6Y2uI9SaeYMGCPLOYwI3v1YBZnnCEIs1lHa9jH6Wqf/VhniR61Mbq+rf4QnMfS65sVpzG7+I8GZda9nvWMhomQNoRzVSL0v4CmwCRJRhW9VD4D87FRrVfo1eBNTMlHDnjuL3JiA1qZLA=
    ContentPropagator: 001191440300708461136T1XGW3
    PropagateID: 0c5d7e7ee5d240a794f09b43f5b18572_13508097f16e11f1837252540072b1e8
    ReservedCode2: 6TbuLeIhMVLBwBireyV6B1lSmHxCBr5Y8rdr2oOXL/VltZH6Y2uI9SaeYMGCPLOYwI3v1YBZnnCEIs1lHa9jH6Wqf/VhniR61Mbq+rf4QnMfS65sVpzG7+I8GZda9nvWMhomQNoRzVSL0v4CmwCRJRhW9VD4D87FRrVfo1eBNTMlHDnjuL3JiA1qZLA=
---
"""

F = 96485.0
RG = 8.314
TK = 298.15
f = F / (RG * TK)
RTF = RG * TK / F


def jbv(eta, alpha=0.5, j0=1.0):
    return j0 * (math.exp(alpha * f * eta) - math.exp(-(1.0 - alpha) * f * eta))


def jrev_frac(eta, alpha=0.5):
    return math.exp(-(1.0 - alpha) * f * eta) / math.exp(alpha * f * eta)


def tafel_b(alpha, n=1):
    return 2.303 * RTF / (alpha * n)


def eta_conc(ratio, n=1):
    if ratio >= 1.0:
        return float("nan")
    return RTF / n * math.log(1.0 / (1.0 - ratio))


def levich(n=1, D=7.0e-6, nu=0.0100, w=100.0, c=1e-6):
    return 0.62 * n * F * D ** (2.0 / 3.0) * nu ** (-1.0 / 6.0) * math.sqrt(w) * c


vals = {}
vals["bv001"] = "%.4f" % jbv(0.01)
vals["bv005"] = "%.4f" % jbv(0.05)
vals["bv010"] = "%.4f" % jbv(0.10)
vals["bv020"] = "%.4f" % jbv(0.20)
vals["rv005"] = "%.2f" % (100.0 * jrev_frac(0.05))
vals["rv0118"] = "%.2f" % (100.0 * jrev_frac(0.118))
vals["rv020"] = "%.4f" % (100.0 * jrev_frac(0.20))
vals["tafel05"] = "%.1f" % (1000.0 * tafel_b(0.5))
vals["tafel03"] = "%.1f" % (1000.0 * tafel_b(0.3))
vals["conc50"] = "%.5f" % eta_conc(0.50)
vals["conc90"] = "%.5f" % eta_conc(0.90)
vals["conc99"] = "%.5f" % eta_conc(0.99)
vals["conc999"] = "%.5f" % eta_conc(0.999)
vals["levich"] = "%.4f" % (1000.0 * levich())
vals["sum3"] = "%.4f" % (0.1500 + eta_conc(0.50) + 0.0500)
vals["ohm_only"] = "%.4f" % 0.0500
vals["slope0"] = "%.4e" % (RTF / 1e-6)
vals["fval"] = "%.2f" % f
vals["rtf"] = "%.6f" % RTF
vals["decnorm"] = "%.4f" % (tafel_b(0.5) / 0.1180)
vals["tabstart"] = "%.1f" % (1000.0 * (RTF / 0.5) * math.log(10.0 / 0.1) * 0.0) if False else "%.1f" % (1000.0 * 0.5 * tafel_b(0.5))
vals["conc_err"] = "%.4f" % (eta_conc(0.999) / eta_conc(0.99))


def load(name):
    p = os.path.join(ROOT, "temp", name)
    with open(p, "r", encoding="utf-8") as fh:
        return fh.read().strip("\n") + "\n\n"


card = AIGC + load("f484_card1.md") + load("f484_card2.md")
evid = AIGC + load("f484_evid.md")
pack = AIGC + load("f484_pack.md")
card = card.format(**vals)
evid = evid.format(**vals)
pack = pack.format(**vals)

files = [
    (os.path.join(ROOT, "资料卡", STEM + ".md"), card),
    (os.path.join(ROOT, "证据", STEM + "_证据.md"), evid),
    (os.path.join(ROOT, "导出包", "KJ-20261207-484_电极过电位三层判据_活化浓差欧姆.md"), pack),
]
for p, _ in files:
    if os.path.exists(p):
        print("ABORT 已存在", p)
        raise SystemExit(2)
for p, t in files:
    with open(p, "w", encoding="utf-8", newline="\r\n") as fh:
        fh.write(t.strip("\n") + "\n")
    b = open(p, "rb").read()
    assert b[:3] != b"\xef\xbb\xbf"
    assert b.replace(b"\r\n", b"").count(b"\n") == 0
    print(os.path.basename(p), len(b), "B", b.count(b"\r\n"), "行")

print("f =", vals["fval"], "RT/F =", vals["rtf"])
print("BV:", vals["bv001"], vals["bv005"], vals["bv010"], vals["bv020"])
print("REV:", vals["rv005"], vals["rv0118"], vals["rv020"])
print("TAFEL:", vals["tafel05"], vals["tafel03"], "decnorm", vals["decnorm"])
print("CONC:", vals["conc50"], vals["conc90"], vals["conc99"], vals["conc999"], "err", vals["conc_err"])
print("LEVICH mA/cm2:", vals["levich"])
print("SLOPE0:", vals["slope0"])
