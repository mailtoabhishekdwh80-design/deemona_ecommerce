// pages/Home.jsx - Amazon-inspired Homepage for Deemona
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const C = {
  bg: "#fff",
  text: "#0F1111",
  primary: "#FF9900",
  secondary: "#232F3E",
  border: "#DDD",
  lightGray: "#F3F3F3",
  link: "#007185",
  priceRed: "#B12704"
};

const Home = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");

  const banners = [
    { img: "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1400&h=400&fit=crop", title: "Fashion Sale - Up to 70% Off" },
    { img: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1400&h=400&fit=crop", title: "Electronics Deals" },
    { img: "https://images.unsplash.com/photo-1560343090-f0409e92791a?w=1400&h=400&fit=crop", title: "Home Appliances" }
  ];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [prods, cats] = await Promise.all([
          axios.get(`${import.meta.env.VITE_API_URL}/products?limit=12`),
          axios.get(`${import.meta.env.VITE_API_URL}/categories`)
        ]);
        const prodsData = prods.data?.data || prods.data || [];
        const actualProds = Array.isArray(prodsData) ? prodsData : (Array.isArray(prodsData[0]) ? prodsData[0] : []);
        setProducts(actualProds);
        const catsData = cats.data?.data || cats.data || [];
        const actualCats = Array.isArray(catsData) ? catsData : (Array.isArray(catsData[0]) ? catsData[0] : []);
        setCategories(actualCats.slice(0, 8));
      } catch (err) {
        console.error(err);
      }
    };
    fetchData();

    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) navigate(`/products?search=${searchQuery}`);
  };

  return (
    <div style={{minHeight:"100vh",backgroundColor:C.lightGray}}>
      {/* Top Delivery Banner */}
      <div style={{backgroundColor:C.secondary,color:"#fff",padding:"8px 20px",fontSize:14}}>
        <span>📍 Deliver to Delhi 110001</span>
      </div>

      {/* Header */}
      <header style={{backgroundColor:C.secondary,padding:"12px 20px",display:"flex",alignItems:"center",gap:20}}>
        <div style={{fontSize:28,fontWeight:"bold",color:"#fff",cursor:"pointer"}} onClick={()=>navigate("/")}>
          deemona<span style={{color:C.primary}}>.in</span>
        </div>
        
        <form onSubmit={handleSearch} style={{flex:1,maxWidth:900,display:"flex"}}>
          <input 
            value={searchQuery}
            onChange={(e)=>setSearchQuery(e.target.value)}
            placeholder="Search for products, brands and more"
            style={{flex:1,padding:"10px 16px",border:"none",borderRadius:"4px 0 0 4px",fontSize:15}}
          />
          <button type="submit" style={{backgroundColor:C.primary,border:"none",padding:"0 20px",borderRadius:"0 4px 4px 0",cursor:"pointer"}}>
            <span style={{fontSize:20}}>🔍</span>
          </button>
        </form>

        <div style={{display:"flex",gap:24,color:"#fff",fontSize:14}}>
          <div onClick={()=>navigate("/login")} style={{cursor:"pointer"}}>
            <div style={{fontSize:12}}>Hello, sign in</div>
            <div style={{fontWeight:"bold"}}>Account & Lists</div>
          </div>
          <div onClick={()=>navigate("/orders")} style={{cursor:"pointer"}}>
            <div style={{fontSize:12}}>Returns</div>
            <div style={{fontWeight:"bold"}}>& Orders</div>
          </div>
          <div onClick={()=>navigate("/cart")} style={{cursor:"pointer",display:"flex",alignItems:"center",gap:8}}>
            <span style={{fontSize:28}}>🛒</span>
            <span style={{fontWeight:"bold"}}>Cart</span>
          </div>
        </div>
      </header>

      {/* Navigation Bar */}
      <nav style={{backgroundColor:"#37475A",padding:"10px 20px",display:"flex",gap:24,color:"#fff",fontSize:14,overflowX:"auto"}}>
        <span style={{cursor:"pointer",fontWeight:"bold"}}>☰ All</span>
        {categories.map(cat => (
          <span key={cat.categoryid} onClick={()=>navigate(`/products?category=${cat.categoryname}`)} style={{cursor:"pointer",whiteSpace:"nowrap"}}>
            {cat.categoryname}
          </span>
        ))}
        <span style={{color:C.primary,marginLeft:"auto"}}>Today's Deals</span>
      </nav>

      {/* Hero Carousel */}
      <div style={{position:"relative",height:400,overflow:"hidden"}}>
        {banners.map((banner, i) => (
          <div key={i} style={{
            position:"absolute",
            top:0,
            left:0,
            width:"100%",
            height:"100%",
            backgroundImage:`linear-gradient(to bottom, transparent 50%, ${C.lightGray}), url(${banner.img})`,
            backgroundSize:"cover",
            backgroundPosition:"center",
            opacity: i === currentSlide ? 1 : 0,
            transition:"opacity 1s"
          }}>
            <div style={{position:"absolute",bottom:60,left:40,color:"#fff",fontSize:32,fontWeight:"bold",textShadow:"2px 2px 4px rgba(0,0,0,0.5)"}}>
              {banner.title}
            </div>
          </div>
        ))}
        <div style={{position:"absolute",bottom:20,left:"50%",transform:"translateX(-50%)",display:"flex",gap:8}}>
          {banners.map((_,i)=>(
            <div key={i} onClick={()=>setCurrentSlide(i)} style={{
              width:10,height:10,borderRadius:"50%",
              backgroundColor: i===currentSlide ? C.primary : "#fff",
              cursor:"pointer",opacity:0.8
            }}/>
          ))}
        </div>
      </div>

      {/* Product Grid Sections */}
      <div style={{maxWidth:1500,margin:"-100px auto 0",padding:"0 20px 40px",position:"relative"}}>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(280px, 1fr))",gap:20,marginBottom:40}}>
          {["Top Deals", "Fashion", "Electronics", "Home & Kitchen"].map((title, idx) => (
            <div key={idx} style={{backgroundColor:"#fff",padding:20,borderRadius:4}}>
              <h3 style={{fontSize:21,fontWeight:"bold",marginBottom:16}}>{title}</h3>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                {products.slice(idx*4, idx*4+4).map(p => (
                  <div key={p.productid} onClick={()=>navigate(`/products/${p.productid}`)} style={{cursor:"pointer"}}>
                    <img src={p.imageurl || "https://via.placeholder.com/150"} alt={p.name} style={{width:"100%",aspectRatio:"1",objectFit:"cover",borderRadius:4}}/>
                    <div style={{fontSize:12,marginTop:8,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{p.name}</div>
                  </div>
                ))}
              </div>
              <div style={{marginTop:16,color:C.link,fontSize:13,cursor:"pointer"}}>See more</div>
            </div>
          ))}
        </div>

        {/* Full Product List */}
        <div style={{backgroundColor:"#fff",padding:"20px",borderRadius:4}}>
          <h2 style={{fontSize:24,fontWeight:"bold",marginBottom:20}}>Recommended for you</h2>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(200px, 1fr))",gap:20}}>
            {products.map(p => (
              <div key={p.productid} onClick={()=>navigate(`/products/${p.productid}`)} style={{cursor:"pointer"}}>
                <img src={p.imageurl || "https://via.placeholder.com/200"} alt={p.name} style={{width:"100%",aspectRatio:"1",objectFit:"cover",borderRadius:4,marginBottom:8}}/>
                <div style={{fontSize:14,marginBottom:4,overflow:"hidden",textOverflow:"ellipsis",display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical"}}>{p.name}</div>
                <div style={{display:"flex",alignItems:"baseline",gap:8,marginBottom:4}}>
                  <span style={{color:C.priceRed,fontSize:18,fontWeight:"bold"}}>₹{p.price}</span>
                  {p.originalprice && p.originalprice > p.price && (
                    <>
                      <span style={{color:"#565959",fontSize:14,textDecoration:"line-through"}}>₹{p.originalprice}</span>
                      <span style={{color:C.priceRed,fontSize:13}}>-{Math.round((1-p.price/p.originalprice)*100)}%</span>
                    </>
                  )}
                </div>
                <div style={{fontSize:12,color:"#007600"}}>FREE Delivery</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer style={{backgroundColor:C.secondary,color:"#fff",padding:"40px 20px",marginTop:40}}>
        <div style={{maxWidth:1200,margin:"0 auto",display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(200px, 1fr))",gap:30}}>
          <div>
            <h4 style={{marginBottom:12,fontSize:16,fontWeight:"bold"}}>Get to Know Us</h4>
            <div style={{fontSize:14,lineHeight:2,color:"#DDD"}}>
              <div style={{cursor:"pointer"}}>About Us</div>
              <div style={{cursor:"pointer"}}>Careers</div>
              <div style={{cursor:"pointer"}}>Press Releases</div>
            </div>
          </div>
          <div>
            <h4 style={{marginBottom:12,fontSize:16,fontWeight:"bold"}}>Connect with Us</h4>
            <div style={{fontSize:14,lineHeight:2,color:"#DDD"}}>
              <div style={{cursor:"pointer"}}>Facebook</div>
              <div style={{cursor:"pointer"}}>Twitter</div>
              <div style={{cursor:"pointer"}}>Instagram</div>
            </div>
          </div>
          <div>
            <h4 style={{marginBottom:12,fontSize:16,fontWeight:"bold"}}>Make Money with Us</h4>
            <div style={{fontSize:14,lineHeight:2,color:"#DDD"}}>
              <div style={{cursor:"pointer"}}>Sell on Deemona</div>
              <div style={{cursor:"pointer"}}>Become an Affiliate</div>
            </div>
          </div>
          <div>
            <h4 style={{marginBottom:12,fontSize:16,fontWeight:"bold"}}>Let Us Help You</h4>
            <div style={{fontSize:14,lineHeight:2,color:"#DDD"}}>
              <div style={{cursor:"pointer"}} onClick={()=>navigate("/orders")}>Your Orders</div>
              <div style={{cursor:"pointer"}}>Returns Centre</div>
              <div style={{cursor:"pointer"}}>Help</div>
            </div>
          </div>
        </div>
        <div style={{textAlign:"center",marginTop:40,paddingTop:20,borderTop:"1px solid #555",fontSize:13,color:"#DDD"}}>
          © 2026 Deemona.in - All Rights Reserved
        </div>
      </footer>
    </div>
  );
};

export default Home;
