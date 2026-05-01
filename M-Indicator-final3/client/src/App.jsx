import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import Layout from './components/Layout';
import Home from './pages/Home';
import LocalTrain from './pages/LocalTrain';
import AICompanion from './pages/AICompanion';
import WalkCalc from './pages/WalkCalc';
import CommuteIntelligence from './pages/CommuteIntelligence';
import Placeholder from './pages/Placeholder';
import JourneyConnect from './pages/JourneyConnect';
import Delivery from './pages/Delivery';
import RailwayExam from './pages/RailwayExam';
import JobQuiz from './pages/JobQuiz';
import TravelCalendar from './pages/TravelCalendar';
import Login from './pages/Login';
import Bus from './pages/Bus';
import Metro from './pages/Metro';
import Ferry from './pages/Ferry';
import MSRTC from './pages/MSRTC';
import Express from './pages/Express';
import Mono from './pages/Mono';
import Auto from './pages/Auto';
import Cab from './pages/Cab';
import TrainChat from './pages/TrainChat';
import TransitMap from './pages/TransitMap';
import News from './pages/News';
import Landing from './pages/Landing';
import useThemeStore from './store/themeStore';

function App() {
  const hydrate = useThemeStore((s) => s.hydrate);
  const location = useLocation();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* Landing page — outside Layout (no header/sidebar) */}
        <Route path="/landing" element={<Landing />} />
        <Route path="/signup" element={<Landing />} />
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/local" element={<LocalTrain />} />
          <Route path="/ai-companion" element={<AICompanion />} />
          <Route path="/commute" element={<CommuteIntelligence />} />
          <Route path="/walk" element={<WalkCalc />} />
          <Route path="/calendar" element={<TravelCalendar />} />
          <Route path="/login" element={<Login />} />
          <Route path="/bus" element={<Bus />} />
          <Route path="/express" element={<Express />} />
          <Route path="/msrtc" element={<MSRTC />} />
          <Route path="/train-chat" element={<TrainChat />} />
          <Route path="/journey-connect" element={<JourneyConnect />} />
          <Route path="/delivery" element={<Delivery />} />
          <Route path="/mono" element={<Mono />} />
          <Route path="/metro" element={<Metro />} />
          <Route path="/auto" element={<Auto />} />
          <Route path="/cab" element={<Cab />} />
          <Route path="/ferry" element={<Ferry />} />
          <Route path="/jobs" element={<JobQuiz />} />
          <Route path="/exam" element={<RailwayExam />} />
          <Route path="/map" element={<TransitMap />} />
          <Route path="/news" element={<News />} />
          <Route path="*" element={<Placeholder title="Not Found" />} />
        </Route>
      </Routes>
    </AnimatePresence>
  );
}

export default App;
