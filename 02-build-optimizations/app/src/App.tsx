import React, { Suspense } from 'react';
import './App.css';
// import Chart from './components/Chart'; // 不再需要静态导入
import Footer from './components/Footer';
import Header from './components/Header';
import Hero from './components/Hero';
import Projects from './components/Projects';

// 1. 使用 React.lazy 动态导入 Chart 组件
const Chart = React.lazy(() => import('./components/Chart'));

// 一个简单的加载中占位符组件
const Loading = () => <div style={{ height: '400px', textAlign: 'center' }}>Loading Chart...</div>;

function App() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Projects />
        {/* 2. 使用 Suspense 包裹懒加载组件 */}
        <Suspense fallback={<Loading />}>
          <Chart />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}

export default App;
