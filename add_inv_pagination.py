with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Inventory.jsx", "r", encoding="utf-8") as f:
    code = f.read()

# Add page state after other useState declarations
code = code.replace(
    "const [adjustModal, setAdjustModal] = useState(null);",
    """const [adjustModal, setAdjustModal] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);"""
)

# Update API call to include page
code = code.replace(
    'req("GET",`/inventory?sort=${sortBy}&status=${statusFilter}&search=${encodeURIComponent(search)}&limit=100`),',
    'req("GET",`/inventory?sort=${sortBy}&status=${statusFilter}&search=${encodeURIComponent(search)}&limit=100&page=${page}`),'
)

# Update loadAll to extract pagination
code = code.replace(
    """const rawInv = inv.data?.data?.inventory || [];
      setInventory(Array.isArray(rawInv[0]) ? rawInv[0] : rawInv);""",
    """const rawInv = inv.data?.data?.inventory || [];
      setInventory(Array.isArray(rawInv[0]) ? rawInv[0] : rawInv);
      setTotalPages(inv.data?.data?.pagination?.pages || 1);"""
)

# Reset page when filters change
code = code.replace(
    "},[search,statusFilter,sortBy]);",
    "},[page,search,statusFilter,sortBy]);\n\n  useEffect(() => { setPage(1); }, [search, statusFilter, sortBy]);"
)

# Find the table end and add pagination before the closing Card
import re
# Find where the table ends (after </tbody></table></div>)
table_end = code.find("</tbody>\n                </table>\n              </div>\n            </Card>")
if table_end > 0:
    pagination_ui = """</tbody>
                </table>
              </div>
              {totalPages > 1 && (
                <div style={{display:"flex",justifyContent:"center",gap:8,padding:"16px",borderTop:`1px solid ${C.border}`}}>
                  <Btn onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} outline small>Previous</Btn>
                  <span style={{padding:"8px 16px",fontSize:13,color:C.muted}}>Page {page} of {totalPages}</span>
                  <Btn onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} outline small>Next</Btn>
                </div>
              )}
            </Card>"""
    code = code[:table_end] + pagination_ui + code[table_end+len("</tbody>\n                </table>\n              </div>\n            </Card>"):]

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Inventory.jsx", "w", encoding="utf-8") as f:
    f.write(code)
print("Fixed!")
