import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ToastProvider } from '../components/Toast'
import { DemoControls } from '../demo/DemoControls'
import { EmployeeView } from '../features/employee/EmployeeView'
import { ActivationPage } from '../features/activation/ActivationPage'
import { ApprovalPage } from '../features/activation/ApprovalPage'
import { HireFlowPage } from '../features/hire-flow/HireFlowPage'
import { HomePage } from '../features/home/HomePage'
import { CreditsPage } from '../features/credits/CreditsPage'
import { ContractorsPage } from '../features/contractors/ContractorsPage'
import { AddEmployeePage } from '../features/people/AddEmployeePage'
import { PeoplePage } from '../features/people/PeoplePage'
import { OrgChartPage } from '../features/people/OrgChartPage'
import { ProfilePage } from '../features/people/ProfilePage'
import { QuotePage } from '../features/quote/QuotePage'
import { ReportsPage } from '../features/reports/ReportsPage'
import { ConfigurationPage } from '../features/settings/ConfigurationPage'
import { ImplementationPage } from '../features/settings/ImplementationPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { TimeOffPage } from '../features/timeoff/TimeOffPage'
import { TrackerPage } from '../features/tracker/TrackerPage'
import { SyncAgent } from '../features/sync/SyncStatus'
import { Shell } from './Shell'
import { StoreProvider } from './store'
import { useLocale } from '../i18n'

export function App() {
  // Subscribing here re-renders every screen when the language changes (no remount, so state survives).
  useLocale()
  return (
    <StoreProvider>
      <SyncAgent />
      <ToastProvider>
        <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="employee" element={<EmployeeView />} />
            <Route element={<Shell />}>
              <Route index element={<HomePage />} />
              <Route path="people" element={<PeoplePage />} />
              <Route path="people/new" element={<AddEmployeePage />} />
              <Route path="people/contractors" element={<ContractorsPage />} />
              <Route path="people/org" element={<OrgChartPage />} />
              <Route path="people/:id" element={<ProfilePage />} />
              <Route path="quote/:country" element={<QuotePage />} />
              <Route path="hire/activate" element={<ActivationPage />} />
              <Route path="hire/approval" element={<ApprovalPage />} />
              <Route path="hire/:country" element={<HireFlowPage />} />
              <Route path="hiring" element={<TrackerPage />} />
              <Route path="time-off" element={<TimeOffPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="settings/configuration" element={<ConfigurationPage />} />
              <Route path="settings/implementation" element={<ImplementationPage />} />
              <Route path="credits" element={<CreditsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
          <DemoControls />
        </HashRouter>
      </ToastProvider>
    </StoreProvider>
  )
}
