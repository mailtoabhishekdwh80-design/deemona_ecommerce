// pages/Home.jsx - Mobile Responsive Amazon-style Homepage
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const C = {
  orange: "#FF9900",
  link: "#007185",
  priceRed: "#B12704",
  bg: "#EAEDED"
};

// Responsive breakpoints
const useWindowSize = () => {
  const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight });
  useEffect(() => {
    const handleResize = () => setSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  return size;
};

const ScrollSection = ({ title, products, navigate }) => {
  const scrollRef = useRef(null);
  const { width } = useWindowSize();
  const isMobile = width <= 768;

  const scroll = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = direction === 'left' ? -400 : 400;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const ProductCard = ({p}) => (
    <div onClick={() => navigate(`/products/${p.productid}`)} style={{minWidth:isMobile?150:200,cursor:"pointer",marginRight:16,flexShrink:0}}>
      <img src={p.imageurls?JSON.parse(p.imageurls)[0]:"https://via.placeholder.com/200"} style={{width:isMobile?150:200,height:isMobile?150:200,objectFit:"cover",borderRadius:4}}/>
      <div style={{fontSize:isMobile?12:14,marginTop:8,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{p.name}</div>
      <div style={{color:C.priceRed,fontSize:isMobile?16:18,fontWeight:"bold",marginTop:4}}>₹{p.price}</div>
    </div>
  );

  return (
    <div style={{backgroundColor:"#fff",padding:isMobile?12:20,marginBottom:20,borderRadius:4,position:"relative"}}>
      <h2 style={{fontSize:isMobile?18:24,fontWeight:"700",marginBottom:16}}>{title}</h2>
      
      {!isMobile && (
        <>
          <button onClick={() => scroll('left')} style={{position:"absolute",left:8,top:"50%",transform:"translateY(-50%)",backgroundColor:"#fff",border:"1px solid #ddd",borderRadius:"50%",width:48,height:48,fontSize:24,cursor:"pointer",boxShadow:"0 2px 8px rgba(0,0,0,0.15)",zIndex:10,display:"flex",alignItems:"center",justifyContent:"center"}}>‹</button>
          <button onClick={() => scroll('right')} style={{position:"absolute",right:8,top:"50%",transform:"translateY(-50%)",backgroundColor:"#fff",border:"1px solid #ddd",borderRadius:"50%",width:48,height:48,fontSize:24,cursor:"pointer",boxShadow:"0 2px 8px rgba(0,0,0,0.15)",zIndex:10,display:"flex",alignItems:"center",justifyContent:"center"}}>›</button>
        </>
      )}

      <div ref={scrollRef} style={{display:"flex",overflowX:"auto",paddingBottom:8,scrollbarWidth:"none",msOverflowStyle:"none"}}>
        <style>{`div::-webkit-scrollbar { display: none; }`}</style>
        {products.map(p => <ProductCard key={p.productid} p={p}/>)}
      </div>
    </div>
  );
};

const Home = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const { width } = useWindowSize();
  const isMobile = width <= 768;
  const isPhone = width <= 480;

  const banners = [
    { img: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1500&h=600&fit=crop", text: "New Arrivals - Up to 50% Off" },
    { img: "https://images.unsplash.com/photo-1607082349566-187342175e2f?w=1500&h=600&fit=crop", text: "Electronics Sale - Starting ₹999" },
    { img: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1500&h=600&fit=crop", text: "Fashion Week - Trending Styles" },
    { img: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1500&h=600&fit=crop", text: "Exclusive Deals - Shop Now" }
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
    const int = setInterval(() => setCurrentSlide(p => (p + 1) % 4), 5000);
    return () => clearInterval(int);
  }, []);

  // Responsive grid columns
  const gridCols = isPhone ? "1fr" : isMobile ? "repeat(2, 1fr)" : "repeat(4, 1fr)";
  const heroHeight = isPhone ? 200 : isMobile ? 250 : 650;
  const heroFontSize = isPhone ? 18 : isMobile ? 24 : 48;
  const heroBottom = isPhone ? 10 : isMobile ? 20 : 60;
  const heroLeft = isPhone ? 15 : isMobile ? 30 : 60;

  const CategoryCard = ({ title, products, startIdx }) => (
    <div style={{backgroundColor:"#fff",padding:isMobile?12:20,borderRadius:4}}>
      <h3 style={{fontSize:isMobile?16:21,fontWeight:"700",marginBottom:16}}>{title}</h3>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
        {products.slice(startIdx, startIdx+4).map(p=>(
          <div key={p.productid} onClick={()=>navigate(`/products/${p.productid}`)} style={{cursor:"pointer"}}>
            <img src={p.imageurls?JSON.parse(p.imageurls)[0]:"https://via.placeholder.com/150"} style={{width:"100%",aspectRatio:"1",objectFit:"cover",borderRadius:4,marginBottom:8}}/>
            <div style={{fontSize:11,lineHeight:1.3}}>{p.name.slice(0,35)}</div>
          </div>
        ))}
      </div>
      <div onClick={()=>navigate("/products")} style={{color:C.link,fontSize:12,marginTop:12,cursor:"pointer"}}>See more</div>
    </div>
  );

  return (
    <div style={{backgroundColor:C.bg,minHeight:"100vh",padding:isMobile?"10px 8px":"20px 16px"}}>
      {/* Hero Carousel */}
      <div style={{position:"relative",height:heroHeight,overflow:"hidden",marginBottom:20,borderRadius:4}}>
        {banners.map((b,i)=>(
          <div key={i} style={{
            position:"absolute",
            width:"100%",
            height:"100%",
            backgroundImage:`linear-gradient(to bottom, transparent 50%, ${C.bg}), url(${b.img})`,
            backgroundSize:"cover",
            backgroundPosition:"center",
            opacity:i===currentSlide?1:0,
            transition:"opacity 1s"
          }}>
            <div style={{
              position:"absolute",
              bottom:heroBottom,
              left:heroLeft,
              color:"#fff",
              fontSize:heroFontSize,
              fontWeight:"700",
              textShadow:"2px 2px 8px rgba(0,0,0,0.8)",
              maxWidth:isPhone?280:isMobile?400:700,
              lineHeight:1.2
            }}>
              {b.text}
            </div>
          </div>
        ))}
      </div>

      {/* Main Content */}
      <div style={{maxWidth:1500,margin:isMobile?"0 auto":"auto", marginTop:isMobile?0:-280,position:"relative"}}>
        
        {/* Category Grid 1 */}
        <div style={{display:"grid",gridTemplateColumns:gridCols,gap:isMobile?12:20,marginBottom:20}}>
          <CategoryCard title="Top picks for you" products={products} startIdx={0} />
          <CategoryCard title={categories[0]?.categoryname || "Electronics"} products={products} startIdx={4} />
          {!isPhone && <CategoryCard title={categories[1]?.categoryname || "Fashion"} products={products} startIdx={8} />}
          {!isPhone && <CategoryCard title="New arrivals" products={products} startIdx={12} />}
        </div>

        {/* Horizontal Scroll Sections */}
        <ScrollSection title="Today's Deals" products={products.slice(0,10)} navigate={navigate} />
        <ScrollSection title="Keep shopping for" products={products.slice(2,12)} navigate={navigate} />

        {/* Category Grid 2 */}
        <div style={{display:"grid",gridTemplateColumns:gridCols,gap:isMobile?12:20,marginBottom:20}}>
          <CategoryCard title={`Best sellers in ${categories[2]?.categoryname || "Home"}`} products={products} startIdx={16} />
          <CategoryCard title="Trending now" products={products} startIdx={4} />
          {!isPhone && <CategoryCard title={`Deals on ${categories[3]?.categoryname || "Beauty"}`} products={products} startIdx={8} />}
          {!isPhone && <CategoryCard title="Most wished for" products={products} startIdx={12} />}
        </div>

        {/* More Scroll Sections */}
        <ScrollSection title="Inspired by your browsing history" products={products.slice(5,15)} navigate={navigate} />
        <ScrollSection title="Best sellers in Electronics" products={products.slice(10,20)} navigate={navigate} />

        {/* Recommended - Responsive Grid */}
        <div style={{backgroundColor:"#fff",padding:isMobile?12:20,borderRadius:4,marginBottom:20}}>
          <h2 style={{fontSize:isMobile?18:24,fontWeight:"700",marginBottom:20}}>Recommended for you</h2>
          <div style={{display:"grid",gridTemplateColumns:isPhone?"repeat(2, 1fr)":isMobile?"repeat(3, 1fr)":"repeat(auto-fill, minmax(180px, 1fr))",gap:isMobile?12:16}}>
            {products.slice(0,12).map(p=>(
              <div key={p.productid} onClick={()=>navigate(`/products/${p.productid}`)} style={{cursor:"pointer"}}>
                <img src={p.imageurls?JSON.parse(p.imageurls)[0]:"https://via.placeholder.com/180"} style={{width:"100%",aspectRatio:"1",objectFit:"cover",borderRadius:4,marginBottom:8}}/>
                <div style={{fontSize:isMobile?12:14,marginBottom:4,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{p.name}</div>
                <div style={{color:C.priceRed,fontSize:isMobile?16:18,fontWeight:"bold"}}>₹{p.price}</div>
                {p.mrp>p.price&&<div style={{fontSize:11,color:"#565959",textDecoration:"line-through"}}>₹{p.mrp}</div>}
              </div>
            ))}
          </div>
        </div>

        {/* Additional Category Groups */}
        <div style={{display:"grid",gridTemplateColumns:gridCols,gap:isMobile?12:20,marginBottom:20}}>
          <CategoryCard title={`Explore more in ${categories[4]?.categoryname || "Sports"}`} products={products} startIdx={12} />
          <CategoryCard title="Frequently repurchased" products={products} startIdx={16} />
          {!isPhone && <CategoryCard title={`Popular in ${categories[5]?.categoryname || "Kitchen"}`} products={products} startIdx={20} />}
          {!isPhone && <CategoryCard title="Great value picks" products={products} startIdx={0} />}
        </div>
      </div>
    </div>
  );
};

export default Home;

