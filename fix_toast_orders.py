with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Add useToast import
code = code.replace(
    "import React, { useState, useEffect } from 'react';",
    "import React, { useState, useEffect } from 'react';\nimport { useToast } from '../context/ToastContext.jsx';"
)

# Add toast hook after navigate
code = code.replace(
    "  const navigate = useNavigate();",
    "  const navigate = useNavigate();\n  const { add: toast } = useToast();"
)

# Fix toast call - remove && check since toast is now always available
code = code.replace(
    "      toast && toast('Order cancelled successfully', 'success');",
    "      toast('Order cancelled successfully', 'success');"
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Orders.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
