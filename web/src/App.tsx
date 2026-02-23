import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ErrorBoundary from "./components/ErrorBoundary";
import Layout from "./components/Layout";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import PatientsPage from "./pages/PatientsPage";
import PatientDetailPage from "./pages/PatientDetailPage";
import AnalysesPage from "./pages/AnalysesPage";
import AnalysisDetailPage from "./pages/AnalysisDetailPage";
import NewAnalysisPage from "./pages/NewAnalysisPage";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
	const { user, loading } = useAuth();
	if (loading)
		return (
			<div className="loading" role="status" aria-label="Loading">
				Loading…
			</div>
		);
	if (!user) return <Navigate to="/login" replace />;
	return <>{children}</>;
}

function GuestRoute({ children }: { children: React.ReactNode }) {
	const { user, loading } = useAuth();
	if (loading)
		return (
			<div className="loading" role="status" aria-label="Loading">
				Loading…
			</div>
		);
	if (user) return <Navigate to="/" replace />;
	return <>{children}</>;
}

export default function App() {
	return (
		<ErrorBoundary>
			<BrowserRouter>
				<AuthProvider>
					<a href="#main-content" className="skip-to-content">
						Skip to main content
					</a>
					<Routes>
						{/* Public */}
						<Route
							path="/login"
							element={
								<GuestRoute>
									<LoginPage />
								</GuestRoute>
							}
						/>
						<Route
							path="/register"
							element={
								<GuestRoute>
									<RegisterPage />
								</GuestRoute>
							}
						/>

						{/* Protected — inside sidebar layout */}
						<Route
							element={
								<ProtectedRoute>
									<Layout />
								</ProtectedRoute>
							}>
							<Route path="/" element={<DashboardPage />} />
							<Route path="/patients" element={<PatientsPage />} />
							<Route path="/patients/:id" element={<PatientDetailPage />} />
							<Route path="/analyses" element={<AnalysesPage />} />
							<Route path="/analyses/new" element={<NewAnalysisPage />} />
							<Route path="/analyses/:id" element={<AnalysisDetailPage />} />
						</Route>

						{/* Fallback */}
						<Route path="*" element={<Navigate to="/" replace />} />
					</Routes>
				</AuthProvider>
			</BrowserRouter>
		</ErrorBoundary>
	);
}
