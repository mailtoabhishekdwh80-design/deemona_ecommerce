import React from 'react';
import { Link } from 'react-router-dom';
import './Footer.css';

const Footer = () => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="deemona-footer">
      {/* Back to Top */}
      <div className="back-to-top" onClick={scrollToTop}>
        Back to top
      </div>

      {/* Main Footer Content */}
      <div className="footer-main">
        <div className="footer-columns">
          
          {/* Column 1: Sell with us */}
          <div className="footer-column">
            <h3 className="footer-heading">Sell with Us</h3>
            <ul className="footer-links">
              <li><Link to="/seller/register">Sell on Deemona</Link></li>
              <li><Link to="/seller/login">Seller login</Link></li>
            </ul>
          </div>

          {/* Column 2: Let Us Help You */}
          <div className="footer-column">
            <h3 className="footer-heading">Let Us Help You</h3>
            <ul className="footer-links">
              <li><Link to="/profile">Your Account</Link></li>
              <li><Link to="/orders">Returns &amp; Orders</Link></li>
              <li><Link to="/help">Help</Link></li>
            </ul>
          </div>

          {/* Column 3: Policies */}
          <div className="footer-column">
            <h3 className="footer-heading">Policies</h3>
            <ul className="footer-links">
              <li><Link to="/legal/terms">Terms of Use and Sale</Link></li>
              <li><Link to="/legal/privacy">Privacy Notice</Link></li>
              <li><Link to="/legal/aup">Acceptable Use Policy</Link></li>
            </ul>
          </div>

        </div>
      </div>

      {/* Logo and Language/Country Selector */}
      <div className="footer-logo-section">
        <div className="footer-logo-content">
          <Link to="/" className="footer-logo">
            <span className="logo-text">Deemona</span>
          </Link>
          <div className="footer-selectors">
            <div className="selector">
              <span className="selector-icon">🌐</span>
              <span className="selector-text">English</span>
            </div>
            <div className="selector">
              <span className="flag-icon">🇮🇳</span>
              <span className="selector-text">India</span>
            </div>
          </div>
        </div>
      </div>

      {/* Services Links */}
      <div className="footer-services">
        <div className="services-grid">
          
          <div className="service-item">
            <div className="service-name">DeeBooks</div>
            <div className="service-desc">Books, art<br />& collectibles</div>
          </div>

          <div className="service-item">
            <div className="service-name">Deemona Web Services</div>
            <div className="service-desc">Scalable Cloud<br />Computing Services</div>
          </div>

          <div className="service-item">
            <div className="service-name">Deemona Music</div>
            <div className="service-desc">100 million songs, ad-free<br />Over 15 million podcast episodes</div>
          </div>

          <div className="service-item">
            <div className="service-name">Deemona Fashion</div>
            <div className="service-desc">Movies, TV<br />& Celebrities</div>
          </div>

          <div className="service-item">
            <div className="service-name">Shopbop</div>
            <div className="service-desc">Designer<br />Fashion Brands</div>
          </div>

          <div className="service-item">
            <div className="service-name">Deemona Business</div>
            <div className="service-desc">Everything For<br />Your Business</div>
          </div>

          <div className="service-item">
            <div className="service-name">Deemona Prime</div>
            <div className="service-desc">Fast, FREE Delivery<br />Exclusive deals</div>
          </div>

          <div className="service-item">
            <div className="service-name">Deemona Pay</div>
            <div className="service-desc">Safe & Secure<br />Payment Gateway</div>
          </div>

        </div>
      </div>

      {/* Bottom Legal Links */}
      <div className="footer-bottom">
        <div className="footer-legal">
          <Link to="/legal/terms">Conditions of Use & Sale</Link>
          <Link to="/legal/privacy">Privacy Notice</Link>
        </div>
        <div className="footer-copyright">
          © 1996-2026, Deemona.com, Inc. or its affiliates
        </div>
      </div>

    </footer>
  );
};

export default Footer;
