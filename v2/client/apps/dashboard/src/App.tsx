// ─── Dashboard App — Root View (Elm Architecture) ─────────────
// Loss Reduction Monitor — lot process tracker with weight loss & defect alerts.

import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Layout } from './view/Layout';
import { LotPipeline } from './view/LotPipeline';
import { BatchListPage } from './view/BatchListPage';
import { BatchDetailPage } from './view/BatchDetailPage';
import { AnalysisPage } from './view/AnalysisPage';
import { AlertsPage } from './view/AlertsPage';
import { LossEventsPage } from './view/LossEventsPage';
import { FinancialsPage } from './view/FinancialsPage';
import { DemoLayout } from './view/demo/DemoLayout';
import { DemoSensorPage } from './view/demo/DemoSensorPage';
import { PitchDemo } from './view/PitchDemo';

function App() {
  return (
    <BrowserRouter>
      <PitchDemo />
      <Routes>
        <Route path="/demo" element={<DemoLayout />}>
          <Route index element={<DemoSensorPage />} />
          <Route path=":id" element={<DemoSensorPage />} />
        </Route>
        <Route
          path="/*"
          element={
            <Layout>
              <Routes>
                <Route path="/" element={<LotPipeline />} />
                <Route path="/zones" element={<BatchListPage />} />
                <Route path="/zones/:id" element={<BatchDetailPage />} />
                <Route path="/zones/:id/loss-assessment" element={<AnalysisPage />} />
                <Route path="/alerts" element={<AlertsPage />} />
                <Route path="/events" element={<LossEventsPage />} />
                <Route path="/financials" element={<FinancialsPage />} />
              </Routes>
            </Layout>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
