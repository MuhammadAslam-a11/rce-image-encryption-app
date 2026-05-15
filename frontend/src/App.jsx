import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Navbar          from './components/Navbar'
import Home            from './pages/Home'
import EncryptPage     from './pages/EncryptPage'
import DecryptPage     from './pages/DecryptPage'
import DashboardPage   from './pages/DashboardPage'
import AlgorithmPage   from './pages/AlgorithmPage'
import ComparisonPage  from './pages/ComparisonPage'
import AboutResearch   from './pages/AboutResearch'
import ChaoticAnalyzer from './pages/ChaoticAnalyzer'

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/"          element={<Home />} />
        <Route path="/encrypt"   element={<EncryptPage />} />
        <Route path="/decrypt"   element={<DecryptPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/algorithm" element={<AlgorithmPage />} />
        <Route path="/compare"   element={<ComparisonPage />} />
        <Route path="/research"  element={<AboutResearch />} />
        <Route path="/analyzer"  element={<ChaoticAnalyzer />} />
      </Routes>
    </BrowserRouter>
  )
}
