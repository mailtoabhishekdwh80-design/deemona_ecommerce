with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "r", encoding="utf-8") as f:
    lines = f.readlines()

# Find and remove the duplicate header sections (top banner, header, nav)
# Keep only from Hero Carousel onwards
new_lines = []
skip_until_hero = True
for i, line in enumerate(lines):
    # Start keeping lines from the Hero Carousel comment
    if "Hero Carousel" in line or "Hero" in line and skip_until_hero:
        skip_until_hero = False
    
    if not skip_until_hero:
        new_lines.append(line)

# Add back the component definition and imports at the top
final_code = """// pages/Home.jsx - Amazon-style Homepage (uses existing Navbar)
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const C = {
  orange: "#FF9900",
  dark: "#232F3E",
  link: "#007185",
  text: "#0F1111",
  priceRed: "#B12704",
  bg: "#EAEDED"
};

const Home = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);

  const banners = [
    "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1500&h=600&fit=crop",
    "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1500&h=600&fit=crop",
    "https://images.unsplash.com/photo-1560343090-f0409e92791a?w=1500&h=600&fit=crop"
  ];

  useEffect(() => {
    const fetch = async () => {
      try {
        const [p, c] = await Promise.all([
          axios.get(`${import.meta.env.VITE_API_URL}/products?limit=24`),
          axios.get(`${import.meta.env.VITE_API_URL}/categories`)
        ]);
        const prods = p.data?.data?.products || [];
        setProducts(prods);
        const cats = c.data?.data || c.data || [];
        setCategories(Array.isArray(cats) ? cats : (Array.isArray(cats[0]) ? cats[0] : []));
      } catch (err) {
        console.error(err);
      }
    };
    fetch();
    const int = setInterval(() => setCurrentSlide(p => (p + 1) % 3), 5000);
    return () => clearInterval(int);
  }, []);

  const ProductCard = ({p}) => (
    <div onClick={() => navigate(`/products/${p.productid}`)} style={{minWidth:200,cursor:"pointer",marginRight:16}}>
      <img src={p.imageurls?JSON.parse(p.imageurls)[0]:"https://via.placeholder.com/200"} style={{width:200,height:200,objectFit:"cover",borderRadius:4}}/>
      <div style={{fontSize:14,marginTop:8,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{p.name}</div>
      <div style={{color:C.priceRed,fontSize:18,fontWeight:"bold",marginTop:4}}>₹{p.price}</div>
    </div>
  );

  return (
    <div style={{backgroundColor:C.bg,minHeight:"100vh"}}>
""" + ''.join(new_lines)

with open(r"C:\Deemona\Deemona_Frontend\deemona-frontend\src\pages\Home.jsx", "w", encoding="utf-8") as f:
    f.write(final_code)
print("Removed duplicate header sections!")
