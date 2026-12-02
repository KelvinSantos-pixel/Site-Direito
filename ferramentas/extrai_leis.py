"""Extrai artigos vigentes do Planalto (remove texto riscado = revogado) e grava leis.json."""
import html, json, re, sys
from pathlib import Path

PASTA = Path(sys.argv[1]); SAIDA = Path(sys.argv[2])
FONTES = [
    ("constituicao.htm", "CF", "Constituição Federal de 1988", "https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm"),
    ("l9868.htm", "L9868", "Lei 9.868/1999 (ADI e ADC)", "https://www.planalto.gov.br/ccivil_03/leis/l9868.htm"),
    ("l9882.htm", "L9882", "Lei 9.882/1999 (ADPF)", "https://www.planalto.gov.br/ccivil_03/leis/l9882.htm"),
    ("del3689.htm", "CPP", "Código de Processo Penal (Decreto-Lei 3.689/1941)", "https://www.planalto.gov.br/ccivil_03/decreto-lei/del3689.htm"),
]

def texto_vigente(raw: str) -> str:
    s = raw
    s = re.sub(r"(?is)<(script|style|head)\b.*?</\1>", " ", s)
    # texto revogado aparece riscado: <strike>, <s>, <del> ou style="text-decoration: line-through"
    for _ in range(3):
        s = re.sub(r"(?is)<(strike|s|del)\b[^>]*>.*?</\1>", " ", s)
        s = re.sub(r"(?is)<(span|font|p)\b[^>]*line-through[^>]*>.*?</\1>", " ", s)
    s = re.sub(r"\s+", " ", s)  # quebras do código-fonte não são quebras do texto
    s = re.sub(r"(?i)<br\s*/?>", "\n", s)
    s = re.sub(r"(?i)</(p|div|h\d|li|tr|table|blockquote)>", "\n", s)
    s = re.sub(r"(?s)<[^>]+>", " ", s)
    s = html.unescape(s).replace("\xa0", " ")
    s = re.sub(r"[ \t]+", " ", s)
    # "§ 1 o" / "Art. 1 o" (o sobrescrito no Planalto) -> "§ 1º" / "Art. 1º"; "§\n1" -> "§ 1"
    s = re.sub(r"§\s*\n?\s*(\d+)", r"§ \1", s)
    s = re.sub(r"((?:§|Art\.)\s\d+)\s?o\b", r"\1º", s)
    s = re.sub(r"[ \t\r\f\v]+", " ", s)
    s = re.sub(r" *\n *", "\n", s)
    s = re.sub(r"\n{2,}", "\n", s)
    return s.strip()

ART = re.compile(r"(?m)^Art\.\s*(\d+)\s*(?:º|o|°)?\s*(?:-\s*([A-Z]))?\s*[\.\-–]?\s")

def artigos(txt: str):
    marcas = list(ART.finditer(txt))
    out = {}
    for i, m in enumerate(marcas):
        fim = marcas[i + 1].start() if i + 1 < len(marcas) else len(txt)
        num = m.group(1) + ("-" + m.group(2) if m.group(2) else "")
        corpo = txt[m.start():fim].strip()
        corpo = re.split(r"\n(?:TÍTULO|CAPÍTULO|Seção|Subseção|SEÇÃO|ATO DAS DISPOSIÇÕES)\b", corpo)[0].strip()
        if num not in out and len(corpo) > 8:
            out[num] = corpo[:40000]
    return out

dados = {"_fonte": "Planalto (texto compilado), extraído em 02/12/2026; trechos riscados (revogados) removidos.", "leis": {}}
for arq, chave, nome, url in FONTES:
    raw = (PASTA / arq).read_bytes().decode("cp1252", errors="replace")
    txt = texto_vigente(raw)
    if chave == "CF":
        k = txt.find("ATO DAS DISPOSIÇÕES CONSTITUCIONAIS TRANSITÓRIAS")
        k2 = txt.find("ATO DAS DISPOSIÇÕES CONSTITUCIONAIS TRANSITÓRIAS", k + 10)  # 1ª ocorrência pode ser índice
        corte = k2 if k2 > 0 else k
        principal, adct = txt[:corte], txt[corte:]
        dados["leis"]["CF"] = {"nome": nome, "url": url, "artigos": artigos(principal)}
        dados["leis"]["ADCT"] = {"nome": "Ato das Disposições Constitucionais Transitórias", "url": url, "artigos": artigos(adct)}
    else:
        dados["leis"][chave] = {"nome": nome, "url": url, "artigos": artigos(txt)}

SAIDA.write_text(json.dumps(dados, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
for k, v in dados["leis"].items():
    print(k, len(v["artigos"]), "artigos")
print("bytes", SAIDA.stat().st_size)
