with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "r", encoding="utf-8") as f:
    code = f.read()

code = code.replace("}>&#8249;</button>", "}>‹</button>")
code = code.replace("}>&#8250;</button>", "}>›</button>")

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
