with open(r"C:\Deemona\Deemona_Backend\deemona-backend\server.js", "r", encoding="utf-8") as f:
    code = f.read()

# Fix CORS to allow render frontend
old_cors = "const cors     = require('cors');"
new_cors = """const cors     = require('cors');
const ALLOWED_ORIGINS = [
  'http://localhost',
  'http://localhost:5173',
  'http://localhost:3000',
  process.env.FRONTEND_URL,
  /\\.onrender\\.com$/,
].filter(Boolean);"""

code = code.replace(old_cors, new_cors)

# Find and replace cors() usage
if "app.use(cors())" in code:
    code = code.replace(
        "app.use(cors())",
        """app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true);
    const allowed = ALLOWED_ORIGINS.some(o =>
      o instanceof RegExp ? o.test(origin) : o === origin
    );
    cb(allowed ? null : new Error('CORS blocked'), allowed);
  },
  credentials: true,
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
}))"""
    )
elif "app.use(cors({" in code:
    print("CORS already configured - checking...")
    # Find the cors block
    idx = code.find("app.use(cors(")
    print(code[idx:idx+200])

with open(r"C:\Deemona\Deemona_Backend\deemona-backend\server.js", "w", encoding="utf-8") as f:
    f.write(code)
print("server.js CORS fixed!")
