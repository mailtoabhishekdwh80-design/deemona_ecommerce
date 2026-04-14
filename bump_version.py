with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\vite.config.js", "r", encoding="utf-8") as f:
    code = f.read()

import datetime
code = code.replace(
    "__APP_VERSION__: JSON.stringify('1.0.0')",
    f"__APP_VERSION__: JSON.stringify('1.0.{datetime.datetime.now().strftime(\"%m%d%H%M\")}')"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\vite.config.js", "w", encoding="utf-8") as f:
    f.write(code)
print("Done!", code[-100:])
