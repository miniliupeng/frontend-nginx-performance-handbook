// src/components/Hero.tsx
import React from 'react';
import './Hero.css';
// 我们将在这里引入一张未经优化的巨大背景图，制造性能瓶颈
import heroImage from '../assets/hero-image-large.jpg';

const Hero: React.FC = () => {
  return (
    <section id="hero" className="hero" style={{ backgroundImage: `url(${heroImage})` }}>
      <div className="hero-content">
        <h1>Frontend Developer & Performance Enthusiast</h1>
        <p>Building fast, responsive, and beautiful web applications.</p>
      </div>
    </section>
  );
};

export default Hero;
