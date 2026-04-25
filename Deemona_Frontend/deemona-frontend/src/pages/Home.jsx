// pages/Home.jsx - Deemona Homepage with existing Navbar
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const Home = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);

  const banners = [
    { img: "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1400&h=400&fit=crop", title: "Fashion Sale - Up to 70% Off" },
    { img: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1400&h=400&fit=crop", title: "Electronics Deals" },
    { img: "https://images.unsplash.com/photo-1560343090-f0409e92791a?w=1400&h=400&fit=crop", title: "Home Appliances" }
  ];

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await axios.get(`${import.meta.env.VITE_API_URL}/products?limit=12`);
        const prodsData = res.data?.data || res.data || [];
        const actualProds = Array.isArray(prodsData) ? prodsData : (Array.isArray(prodsData[0]) ? prodsData[0] : []);
        setProducts(actualProds);
      } catch (err) {
        console.error(err);
      }
    };
    fetchProducts();

    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{minHeight:"100vh",backgroundColor:"#f5f5f5"}}>
      {/* Hero Carousel */}
      <div style={{position:"relative",height:400,overflow:"hidden",marginBottom:40}}>
        {banners.map((banner, i) => (
          <div key={i} style={{
            position:"absolute",
            top:0,
            left:0,
            width:"100%",
            height:"100%",
            backgroundImage:`linear-gradient(to bottom, rgba(0,0,0,0.1), rgba(0,0,0,0.3)), url(${banner.img})`,
            backgroundSize:"cover",
            backgroundPosition:"center",
            opacity: i === currentSlide ? 1 : 0,
            transition:"opacity 1s",
            display:"flex",
            alignItems:"center",
            justifyContent:"center"
          }}>
            <h2 style={{color:"#fff",fontSize:48,fontWeight:"bold",textShadow:"2px 2px 8px rgba(0,0,0,0.5)"}}>
              {banner.title}
            </h2>
          </div>
        ))}
        <div style={{position:"absolute",bottom:20,left:"50%",transform:"translateX(-50%)",display:"flex",gap:8,zIndex:10}}>
          {banners.map((_,i)=>(
            <div key={i} onClick={()=>setCurrentSlide(i)} style={{
              width:12,height:12,borderRadius:"50%",
              backgroundColor: i===currentSlide ? "#FF9900" : "#fff",
              cursor:"pointer",
              border:"2px solid #fff"
            }}/>
          ))}
        </div>
      </div>

      {/* Products Grid */}
      <div style={{maxWidth:1200,margin:"0 auto",padding:"0 20px 60px"}}>
        <h2 style={{fontSize:28,fontWeight:"bold",marginBottom:30,color:"#333"}}>Featured Products</h2>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(250px, 1fr))",gap:24}}>
          {products.map(p => (
            <div 
              key={p.productid} 
              onClick={() => navigate(`/products/${p.productid}`)}
              style={{
                backgroundColor:"#fff",
                borderRadius:8,
                overflow:"hidden",
                cursor:"pointer",
                transition:"transform 0.2s, box-shadow 0.2s",
                boxShadow:"0 2px 8px rgba(0,0,0,0.1)"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "translateY(-4px)";
                e.currentTarget.style.boxShadow = "0 8px 16px rgba(0,0,0,0.15)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.1)";
              }}
            >
              <img 
                src={p.imageurl || "https://via.placeholder.com/250"} 
                alt={p.name}
                style={{width:"100%",height:250,objectFit:"cover"}}
              />
              <div style={{padding:16}}>
                <h3 style={{
                  fontSize:16,
                  fontWeight:600,
                  marginBottom:8,
                  overflow:"hidden",
                  textOverflow:"ellipsis",
                  display:"-webkit-box",
                  WebkitLineClamp:2,
                  WebkitBoxOrient:"vertical",
                  minHeight:48,
                  color:"#333"
                }}>
                  {p.name}
                </h3>
                <div style={{display:"flex",alignItems:"baseline",gap:8,marginBottom:8}}>
                  <span style={{fontSize:24,fontWeight:"bold",color:"#e74c3c"}}>₹{p.price}</span>
                  {p.originalprice && p.originalprice > p.price && (
                    <>
                      <span style={{fontSize:16,color:"#999",textDecoration:"line-through"}}>₹{p.originalprice}</span>
                      <span style={{fontSize:14,color:"#27ae60",fontWeight:"bold"}}>
                        {Math.round((1-p.price/p.originalprice)*100)}% OFF
                      </span>
                    </>
                  )}
                </div>
                {p.brand && <div style={{fontSize:13,color:"#666"}}>by {p.brand}</div>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Home;
