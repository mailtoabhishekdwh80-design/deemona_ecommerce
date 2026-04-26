with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Inventory.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Insert pagination after line 316 (</div>) and before line 317 (</Card>)
pagination = """          {totalPages > 1 && (
            <div style={{display:"flex",justifyContent:"center",gap:8,padding:"16px",borderTop:`1px solid ${C.border}`}}>
              <Btn onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} outline small>Previous</Btn>
              <span style={{padding:"8px 16px",fontSize:13,color:C.muted}}>Page {page} of {totalPages}</span>
              <Btn onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} outline small>Next</Btn>
            </div>
          )}
"""

lines.insert(316, pagination)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Inventory.jsx", "w", encoding="utf-8") as f:
    f.writelines(lines)
print("Pagination inserted after line 316!")
