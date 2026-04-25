// pages/Home.jsx - Deemona Homepage
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const Home = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentSlide, setCurrentSlide] = useState(0);

  const banners = [
    { img: "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1400&h=400&fit=crop", title: "Fashion Sale - Up to 70% Off" },
    { img: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1400&h=400&fit=crop", title: "Electronics Deals" },
    { img: "https://images.unsplash.com/photo-1560343090-f0409e92791a?w=1400&h=400&fit=crop", title: "Home Appliances" }
  ];

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        console.log("Fetching products...");
        const res = await axios.get(`${import.meta.env.VITE_API_URL}/products?limit=16`);
        console.log("Products response:", res.data);
        
        const prodsData = res.data?.data || res.data || [];
        const actualProds = Array.isArray(prodsData) ? prodsData : (Array.isArray(prodsData[0]) ? prodsData[0] : []);
        
        console.log("Processed products:", actualProds.length, actualProds);
        setProducts(actualProds);
        setLoading(false);
      } catch (err) {
        console.error("Error fetching products:", err);
        setLoading(false);
      }
    };
    fetchProducts();

    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{minHeight:"100vh",backgroundColor:"#f8f8f8"}}>
      {/* Hero Carousel */}
      <div style={{position:"relative",height:450,overflow:"hidden",marginBottom:60}}>
        {banners.map((banner, i) => (
          <div key={i} style={{
            position:"absolute",
            top:0,
            left:0,
            width:"100%",
            height:"100%",
            backgroundImage:`linear-gradient(to bottom, rgba(0,0,0,0.2), rgba(0,0,0,0.4)), url(${banner.img})`,
            backgroundSize:"cover",
            backgroundPosition:"center",
            opacity: i === currentSlide ? 1 : 0,
            transition:"opacity 1.5s ease-in-out",
            display:"flex",
            alignItems:"center",
            justifyContent:"center"
          }}>
            <div style={{textAlign:"center",color:"#fff",padding:20}}>
              <h1 style={{fontSize:56,fontWeight:"bold",textShadow:"3px 3px 12px rgba(0,0,0,0.7)",marginBottom:16}}>
                {banner.title}
              </h1>
              <button 
                onClick={() => navigate("/products")}
                style={{
                  backgroundColor:"#FF9900",
                  color:"#000",
                  border:"none",
                  padding:"14px 32px",
                  fontSize:18,
                  fontWeight:"bold",
                  borderRadius:4,
                  cursor:"pointer",
                  boxShadow:"0 4px 12px rgba(0,0,0,0.3)"
                }}
              >
                Shop Now
              </button>
            </div>
          </div>
        ))}
        
        {/* Carousel Indicators */}
        <div style={{position:"absolute",bottom:24,left:"50%",transform:"translateX(-50%)",display:"flex",gap:10,zIndex:10}}>
          {banners.map((_,i)=>(
            <div key={i} onClick={()=>setCurrentSlide(i)} style={{
              width:14,height:14,borderRadius:"50%",
              backgroundColor: i===currentSlide ? "#FF9900" : "rgba(255,255,255,0.5)",
              cursor:"pointer",
              border:"2px solid #fff",
              transition:"all 0.3s"
            }}/>
          ))}
        </div>
      </div>

      {/* Products Section */}
      <div style={{maxWidth:1400,margin:"0 auto",padding:"0 24px 80px"}}>
        <div style={{marginBottom:40}}>
          <h2 style={{fontSize:32,fontWeight:"bold",marginBottom:8,color:"#111"}}>
            Featured Products
          </h2>
          <p style={{fontSize:16,color:"#666"}}>Discover our handpicked selection of premium products</p>
        </div>

        {loading ? (
          <div style={{textAlign:"center",padding:60,fontSize:18,color:"#666"}}>
            Loading products...
          </div>
        ) : products.length === 0 ? (
          <div style={{textAlign:"center",padding:60,fontSize:18,color:"#666"}}>
            No products found. Please check back later.
          </div>
        ) : (
          <div style={{
            display:"grid",
            gridTemplateColumns:"repeat(auto-fill, minmax(280px, 1fr))",
            gap:28,
            marginBottom:40
          }}>
            {products.map(p => (
              <div 
                key={p.productid} 
                onClick={() => {
                  console.log("Navigating to product:", p.productid);
                  navigate(`/products/${p.productid}`);
                }}
                style={{
                  backgroundColor:"#fff",
                  borderRadius:12,
                  overflow:"hidden",
                  cursor:"pointer",
                  transition:"all 0.3s ease",
                  boxShadow:"0 2px 12px rgba(0,0,0,0.08)",
                  border:"1px solid #eee"
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-6px)";
                  e.currentTarget.style.boxShadow = "0 12px 24px rgba(0,0,0,0.15)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = "0 2px 12px rgba(0,0,0,0.08)";
                }}
              >
                <div style={{position:"relative",paddingTop:"100%",backgroundColor:"#f9f9f9"}}>
                  <img 
                    src={p.imageurl || "https://via.placeholder.com/300"} 
                    alt={p.name}
                    style={{
                      position:"absolute",
                      top:0,
                      left:0,
                      width:"100%",
                      height:"100%",
                      objectFit:"cover"
                    }}
                  />
                  {p.originalprice && p.originalprice > p.price && (
                    <div style={{
                      position:"absolute",
                      top:12,
                      right:12,
                      backgroundColor:"#e74c3c",
                      color:"#fff",
                      padding:"6px 12px",
                      borderRadius:6,
                      fontSize:14,
                      fontWeight:"bold"
                    }}>
                      {Math.round((1-p.price/p.originalprice)*100)}% OFF
                    </div>
                  )}
                </div>
                
                <div style={{padding:20}}>
                  <h3 style={{
                    fontSize:16,
                    fontWeight:600,
                    marginBottom:12,
                    color:"#222",
                    overflow:"hidden",
                    textOverflow:"ellipsis",
                    display:"-webkit-box",
                    WebkitLineClamp:2,
                    WebkitBoxOrient:"vertical",
                    minHeight:48,
                    lineHeight:1.5
                  }}>
                    {p.name}
                  </h3>
                  
                  {p.brand && (
                    <div style={{fontSize:13,color:"#888",marginBottom:12}}>
                      by {p.brand}
                    </div>
                  )}
                  
                  <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:12}}>
                    <span style={{color:"#FF9900",fontSize:14}}>★★★★☆</span>
                    <span style={{fontSize:13,color:"#666"}}>(4.2)</span>
                  </div>
                  
                  <div style={{display:"flex",alignItems:"baseline",gap:10,marginBottom:4}}>
                    <span style={{fontSize:26,fontWeight:"bold",color:"#B12704"}}>
                      ₹{p.price?.toLocaleString()}
                    </span>
                    {p.originalprice && p.originalprice > p.price && (
                      <span style={{fontSize:16,color:"#999",textDecoration:"line-through"}}>
                        ₹{p.originalprice?.toLocaleString()}
                      </span>
                    )}
                  </div>
                  
                  <div style={{fontSize:12,color:"#007600",fontWeight:500}}>
                    FREE Delivery
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        
        {/* View All Button */}
        {products.length > 0 && (
          <div style={{textAlign:"center",marginTop:40}}>
            <button 
              onClick={() => navigate("/products")}
              style={{
                backgroundColor:"#fff",
                color:"#111",
                border:"2px solid #ddd",
                padding:"14px 40px",
                fontSize:16,
                fontWeight:"600",
                borderRadius:8,
                cursor:"pointer",
                transition:"all 0.3s"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "#f8f8f8";
                e.currentTarget.style.borderColor = "#bbb";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "#fff";
                e.currentTarget.style.borderColor = "#ddd";
              }}
            >
              View All Products →
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;
