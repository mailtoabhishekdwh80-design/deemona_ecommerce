-- PostgreSQL Schema for Deemona E-Commerce
-- Drop existing tables
DROP TABLE IF EXISTS OrderStatusHistory CASCADE;
DROP TABLE IF EXISTS Reviews CASCADE;
DROP TABLE IF EXISTS Payments CASCADE;
DROP TABLE IF EXISTS Shipping CASCADE;
DROP TABLE IF EXISTS CartItems CASCADE;
DROP TABLE IF EXISTS Carts CASCADE;
DROP TABLE IF EXISTS OrderItems CASCADE;
DROP TABLE IF EXISTS Orders CASCADE;
DROP TABLE IF EXISTS WishlistItems CASCADE;
DROP TABLE IF EXISTS Wishlists CASCADE;
DROP TABLE IF EXISTS ProductImages CASCADE;
DROP TABLE IF EXISTS Products CASCADE;
DROP TABLE IF EXISTS Categories CASCADE;
DROP TABLE IF EXISTS Addresses CASCADE;
DROP TABLE IF EXISTS Customers CASCADE;
DROP TABLE IF EXISTS AdminUsers CASCADE;
DROP TABLE IF EXISTS Discounts CASCADE;
DROP TABLE IF EXISTS PurchaseOrderItems CASCADE;
DROP TABLE IF EXISTS PurchaseOrders CASCADE;
DROP TABLE IF EXISTS Suppliers CASCADE;

-- Categories
CREATE TABLE Categories (
  CategoryID    SERIAL PRIMARY KEY,
  CategoryName  VARCHAR(100) NOT NULL UNIQUE,
  Description   TEXT,
  ParentID      INT REFERENCES Categories(CategoryID),
  ImageURL      VARCHAR(500),
  IsActive      BOOLEAN DEFAULT TRUE,
  SortOrder     INT DEFAULT 0,
  CreatedAt     TIMESTAMP DEFAULT NOW(),
  UpdatedAt     TIMESTAMP DEFAULT NOW()
);

-- Suppliers
CREATE TABLE Suppliers (
  SupplierID    SERIAL PRIMARY KEY,
  Name          VARCHAR(200) NOT NULL,
  Email         VARCHAR(200),
  Phone         VARCHAR(20),
  Address       TEXT,
  City          VARCHAR(100),
  Country       VARCHAR(100) DEFAULT 'India',
  IsActive      BOOLEAN DEFAULT TRUE,
  CreatedAt     TIMESTAMP DEFAULT NOW()
);

-- Products
CREATE TABLE Products (
  ProductID      SERIAL PRIMARY KEY,
  Name           VARCHAR(500) NOT NULL,
  Description    TEXT,
  SKU            VARCHAR(100) UNIQUE,
  Brand          VARCHAR(200),
  CategoryID     INT REFERENCES Categories(CategoryID),
  SupplierID     INT REFERENCES Suppliers(SupplierID),
  Price          NUMERIC(12,2) NOT NULL DEFAULT 0,
  MRP            NUMERIC(12,2) DEFAULT 0,
  CostPrice      NUMERIC(12,2) DEFAULT 0,
  StockQuantity  INT DEFAULT 0,
  ReorderLevel   INT DEFAULT 10,
  ReservedQty    INT DEFAULT 0,
  Weight         NUMERIC(8,3),
  Dimensions     VARCHAR(100),
  ImageURLs      TEXT DEFAULT '[]',
  Tags           TEXT,
  AverageRating  NUMERIC(3,2) DEFAULT 0,
  ReviewsCount   INT DEFAULT 0,
  ViewsCount     INT DEFAULT 0,
  IsFeatured     BOOLEAN DEFAULT FALSE,
  IsActive       BOOLEAN DEFAULT TRUE,
  ShowPublicly   BOOLEAN DEFAULT TRUE,
  CreatedAt      TIMESTAMP DEFAULT NOW(),
  UpdatedAt      TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_products_category ON Products(CategoryID);
CREATE INDEX idx_products_brand ON Products(Brand);
CREATE INDEX idx_products_active ON Products(IsActive, ShowPublicly);
CREATE INDEX idx_products_featured ON Products(IsFeatured);

-- Customers
CREATE TABLE Customers (
  CustomerID      SERIAL PRIMARY KEY,
  FirstName       VARCHAR(100) NOT NULL,
  LastName        VARCHAR(100),
  Email           VARCHAR(200) NOT NULL UNIQUE,
  PasswordHash    VARCHAR(255) NOT NULL,
  PhoneNumber     VARCHAR(20),
  Address         TEXT,
  City            VARCHAR(100),
  State           VARCHAR(100),
  PostalCode      VARCHAR(20),
  Country         VARCHAR(100) DEFAULT 'India',
  DateOfBirth     DATE,
  Gender          VARCHAR(10),
  ProfileImage    VARCHAR(500),
  LoyaltyPoints   INT DEFAULT 0,
  LoyaltyTier     VARCHAR(20) DEFAULT 'Bronze',
  AccountStatus   VARCHAR(20) DEFAULT 'active',
  RegistrationDate TIMESTAMP DEFAULT NOW(),
  LastLogin       TIMESTAMP,
  RefreshToken    TEXT,
  FailedAttempts  INT DEFAULT 0,
  LockedUntil     TIMESTAMP,
  TwoFactorSecret VARCHAR(100),
  TwoFactorEnabled BOOLEAN DEFAULT FALSE,
  CreatedAt       TIMESTAMP DEFAULT NOW(),
  UpdatedAt       TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_customers_email ON Customers(Email);

-- Admin Users
CREATE TABLE AdminUsers (
  AdminID       SERIAL PRIMARY KEY,
  Email         VARCHAR(200) NOT NULL UNIQUE,
  PasswordHash  VARCHAR(255) NOT NULL,
  FirstName     VARCHAR(100),
  LastName      VARCHAR(100),
  Role          VARCHAR(50) DEFAULT 'admin',
  IsActive      BOOLEAN DEFAULT TRUE,
  FailedAttempts INT DEFAULT 0,
  LockedUntil   TIMESTAMP,
  LastLogin     TIMESTAMP,
  RefreshToken  TEXT,
  CreatedAt     TIMESTAMP DEFAULT NOW(),
  UpdatedAt     TIMESTAMP DEFAULT NOW()
);

-- Addresses
CREATE TABLE Addresses (
  AddressID    SERIAL PRIMARY KEY,
  CustomerID   INT NOT NULL REFERENCES Customers(CustomerID) ON DELETE CASCADE,
  Label        VARCHAR(50) DEFAULT 'Home',
  FullName     VARCHAR(200),
  Phone        VARCHAR(20),
  Line1        VARCHAR(300) NOT NULL,
  Line2        VARCHAR(300),
  City         VARCHAR(100) NOT NULL,
  State        VARCHAR(100) NOT NULL,
  PostalCode   VARCHAR(20) NOT NULL,
  Country      VARCHAR(100) DEFAULT 'India',
  IsDefault    BOOLEAN DEFAULT FALSE,
  CreatedAt    TIMESTAMP DEFAULT NOW()
);

-- Orders
CREATE TABLE Orders (
  OrderID         SERIAL PRIMARY KEY,
  CustomerID      INT NOT NULL REFERENCES Customers(CustomerID),
  Status          VARCHAR(30) DEFAULT 'pending',
  TotalAmount     NUMERIC(12,2) NOT NULL DEFAULT 0,
  SubTotal        NUMERIC(12,2) DEFAULT 0,
  TaxAmount       NUMERIC(12,2) DEFAULT 0,
  ShippingAmount  NUMERIC(12,2) DEFAULT 0,
  DiscountAmount  NUMERIC(12,2) DEFAULT 0,
  ShippingAddress TEXT,
  BillingAddress  TEXT,
  PaymentMethod   VARCHAR(50),
  PaymentStatus   VARCHAR(30) DEFAULT 'pending',
  Notes           TEXT,
  OrderDate       TIMESTAMP DEFAULT NOW(),
  UpdatedAt       TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_orders_customer ON Orders(CustomerID);
CREATE INDEX idx_orders_status ON Orders(Status);

-- Order Items
CREATE TABLE OrderItems (
  OrderItemID  SERIAL PRIMARY KEY,
  OrderID      INT NOT NULL REFERENCES Orders(OrderID) ON DELETE CASCADE,
  ProductID    INT NOT NULL REFERENCES Products(ProductID),
  Quantity     INT NOT NULL DEFAULT 1,
  UnitPrice    NUMERIC(12,2) NOT NULL,
  MRP          NUMERIC(12,2),
  FulfillmentStatus VARCHAR(30) DEFAULT 'pending',
  CreatedAt    TIMESTAMP DEFAULT NOW()
);

-- Carts
CREATE TABLE Carts (
  CartID      SERIAL PRIMARY KEY,
  CustomerID  INT NOT NULL UNIQUE REFERENCES Customers(CustomerID) ON DELETE CASCADE,
  CreatedAt   TIMESTAMP DEFAULT NOW(),
  UpdatedAt   TIMESTAMP DEFAULT NOW()
);

-- Cart Items
CREATE TABLE CartItems (
  CartItemID  SERIAL PRIMARY KEY,
  CartID      INT NOT NULL REFERENCES Carts(CartID) ON DELETE CASCADE,
  ProductID   INT NOT NULL REFERENCES Products(ProductID),
  Quantity    INT NOT NULL DEFAULT 1,
  Price       NUMERIC(12,2) NOT NULL,
  AddedAt     TIMESTAMP DEFAULT NOW(),
  UNIQUE(CartID, ProductID)
);

-- Wishlists
CREATE TABLE Wishlists (
  WishlistID  SERIAL PRIMARY KEY,
  CustomerID  INT NOT NULL UNIQUE REFERENCES Customers(CustomerID) ON DELETE CASCADE,
  CreatedAt   TIMESTAMP DEFAULT NOW()
);

-- Wishlist Items
CREATE TABLE WishlistItems (
  WishlistItemID SERIAL PRIMARY KEY,
  WishlistID     INT NOT NULL REFERENCES Wishlists(WishlistID) ON DELETE CASCADE,
  ProductID      INT NOT NULL REFERENCES Products(ProductID),
  AddedAt        TIMESTAMP DEFAULT NOW(),
  UNIQUE(WishlistID, ProductID)
);

-- Shipping
CREATE TABLE Shipping (
  ShippingID           SERIAL PRIMARY KEY,
  OrderID              INT NOT NULL REFERENCES Orders(OrderID) ON DELETE CASCADE,
  ShippingStatus       VARCHAR(30) DEFAULT 'pending',
  TrackingNumber       VARCHAR(100),
  Carrier              VARCHAR(100),
  EstimatedDeliveryDate DATE,
  ActualDeliveryDate   DATE,
  ShippingAddress      TEXT,
  CreatedAt            TIMESTAMP DEFAULT NOW(),
  UpdatedAt            TIMESTAMP DEFAULT NOW()
);

-- Payments
CREATE TABLE Payments (
  PaymentID            SERIAL PRIMARY KEY,
  OrderID              INT NOT NULL REFERENCES Orders(OrderID) ON DELETE CASCADE,
  Amount               NUMERIC(12,2) NOT NULL,
  PaymentMethod        VARCHAR(50),
  PaymentStatus        VARCHAR(30) DEFAULT 'pending',
  TransactionReference VARCHAR(200),
  Currency             VARCHAR(10) DEFAULT 'INR',
  PaymentDate          TIMESTAMP DEFAULT NOW(),
  GatewayResponse      TEXT,
  CreatedAt            TIMESTAMP DEFAULT NOW()
);

-- Reviews
CREATE TABLE Reviews (
  ReviewID    SERIAL PRIMARY KEY,
  ProductID   INT NOT NULL REFERENCES Products(ProductID) ON DELETE CASCADE,
  CustomerID  INT NOT NULL REFERENCES Customers(CustomerID) ON DELETE CASCADE,
  Rating      INT NOT NULL CHECK (Rating BETWEEN 1 AND 5),
  Title       VARCHAR(200),
  Body        TEXT,
  IsVerified  BOOLEAN DEFAULT FALSE,
  IsApproved  BOOLEAN DEFAULT TRUE,
  HelpfulCount INT DEFAULT 0,
  CreatedAt   TIMESTAMP DEFAULT NOW(),
  UNIQUE(ProductID, CustomerID)
);

-- Order Status History
CREATE TABLE OrderStatusHistory (
  HistoryID   SERIAL PRIMARY KEY,
  OrderID     INT NOT NULL REFERENCES Orders(OrderID) ON DELETE CASCADE,
  FromStatus  VARCHAR(30),
  ToStatus    VARCHAR(30) NOT NULL,
  ChangedBy   VARCHAR(100),
  Note        TEXT,
  ChangedAt   TIMESTAMP DEFAULT NOW()
);

-- Discounts
CREATE TABLE Discounts (
  DiscountID    SERIAL PRIMARY KEY,
  Code          VARCHAR(50) NOT NULL UNIQUE,
  Type          VARCHAR(20) DEFAULT 'percentage',
  Value         NUMERIC(10,2) NOT NULL,
  MinOrderValue NUMERIC(12,2) DEFAULT 0,
  MaxUses       INT DEFAULT 100,
  UsageCount    INT DEFAULT 0,
  ValidFrom     TIMESTAMP DEFAULT NOW(),
  ValidUntil    TIMESTAMP,
  IsActive      BOOLEAN DEFAULT TRUE,
  CreatedAt     TIMESTAMP DEFAULT NOW()
);

-- Purchase Orders
CREATE TABLE PurchaseOrders (
  POID          SERIAL PRIMARY KEY,
  SupplierID    INT REFERENCES Suppliers(SupplierID),
  Status        VARCHAR(30) DEFAULT 'draft',
  TotalAmount   NUMERIC(12,2) DEFAULT 0,
  OrderDate     TIMESTAMP DEFAULT NOW(),
  ExpectedDate  DATE,
  Notes         TEXT,
  CreatedBy     INT,
  CreatedAt     TIMESTAMP DEFAULT NOW(),
  UpdatedAt     TIMESTAMP DEFAULT NOW()
);

-- Purchase Order Items
CREATE TABLE PurchaseOrderItems (
  POItemID    SERIAL PRIMARY KEY,
  POID        INT NOT NULL REFERENCES PurchaseOrders(POID) ON DELETE CASCADE,
  ProductID   INT NOT NULL REFERENCES Products(ProductID),
  Quantity    INT NOT NULL DEFAULT 1,
  UnitCost    NUMERIC(12,2) NOT NULL,
  ReceivedQty INT DEFAULT 0,
  CreatedAt   TIMESTAMP DEFAULT NOW()
);

-- Default admin user
INSERT INTO AdminUsers (Email, PasswordHash, FirstName, LastName, Role)
VALUES (
  'admin@deemona.com',
  '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.s5uJFi',
  'Admin',
  'User',
  'super_admin'
) ON CONFLICT (Email) DO NOTHING;

-- Default discounts
INSERT INTO Discounts (Code, Type, Value, MinOrderValue, MaxUses)
VALUES
  ('DEEMONA10', 'percentage', 10, 500, 1000),
  ('SAVE50', 'fixed', 50, 200, 500)
ON CONFLICT (Code) DO NOTHING;


-- Admin Activity Log
CREATE TABLE IF NOT EXISTS AdminActivityLog (
  LogID       SERIAL PRIMARY KEY,
  AdminID     INT REFERENCES AdminUsers(AdminID),
  Action      VARCHAR(100),
  Entity      VARCHAR(100),
  EntityID    INT,
  Details     TEXT,
  IPAddress   VARCHAR(50),
  UserAgent   TEXT,
  Metadata    TEXT,
  Note        TEXT,
  CreatedAt   TIMESTAMP DEFAULT NOW()
);

-- Refresh Tokens
CREATE TABLE IF NOT EXISTS RefreshTokens (
  TokenID     SERIAL PRIMARY KEY,
  UserID      INT NOT NULL,
  UserType    VARCHAR(20) NOT NULL,
  TokenHash   VARCHAR(255) NOT NULL UNIQUE,
  ExpiresAt   TIMESTAMP NOT NULL,
  IsRevoked   BOOLEAN DEFAULT FALSE,
  IPAddress   VARCHAR(50),
  UserAgent   TEXT,
  DeviceInfo  TEXT,
  CreatedAt   TIMESTAMP DEFAULT NOW()
);

-- Stock Adjustments
CREATE TABLE IF NOT EXISTS StockAdjustments (
  AdjustmentID  SERIAL PRIMARY KEY,
  ProductID     INT NOT NULL REFERENCES Products(ProductID),
  OldQuantity   INT NOT NULL,
  NewQuantity   INT NOT NULL,
  Reason        VARCHAR(200),
  AdjustedBy    INT,
  PONumber      VARCHAR(100),
  AdjustedAt    TIMESTAMP DEFAULT NOW()
);

SELECT 'PostgreSQL schema created successfully!' AS result;
