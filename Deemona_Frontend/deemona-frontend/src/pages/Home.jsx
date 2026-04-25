// pages/Home.jsx - Complete Amazon.in Homepage Replica
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const C = {
  orange: "#FF9900",
  dark: "#232F3E",
  darkBlue: "#37475A",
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
      {/* Top Banner */}
      <div style={{backgroundColor:C.dark,color:"#fff",padding:"6px 16px",fontSize:12}}>
        📍 Deliver to Delhi 110001
      </div>

      {/* Header */}
      <div style={{backgroundColor:C.dark,padding:"10px 16px",display:"flex",alignItems:"center",gap:16}}>
        <div onClick={()=>navigate("/")} style={{cursor:"pointer",padding:"8px",fontSize:24,fontWeight:"bold",color:"#fff"}}>
          deemona<span style={{color:C.orange}}>.in</span>
        </div>

        <div style={{cursor:"pointer",padding:"8px",color:"#fff",fontSize:12}}>
          <div style={{opacity:0.8}}>Deliver to</div>
          <div style={{fontWeight:"bold"}}>📍 India</div>
        </div>

        <div style={{flex:1,display:"flex"}}>
          <select style={{padding:"10px",border:"none",borderRadius:"4px 0 0 4px",backgroundColor:"#F3F3F3",fontSize:13}}>
            <option>All</option>
            {categories.slice(0,10).map(c=><option key={c.categoryid}>{c.categoryname}</option>)}
          </select>
          <input placeholder="Search Deemona.in" style={{flex:1,padding:"10px",border:"none",fontSize:15}}/>
          <button style={{backgroundColor:C.orange,border:"none",padding:"0 24px",borderRadius:"0 4px 4px 0",cursor:"pointer"}}>🔍</button>
        </div>

        <div onClick={()=>navigate("/login")} style={{cursor:"pointer",padding:"8px",color:"#fff",fontSize:12}}>
          <div>Hello, sign in</div>
          <div style={{fontWeight:"bold"}}>Account & Lists</div>
        </div>

        <div onClick={()=>navigate("/orders")} style={{cursor:"pointer",padding:"8px",color:"#fff",fontSize:12}}>
          <div>Returns</div>
          <div style={{fontWeight:"bold"}}>& Orders</div>
        </div>

        <div onClick={()=>navigate("/cart")} style={{cursor:"pointer",padding:"8px",display:"flex",alignItems:"center",gap:6,color:"#fff"}}>
          <span style={{fontSize:32}}>🛒</span>
          <span style={{fontWeight:"bold"}}>Cart</span>
        </div>
      </div>

      {/* Nav */}
      <div style={{backgroundColor:C.darkBlue,padding:"8px 16px",display:"flex",gap:20,overflowX:"auto",color:"#fff",fontSize:14}}>
        <div style={{cursor:"pointer",fontWeight:"bold"}}>☰ All</div>
        {categories.slice(0,10).map(c=>(
          <div key={c.categoryid} onClick={()=>navigate(`/products?category=${c.categoryname}`)} style={{cursor:"pointer",whiteSpace:"nowrap"}}>
            {c.categoryname}
          </div>
        ))}
      </div>

      {/* Hero Carousel */}
      <div style={{position:"relative",height:600,overflow:"hidden",marginBottom:20}}>
        {banners.map((b,i)=>(
          <div key={i} style={{
            position:"absolute",
            width:"100%",
            height:"100%",
            backgroundImage:`linear-gradient(to bottom, transparent 50%, ${C.bg}), url(${b})`,
            backgroundSize:"cover",
            backgroundPosition:"center",
            opacity:i===currentSlide?1:0,
            transition:"opacity 1s"
          }}/>
        ))}
      </div>

      {/* Main Content */}
      <div style={{maxWidth:1500,margin:"-280px auto 0",padding:"0 16px 40px",position:"relative"}}>
        
        {/* Category Grid - 4 Columns */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(4, 1fr)",gap:20,marginBottom:20}}>
          {[0,1,2,3].map(idx=>(
            <div key={idx} style={{backgroundColor:"#fff",padding:20,borderRadius:4}}>
              <h3 style={{fontSize:21,fontWeight:"700",marginBottom:16}}>{categories[idx]?.categoryname || "Shop by Category"}</h3>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                {products.slice(idx*4,idx*4+4).map(p=>(
                  <div key={p.productid} onClick={()=>navigate(`/products/${p.productid}`)} style={{cursor:"pointer"}}>
                    <img src={p.imageurls?JSON.parse(p.imageurls)[0]:"https://via.placeholder.com/150"} style={{width:"100%",aspectRatio:"1",objectFit:"cover",borderRadius:4,marginBottom:8}}/>
                    <div style={{fontSize:12,lineHeight:1.3}}>{p.name.slice(0,35)}</div>
                  </div>
                ))}
              </div>
              <div onClick={()=>navigate("/products")} style={{color:C.link,fontSize:13,marginTop:12,cursor:"pointer"}}>See more</div>
            </div>
          ))}
        </div>

        {/* Horizontal Scroll Section 1 */}
        <div style={{backgroundColor:"#fff",padding:20,marginBottom:20,borderRadius:4}}>
          <h2 style={{fontSize:24,fontWeight:"700",marginBottom:16}}>Today's Deals</h2>
          <div style={{display:"flex",overflowX:"auto",paddingBottom:8}}>
            {products.slice(0,10).map(p=><ProductCard key={p.productid} p={p}/>)}
          </div>
        </div>

        {/* Another Category Grid */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(4, 1fr)",gap:20,marginBottom:20}}>
          {[4,5,6,7].map(idx=>(
            <div key={idx} style={{backgroundColor:"#fff",padding:20,borderRadius:4}}>
              <h3 style={{fontSize:21,fontWeight:"700",marginBottom:16}}>{categories[idx]?.categoryname || "Discover More"}</h3>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                {products.slice(idx*4,idx*4+4).map(p=>(
                  <div key={p.productid} onClick={()=>navigate(`/products/${p.productid}`)} style={{cursor:"pointer"}}>
                    <img src={p.imageurls?JSON.parse(p.imageurls)[0]:"https://via.placeholder.com/150"} style={{width:"100%",aspectRatio:"1",objectFit:"cover",borderRadius:4,marginBottom:8}}/>
                    <div style={{fontSize:12,lineHeight:1.3}}>{p.name.slice(0,35)}</div>
                  </div>
                ))}
              </div>
              <div onClick={()=>navigate("/products")} style={{color:C.link,fontSize:13,marginTop:12,cursor:"pointer"}}>Explore now</div>
            </div>
          ))}
        </div>

        {/* Horizontal Scroll Section 2 */}
        <div style={{backgroundColor:"#fff",padding:20,marginBottom:20,borderRadius:4}}>
          <h2 style={{fontSize:24,fontWeight:"700",marginBottom:16}}>Best sellers in Fashion</h2>
          <div style={{display:"flex",overflowX:"auto",paddingBottom:8}}>
            {products.slice(10,20).map(p=><ProductCard key={p.productid} p={p}/>)}
          </div>
        </div>

        {/* Horizontal Scroll Section 3 */}
        <div style={{backgroundColor:"#fff",padding:20,marginBottom:20,borderRadius:4}}>
          <h2 style={{fontSize:24,fontWeight:"700",marginBottom:16}}>Top rated products</h2>
          <div style={{display:"flex",overflowX:"auto",paddingBottom:8}}>
            {products.slice(5,15).map(p=><ProductCard key={p.productid} p={p}/>)}
          </div>
        </div>

        {/* Full Grid - Recommended */}
        <div style={{backgroundColor:"#fff",padding:20,borderRadius:4}}>
          <h2 style={{fontSize:24,fontWeight:"700",marginBottom:20}}>Recommended for you based on browsing history</h2>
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

      {/* Footer */}
      <div style={{backgroundColor:C.darkBlue,color:"#fff",padding:"40px 16px",marginTop:40}}>
        <div style={{maxWidth:1200,margin:"0 auto",display:"grid",gridTemplateColumns:"repeat(4, 1fr)",gap:30,marginBottom:40}}>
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
              <div onClick={()=>navigate("/orders")} style={{cursor:"pointer"}}>Your Orders</div>
              <div style={{cursor:"pointer"}}>Returns Centre</div>
              <div style={{cursor:"pointer"}}>Help</div>
            </div>
          </div>
        </div>
        <div style={{textAlign:"center",paddingTop:20,borderTop:"1px solid #555",fontSize:13,color:"#DDD"}}>
          © 2026 Deemona.in - All Rights Reserved
        </div>
      </div>
    </div>
  );
};

export default Home;
