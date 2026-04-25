// pages/Home.jsx - Amazon.in replica for Deemona
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const C = {
  amazonOrange: "#FF9900",
  amazonDark: "#232F3E",
  amazonDarkBlue: "#37475A",
  link: "#007185",
  text: "#0F1111",
  border: "#D5D9D9",
  lightBg: "#F7F7F7"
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
          axios.get(`${import.meta.env.VITE_API_URL}/products?limit=20`),
          axios.get(`${import.meta.env.VITE_API_URL}/categories`)
        ]);
        setProducts(p.data?.data?.products || []);
        const cats = c.data?.data || c.data || [];
        setCategories(Array.isArray(cats) ? cats : (Array.isArray(cats[0]) ? cats[0] : []));
      } catch (err) {
        console.error(err);
      }
    };
    fetch();
    const int = setInterval(() => setCurrentSlide(p => (p + 1) % 3), 4000);
    return () => clearInterval(int);
  }, []);

  return (
    <div style={{backgroundColor:"#E3E6E6"}}>
      {/* Top Banner */}
      <div style={{backgroundColor:C.amazonDark,color:"#fff",padding:"6px 16px",fontSize:12}}>
        <span style={{cursor:"pointer"}}>📍 Deliver to Delhi 110001 - <b>Update location</b></span>
      </div>

      {/* Header */}
      <div style={{backgroundColor:C.amazonDark,padding:"8px 16px",display:"flex",alignItems:"center",gap:16}}>
        <div onClick={()=>navigate("/")} style={{cursor:"pointer",padding:"8px 12px",border:"1px solid transparent",borderRadius:2}}>
          <img src="https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg" alt="Logo" style={{height:28,filter:"brightness(0) invert(1)"}} onError={(e)=>{e.target.style.display="none";e.target.nextSibling.style.display="block"}}/>
          <div style={{display:"none",color:"#fff",fontSize:24,fontWeight:"bold"}}>deemona</div>
        </div>

        <div onClick={()=>alert("Select location")} style={{cursor:"pointer",padding:"8px 12px",border:"1px solid transparent",borderRadius:2,color:"#fff",fontSize:12}}>
          <div style={{color:"#ccc"}}>Deliver to</div>
          <div style={{fontWeight:"bold"}}>📍 India</div>
        </div>

        <div style={{flex:1,display:"flex"}}>
          <select style={{padding:"10px",border:"none",borderRadius:"4px 0 0 4px",backgroundColor:"#F3F3F3"}}>
            <option>All</option>
            {categories.slice(0,10).map(c=><option key={c.categoryid}>{c.categoryname}</option>)}
          </select>
          <input placeholder="Search Deemona.in" style={{flex:1,padding:"10px",border:"none",fontSize:15}}/>
          <button style={{backgroundColor:C.amazonOrange,border:"none",padding:"0 20px",borderRadius:"0 4px 4px 0",cursor:"pointer"}}>
            <span style={{fontSize:20}}>🔍</span>
          </button>
        </div>

        <div onClick={()=>navigate("/login")} style={{cursor:"pointer",padding:"8px 12px",color:"#fff",fontSize:12}}>
          <div>Hello, sign in</div>
          <div style={{fontWeight:"bold"}}>Account & Lists ▾</div>
        </div>

        <div onClick={()=>navigate("/orders")} style={{cursor:"pointer",padding:"8px 12px",color:"#fff",fontSize:12}}>
          <div>Returns</div>
          <div style={{fontWeight:"bold"}}>& Orders</div>
        </div>

        <div onClick={()=>navigate("/cart")} style={{cursor:"pointer",padding:"8px 12px",display:"flex",alignItems:"center",gap:4,color:"#fff"}}>
          <span style={{fontSize:32}}>🛒</span>
          <span style={{fontWeight:"bold"}}>Cart</span>
        </div>
      </div>

      {/* Nav */}
      <div style={{backgroundColor:C.amazonDarkBlue,padding:"8px 16px",display:"flex",gap:20,overflowX:"auto",color:"#fff",fontSize:14}}>
        <div style={{cursor:"pointer",fontWeight:"bold"}}>☰ All</div>
        {categories.slice(0,8).map(c=>(
          <div key={c.categoryid} onClick={()=>navigate(`/products?category=${c.categoryname}`)} style={{cursor:"pointer",whiteSpace:"nowrap"}}>{c.categoryname}</div>
        ))}
        <div style={{marginLeft:"auto",color:C.amazonOrange}}>Customer Service</div>
      </div>

      {/* Hero */}
      <div style={{position:"relative",height:600,overflow:"hidden"}}>
        {banners.map((b,i)=>(
          <div key={i} style={{
            position:"absolute",
            top:0,
            width:"100%",
            height:"100%",
            backgroundImage:`linear-gradient(to bottom, transparent 60%, #E3E6E6), url(${b})`,
            backgroundSize:"cover",
            backgroundPosition:"center",
            opacity:i===currentSlide?1:0,
            transition:"opacity 1s"
          }}/>
        ))}
      </div>

      {/* Products Grid */}
      <div style={{maxWidth:1500,margin:"-250px auto 0",padding:"0 16px 40px",position:"relative",zIndex:1}}>
        <div style={{display:"grid",gridTemplateColumns:"repeat(4, 1fr)",gap:20,marginBottom:20}}>
          {[0,1,2,3].map(idx=>(
            <div key={idx} style={{backgroundColor:"#fff",padding:20}}>
              <h3 style={{fontSize:21,fontWeight:"bold",marginBottom:16}}>{categories[idx]?.categoryname || "Category"}</h3>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                {products.slice(idx*4,idx*4+4).map(p=>(
                  <div key={p.productid} onClick={()=>navigate(`/products/${p.productid}`)} style={{cursor:"pointer"}}>
                    <img src={p.imageurls?JSON.parse(p.imageurls)[0]:"https://via.placeholder.com/150"} style={{width:"100%",aspectRatio:"1",objectFit:"cover",marginBottom:8}}/>
                    <div style={{fontSize:12}}>{p.name?.slice(0,30)}</div>
                  </div>
                ))}
              </div>
              <div style={{color:C.link,fontSize:13,marginTop:12,cursor:"pointer"}}>See more</div>
            </div>
          ))}
        </div>

        {/* Full Product Rows */}
        <div style={{backgroundColor:"#fff",padding:20,marginBottom:20}}>
          <h2 style={{fontSize:24,fontWeight:"bold",marginBottom:16}}>Today's Deals</h2>
          <div style={{display:"flex",gap:16,overflowX:"auto",paddingBottom:8}}>
            {products.slice(0,12).map(p=>(
              <div key={p.productid} onClick={()=>navigate(`/products/${p.productid}`)} style={{minWidth:200,cursor:"pointer"}}>
                <img src={p.imageurls?JSON.parse(p.imageurls)[0]:"https://via.placeholder.com/200"} style={{width:200,height:200,objectFit:"cover",marginBottom:8}}/>
                <div style={{fontSize:14,marginBottom:4}}>{p.name?.slice(0,40)}</div>
                <div style={{color:"#B12704",fontSize:18,fontWeight:"bold"}}>₹{p.price}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{backgroundColor:"#fff",padding:20}}>
          <h2 style={{fontSize:24,fontWeight:"bold",marginBottom:16}}>Recommended for you</h2>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(180px, 1fr))",gap:16}}>
            {products.map(p=>(
              <div key={p.productid} onClick={()=>navigate(`/products/${p.productid}`)} style={{cursor:"pointer"}}>
                <img src={p.imageurls?JSON.parse(p.imageurls)[0]:"https://via.placeholder.com/180"} style={{width:"100%",aspectRatio:"1",objectFit:"cover",marginBottom:8}}/>
                <div style={{fontSize:14,marginBottom:4,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{p.name}</div>
                <div style={{color:"#B12704",fontSize:18,fontWeight:"bold"}}>₹{p.price}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{backgroundColor:"#37475A",color:"#fff",padding:"40px 16px",marginTop:40}}>
        <div style={{maxWidth:1200,margin:"0 auto",display:"grid",gridTemplateColumns:"repeat(4, 1fr)",gap:30}}>
          {["Get to Know Us","Connect with Us","Make Money with Us","Let Us Help You"].map(t=>(
            <div key={t}>
              <h4 style={{marginBottom:12,fontSize:16}}>{t}</h4>
              <div style={{fontSize:14,lineHeight:2,color:"#DDD"}}>
                <div style={{cursor:"pointer"}}>About Us</div>
                <div style={{cursor:"pointer"}}>Careers</div>
                <div style={{cursor:"pointer"}}>Press Releases</div>
              </div>
            </div>
          ))}
        </div>
        <div style={{textAlign:"center",marginTop:40,paddingTop:20,borderTop:"1px solid #555",fontSize:13}}>
          © 2026 Deemona.in
        </div>
      </div>
    </div>
  );
};

export default Home;
