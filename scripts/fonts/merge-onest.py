# Joins the latin, latin-ext, cyrillic and cyrillic-ext files of @fontsource/onest
# into one woff2 per weight and checks the Kazakh letters. See
# src/assets/fonts/onest/README.md.
import sys
from fontTools.merge import Merger
from fontTools.ttLib import TTFont
src, out = sys.argv[1], sys.argv[2]
for w in ["400","500","600","700","800"]:
    files = [f"{src}/onest-{s}-{w}-normal.woff2" for s in ["latin","latin-ext","cyrillic","cyrillic-ext"]]
    tmp = []
    for i,f in enumerate(files):
        t = TTFont(f); t.flavor=None; p=f"/tmp/_onest_{w}_{i}.ttf"; t.save(p); tmp.append(p)
    m = Merger().merge(tmp)
    m.flavor = "woff2"
    m.save(f"{out}/onest-{w}.woff2")
    cmap = TTFont(f"{out}/onest-{w}.woff2").getBestCmap()
    need = "әғқңұүһөіӘҒҚҢҰҮҺӨІАаZzЁё"
    missing = [c for c in need if ord(c) not in cmap]
    print(w, len(cmap), "missing:", missing)
    if missing:
        sys.exit(f"weight {w} lacks {missing}")
