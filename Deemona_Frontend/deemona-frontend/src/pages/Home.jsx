// pages/Home.jsx - Complete Amazon.in Style Homepage
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const C = {
  orange: "#FF9900",
  link: "#007185",
  priceRed: "#B12704",
  bg: "#EAEDED"
};

const ScrollSection = ({ title, products, navigate }) => {
  const scrollRef = useRef(null);

  const scroll = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = direction === 'left' ? -400 : 400;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  const ProductCard = ({p}) => (
    <div onClick={() => navigate(`/products/${p.productid}`)} style={{minWidth:200,cursor:"pointer",marginRight:16,flexShrink:0}}>
      <img src={p.imageurls?JSON.parse(p.imageurls)[0]:"https://via.placeholder.com/200"} style={{width:200,height:200,objectFit:"cover",borderRadius:4}}/>
      <div style={{fontSize:14,marginTop:8,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{p.name}</div>
      <div style={{color:C.priceRed,fontSize:18,fontWeight:"bold",marginTop:4}}>₹{p.price}</div>
    </div>
  );

  return (
    <div style={{backgroundColor:"#fff",padding:20,marginBottom:20,borderRadius:4,position:"relative"}}>
      <h2 style={{fontSize:24,fontWeight:"700",marginBottom:16}}>{title}</h2>
      
      {/* Left Arrow */}
      <button 
        onClick={() => scroll('left')}
        style={{
          position:"absolute",
          left:8,
          top:"50%",
          transform:"translateY(-50%)",
          backgroundColor:"#fff",
          border:"1px solid #ddd",
          borderRadius:"50%",
          width:48,
          height:48,
          fontSize:24,
          cursor:"pointer",
          boxShadow:"0 2px 8px rgba(0,0,0,0.15)",
          zIndex:10,
          display:"flex",
          alignItems:"center",
          justifyContent:"center"
        }}
        onMouseEnter={(e) => e.target.style.backgroundColor = "#f7f7f7"}
        onMouseLeave={(e) => e.target.style.backgroundColor = "#fff"}
      >
        ‹
      </button>

      {/* Products Container */}
      <div ref={scrollRef} style={{display:"flex",overflowX:"auto",paddingBottom:8,scrollbarWidth:"none",msOverflowStyle:"none"}}>
        <style>{`div::-webkit-scrollbar { display: none; }`}</style>
        {products.map(p => <ProductCard key={p.productid} p={p}/>)}
      </div>

      {/* Right Arrow */}
      <button 
        onClick={() => scroll('right')}
        style={{
          position:"absolute",
          right:8,
          top:"50%",
          transform:"translateY(-50%)",
          backgroundColor:"#fff",
          border:"1px solid #ddd",
          borderRadius:"50%",
          width:48,
          height:48,
          fontSize:24,
          cursor:"pointer",
          boxShadow:"0 2px 8px rgba(0,0,0,0.15)",
          zIndex:10,
          display:"flex",
          alignItems:"center",
          justifyContent:"center"
        }}
        onMouseEnter={(e) => e.target.style.backgroundColor = "#f7f7f7"}
        onMouseLeave={(e) => e.target.style.backgroundColor = "#fff"}
      >
        ›
      </button>
    </div>
  );
};

const Home = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);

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

  return (
    <div style={{backgroundColor:C.bg,minHeight:"100vh",padding:"20px 16px"}}>
      {/* Hero Carousel with Text */}
      <div style={{position:"relative",height:650,overflow:"hidden",marginBottom:20,borderRadius:4}}>
        {banners.map((b,i)=>(
          <div key={i} style={{
            position:"absolute",
            width:"100%",
            height:"100%",
            backgroundImage:`linear-gradient(to bottom, transparent 50%, ${C.bg}), url(${b.img})`,
            backgroundSize:"cover",
            backgroundPosition:"center",
            opacity:i===currentSlide?1:0,
            transition:"opacity 1s",
            display:"flex",
            alignItems:"center",
            justifyContent:"center"
          }}>
            <div style={{
              backgroundColor:"rgba(0,0,0,0.6)",
              color:"#fff",
              padding:"20px 40px",
              borderRadius:8,
              fontSize:32,
              fontWeight:"bold",
              textAlign:"center"
            }}>
              {b.text}
            </div>
          </div>
        ))}
      </div>

      {/* Main Content */}
      <div style={{maxWidth:1500,margin:"-280px auto 0",position:"relative"}}>
        
        {/* Category Grid 1 - 4 Columns */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(4, 1fr)",gap:20,marginBottom:20}}>
          <div style={{backgroundColor:"#fff",padding:20,borderRadius:4}}>
            <h3 style={{fontSize:21,fontWeight:"700",marginBottom:16}}>Top picks for you</h3>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
              {products.slice(0,4).map(p=>(
                <div key={p.productid} onClick={()=>navigate(`/products/${p.productid}`)} style={{cursor:"pointer"}}>
                  <img src={p.imageurls?JSON.parse(p.imageurls)[0]:"https://via.placeholder.com/150"} style={{width:"100%",aspectRatio:"1",objectFit:"cover",borderRadius:4,marginBottom:8}}/>
                  <div style={{fontSize:12,lineHeight:1.3}}>{p.name.slice(0,35)}</div>
                </div>
              ))}
            </div>
            <div onClick={()=>navigate("/products")} style={{color:C.link,fontSize:13,marginTop:12,cursor:"pointer"}}>See more</div>
          </div>

          <div style={{backgroundColor:"#fff",padding:20,borderRadius:4}}>
            <h3 style={{fontSize:21,fontWeight:"700",marginBottom:16}}>{categories[0]?.categoryname || "Electronics"}</h3>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
              {products.slice(4,8).map(p=>(
                <div key={p.productid} onClick={()=>navigate(`/products/${p.productid}`)} style={{cursor:"pointer"}}>
                  <img src={p.imageurls?JSON.parse(p.imageurls)[0]:"https://via.placeholder.com/150"} style={{width:"100%",aspectRatio:"1",objectFit:"cover",borderRadius:4,marginBottom:8}}/>
                  <div style={{fontSize:12,lineHeight:1.3}}>{p.name.slice(0,35)}</div>
                </div>
              ))}
            </div>
            <div onClick={()=>navigate("/products")} style={{color:C.link,fontSize:13,marginTop:12,cursor:"pointer"}}>Explore now</div>
          </div>

          <div style={{backgroundColor:"#fff",padding:20,borderRadius:4}}>
            <h3 style={{fontSize:21,fontWeight:"700",marginBottom:16}}>{categories[1]?.categoryname || "Fashion"}</h3>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
              {products.slice(8,12).map(p=>(
                <div key={p.productid} onClick={()=>navigate(`/products/${p.productid}`)} style={{cursor:"pointer"}}>
                  <img src={p.imageurls?JSON.parse(p.imageurls)[0]:"https://via.placeholder.com/150"} style={{width:"100%",aspectRatio:"1",objectFit:"cover",borderRadius:4,marginBottom:8}}/>
                  <div style={{fontSize:12,lineHeight:1.3}}>{p.name.slice(0,35)}</div>
                </div>
              ))}
            </div>
            <div onClick={()=>navigate("/products")} style={{color:C.link,fontSize:13,marginTop:12,cursor:"pointer"}}>Shop now</div>
          </div>

          <div style={{backgroundColor:"#fff",padding:20,borderRadius:4}}>
            <h3 style={{fontSize:21,fontWeight:"700",marginBottom:16}}>New arrivals</h3>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
              {products.slice(12,16).map(p=>(
                <div key={p.productid} onClick={()=>navigate(`/products/${p.productid}`)} style={{cursor:"pointer"}}>
                  <img src={p.imageurls?JSON.parse(p.imageurls)[0]:"https://via.placeholder.com/150"} style={{width:"100%",aspectRatio:"1",objectFit:"cover",borderRadius:4,marginBottom:8}}/>
                  <div style={{fontSize:12,lineHeight:1.3}}>{p.name.slice(0,35)}</div>
                </div>
              ))}
            </div>
            <div onClick={()=>navigate("/products")} style={{color:C.link,fontSize:13,marginTop:12,cursor:"pointer"}}>See more</div>
          </div>
        </div>

        {/* Horizontal Scroll - Today's Deals */}
        <ScrollSection title="Today's Deals" products={products.slice(0,10)} navigate={navigate} />

        {/* Horizontal Scroll - Keep Shopping For (Cart History) */}
        <ScrollSection title="Keep shopping for" products={products.slice(2,12)} navigate={navigate} />

        {/* Category Grid 2 - 4 Columns */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(4, 1fr)",gap:20,marginBottom:20}}>
          <div style={{backgroundColor:"#fff",padding:20,borderRadius:4}}>
            <h3 style={{fontSize:21,fontWeight:"700",marginBottom:16}}>Best sellers in {categories[2]?.categoryname || "Home"}</h3>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
              {products.slice(16,20).map(p=>(
                <div key={p.productid} onClick={()=>navigate(`/products/${p.productid}`)} style={{cursor:"pointer"}}>
                  <img src={p.imageurls?JSON.parse(p.imageurls)[0]:"https://via.placeholder.com/150"} style={{width:"100%",aspectRatio:"1",objectFit:"cover",borderRadius:4,marginBottom:8}}/>
                  <div style={{fontSize:12,lineHeight:1.3}}>{p.name.slice(0,35)}</div>
                </div>
              ))}
            </div>
            <div onClick={()=>navigate("/products")} style={{color:C.link,fontSize:13,marginTop:12,cursor:"pointer"}}>Explore more</div>
          </div>

          <div style={{backgroundColor:"#fff",padding:20,borderRadius:4}}>
            <h3 style={{fontSize:21,fontWeight:"700",marginBottom:16}}>Trending now</h3>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
              {products.slice(4,8).map(p=>(
                <div key={p.productid} onClick={()=>navigate(`/products/${p.productid}`)} style={{cursor:"pointer"}}>
                  <img src={p.imageurls?JSON.parse(p.imageurls)[0]:"https://via.placeholder.com/150"} style={{width:"100%",aspectRatio:"1",objectFit:"cover",borderRadius:4,marginBottom:8}}/>
                  <div style={{fontSize:12,lineHeight:1.3}}>{p.name.slice(0,35)}</div>
                </div>
              ))}
            </div>
            <div onClick={()=>navigate("/products")} style={{color:C.link,fontSize:13,marginTop:12,cursor:"pointer"}}>See all</div>
          </div>

          <div style={{backgroundColor:"#fff",padding:20,borderRadius:4}}>
            <h3 style={{fontSize:21,fontWeight:"700",marginBottom:16}}>Deals on {categories[3]?.categoryname || "Beauty"}</h3>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
              {products.slice(8,12).map(p=>(
                <div key={p.productid} onClick={()=>navigate(`/products/${p.productid}`)} style={{cursor:"pointer"}}>
                  <img src={p.imageurls?JSON.parse(p.imageurls)[0]:"https://via.placeholder.com/150"} style={{width:"100%",aspectRatio:"1",objectFit:"cover",borderRadius:4,marginBottom:8}}/>
                  <div style={{fontSize:12,lineHeight:1.3}}>{p.name.slice(0,35)}</div>
                </div>
              ))}
            </div>
            <div onClick={()=>navigate("/products")} style={{color:C.link,fontSize:13,marginTop:12,cursor:"pointer"}}>Shop deals</div>
          </div>

          <div style={{backgroundColor:"#fff",padding:20,borderRadius:4}}>
            <h3 style={{fontSize:21,fontWeight:"700",marginBottom:16}}>Most wished for</h3>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
              {products.slice(12,16).map(p=>(
                <div key={p.productid} onClick={()=>navigate(`/products/${p.productid}`)} style={{cursor:"pointer"}}>
                  <img src={p.imageurls?JSON.parse(p.imageurls)[0]:"https://via.placeholder.com/150"} style={{width:"100%",aspectRatio:"1",objectFit:"cover",borderRadius:4,marginBottom:8}}/>
                  <div style={{fontSize:12,lineHeight:1.3}}>{p.name.slice(0,35)}</div>
                </div>
              ))}
            </div>
            <div onClick={()=>navigate("/products")} style={{color:C.link,fontSize:13,marginTop:12,cursor:"pointer"}}>View wishlist</div>
          </div>
        </div>

        {/* Horizontal Scroll - Inspired by Browsing History */}
        <ScrollSection title="Inspired by your browsing history" products={products.slice(5,15)} navigate={navigate} />

        {/* Horizontal Scroll - Best Sellers */}
        <ScrollSection title="Best sellers in Electronics" products={products.slice(10,20)} navigate={navigate} />

        {/* Full Grid - Recommended */}
        <div style={{backgroundColor:"#fff",padding:20,borderRadius:4,marginBottom:20}}>
          <h2 style={{fontSize:24,fontWeight:"700",marginBottom:20}}>Recommended for you</h2>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(180px, 1fr))",gap:16}}>
            {products.map(p=>(
              <div key={p.productid} onClick={()=>navigate(`/products/${p.productid}`)} style={{cursor:"pointer"}}>
                <img src={p.imageurls?JSON.parse(p.imageurls)[0]:"https://via.placeholder.com/180"} style={{width:"100%",aspectRatio:"1",objectFit:"cover",borderRadius:4,marginBottom:8}}/>
                <div style={{fontSize:14,marginBottom:4,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{p.name}</div>
                <div style={{color:C.priceRed,fontSize:18,fontWeight:"bold"}}>₹{p.price}</div>
                {p.mrp>p.price&&<div style={{fontSize:12,color:"#565959",textDecoration:"line-through"}}>₹{p.mrp}</div>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
