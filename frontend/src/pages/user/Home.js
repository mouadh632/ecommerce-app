import React from 'react';
import '../../style/Home.css';

const Home = () => {
  return (
    <div className="main-content">
      <div className="home-container">
        <h1 className="section-header">Welcome to the Online Shopping App</h1>
        <p>Browse and shop your favorite products!</p>
        <a href="/products" className="home-cta">Shop Now</a>
      </div>
    </div>
  );
};

export default Home;
