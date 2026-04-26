with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Inventory.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Find the stock table section - look for </tbody> followed by </table> in the stock tab
found = False
for i in range(len(lines)):
    if "tab===\"stock\"" in lines[i]:
        # Now find the table closing tags after this point
        for j in range(i, min(len(lines), i+200)):
            if "</tbody>" in lines[j] and "</table>" in lines[j+1]:
                print(f"Found table end at line {j+1}")
                # Insert pagination after </table></div>
                # Find the closing </div> and </Card> 
                for k in range(j, min(len(lines), j+10)):
                    if "</div>" in lines[k] and "</Card>" in lines[k]:
                        # Insert before </Card>
                        pagination = """
              {totalPages > 1 && (
                <div style={{display:"flex",justifyContent:"center",gap:8,padding:"16px",borderTop:`1px solid ${C.border}`}}>
                  <Btn onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} outline small>Previous</Btn>
                  <span style={{padding:"8px 16px",fontSize:13,color:C.muted}}>Page {page} of {totalPages}</span>
                  <Btn onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} outline small>Next</Btn>
                </div>
              )}
            </Card>
"""
                        lines[k] = pagination
                        found = True
                        print(f"Inserted pagination at line {k+1}")
                        break
                if found:
                    break
        break

if found:
    with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\admin\Inventory.jsx", "w", encoding="utf-8") as f:
        f.writelines(lines)
    print("Pagination UI added!")
else:
    print("Could not find insertion point")
