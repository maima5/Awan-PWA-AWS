import { Routes, Route } from 'react-router-dom'
import { Sidebar, NavProvider } from './components/Navbar.jsx'
import OfflineBanner from './components/OfflineBanner.jsx'
import Home from './pages/Home.jsx'
import Items from './pages/Items.jsx'
import Categories from './pages/Categories.jsx'
import NotFound from './pages/NotFound.jsx'

export default function App() {
  return (
    <NavProvider>
    <div className="layout">
      <Sidebar />
      <main className="main">
        <OfflineBanner />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/items" element={<Items />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </div>
    </NavProvider>
  )
}
