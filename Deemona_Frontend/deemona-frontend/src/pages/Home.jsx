// pages/Home.jsx - Mobile Responsive Amazon-style Homepage
// Category cards load their own products from the API, using real category names.
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api, { Products } from "../api/index.js";
import { getSid } from "../lib/session.js";
import { loadCategories } from "../hooks/useCategories.js";
import Board3D from '../components/Board3D.jsx';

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


// Field helpers: PostgreSQL returns lowercase column names, older rows may be capitalised.
const pid   = p => p.productid ?? p.ProductID;
const pname = p => p.name ?? p.Name ?? "";
const price = p => Number(p.price ?? p.Price ?? 0);
const mrp   = p => Number(p.mrp ?? p.MRP ?? 0);
const PLACEHOLDER = "https://via.placeholder.com/200?text=Deemona";
const pimg = p => {
  const raw = p.imageurls ?? p.ImageURLs;
  try {
    const arr = Array.isArray(raw) ? raw : JSON.parse(raw || "[]");
    return (Array.isArray(arr) && arr[0]) || PLACEHOLDER;
  } catch { return typeof raw === "string" && raw.startsWith("http") ? raw : PLACEHOLDER; }
};
const inr = n => "₹" + Number(n || 0).toLocaleString("en-IN");
const listOf = d => {
  let rows = d?.data?.products ?? [];
  if (Array.isArray(rows[0])) rows = rows[0];
  return Array.isArray(rows) ? rows : [];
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
    <div onClick={() => navigate(`/products/${pid(p)}`)} style={{minWidth:isMobile?150:200,cursor:"pointer",marginRight:16,flexShrink:0}}>
      <img src={pimg(p)} alt={pname(p)} loading="lazy" style={{width:isMobile?150:200,height:isMobile?150:200,objectFit:"cover",borderRadius:4}}/>
      <div style={{fontSize:isMobile?12:14,marginTop:8,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{pname(p)}</div>
      <div style={{color:C.priceRed,fontSize:isMobile?16:18,fontWeight:"bold",marginTop:4}}>{inr(price(p))}</div>
    </div>
  );

  if (!products.length) return null;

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
        {products.map(p => <ProductCard key={pid(p)} p={p}/>)}
      </div>
    </div>
  );
};

const CARD_PREFIXES = ["", "Best sellers in ", "Deals on ", "Popular in ", "Explore ", "Top rated in ", "New in ", "Trending in "];

const Home = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);   // general feed for scroll sections
  const [recent, setRecent] = useState([]);       // this shopper's recently viewed
  const [forYou, setForYou] = useState([]);       // personalised (falls back to popular)
  const [catCards, setCatCards] = useState([]);   // [{ name, items }] one per category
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
    let alive = true;

    const sid = getSid();
    api.get("/reco/recently-viewed", { params: { sid, limit: 12 } })
      .then(d => { if (alive) setRecent(d?.data?.products || []); }).catch(() => {});
    api.get("/reco/for-you", { params: { sid, limit: 24 } })
      .then(d => { if (alive) setForYou(d?.data?.products || []); }).catch(() => {});

    Products.list({ limit: 40 })
      .then(d => { if (alive) setProducts(listOf(d)); })
      .catch(err => console.error("Home products:", err));

    // 12 categories with at least 4 products, each loading its own 4 products
    loadCategories().then(async cats => {
      const picked = cats.filter(c => c.count == null || c.count >= 4).slice(0, 12);
      const cards = await Promise.all(picked.map(c =>
        Products.list({ category: c.name, limit: 4 })
          .then(d => ({ name: c.name, items: listOf(d) }))
          .catch(() => ({ name: c.name, items: [] }))
      ));
      if (alive) setCatCards(cards.filter(c => c.items.length > 0));
    });

    const int = setInterval(() => setCurrentSlide(p => (p + 1) % banners.length), 5000);
    return () => { alive = false; clearInterval(int); };
  }, []);

  // Responsive sizes
  const gridCols = isPhone ? "repeat(2, 1fr)" : isMobile ? "repeat(2, 1fr)" : "repeat(4, 1fr)";
  const heroHeight = isPhone ? 200 : isMobile ? 250 : 650;
  const heroFontSize = isPhone ? 18 : isMobile ? 24 : 48;
  const heroBottom = isPhone ? 10 : isMobile ? 20 : 60;
  const heroLeft = isPhone ? 15 : isMobile ? 30 : 60;

  const CategoryCard = ({ title, items, link }) => {
    if (!items || items.length === 0) return null;
    return (
      <div style={{backgroundColor:"#fff",padding:isPhone?10:isMobile?12:20,borderRadius:4,display:"flex",flexDirection:"column"}}>
        <h3 style={{fontSize:isPhone?14:isMobile?16:21,fontWeight:"700",marginBottom:isPhone?10:16,lineHeight:1.25}}>{title}</h3>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:isPhone?8:12,flex:1}}>
          {items.slice(0,4).map(p=>(
            <div key={pid(p)} onClick={()=>navigate(`/products/${pid(p)}`)} style={{cursor:"pointer",minWidth:0}}>
              <img src={pimg(p)} alt={pname(p)} loading="lazy" style={{width:"100%",aspectRatio:"1",objectFit:"cover",borderRadius:4,marginBottom:6}}/>
              <div style={{fontSize:11,lineHeight:1.3,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{pname(p)}</div>
            </div>
          ))}
        </div>
        <div onClick={()=>navigate(link)} style={{color:C.link,fontSize:12,marginTop:12,cursor:"pointer"}}>See more</div>
      </div>
    );
  };

  const catLink = name => `/shop/${encodeURIComponent(name)}`;
  const catCard = (i) => {
    const c = catCards[i];
    if (!c) return null;
    return <CategoryCard key={c.name} title={`${CARD_PREFIXES[i % CARD_PREFIXES.length]}${c.name}`} items={c.items} link={catLink(c.name)} />;
  };
  const Grid = ({ children }) => {
    const cards = (Array.isArray(children) ? children : [children]).filter(Boolean);
    if (!cards.length) return null;
    return <div style={{display:"grid",gridTemplateColumns:gridCols,gap:isPhone?8:isMobile?12:20,marginBottom:20}}>{cards}</div>;
  };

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
      <div style={{maxWidth:1500,margin:"0 auto",marginTop:isMobile?0:-280,position:"relative"}}>

        {/* Grid 1: one general card + three categories */}
        <Grid>
          <CategoryCard title="Top picks for you" items={products.slice(0,4)} link="/shop" />
          {catCard(0)}{catCard(1)}{catCard(2)}
        </Grid>

        <Board3D />

        <ScrollSection title="Today's Deals" products={products.filter(p => mrp(p) > price(p)).slice(0,12)} navigate={navigate} />
        <ScrollSection title={recent.length ? "Keep shopping for" : "Popular right now"} products={recent.length ? recent : products.slice(4,16)} navigate={navigate} />

        {/* Grid 2 */}
        <Grid>{catCard(3)}{catCard(4)}{catCard(5)}{catCard(6)}</Grid>

        <ScrollSection title={recent.length ? "Inspired by your browsing history" : "Trending on Deemona"} products={forYou.length ? forYou.slice(0,12) : products.slice(16,28)} navigate={navigate} />
        {catCards[0] && <ScrollSection title={`Best sellers in ${catCards[0].name}`} products={products.slice(28,40)} navigate={navigate} />}

        {/* Recommended - 2 rows */}
        {products.length > 0 && (
          <div style={{backgroundColor:"#fff",padding:isMobile?12:20,borderRadius:4,marginBottom:20}}>
            <h2 style={{fontSize:isMobile?18:24,fontWeight:"700",marginBottom:20}}>Recommended for you</h2>
            <div style={{display:"grid",gridTemplateColumns:isPhone?"repeat(2, 1fr)":isMobile?"repeat(3, 1fr)":"repeat(6, 1fr)",gap:isMobile?12:16}}>
              {(forYou.length >= 24 ? forYou.slice(12,24) : products.slice(0,12)).map(p=>(
                <div key={pid(p)} onClick={()=>navigate(`/products/${pid(p)}`)} style={{cursor:"pointer",minWidth:0}}>
                  <img src={pimg(p)} alt={pname(p)} loading="lazy" style={{width:"100%",aspectRatio:"1",objectFit:"cover",borderRadius:4,marginBottom:8}}/>
                  <div style={{fontSize:isMobile?12:14,marginBottom:4,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{pname(p)}</div>
                  <div style={{color:C.priceRed,fontSize:isMobile?16:18,fontWeight:"bold"}}>{inr(price(p))}</div>
                  {mrp(p)>price(p)&&<div style={{fontSize:11,color:"#565959",textDecoration:"line-through"}}>{inr(mrp(p))}</div>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Grid 3 */}
        <Grid>{catCard(7)}{catCard(8)}{catCard(9)}{catCard(10)}</Grid>
      </div>
    </div>
  );
};

export default Home;
