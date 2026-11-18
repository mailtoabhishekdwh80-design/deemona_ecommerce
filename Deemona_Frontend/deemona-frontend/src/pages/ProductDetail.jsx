// pages/ProductDetail.jsx - Amazon-style Product Detail Page
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";

const C = {
  bg: "#fff",
  text: "#0F1111",
  primary: "#FF9900",
  secondary: "#232F3E",
  border: "#DDD",
  lightGray: "#F3F3F3",
  link: "#007185",
  priceRed: "#B12704",
  green: "#007600"
};

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [activeTab, setActiveTab] = useState("description");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [prodRes, relatedRes] = await Promise.all([
          axios.get(`${import.meta.env.VITE_API_URL}/products/${id}`),
          axios.get(`${import.meta.env.VITE_API_URL}/products?limit=12`)
        ]);
        
        const prod = prodRes.data?.data;
        setProduct(prod);
        setRelatedProducts((relatedRes.data?.data?.products || []).filter(p => p.productid !== parseInt(id)));
        setLoading(false);
      } catch (err) {
        console.error(err);
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  const handleAddToCart = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        navigate("/login");
        return;
      }
      await axios.post(
        `${import.meta.env.VITE_API_URL}/cart`,
        { productId: product.productid, quantity },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert("Added to cart!");
    } catch (err) {
      console.error(err);
      alert("Failed to add to cart");
    }
  };

  if (loading) return <div style={{padding:60,textAlign:"center",fontSize:18}}>Loading...</div>;
  if (!product) return <div style={{padding:60,textAlign:"center"}}>Product not found</div>;

  const images = product.imageurl ? [product.imageurl] : ["https://via.placeholder.com/500"];
  const discount = product.originalprice && product.originalprice > product.price 
    ? Math.round((1 - product.price / product.originalprice) * 100)
    : 0;

  return (
    <div style={{backgroundColor:C.lightGray,minHeight:"100vh"}}>
      {/* Breadcrumb */}
      <div style={{backgroundColor:"#fff",padding:"12px 20px",fontSize:13,color:C.link}}>
        <span onClick={()=>navigate("/")} style={{cursor:"pointer"}}>Home</span>
        {" > "}
        <span onClick={()=>navigate("/products")} style={{cursor:"pointer"}}>Products</span>
        {" > "}
        <span style={{color:C.text}}>{product.name}</span>
      </div>

      {/* Main Product Section */}
      <div style={{maxWidth:1500,margin:"0 auto",padding:20,display:"grid",gridTemplateColumns:"60px 450px 1fr",gap:20,backgroundColor:"#fff",marginTop:1}}>
        
        {/* Image Thumbnails */}
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          {images.map((img, i) => (
            <div 
              key={i}
              onClick={() => setSelectedImage(i)}
              style={{
                width:60,
                height:60,
                border: i === selectedImage ? `2px solid ${C.primary}` : `1px solid ${C.border}`,
                cursor:"pointer",
                borderRadius:4,
                overflow:"hidden"
              }}
            >
              <img src={img} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/>
            </div>
          ))}
        </div>

        {/* Main Image */}
        <div style={{position:"sticky",top:20,height:"fit-content"}}>
          <img 
            src={images[selectedImage]} 
            alt={product.name}
            style={{width:"100%",border:`1px solid ${C.border}`,borderRadius:4}}
          />
        </div>

        {/* Product Info */}
        <div style={{padding:"0 20px"}}>
          <h1 style={{fontSize:24,fontWeight:400,lineHeight:1.4,marginBottom:8}}>{product.name}</h1>
          
          {/* Brand */}
          <div style={{fontSize:14,marginBottom:16}}>
            Brand: <span style={{color:C.link,cursor:"pointer"}}>{product.brand || "Deemona"}</span>
          </div>

          {/* Ratings */}
          <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:16,paddingBottom:16,borderBottom:`1px solid ${C.border}`}}>
            <div style={{display:"flex",alignItems:"center",gap:4}}>
              <span style={{color:C.primary}}>★★★★☆</span>
              <span style={{fontSize:14,color:C.link,cursor:"pointer"}}>4.2</span>
            </div>
            <span style={{fontSize:14,color:C.link,cursor:"pointer"}}>1,234 ratings</span>
          </div>

          {/* Price */}
          <div style={{marginBottom:20}}>
            <div style={{display:"flex",alignItems:"baseline",gap:12,marginBottom:4}}>
              {discount > 0 && <div style={{color:C.priceRed,fontSize:13}}>-{discount}%</div>}
              <div style={{fontSize:28,color:C.priceRed}}>₹{product.price?.toLocaleString()}</div>
            </div>
            {product.originalprice && product.originalprice > product.price && (
              <div style={{fontSize:14,color:"#565959"}}>
                M.R.P.: <span style={{textDecoration:"line-through"}}>₹{product.originalprice.toLocaleString()}</span>
              </div>
            )}
            <div style={{fontSize:12,color:C.green,marginTop:8}}>FREE Delivery</div>
          </div>

          {/* Stock Status */}
          <div style={{fontSize:18,color:product.stockquantity > 0 ? C.green : C.priceRed,marginBottom:16}}>
            {product.stockquantity > 0 ? `In Stock (${product.stockquantity} available)` : "Out of Stock"}
          </div>

          {/* Specifications */}
          <div style={{backgroundColor:C.lightGray,padding:16,borderRadius:4,marginBottom:20}}>
            <table style={{width:"100%",fontSize:14}}>
              <tbody>
                {product.brand && <tr><td style={{padding:"4px 0",color:"#565959"}}>Brand</td><td style={{padding:"4px 0"}}>{product.brand}</td></tr>}
                {product.categoryname && <tr><td style={{padding:"4px 0",color:"#565959"}}>Category</td><td style={{padding:"4px 0"}}>{product.categoryname}</td></tr>}
                <tr><td style={{padding:"4px 0",color:"#565959"}}>SKU</td><td style={{padding:"4px 0"}}>{product.sku}</td></tr>
                {product.weight && <tr><td style={{padding:"4px 0",color:"#565959"}}>Weight</td><td style={{padding:"4px 0"}}>{product.weight}</td></tr>}
              </tbody>
            </table>
          </div>

          {/* Add to Cart Section */}
          {product.stockquantity > 0 && (
            <div style={{border:`1px solid ${C.border}`,borderRadius:8,padding:20,marginBottom:20}}>
              <div style={{fontSize:18,marginBottom:16}}>Buy new:</div>
              <div style={{display:"flex",alignItems:"center",gap:16,marginBottom:16}}>
                <label style={{fontSize:14}}>Quantity:</label>
                <select 
                  value={quantity} 
                  onChange={(e) => setQuantity(parseInt(e.target.value))}
                  style={{padding:"8px 12px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:14}}
                >
                  {[...Array(Math.min(10, product.stockquantity))].map((_, i) => (
                    <option key={i+1} value={i+1}>{i+1}</option>
                  ))}
                </select>
              </div>
              
              <button 
                onClick={handleAddToCart}
                style={{
                  width:"100%",
                  backgroundColor:C.primary,
                  color:"#111",
                  border:"none",
                  borderRadius:8,
                  padding:"12px",
                  fontSize:15,
                  cursor:"pointer",
                  marginBottom:12,
                  fontWeight:500
                }}
              >
                Add to Cart
              </button>
              
              <button 
                onClick={handleAddToCart}
                style={{
                  width:"100%",
                  backgroundColor:"#FFA41C",
                  color:"#111",
                  border:"none",
                  borderRadius:8,
                  padding:"12px",
                  fontSize:15,
                  cursor:"pointer",
                  fontWeight:500
                }}
              >
                Buy Now
              </button>
            </div>
          )}

          {/* Delivery Info */}
          <div style={{fontSize:14,marginBottom:20}}>
            <div style={{marginBottom:8}}>
              📍 Deliver to <span style={{fontWeight:"bold"}}>Delhi 110001</span>
            </div>
            <div style={{color:C.green}}>
              ✓ FREE Delivery <span style={{fontWeight:"bold"}}>Tomorrow</span>
            </div>
          </div>
        </div>
      </div>

      {/* Product Description Tabs */}
      <div style={{maxWidth:1500,margin:"20px auto",padding:20,backgroundColor:"#fff"}}>
        <div style={{display:"flex",gap:24,borderBottom:`1px solid ${C.border}`,marginBottom:20}}>
          {["description", "specifications", "reviews"].map(tab => (
            <div
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding:"12px 0",
                cursor:"pointer",
                borderBottom: activeTab === tab ? `2px solid ${C.primary}` : "none",
                fontWeight: activeTab === tab ? "bold" : "normal",
                textTransform:"capitalize"
              }}
            >
              {tab}
            </div>
          ))}
        </div>

        {activeTab === "description" && (
          <div style={{fontSize:14,lineHeight:1.8}}>
            <h3 style={{fontSize:18,marginBottom:12}}>Product Description</h3>
            <p>{product.description || "Experience premium quality with this exceptional product. Designed for comfort and durability, it meets the highest standards of excellence."}</p>
          </div>
        )}

        {activeTab === "specifications" && (
          <div>
            <h3 style={{fontSize:18,marginBottom:12}}>Technical Details</h3>
            <table style={{width:"100%",fontSize:14}}>
              <tbody>
                <tr style={{borderBottom:`1px solid ${C.border}`}}>
                  <td style={{padding:"12px 0",color:"#565959",width:"30%"}}>SKU</td>
                  <td style={{padding:"12px 0"}}>{product.sku}</td>
                </tr>
                <tr style={{borderBottom:`1px solid ${C.border}`}}>
                  <td style={{padding:"12px 0",color:"#565959"}}>Brand</td>
                  <td style={{padding:"12px 0"}}>{product.brand || "Deemona"}</td>
                </tr>
                <tr style={{borderBottom:`1px solid ${C.border}`}}>
                  <td style={{padding:"12px 0",color:"#565959"}}>Category</td>
                  <td style={{padding:"12px 0"}}>{product.categoryname}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "reviews" && (
          <div>
            <h3 style={{fontSize:18,marginBottom:12}}>Customer Reviews</h3>
            <div style={{fontSize:14,color:"#565959"}}>No reviews yet. Be the first to review this product!</div>
          </div>
        )}
      </div>

      {/* Related Products */}
      <div style={{maxWidth:1500,margin:"20px auto",padding:20,backgroundColor:"#fff"}}>
        <h2 style={{fontSize:21,fontWeight:"bold",marginBottom:20}}>Products related to this item</h2>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(200px, 1fr))",gap:20}}>
          {relatedProducts.slice(0, 6).map(p => (
            <div 
              key={p.productid} 
              onClick={() => navigate(`/products/${p.productid}`)}
              style={{cursor:"pointer",border:`1px solid ${C.border}`,borderRadius:4,padding:12,transition:"box-shadow 0.2s"}}
              onMouseEnter={(e) => e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.1)"}
              onMouseLeave={(e) => e.currentTarget.style.boxShadow = "none"}
            >
              <img 
                src={p.imageurl || "https://via.placeholder.com/200"} 
                alt={p.name}
                style={{width:"100%",aspectRatio:"1",objectFit:"cover",marginBottom:12,borderRadius:4}}
              />
              <div style={{fontSize:14,marginBottom:8,overflow:"hidden",textOverflow:"ellipsis",display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical"}}>
                {p.name}
              </div>
              <div style={{display:"flex",alignItems:"center",gap:4,marginBottom:4}}>
                <span style={{fontSize:12,color:C.primary}}>★★★★☆</span>
                <span style={{fontSize:12,color:C.link}}>4.0</span>
              </div>
              <div style={{fontSize:18,fontWeight:"bold",color:C.priceRed}}>₹{p.price}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
