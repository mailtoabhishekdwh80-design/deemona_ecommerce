'use strict';
const { Pool } = require('pg');

const pool = new Pool({
  host:     process.env.DB_HOST     || 'deemona-postgres',
  database: process.env.DB_NAME     || 'deemona',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASS     || 'DeemonaLocal123',
  port:     parseInt(process.env.DB_PORT || '5432'),
  max:      20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.connect()
  .then(client => {
    console.log('PostgreSQL connected to deemona');
    client.release();
  })
  .catch(err => console.error('PostgreSQL connection failed:', err.message));

// Known column name mappings (lowercase pg -> original case)
const KEY_MAP = {
  productid:'ProductID', categoryid:'CategoryID', supplierid:'SupplierID',
  customerid:'CustomerID', adminid:'AdminID', orderid:'OrderID',
  orderitemid:'OrderItemID', cartid:'CartID', cartitemid:'CartItemID',
  wishlistid:'WishlistID', wishlistitemid:'WishlistItemID',
  shippingid:'ShippingID', paymentid:'PaymentID', reviewid:'ReviewID',
  historyid:'HistoryID', discountid:'DiscountID', addressid:'AddressID',
  poid:'POID', poitemid:'POItemID', purchaseorderid:'PurchaseOrderID',
  adjustmentid:'AdjustmentID', stockadjustmentid:'StockAdjustmentID',
  // Common fields
  name:'Name', description:'Description', sku:'SKU', brand:'Brand',
  price:'Price', mrp:'MRP', costprice:'CostPrice', stockquantity:'StockQuantity',
  reorderlevel:'ReorderLevel', reservedqty:'ReservedQty', weight:'Weight',
  dimensions:'Dimensions', imageurls:'ImageURLs', tags:'Tags',
  averagerating:'AverageRating', reviewscount:'ReviewsCount',
  viewscount:'ViewsCount', isfeatured:'IsFeatured', isactive:'IsActive',
  showpublicly:'ShowPublicly', createdat:'CreatedAt', updatedat:'UpdatedAt',
  categoryname:'CategoryName', suppliername:'SupplierName',
  parentid:'ParentID', parentcategoryid:'ParentCategoryID',
  parentname:'ParentName', productcount:'ProductCount',
  firstname:'FirstName', lastname:'LastName', email:'Email',
  passwordhash:'PasswordHash', phonenumber:'PhoneNumber',
  address:'Address', city:'City', state:'State', postalcode:'PostalCode',
  country:'Country', dateofbirth:'DateOfBirth', gender:'Gender',
  profileimage:'ProfileImage', loyaltypoints:'LoyaltyPoints',
  loyaltytier:'LoyaltyTier', accountstatus:'AccountStatus',
  registrationdate:'RegistrationDate', lastlogin:'LastLogin',
  refreshtoken:'RefreshToken', failedattempts:'FailedAttempts',
  lockeduntil:'LockedUntil', twofactorsecret:'TwoFactorSecret',
  twofactorenabled:'TwoFactorEnabled', role:'Role', isdefault:'IsDefault',
  status:'Status', totalamount:'TotalAmount', subtotal:'SubTotal',
  taxamount:'TaxAmount', shippingamount:'ShippingAmount',
  discountamount:'DiscountAmount', shippingaddress:'ShippingAddress',
  billingaddress:'BillingAddress', paymentmethod:'PaymentMethod',
  paymentstatus:'PaymentStatus', notes:'Notes', orderdate:'OrderDate',
  quantity:'Quantity', unitprice:'UnitPrice', fulfillmentstatus:'FulfillmentStatus',
  addedat:'AddedAt', rating:'Rating', title:'Title', body:'Body',
  isverified:'IsVerified', isapproved:'IsApproved', helpfulcount:'HelpfulCount',
  fromstatus:'FromStatus', tostatus:'ToStatus', changedby:'ChangedBy',
  changedat:'ChangedAt', code:'Code', type:'Type', value:'Value',
  minordervalue:'MinOrderValue', maxuses:'MaxUses', usagecount:'UsageCount',
  validfrom:'ValidFrom', validuntil:'ValidUntil', expecteddate:'ExpectedDate',
  createdby:'CreatedBy', receivedqty:'ReceivedQty', unitcost:'UnitCost',
  trackingnumber:'TrackingNumber', carrier:'Carrier', shippingstatus:'ShippingStatus',
  estimateddeliverydate:'EstimatedDeliveryDate', actualdeliverydate:'ActualDeliveryDate',
  transactionreference:'TransactionReference', currency:'Currency',
  paymentdate:'PaymentDate', gatewayresponse:'GatewayResponse',
  amount:'Amount', label:'Label', fullname:'FullName', phone:'Phone',
  line1:'Line1', line2:'Line2', discountpct:'DiscountPct',
  availableqty:'AvailableQty', stockvalue:'StockValue',
  customername:'CustomerName', itemcount:'ItemCount', ordercount:'OrderCount',
  lifetimevalue:'LifetimeValue', adminemail:'AdminEmail', adminname:'AdminName',
  ponumber:'PONumber', companyname:'CompanyName', usertype:'UserType',
  userid:'UserID', tokentype:'TokenType', expiresat:'ExpiresAt',
  isrevoked:'IsRevoked', sortorder:'SortOrder', imageurl:'ImageURL',
  oldquantity:'OldQuantity', newquantity:'NewQuantity', reason:'Reason',
  adjustedat:'AdjustedAt', adjustedby:'AdjustedBy', note:'Note',
  invoiced:'Invoiced', shippedat:'ShippedAt', deliveredat:'DeliveredAt',
  couponcode:'CouponCode', firstproductname:'FirstProductName',
  firstproductid:'FirstProductID', firstimageurls:'FirstImageURLs',
  period:'Period', orders:'Orders', revenue:'Revenue', newcustomers:'NewCustomers',
  totalorders:'TotalOrders', totalrevenue:'TotalRevenue',
  pendingorders:'PendingOrders', lowstockproducts:'LowStockProducts',
  helpfulvotes:'HelpfulVotes', reviewdate:'ReviewDate',
  verifiedpurchase:'VerifiedPurchase', reviewername:'ReviewerName',
  twofahenabled:'TwoFAEnabled', preferredpaymentmethod:'PreferredPaymentMethod',
};

const transformRow = (row) => {
  if (!row || typeof row !== 'object') return row;
  const out = {};
  for (const key of Object.keys(row)) {
    const mapped = KEY_MAP[key.toLowerCase()];
    if (mapped) {
      out[mapped] = row[key];
    } else {
      // Fallback: capitalize first letter
      out[key.charAt(0).toUpperCase() + key.slice(1)] = row[key];
    }
  }
  return out;
};

pool.execute = async (sql, params = []) => {
  let i = 0;
  const pgSql = sql.replace(/\?/g, () => `$${++i}`);
  const result = await pool.query(pgSql, params);
  const rows = result.rows.map(transformRow);
  return [rows, result.fields || []];
};

module.exports = pool;
