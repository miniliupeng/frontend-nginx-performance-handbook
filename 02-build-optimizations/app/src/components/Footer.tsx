// src/components/Footer.tsx
import React from 'react';
import './Footer.css';

const Footer: React.FC = () => {
  return (
    <footer id="contact" className="footer">
      <p>&copy; {new Date().getFullYear()} MyPortfolio. All rights reserved.</p>
      <p>A demo project for the Frontend Performance Handbook</p>
    </footer>
  );
};

export default Footer;
