import './App.css';
import Chart from './components/Chart';
import Footer from './components/Footer';
import Header from './components/Header';
import Hero from './components/Hero';
import Projects from './components/Projects';

function App() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Projects />
        <Chart />
      </main>
      <Footer />
    </>
  );
}

export default App;
