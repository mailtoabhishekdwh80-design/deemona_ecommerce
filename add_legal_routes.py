with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\App.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Add imports
code = code.replace(
    "const NotFound    = lazy(() => import('./pages/NotFound.jsx'));",
    """const NotFound    = lazy(() => import('./pages/NotFound.jsx'));
const Terms       = lazy(() => import('./pages/legal/Terms.jsx'));
const Privacy     = lazy(() => import('./pages/legal/Privacy.jsx'));
const AUP         = lazy(() => import('./pages/legal/AUP.jsx'));"""
)

# Add routes
code = code.replace(
    "<Route path=\"*\" element={<NotFound />} />",
    """<Route path="/legal/terms"   element={<Terms />} />
            <Route path="/legal/privacy" element={<Privacy />} />
            <Route path="/legal/aup"     element={<AUP />} />
            <Route path="*" element={<NotFound />} />"""
)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\App.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("App.jsx updated!")
